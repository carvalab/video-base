// Bake a camera move over real imagery into an all-intra video (renders stay offline and repeatable).
// node tools/mapa.mjs salida.mp4 ancho alto segundos '{"desde":[lon,lat],"destino":[lon,lat],"zoom":[2.6,14]}'
import puppeteer from "puppeteer-core";
import { buildSync } from "esbuild";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RAIZ, HF, ffmpeg, entorno } from "./lib/comun.mjs";
import "../motor/compartido.js";

const [salida, W, H, dur, json] = process.argv.slice(2);
const m = JSON.parse(json), fps = 30, n = Math.round(+dur * fps);
const TILES = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const chrome = execFileSync(HF, ["browser", "path"], { env: entorno() }).toString().trim().split("\n").pop();
const browser = await puppeteer.launch({
  executablePath: chrome, headless: true, env: entorno(),
  args: ["--no-sandbox", "--ignore-gpu-blocklist", existsSync("/dev/dri") && !process.env.SIN_GPU ? "--use-angle=vulkan" : "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const tmp = mkdtempSync(join(tmpdir(), "mapa-"));
try {
  const page = await browser.newPage();
  await page.setViewport({ width: +W, height: +H });
  await page.setContent(`<style>body{margin:0;background:#020308}#m{width:${W}px;height:${H}px}</style><div id="m"></div>`);
  await page.addStyleTag({ path: join(RAIZ, "node_modules/maplibre-gl/dist/maplibre-gl.css") });
  // maplibre only ships ES modules: bundle it and its worker so they run inside this blank page
  const empaquetar = (archivo, extra) => buildSync({
    entryPoints: [join(RAIZ, "node_modules/maplibre-gl/dist", archivo)], bundle: true, minify: true, format: "iife", write: false, logLevel: "error", ...extra,
  }).outputFiles[0].text;
  await page.addScriptTag({ content: empaquetar("maplibre-gl.mjs", { globalName: "maplibregl" }) });
  await page.evaluate((w) => maplibregl.setWorkerUrl(URL.createObjectURL(new Blob([w], { type: "text/javascript" }))), empaquetar("maplibre-gl-worker.mjs"));
  await page.evaluate(async (tiles, centro, zoom) => {
    window.mapa = new maplibregl.Map({
      container: "m", interactive: false, attributionControl: false, fadeDuration: 0,
      canvasContextAttributes: { preserveDrawingBuffer: true },
      style: { version: 8, projection: { type: "globe" }, sources: { s: { type: "raster", tiles: [tiles], tileSize: 256, maxzoom: 17 } }, layers: [{ id: "s", type: "raster", source: "s" }] },
      center: centro, zoom,
    });
    await new Promise((ok) => mapa.once("load", ok));
  }, TILES, m.desde, m.zoom[0]);
  let tarde = 0;
  for (let i = 0; i < n; i++) {
    const c = globalThis.camaraMapa(m, Math.min(1, i / fps / (+dur - 0.5)));
    tarde += await page.evaluate((c) => new Promise((ok) => {
      const t = setTimeout(() => ok(1), 8000);
      mapa.once("idle", () => { clearTimeout(t); ok(0); });
      mapa.jumpTo({ center: [c.lon, c.lat], zoom: c.zoom });
      mapa.triggerRepaint();
    }), c);
    await page.screenshot({ path: join(tmp, `f${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 });
    if (i % 60 === 0) console.log(`mapa ${i}/${n}`);
  }
  if (tarde > n / 10) throw new Error(`${tarde} cuadros sin terminar de cargar: revisa la red`);
  ffmpeg("-framerate", String(fps), "-i", join(tmp, "f%04d.jpg"), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-g", "1", "-pix_fmt", "yuv420p", salida);
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
