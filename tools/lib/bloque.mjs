// Mounts any item of the HyperFrames catalog as one scene: "tipo": "bloque", "props": { "item": "name" }.
// The item is downloaded into videos/<video>/items/ (kept there, so the video renders the same again and the
// agent can edit its text) and runs its own timeline as a sub-composition.
import { existsSync, mkdirSync, readFileSync, writeFileSync, cpSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { HF, correr, salir } from "./comun.mjs";

const GSAP = /https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@[\d.]+\/dist\/gsap\.min\.js/g;

function buscar(raiz, nombre) {
  return ["compositions", "compositions/components"].map((d) => join(raiz, d, nombre + ".html")).find(existsSync);
}

export function montar(dir, out, s, F, dur) {
  const { item, variables, caja = "zona", ajuste = "contain", zoom = 1, en, recortar } = s.original;
  if (!/^[a-z0-9-]+$/.test(item || "")) salir(`escena "${s.id}": falta props.item (nombre del catálogo)`);
  const raiz = join(dir, "items");
  mkdirSync(raiz, { recursive: true });
  if (!buscar(raiz, item)) correr(HF, ["add", item, "--dir", raiz, "--no-clipboard"]);
  const archivo = buscar(raiz, item) ?? salir(`${item}: no se instaló un .html en ${raiz}/compositions`);
  const html = readFileSync(archivo, "utf8");
  const id = html.match(/data-composition-id="([^"]+)"/)?.[1];
  if (!id || !html.includes("__timelines"))
    salir(`${item} es un fragmento para pegar, no se puede montar: adapta su código en motor/capacidades/`);

  // a few items run a fixed timeline: in a shorter scene they end up cut halfway (a chat that never sends)
  const declarada = html.match(/data-duration="([\d.]+)"/)?.[1], propia = +(declarada ?? 0);
  const adaptable = /dataset\.duration|getAttribute\(.data-duration/.test(html);
  if (!recortar && propia > dur + 1.5 && !adaptable)
    salir(`escena "${s.id}": ${item} dura ${propia.toFixed(1)} s y la escena ${dur.toFixed(1)} s, saldría cortado: alarga la voz o "cola", usa otro item, o pon "recortar": true`);

  for (const d of readdirSync(raiz, { withFileTypes: true }).filter((d) => d.isDirectory()))
    cpSync(join(raiz, d.name), join(out, d.name), { recursive: true });
  const rel = archivo.slice(raiz.length + 1);
  // A per-scene copy: the same GSAP the project already ships (the render does not depend on a CDN), and the
  // scene's duration, because HyperFrames hides an item once its own declared duration is over.
  const copia = rel.replace(/\.html$/, `--${s.id}.html`);
  let texto = html.replace(GSAP, "vendor/gsap.js");
  if (declarada && (adaptable || dur > propia)) texto = texto.replaceAll(`data-duration="${declarada}"`, `data-duration="${+dur.toFixed(3)}"`);
  writeFileSync(join(out, copia), texto);

  const base = caja === "pantalla" ? { x: 0, y: 0, w: F.W, h: F.H } : F.zona;
  // catalog items keep their text well inside their canvas: `zoom` grows the box around the same center
  const marco = { x: base.x - (base.w * (zoom - 1)) / 2, y: base.y - (base.h * (zoom - 1)) / 2, w: base.w * zoom, h: base.h * zoom };
  // items with a fixed canvas are scaled into the box; fluid ones simply take its size
  const w = +(html.match(/data-width="(\d+)"/)?.[1] ?? marco.w), h = +(html.match(/data-height="(\d+)"/)?.[1] ?? marco.h);
  const k = Math[ajuste === "cover" ? "max" : "min"](marco.w / w, marco.h / h);
  const x = marco.x + (marco.w - w * k) / 2, y = marco.y + (marco.h - h * k) / 2;
  const espera = en === undefined ? 0 : (s.palabras[globalThis.indicePalabra(s.palabras, en)]?.s ?? 0);
  const atributo = (v) => JSON.stringify(v).replace(/&/g, "&amp;").replace(/'/g, "&#39;");
  return `<div class="bloque" style="position:absolute;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w}px;height:${h}px;transform:scale(${k.toFixed(4)});transform-origin:0 0" data-composition-id="${id}" data-composition-src="${copia}" data-start="${+(s.inicio + espera).toFixed(3)}" data-duration="${+(dur - espera).toFixed(3)}" data-width="${w}" data-height="${h}" data-variable-values='${atributo(s.props.variables ?? variables ?? {})}' data-layout-allow-overflow></div>`;
}
