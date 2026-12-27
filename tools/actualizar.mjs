// Keeps HyperFrames and its skills current with nobody maintaining anything. `video.mjs nuevo` calls it
// with --si-toca: at most every `revisarCadaDias` days it looks for a newer release, renders the catalog
// video with the current and the new one, and adopts the new one only if the frames match. The skills
// follow by themselves: preparar downloads them from the tag of the pinned version.
// When the new one does not pass, the old one keeps working and ACTUALIZACION-PENDIENTE.md tells the
// agent what changed and how to fix our code so the new one can be adopted: the goal is never to stay back.
// node tools/actualizar.mjs [versión] [--si-toca | --probar | --aceptar]
//   --probar   install it and leave it installed even if it fails, to fix our code against it
//   --aceptar  adopt it if the catalog passes, even if frames differ (you looked and it is fine or better)
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { RAIZ, VERSIONES, leer, escribir, salir } from "./lib/comun.mjs";

const args = process.argv.slice(2), pedida = args.find((a) => !a.startsWith("--"));
const [siToca, probar, aceptar] = ["--si-toca", "--probar", "--aceptar"].map((a) => args.includes(a));
const NOTA = join(RAIZ, "ACTUALIZACION-PENDIENTE.md");
const recordar = () => existsSync(NOTA) && console.log("\n⚠ Hay una actualización pendiente: lee ACTUALIZACION-PENDIENTE.md y arréglala.\n");
const ESTADO = join(RAIZ, ".cache/revision.json");
const estado = existsSync(ESTADO) ? leer(ESTADO) : {};
const vieja = VERSIONES.hyperframes;
const fin = (msg, extra = {}) => {
  escribir(ESTADO, JSON.stringify({ ...estado, fecha: new Date().toISOString(), version: vieja, ultimo: msg, ...extra }, null, 2) + "\n");
  console.log("actualizar: " + msg);
  recordar();
  process.exit(0);
};

if (siToca && estado.fecha && Date.now() - Date.parse(estado.fecha) < (VERSIONES.revisarCadaDias ?? 1) * 864e5) recordar(), process.exit(0);

const num = (v) => v.split(".").reduce((a, n) => a * 10000 + +n, 0);
// The newest release that is at least a few days old: fresh releases get their bugs and takeovers found first.
function candidata() {
  const r = spawnSync("npm", ["view", "hyperframes", "time", "--json"], { encoding: "utf8", timeout: 30000 });
  if (r.status !== 0) return null;
  const limite = Date.now() - (VERSIONES.edadMinimaDias ?? 1) * 864e5;
  return Object.entries(JSON.parse(r.stdout)).filter(([v, f]) => /^\d+\.\d+\.\d+$/.test(v) && Date.parse(f) <= limite)
    .map(([v]) => v).sort((a, b) => num(b) - num(a)).find((v) => num(v) >= num(vieja)) ?? vieja;
}
const nueva = pedida || candidata();
if (!nueva) console.log("actualizar: sin conexión, se revisa la próxima vez"), process.exit(0);
if (!/^\d+\.\d+\.\d+$/.test(nueva)) salir("versión rara: " + nueva);
if (nueva === vieja && !aceptar && !probar) fin(`${vieja} está al día`);
if (siToca && nueva === estado.fallo) fin(`${nueva} ya se probó y no pasó; falta arreglarlo`);
// a release can be announced before it reaches npm, and that is nothing to fix on our side
if (nueva !== vieja && spawnSync("npm", ["view", `hyperframes@${nueva}`, "version"], { encoding: "utf8", timeout: 30000 }).stdout?.trim() !== nueva)
  console.log(`actualizar: ${nueva} todavía no está en npm, se revisa la próxima vez`), process.exit(0);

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
mkdirSync(tmp, { recursive: true });
function referencia(nombre) {
  if (!corre("node", ["tools/preparar.mjs"]) || !corre("node", ["tools/video.mjs", "borrador", "catalogo"])) return false;
  FORMATOS.forEach((f) => copyFileSync(join(RAIZ, `videos/catalogo/out/catalogo-${f}-borrador.mp4`), join(tmp, `${nombre}-${f}.mp4`)));
  return true;
}
const versiones = join(RAIZ, "VERSIONES.json");
function instalar(v) {
  writeFileSync(versiones, readFileSync(versiones, "utf8").replace(/"hyperframes": "[\d.]+"/, `"hyperframes": "${v}"`));
  return corre("npm", ["install", "--save-dev", "--save-exact", `hyperframes@${v}`, "--no-audit", "--no-fund"]);
}
function adoptar(como) {
  // a fresh clone may have no git identity, and an uncommitted pin would stop every later update
  const guardar = ["commit", "-m", `chore: HyperFrames ${nueva}`, "--", ...PINES];
  if (git(...guardar).status !== 0) git("-c", "user.name=video-base", "-c", "user.email=video-base@localhost", ...guardar);
  rmSync(NOTA, { force: true });
  fin(`adoptada ${nueva} (${como}), con sus skills. Novedades: https://github.com/heygen-com/hyperframes/releases`, { version: nueva, fallo: undefined });
}

// What changed, from the project's own release notes, so the agent can fix our code and use what is new.
async function novedades(desde) {
  try {
    const r = await fetch("https://api.github.com/repos/heygen-com/hyperframes/releases?per_page=60", { signal: AbortSignal.timeout(20000) });
    const entre = (await r.json()).filter((x) => { const v = x.tag_name.slice(1); return num(v) > num(desde) && num(v) <= num(nueva); });
    return entre.map((x) => `### ${x.tag_name}\n${x.html_url}\n\n${(x.body || "").slice(0, 2500)}`).join("\n\n") || "(sin notas)";
  } catch {
    return "No se pudieron bajar: https://github.com/heygen-com/hyperframes/releases";
  }
}
async function pendiente(motivo, desde) {
  writeFileSync(NOTA, `# Actualización pendiente: HyperFrames ${desde} → ${nueva}

**Falló:** ${motivo}. Ahora está instalada la ${desde}, así que se pueden hacer videos.
No la ignores: arregla nuestro código para usar la ${nueva} y sus mejoras. Volver atrás es solo temporal.

1. Lee abajo qué cambió y el final del registro.
2. \`npm run actualizar ${nueva} -- --probar\` la instala y la deja puesta.
3. Arregla \`motor/\` o \`tools/\` hasta que \`npm run video -- borrador catalogo\` pase.
4. Compara .cache/actualizar/vieja-*.mp4 con videos/catalogo/out/*.mp4 mirando cuadros (ffmpeg).
5. Si se ve igual o mejor: \`npm run actualizar ${nueva} -- --aceptar\`, y haz commit de tu arreglo.
6. Si no se puede arreglar, díselo a la persona con el motivo.

## Qué cambió

${await novedades(desde)}

## Final del registro

\`\`\`
${registro.replace(/\x1b\[[\d;]*m/g, "").split("\n").filter((l) => l.trim() && !l.startsWith("[hyperframes]")).slice(-60).join("\n")}
\`\`\`
`);
}

if (probar) {
  const ok = instalar(nueva) && referencia("nueva");
  console.log(ok ? `actualizar: ${nueva} instalada y el catálogo pasa. Compara y usa --aceptar` : `actualizar: ${nueva} instalada; el catálogo falla: arréglalo`);
  process.exit(ok ? 0 : 1);
}
if (aceptar) {
  if (!instalar(nueva) || !referencia("nueva")) salir(`el catálogo todavía no pasa con ${nueva}`);
  adoptar("aceptada a mano");
}

console.log(`actualizar: probando HyperFrames ${vieja} → ${nueva} (unos minutos)`);
if (!referencia("vieja")) fin("el catálogo ya falla con la versión actual: arregla eso antes (npm run video -- borrador catalogo)");
const originales = PINES.map((f) => [join(RAIZ, f), readFileSync(join(RAIZ, f))]);

async function fallar(motivo) {
  const hasta = registro;
  originales.forEach(([f, b]) => writeFileSync(f, b));
  corre("npm", ["ci", "--no-audit", "--no-fund"]);
  corre("node", ["tools/preparar.mjs"]);
  registro = hasta;
  await pendiente(motivo, vieja);
  fin(`${nueva} no pasó (${motivo}). Sigue ${vieja} mientras la arreglas`, { fallo: nueva });
}

if (!instalar(nueva)) await fallar("npm install falló");
// preparar and video run as new processes, so they read the new pin
if (!referencia("nueva")) await fallar("el catálogo no pasa los chequeos o no renderiza");

for (const f of FORMATOS) {
  const stats = join(tmp, f + ".ssim");
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", join(tmp, `vieja-${f}.mp4`), "-i", join(tmp, `nueva-${f}.mp4`), "-lavfi", `ssim=stats_file=${stats}`, "-f", "null", "-"]);
  if (r.status !== 0) await fallar("no pude comparar " + f);
  const cuadros = readFileSync(stats, "utf8").trim().split("\n").map((l) => +l.match(/All:([\d.]+)/)[1]);
  const peor = Math.min(...cuadros), media = cuadros.reduce((a, b) => a + b) / cuadros.length;
  const texto = `${f}: parecido medio ${media.toFixed(4)}, peor cuadro ${peor.toFixed(4)} (n.º ${cuadros.indexOf(peor) + 1})`;
  console.log(texto);
  registro += "\n" + texto;
  if (media < 0.99 || peor < 0.95) await fallar(`${f} se ve distinto`);
}
adoptar(`se veía igual que ${vieja}`);
