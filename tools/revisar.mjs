// Look at the built page in the browser: text size, safe area, and nothing over the captions.
// node tools/revisar.mjs videos/<name>/build/<format>
import puppeteer from "puppeteer-core";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { HF, entorno, leer } from "./lib/comun.mjs";
import { FORMATOS, LETRA_MINIMA } from "../motor/formatos.js";

const dir = resolve(process.argv[2]), formato = dir.split("/").pop();
const F = FORMATOS[formato];
const datos = leer(resolve(dir, `../../.cache/tiempos-${formato}.json`));
const chrome = execFileSync(HF, ["browser", "path"], { env: entorno() }).toString().trim().split("\n").pop();
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, env: entorno(), args: ["--no-sandbox", "--allow-file-access-from-files"] });
const fallos = new Set();
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => fallos.add("error de JavaScript: " + e.message));
  await page.setViewport({ width: F.W, height: F.H });
  await page.goto("file://" + dir + "/index.html", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  for (const s of datos.escenas)
    for (const parte of [0.6, 0.97]) {
      const t = s.inicio + s.dur * parte;
      const vistos = await page.evaluate((t, min) => {
        window.__timelines.main.seek(t);
        const out = [];
        for (const el of document.querySelectorAll(".escena *, #subs span")) {
          const texto = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
          if (!texto) continue;
          let op = 1, oculto = false;
          for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); op *= +c.opacity; oculto ||= c.display === "none" || c.visibility === "hidden"; }
          if (oculto || op < 0.95) continue;
          const r = document.createRange(); r.selectNodeContents(el);
          const b = r.getBoundingClientRect();
          out.push({ texto: texto.slice(0, 30), px: parseFloat(getComputedStyle(el).fontSize), x: b.left, y: b.top, r: b.right, b: b.bottom, sub: !!el.closest("#subs"), fuera: !!el.closest("[data-fuera]") });
        }
        return out;
      }, t, LETRA_MINIMA);
      const banda = vistos.filter((v) => v.sub);
      for (const v of vistos) {
        const donde = `${formato} ${s.id} «${v.texto}»`;
        if (v.px < LETRA_MINIMA) fallos.add(`${donde}: letra de ${v.px}px (mín. ${LETRA_MINIMA})`);
        if (v.sub || v.fuera) continue;
        const z = F.zona, margen = 24;
        if (v.x < z.x - margen || v.r > z.x + z.w + margen || v.y < z.y - margen || v.b > z.y + z.h + margen) fallos.add(`${donde}: fuera de la zona segura (x ${v.x | 0}–${v.r | 0}, y ${v.y | 0}–${v.b | 0})`);
        if (banda.some((s) => v.x < s.r && v.r > s.x && v.y < s.b && v.b > s.y)) fallos.add(`${donde}: tapado por los subtítulos`);
      }
    }
  // Reading time: every text on screen (not the captions, which follow the voice) stays long enough.
  const PASO = 0.2, visto = new Map();
  for (const s of datos.escenas)
    for (let t = s.inicio + 0.1; t < s.inicio + s.dur; t += PASO) {
      const ahora = await page.evaluate(([t, id]) => {
        window.__timelines.main.seek(t);
        return [...document.querySelectorAll(`#e-${id} *`)].flatMap((el) => {
          const texto = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
          if (!texto || el.closest("[data-fuera]")) return [];
          let op = 1;
          for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === "none" || c.visibility === "hidden") return []; op *= +c.opacity; }
          const b = el.getBoundingClientRect();
          el.__id ??= (window.__n = (window.__n || 0) + 1);
          return op >= 0.95 && b.width && b.bottom > 0 && b.right > 0 && b.top < innerHeight && b.left < innerWidth ? [[el.__id, texto.slice(0, 40)]] : [];
        });
      }, [t, s.id]);
      for (const [id, texto] of ahora) {
        const k = `${s.id}|${id}`, v = visto.get(k) || { s: s.id, texto, dura: 0 };
        v.dura += PASO;
        visto.set(k, v);
      }
    }
  for (const v of visto.values()) {
    const palabras = v.texto.split(/\s+/).length, minimo = palabras <= 3 ? 0.8 : Math.max(1.2, palabras * 0.3);
    if (v.dura < minimo - 0.01) fallos.add(`${formato} ${v.s} «${v.texto}»: se ve ${v.dura.toFixed(1)} s, no da tiempo a leerlo (mín. ${minimo.toFixed(1)})`);
  }
} finally {
  await browser.close();
}
for (const f of fallos) console.log("✗ " + f);
console.log(fallos.size ? `revisar: ${fallos.size} problemas` : `revisar ${formato}: texto legible, dentro de zona y sin choques`);
process.exit(fallos.size ? 1 : 0);
