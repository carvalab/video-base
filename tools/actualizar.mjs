// Keeps HyperFrames, its skills and every library in package.json current with nobody maintaining
// anything. `video.mjs nuevo` calls it with --si-toca: at most every `revisarCadaDias` days it looks for
// newer releases, renders the catalog video before and after, and adopts only what looks the same: all
// together first, one by one if that fails. The skills follow the pinned HyperFrames version (preparar).
// What does not pass stays on the old version and ACTUALIZACION-PENDIENTE.md tells the agent what to fix
// in our code so the new one can be adopted: the goal is never to stay back.
// node tools/actualizar.mjs [paquete@versión…] [--si-toca | --probar | --aceptar]   (a bare version is HyperFrames)
//   --probar   install and leave installed even if it fails, to fix our code against it
//   --aceptar  adopt if the catalog passes, even if frames differ (you looked and it is fine or better)
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { RAIZ, VERSIONES, leer, escribir, salir } from "./lib/comun.mjs";

const args = process.argv.slice(2), pedidas = args.filter((a) => !a.startsWith("--"));
const [siToca, probar, aceptar] = ["--si-toca", "--probar", "--aceptar"].map((a) => args.includes(a));
const NOTA = join(RAIZ, "ACTUALIZACION-PENDIENTE.md");
const recordar = () => existsSync(NOTA) && console.log("\n⚠ Hay una actualización pendiente: lee ACTUALIZACION-PENDIENTE.md y arréglala.\n");
const ESTADO = join(RAIZ, ".cache/revision.json");
const estado = existsSync(ESTADO) ? leer(ESTADO) : {};
const fallos = estado.fallos ?? {};
mkdirSync(join(RAIZ, ".cache/actualizar"), { recursive: true });
const fin = (msg) => {
  escribir(ESTADO, JSON.stringify({ fecha: new Date().toISOString(), ultimo: msg, fallos }, null, 2) + "\n");
  console.log("actualizar: " + msg);
  recordar();
  process.exit(0);
};
const salirSinRed = () => (console.log("actualizar: sin conexión, se revisa la próxima vez"), process.exit(0));

if (siToca && estado.fecha && Date.now() - Date.parse(estado.fecha) < (VERSIONES.revisarCadaDias ?? 1) * 864e5) recordar(), process.exit(0);

const PAQUETE = join(RAIZ, "package.json");
const instaladas = () => { const p = leer(PAQUETE); return { ...p.dependencies, ...p.devDependencies }; };
const num = (v) => v.split(".").reduce((a, n) => a * 100000 + +n, 0);
const npm = (...a) => spawnSync("npm", a, { encoding: "utf8", timeout: 30000 });
// The newest release that is at least a day old: fresh releases get their bugs and takeovers found first.
function candidata(nombre, actual) {
  const r = npm("view", nombre, "versions", "time", "dist-tags", "--json");
  if (r.status !== 0) salirSinRed();
  const { versions, time, "dist-tags": tags } = JSON.parse(r.stdout);
  const limite = Date.now() - (VERSIONES.edadMinimaDias ?? 1) * 864e5;
  // never above `latest`: withdrawn or old stray numbers can be higher than the real current release
  return versions.filter((v) => /^\d+\.\d+\.\d+$/.test(v) && num(v) <= num(tags.latest) && Date.parse(time[v]) <= limite)
    .sort((a, b) => num(b) - num(a)).find((v) => num(v) >= num(actual)) ?? actual;
}

const actuales = instaladas();
let cambios = pedidas.length
  ? pedidas.map((p) => { const [, nombre, v] = p.match(/^(?:(.+)@)?(\d+\.\d+\.\d+)$/) ?? salir("versión rara: " + p); return { nombre: nombre ?? "hyperframes", nueva: v }; })
  : Object.entries(actuales).map(([nombre, v]) => ({ nombre, nueva: candidata(nombre, v) }));
cambios = cambios.map((c) => ({ ...c, vieja: actuales[c.nombre] ?? salir("no usamos " + c.nombre) }))
  .filter((c) => (c.nueva !== c.vieja || probar || aceptar) && !(siToca && fallos[c.nombre]?.version === c.nueva));
if (!cambios.length) fin("todo al día" + (Object.keys(fallos).length ? ", salvo lo pendiente" : ""));

const PINES = ["VERSIONES.json", "package.json", "package-lock.json"];
const git = (...a) => spawnSync("git", ["-C", RAIZ, ...a], { encoding: "utf8" });
if (!aceptar && !probar && git("status", "--porcelain", "--", ...PINES).stdout?.trim()) fin("hay cambios sin commit en las versiones; no toco nada");

let registro = "";
const corre = (cmd, a) => {
  const r = spawnSync(cmd, a, { cwd: RAIZ, encoding: "utf8", maxBuffer: 64e6, env: { ...process.env, VOZ: "silencio" } });
  const salida = (r.stdout || "") + (r.stderr || "");
  process.stdout.write(salida);
  registro += `\n$ ${cmd} ${a.join(" ")}\n${salida}`;
  return r.status === 0;
};
const FORMATOS = ["vertical", "horizontal"];
const tmp = join(RAIZ, ".cache/actualizar");
function referencia(nombre) {
  if (!corre("node", ["tools/preparar.mjs"]) || !corre("node", ["tools/video.mjs", "borrador", "catalogo"])) return false;
  FORMATOS.forEach((f) => copyFileSync(join(RAIZ, `videos/catalogo/out/catalogo-${f}-borrador.mp4`), join(tmp, `${nombre}-${f}.mp4`)));
  return true;
}
function instalar(lote) {
  const p = leer(PAQUETE);
  for (const { nombre, nueva } of lote) {
    for (const grupo of [p.dependencies, p.devDependencies]) if (grupo?.[nombre]) grupo[nombre] = nueva;
    const v = join(RAIZ, "VERSIONES.json");
    if (nombre === "hyperframes") writeFileSync(v, readFileSync(v, "utf8").replace(/"hyperframes": "[\d.]+"/, `"hyperframes": "${nueva}"`));
  }
  writeFileSync(PAQUETE, JSON.stringify(p, null, 2) + "\n");
  return corre("npm", ["install", "--no-audit", "--no-fund"]);
}
// null when the new drafts look like the old ones, otherwise what is different
function diferencia() {
  for (const f of FORMATOS) {
    const stats = join(tmp, f + ".ssim");
    const r = spawnSync("ffmpeg", ["-hide_banner", "-i", join(tmp, `vieja-${f}.mp4`), "-i", join(tmp, `nueva-${f}.mp4`), "-lavfi", `ssim=stats_file=${stats}`, "-f", "null", "-"]);
    if (r.status !== 0) return "no pude comparar " + f;
    const cuadros = readFileSync(stats, "utf8").trim().split("\n").map((l) => +l.match(/All:([\d.]+)/)[1]);
    const peor = Math.min(...cuadros), media = cuadros.reduce((a, b) => a + b) / cuadros.length;
    const texto = `${f}: parecido medio ${media.toFixed(4)}, peor cuadro ${peor.toFixed(4)} (n.º ${cuadros.indexOf(peor) + 1})`;
    console.log(texto);
    registro += "\n" + texto;
    if (media < 0.99 || peor < 0.95) return `${f} se ve distinto`;
  }
  return null;
}

const nombres = (lote) => lote.map((c) => `${c.nombre} ${c.nueva}`).join(", ");
function guardarVersiones(lote) {
  // a fresh clone may have no git identity, and an uncommitted pin would stop every later update
  const commit = ["commit", "-m", `chore: actualizar ${nombres(lote)}`, "--", ...PINES];
  if (git(...commit).status !== 0) git("-c", "user.name=video-base", "-c", "user.email=video-base@localhost", ...commit);
}

// What changed, from the project's own release notes, so the agent can fix our code and use what is new.
async function novedades({ nombre, vieja, nueva }) {
  const repo = npm("view", nombre, "repository.url").stdout?.match(/github\.com[/:]([^/]+\/[^/.\s]+)/)?.[1];
  if (!repo) return `https://www.npmjs.com/package/${nombre}?activeTab=versions`;
  if (nombre !== "hyperframes") return `https://github.com/${repo}/releases`;
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=60`, { signal: AbortSignal.timeout(20000) });
    const entre = (await r.json()).filter((x) => { const v = x.tag_name.slice(1); return num(v) > num(vieja) && num(v) <= num(nueva); });
    return entre.map((x) => `#### ${x.tag_name}\n${x.html_url}\n\n${(x.body || "").slice(0, 2500)}`).join("\n\n") || `https://github.com/${repo}/releases`;
  } catch {
    return `https://github.com/${repo}/releases`;
  }
}
function escribirNota() {
  const lista = Object.entries(fallos);
  if (!lista.length) return rmSync(NOTA, { force: true });
  writeFileSync(NOTA, `# Actualización pendiente

Esto no pasó y sigue en la versión anterior, así que se pueden hacer videos. No lo ignores: arregla nuestro
código para usar la versión nueva y sus mejoras. Volver atrás es solo temporal. Para cada una:

1. Lee qué cambió y el final de su registro.
2. \`npm run actualizar <paquete>@<versión> -- --probar\` la instala y la deja puesta.
3. Arregla \`motor/\` o \`tools/\` hasta que \`npm run video -- borrador catalogo\` pase.
4. Compara .cache/actualizar/vieja-*.mp4 con videos/catalogo/out/*.mp4 mirando cuadros (ffmpeg).
5. Si se ve igual o mejor: \`npm run actualizar <paquete>@<versión> -- --aceptar\`, y haz commit de tu arreglo.
6. Si no se puede arreglar, díselo a la persona con el motivo.

${lista.map(([nombre, f]) => `## ${nombre} ${f.vieja} → ${f.version}

**Falló:** ${f.motivo}.

### Qué cambió

${f.cambios}

### Final del registro

\`\`\`
${f.registro}
\`\`\`
`).join("\n")}`);
}
const adoptar = (lote, como) => {
  guardarVersiones(lote);
  lote.forEach((c) => delete fallos[c.nombre]);
  console.log(`actualizar: adoptado ${nombres(lote)} (${como})`);
};

if (probar) {
  const ok = instalar(cambios) && referencia("nueva");
  console.log(ok ? `actualizar: instalado ${nombres(cambios)} y el catálogo pasa. Compara y usa --aceptar` : `actualizar: instalado ${nombres(cambios)}; el catálogo falla: arréglalo`);
  process.exit(ok ? 0 : 1);
}
if (aceptar) {
  if (!instalar(cambios) || !referencia("nueva")) salir(`el catálogo todavía no pasa con ${nombres(cambios)}`);
  adoptar(cambios, "aceptado a mano");
  escribirNota();
  fin("listo");
}

console.log(`actualizar: probando ${nombres(cambios)} (unos minutos)`);
if (!referencia("vieja")) fin("el catálogo ya falla con las versiones actuales: arregla eso antes (npm run video -- borrador catalogo)");

// installs a batch and keeps it if it passes; otherwise restores what was there and says why
function intentar(lote) {
  const antes = PINES.map((f) => [join(RAIZ, f), readFileSync(join(RAIZ, f))]);
  registro = "";
  let motivo = !instalar(lote) ? "npm install falló" : !referencia("nueva") ? "el catálogo no pasa los chequeos o no renderiza" : diferencia();
  // a render can differ once by chance (map imagery, slow capture): only a second difference counts
  if (motivo?.endsWith("se ve distinto") && referencia("nueva")) motivo = diferencia();
  if (!motivo) return adoptar(lote, "se ve igual");
  const hasta = registro;
  antes.forEach(([f, b]) => writeFileSync(f, b));
  corre("npm", ["ci", "--no-audit", "--no-fund"]);
  corre("node", ["tools/preparar.mjs"]);
  registro = hasta;
  return motivo;
}

let motivo = intentar(cambios);
const sueltos = motivo && cambios.length > 1;
for (const c of motivo ? cambios : []) {
  if (sueltos) motivo = intentar([c]);
  if (!motivo) continue;
  fallos[c.nombre] = {
    vieja: c.vieja, version: c.nueva, motivo, cambios: await novedades(c),
    registro: registro.replace(/\x1b\[[\d;]*m/g, "").split("\n").filter((l) => l.trim() && !l.startsWith("[hyperframes]")).slice(-40).join("\n"),
  };
}
escribirNota();
fin(Object.keys(fallos).length ? `sin adoptar: ${Object.keys(fallos).join(", ")}; lo demás está al día` : "todo al día");
