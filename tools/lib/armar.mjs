// Scenes + format → a plain HyperFrames project in videos/<name>/build/<format>/.
import { montar } from "./bloque.mjs";
import { buildSync } from "esbuild";
import { existsSync, copyFileSync, mkdirSync, rmSync, readdirSync, readFileSync } from "node:fs";
import { join, extname } from "node:path";
import { RAIZ, sha, escribir, ffmpeg, correr, salir } from "./comun.mjs";
import { tiempos, subtitulos, ruta } from "./guion.mjs";
import { mezcla } from "./sonido.mjs";
import { FORMATOS } from "../../motor/formatos.js";

const MEDIOS = /\.(jpe?g|png|webp|mp4|mov|webm|m4v)$/i;
const IMAGEN = /\.(jpe?g|png|webp)$/i;

// Re-encode any source to a short GOP at the needed length, so every frame seeks cleanly.
function video(cache, origen, dur, ancho) {
  const f = join(cache, `v-${sha(JSON.stringify([origen, dur, ancho]))}.mp4`);
  if (!existsSync(f))
    ffmpeg(...(IMAGEN.test(origen) ? ["-loop", "1"] : ["-stream_loop", "-1"]), "-i", origen, "-t", String(dur), "-an",
      "-vf", `fps=30,scale='min(${ancho},iw)':-2`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-g", "15", "-pix_fmt", "yuv420p", f);
  return f;
}

export function armar(dir, guion, formato) {
  const F = FORMATOS[formato] || salir(`formato desconocido: ${formato}`);
  const { escenas, total } = tiempos(dir, guion);
  const out = join(dir, "build", formato), cache = join(dir, ".cache");
  rmSync(out, { recursive: true, force: true });
  for (const d of ["assets", "vendor", "motor"]) mkdirSync(join(out, d), { recursive: true });
  mkdirSync(cache, { recursive: true });
  escribir(join(cache, ".gitignore"), "*\n");

  const nm = join(RAIZ, "node_modules");
  const vendor = {
    "gsap.js": "gsap/dist/gsap.min.js", "anton.woff2": "@fontsource/anton/files/anton-latin-400-normal.woff2",
    "inter-400.woff2": "@fontsource/inter/files/inter-latin-400-normal.woff2",
    "inter-900.woff2": "@fontsource/inter/files/inter-latin-900-normal.woff2",
    "mono.woff2": "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2",
  };
  for (const [a, b] of Object.entries(vendor)) copyFileSync(join(nm, b), join(out, "vendor", a));
  // three.js only ships ES modules now; the motor uses plain scripts, so bundle it into a global
  if (escenas.some((s) => s.tipo === "telefono"))
    buildSync({ entryPoints: [join(nm, "three/build/three.module.js")], bundle: true, minify: true, format: "iife", globalName: "THREE", outfile: join(out, "vendor/three.min.js") });
  const usados = [...new Set(escenas.map((s) => s.tipo))];
  for (const t of usados) if (!existsSync(join(RAIZ, `motor/capacidades/${t}.js`))) salir(`no hay capacidad "${t}"`);
  const scripts = ["formatos", "compartido", "base"].map((n) => `motor/${n}.js`).concat(usados.map((t) => `motor/capacidades/${t}.js`));
  for (const s of scripts) copyFileSync(join(RAIZ, s), join(out, "motor", s.split("/").pop()));
  // formatos.js is shared with Node, so drop the export keyword for the browser
  escribir(join(out, "motor/formatos.js"), readFileSync(join(RAIZ, "motor/formatos.js"), "utf8").replace(/^export /gm, ""));
  copyFileSync(join(RAIZ, "motor/estilo.css"), join(out, "estilo.css"));

  const copiar = (origen) => {
    const nombre = sha(origen) + extname(origen).toLowerCase();
    copyFileSync(origen, join(out, "assets", nombre));
    return "assets/" + nombre;
  };
  // a wipe uncovers the previous scene, so that one stays on a little longer (on alternate tracks)
  const extra = (n) => (escenas[n + 1]?.transicion === "barrido" ? 0.35 : 0);
  const etiqueta = (s, i, src) => {
    const n = escenas.indexOf(s);
    return `<video id="v-${s.id}-${i}" class="clip" src="${src}" muted playsinline data-start="${s.inicio}" data-duration="${+(s.dur + extra(n)).toFixed(3)}" data-track-index="${10 + i + (n % 2) * 20}" data-layout-allow-overflow></video>`;
  };

  const cuerpo = escenas.map((s) => {
    // a scene may adjust its props for one format: "props": { ..., "horizontal": { "foto": "…" } }
    const { vertical, horizontal, ...comunes } = s.props;
    s.original = { ...comunes, ...{ vertical, horizontal }[formato] };
    const props = structuredClone(s.original);
    let medios = "";
    const largo = +(s.dur + extra(escenas.indexOf(s))).toFixed(3);
    if (s.tipo === "clip") props.imagen = IMAGEN.test(props.video), medios = etiqueta(s, 0, copiar(video(cache, ruta(dir, props.video), largo, F.W))), delete props.video;
    if (s.tipo === "muro") medios = props.videos.map((v, i) => etiqueta(s, i, copiar(video(cache, ruta(dir, v), largo, 480)))).join(""), delete props.videos;
    if (s.tipo === "mapa") {
      // the map library is part of the key: a new version has to draw the map again, or nothing would check it
      const version = JSON.parse(readFileSync(join(nm, "maplibre-gl/package.json"), "utf8")).version;
      const clave = sha(JSON.stringify([props.desde, props.destino, props.zoom, largo, formato, version]));
      const f = join(cache, `mapa-${clave}.mp4`);
      if (!existsSync(f)) correr("node", [join(RAIZ, "tools/mapa.mjs"), f, String(F.W), String(F.H), String(largo), JSON.stringify(props)]);
      medios = etiqueta(s, 0, copiar(f));
      props.credito ??= "Imágenes: Esri, Maxar, Earthstar Geographics";
    }
    if (s.tipo === "telefono") {
      const origen = ruta(dir, props.video), fps = 12;
      const carpeta = join(cache, "cuadros-" + sha(origen + s.dur));
      if (!existsSync(carpeta)) {
        mkdirSync(carpeta);
        ffmpeg(...(IMAGEN.test(origen) ? ["-loop", "1"] : []), "-i", origen, "-t", String(s.dur), "-vf", `fps=${fps},scale=540:-2`, "-q:v", "4", join(carpeta, "%04d.jpg"));
      }
      mkdirSync(join(out, "assets", s.id));
      s.cuadros = readdirSync(carpeta).sort().map((n) => (copyFileSync(join(carpeta, n), join(out, "assets", s.id, n)), `assets/${s.id}/${n}`));
      s.cuadrosFps = fps;
      delete props.video;
    }
    // every other file named in props is copied as is
    const cambiar = (o) => { for (const [k, v] of Object.entries(o)) if (typeof v === "string" && MEDIOS.test(v)) o[k] = copiar(ruta(dir, v)); else if (v && typeof v === "object") cambiar(v); };
    cambiar(props);
    s.props = props;
    if (s.tipo === "bloque") medios = montar(dir, out, s, F, largo);
    return `  <div id="e-${s.id}" class="escena">${medios}</div>`;
  });

  const datos = {
    total, formato: F, idioma: guion.idioma || "es",
    escenas: escenas.map(({ mp3, sonidos, original, voz, ...s }) => s),
    subtitulos: subtitulos(escenas, F.W > F.H ? 34 : 22),
  };
  mezcla(dir, guion, escenas, total, join(out, "assets/mix.wav"));
  rmSync(join(out, "assets/mix.wav.pre.wav"), { force: true });
  const tres = usados.includes("telefono") ? '<script src="vendor/three.min.js"></script>\n' : "";
  escribir(join(out, "index.html"), `<!doctype html>
<html lang="${guion.idioma || "es"}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=${F.W}, height=${F.H}" />
<link rel="stylesheet" href="estilo.css" />
<style>body { width: ${F.W}px; height: ${F.H}px; }</style>
<script src="vendor/gsap.js"></script>
${tres}${scripts.map((s) => `<script src="motor/${s.split("/").pop()}"></script>`).join("\n")}
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${F.W}" data-height="${F.H}">
${cuerpo.join("\n")}
  <div id="subs" data-layout-allow-overlap></div>
  <div id="flash" data-layout-ignore></div>
  <audio id="mix" src="assets/mix.wav" data-start="0" data-duration="${total}" data-track-index="3" data-volume="1"></audio>
</div>
<script>arrancar(${JSON.stringify(datos)});</script>
</body>
</html>
`);
  escribir(join(cache, `tiempos-${formato}.json`), JSON.stringify(datos));
  return { out, datos, escenas };
}
