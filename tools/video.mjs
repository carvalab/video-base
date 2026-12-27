#!/usr/bin/env node
// spec → guion → storyboard → borrador → render → review
import { existsSync, mkdirSync, copyFileSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { RAIZ, HF, VERSIONES, leer, escribir, correr, ffmpeg, entorno, hayNvidia, salir, fuentes } from "./lib/comun.mjs";
import { carpeta, tiempos } from "./lib/guion.mjs";
import { armar } from "./lib/armar.mjs";
import { reglas } from "./lib/reglas.mjs";

const AYUDA = `uso: node tools/video.mjs <paso> <nombre> [vertical|horizontal]
  nuevo       crea videos/<nombre>/ con SPEC.md y guion.json
  storyboard  genera voz y STORYBOARD.md con un cuadro por escena
  check       reglas + hyperframes check + legibilidad, en cada formato
  borrador    check y render rápido en out/
  render      check, render final, medidas y REVIEW.md`;

const [paso, nombre, solo] = process.argv.slice(2);
if (!paso || !nombre) salir(AYUDA);

if (paso === "nuevo") {
  if (!/^[a-z0-9-]+$/.test(nombre)) salir("nombre: solo a-z, 0-9 y guiones");
  const dir = join(RAIZ, "videos", nombre);
  if (existsSync(dir)) salir(`videos/${nombre} ya existe`);
  // before starting a video, never in the middle of one, so draft and render use the same engine
  spawnSync("node", [join(RAIZ, "tools/actualizar.mjs"), "--si-toca"], { stdio: "inherit", env: entorno() });
  mkdirSync(join(dir, "assets"), { recursive: true });
  for (const f of ["SPEC.md", "guion.json"]) copyFileSync(join(RAIZ, "plantillas", f), join(dir, f));
  console.log(`creado videos/${nombre}: llena SPEC.md, luego guion.json, luego: storyboard`);
  process.exit(0);
}

const dir = carpeta(nombre);
const guion = leer(join(dir, "guion.json"));
const formatos = solo ? [solo] : guion.formatos || ["vertical", "horizontal"];
const spec = join(dir, "SPEC.md");
if (!existsSync(spec) || readFileSync(spec, "utf8").includes("<pendiente>")) salir(`completa videos/${nombre}/SPEC.md (quedan <pendiente>)`);

function verificar(formato) {
  const { out, datos, escenas } = armar(dir, guion, formato);
  const r = reglas(dir, guion, escenas, datos.total);
  r.avisos.forEach((a) => console.log("aviso " + a));
  if (r.errores.length) salir("reglas:\n  " + r.errores.join("\n  "));
  const hf = spawnSync(HF, ["check", out, "--no-cache", ...(formato === "vertical" ? [] : ["--safe-zone", "off"])], { stdio: "inherit", env: entorno() });
  if (hf.status !== 0) salir(`hyperframes check falló (${formato})`);
  if (spawnSync("node", [join(RAIZ, "tools/revisar.mjs"), out], { stdio: "inherit", env: entorno() }).status !== 0) salir(`legibilidad (${formato})`);
  return { out, datos };
}

function render(formato, calidad, out) {
  const mp4 = join(dir, "out", `${nombre}-${formato}${calidad === "draft" ? "-borrador" : ""}.mp4`);
  mkdirSync(join(dir, "out"), { recursive: true });
  // --gpu picks whatever encoder opens (NVIDIA, AMD, Intel, Apple) and falls back to the CPU; the browser probes
  // its own GPU, and on NVIDIA laptops it has to be forced
  const gpu = process.env.SIN_GPU ? ["--no-browser-gpu"] : hayNvidia() ? ["--gpu", "--browser-gpu"] : ["--gpu"];
  const t0 = Date.now();
  correr(HF, ["render", out, "-q", calidad, ...gpu, "-o", mp4]);
  console.log(`${mp4.replace(RAIZ + "/", "")}: ${((Date.now() - t0) / 1000).toFixed(0)} s de render (codificado con ${codificador(mp4)})`);
  return mp4;
}

// what really encoded the file, read from the file itself
const codificador = (mp4) => spawnSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream_tags=encoder", "-of", "csv=p=0", mp4], { encoding: "utf8" }).stdout.trim().split(" ").pop() || "?";

// Cover frames and the text to paste when publishing: credits come from the licence list, so none is lost.
function publicar(hechos) {
  const usado = JSON.stringify(guion);
  const creditos = [...new Set(fuentes(dir).filter((f) => usado.includes(f.archivo) && !f.licencia.startsWith("CC0")).map((f) => `${f.autor}, ${f.licencia}: ${f.pagina}`))];
  if (guion.escenas.some((e) => e.tipo === "mapa")) creditos.push("Imágenes satelitales: Esri, Maxar, Earthstar Geographics");
  for (const f of hechos) {
    const datos = leer(join(dir, `.cache/tiempos-${f}.json`)), p = datos.escenas[0];
    // the hook once it has resolved, as the cover
    ffmpeg("-ss", String(Math.max(0, p.dur - 0.25)), "-i", join(dir, "out", `${nombre}-${f}.mp4`), "-frames:v", "1", "-update", "1", "-q:v", "2", join(dir, "out", `${nombre}-${f}-portada.jpg`));
  }
  const txt = join(dir, "publicar.txt");
  if (existsSync(txt)) return console.log(`videos/${nombre}/publicar.txt ya existe: no lo toco`);
  escribir(txt, `<1 a 3 frases concretas sobre el video>\n\n${creditos.join("\n")}\nLa voz es sintética.\n`);
}

if (paso === "storyboard") {
  const formato = formatos[0];
  const { out, datos, escenas } = armar(dir, guion, formato);
  const horas = datos.escenas.map((s) => (s.inicio + s.dur * 0.75).toFixed(2));
  const fotos = join(dir, "storyboard");
  correr(HF, ["snapshot", out, "--at", horas.join(","), "--no-end", "-o", fotos]);
  const archivos = readdirSync(fotos).filter((f) => /^frame.*\.png$/.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const filas = datos.escenas.map((s, i) => `| ${i + 1} | ${s.inicio.toFixed(1)} s | ${s.dur.toFixed(1)} s | ${s.tipo} | ${s.palabras.map((w) => w.t).join(" ")} | ${archivos[i] ? `<img src="storyboard/${archivos[i]}" width="160">` : ""} |`);
  escribir(join(dir, "STORYBOARD.md"), `# Storyboard: ${guion.titulo}\n\nGenerado por \`storyboard\`. No editar: cambia guion.json.\nDuración ${datos.total.toFixed(1)} s · formato mostrado: ${formato}\n\n| # | entra | dura | escena | voz | cuadro |\n|---|---|---|---|---|---|\n${filas.join("\n")}\n`);
  const r = reglas(dir, guion, escenas, datos.total);
  [...r.errores, ...r.avisos].forEach((a) => console.log("aviso " + a));
  console.log(`videos/${nombre}/STORYBOARD.md (${datos.total.toFixed(1)} s)`);
} else if (paso === "check") {
  formatos.forEach(verificar);
} else if (paso === "borrador") {
  let mal = false;
  for (const f of formatos) {
    const mp4 = render(f, "draft", verificar(f).out);
    mal ||= spawnSync("python3", [join(RAIZ, "tools/medir.py"), mp4, join(dir, `.cache/tiempos-${f}.json`), "--imagen"], { stdio: "inherit" }).status !== 0;
  }
  if (mal) salir("el borrador no pasa las medidas de imagen");
} else if (paso === "render") {
  let medidas = "", mal = false;
  for (const f of formatos) {
    const mp4 = render(f, "delivery", verificar(f).out);
    const r = spawnSync("uv", ["run", "-q", "--python", VERSIONES.python_runtime, "--with", `faster-whisper==${VERSIONES.python["faster-whisper"]}`, "python3", join(RAIZ, "tools/medir.py"), mp4, join(dir, `.cache/tiempos-${f}.json`)], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
    console.log(r.stdout);
    mal ||= r.status !== 0;
    medidas += `\n### ${f}\n\n${r.stdout}`;
  }
  const review = join(dir, "REVIEW.md");
  const base = existsSync(review) ? readFileSync(review, "utf8") : readFileSync(join(RAIZ, "plantillas/REVIEW.md"), "utf8");
  const [antes, despues = ""] = base.split("<!-- medidas -->");
  publicar(formatos);
  escribir(review, `${antes}<!-- medidas -->\n${medidas}\n<!-- /medidas -->${despues.split("<!-- /medidas -->")[1] ?? ""}`);
  console.log(`videos/${nombre}/REVIEW.md actualizado: mira el video y completa la revisión humana`);
  if (mal) salir("el render no pasa las medidas");
} else salir(AYUDA);
