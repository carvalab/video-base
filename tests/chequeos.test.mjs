// Each past correction has a case that must fail, so a check cannot silently stop working.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import "../motor/compartido.js";
import { reglas } from "../tools/lib/reglas.mjs";
import { subtitulos } from "../tools/lib/guion.mjs";
import { RAIZ, ffmpeg } from "../tools/lib/comun.mjs";

const tmp = mkdtempSync(join(tmpdir(), "chequeos-"));
const palabras = (texto, paso = 0.4) => texto.split(" ").map((t, i) => ({ t, s: 0.3 + i * paso, e: 0.3 + i * paso + 0.3 }));
const escena = (o) => ({ id: "uno", tipo: "gancho", props: {}, original: o.props || {}, transicion: "corte", inicio: 0, dur: 3, voz: "", palabras: palabras("Hola a todos"), ...o });
const errores = (escenas, total = 6) => reglas(tmp, { escenas: [] }, escenas, total).errores.join("\n");
const gancho = escena({ props: { romperEn: "todos" } });

test("gancho lento", () => assert.match(errores([escena({ props: { romperEn: "ya" }, palabras: palabras("uno dos tres cuatro cinco seis siete ocho ya") })], 4), /gancho/));
test("palabra citada que no está en la voz", () => assert.match(errores([gancho, escena({ id: "dos", tipo: "codigo", props: { cambioEn: "nunca" } })]), /no está en la voz/));
test("fuentes repetidas en el muro", () => assert.match(errores([gancho, escena({ id: "dos", tipo: "muro", props: { videos: ["a.mp4", "a.mp4"] } })]), /repetidas/));
test("número sin fuente", () => assert.match(errores([gancho, escena({ id: "dos", tipo: "dato", props: {} })]), /sin "fuente"/));
test("archivo sin licencia anotada", () => assert.match(errores([gancho, escena({ id: "dos", tipo: "clip", props: { video: "assets/img/ajena.jpg" } })]), /FUENTES/));
test("voz demasiado rápida", () => assert.match(errores([gancho], 0.8), /palabras\/min/));

// "bloque": an item with a fixed timeline longer than its scene would be cut halfway; a fragment cannot be mounted.
function montarItem(html) {
  const dir = mkdtempSync(join(tmp, "bloque-"));
  mkdirSync(join(dir, "items/compositions"), { recursive: true });
  writeFileSync(join(dir, "items/compositions/x.html"), html);
  const codigo = `import { montar } from ${JSON.stringify(join(RAIZ, "tools/lib/bloque.mjs"))};
    montar(${JSON.stringify(dir)}, ${JSON.stringify(dir)}, { id: "a", original: { item: "x" }, props: {} }, { W: 100, H: 100, zona: { x: 0, y: 0, w: 100, h: 100 } }, 4);`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", codigo], { encoding: "utf8" });
  return r.status ? r.stderr : readFileSync(join(dir, "compositions/x--a.html"), "utf8");
}
test("item del catálogo más largo que la escena", () => assert.match(montarItem('<div data-composition-id="x" data-duration="19.3"></div><script>window.__timelines</script>'), /saldría cortado/));
// HyperFrames hides an item after its own declared duration: in a longer scene it left a black gap.
test("item del catálogo más corto dura lo que la escena", () => assert.match(montarItem('<div data-composition-id="x" data-duration="2"></div><script>window.__timelines</script>'), /data-duration="4"/));
test("fragmento del catálogo que no se puede montar", () => assert.match(montarItem("<div></div>"), /fragmento/));

function imagen(fuente) {
  const mp4 = join(tmp, "v.mp4"), t = join(tmp, "t.json");
  ffmpeg("-f", "lavfi", "-i", fuente, "-t", "5", "-pix_fmt", "yuv420p", mp4);
  writeFileSync(t, "{}");
  return spawnSync("python3", [join(RAIZ, "tools/medir.py"), mp4, t, "--imagen"], { encoding: "utf8" });
}
test("pantalla vacía", () => assert.match(imagen("color=c=0x0b0b10:s=320x568:r=30").stdout, /pantalla vacía/));
test("imagen congelada", () => assert.match(imagen("color=c=white:s=320x568:r=30").stdout, /congelada/));
test("imagen sana pasa", () => assert.equal(imagen("testsrc2=s=320x568:r=30").status, 0));
test("ninguna palabra queda sola en los subtítulos", () => {
  const g = subtitulos([{ inicio: 0, dur: 9, subtitulos: true, palabras: palabras("caben unas siete Ciudades de México.") }], 22);
  assert.ok(g.every((x) => x.palabras.length > 1), JSON.stringify(g.map((x) => x.palabras.map((w) => w.t))));
});
