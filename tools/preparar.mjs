// Everything that is not in the repo: browser, HyperFrames skills (with their Pixabay sounds),
// music, and the demo clips. Safe to run again.
import { existsSync, mkdirSync, rmSync, cpSync, readFileSync, writeFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { RAIZ, HF, VERSIONES, leer, correr, ffmpeg, salir } from "./lib/comun.mjs";

// The free core set of `hyperframes skills update`, but inside the project (that command installs for the whole
// user). Left out on purpose: reverse-any-video and style-sampling, which need a paid HyperFrames Pro plan.
const SKILLS = ["hyperframes", "hyperframes-cli", "hyperframes-registry", "media-use"];
const tag = "v" + VERSIONES.hyperframes, destino = join(RAIZ, ".agents/skills"), marca = join(destino, ".version");

correr(HF, ["browser", "ensure"]);

if (!existsSync(marca) || readFileSync(marca, "utf8") !== tag) {
  const tmp = join(RAIZ, ".cache/hyperframes-src");
  rmSync(tmp, { recursive: true, force: true });
  const env = { ...process.env, GIT_LFS_SKIP_SMUDGE: "1" };
  correr("git", ["clone", "-q", "-c", "advice.detachedHead=false", "--depth", "1", "--branch", tag, "--filter=blob:none", "--sparse", "https://github.com/heygen-com/hyperframes", tmp], { env });
  correr("git", ["-C", tmp, "sparse-checkout", "set", "skills"], { env });
  for (const s of SKILLS) {
    rmSync(join(destino, s), { recursive: true, force: true });
    cpSync(join(tmp, "skills", s), join(destino, s), { recursive: true });
  }
  writeFileSync(marca, tag);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`skills de HyperFrames ${tag} en .agents/skills`);
}

// opencode and pi read .agents/skills; Claude Code only reads .claude/skills
mkdirSync(join(RAIZ, ".claude/skills"), { recursive: true });
for (const s of SKILLS) {
  const enlace = join(RAIZ, ".claude/skills", s);
  if (!existsSync(enlace)) rmSync(enlace, { force: true }), symlinkSync(join("../../.agents/skills", s), enlace);
}

for (const f of leer(join(RAIZ, "assets/FUENTES.json")).filter((f) => f.url)) {
  const destino = join(RAIZ, f.archivo);
  const hash = (b) => createHash("sha256").update(b).digest("hex");
  if (existsSync(destino) && hash(readFileSync(destino)) === f.sha256) continue;
  const r = await fetch(f.url);
  if (!r.ok) salir(`${f.url}: HTTP ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer());
  if (hash(b) !== f.sha256) salir(`${f.archivo}: el archivo descargado cambió (sha256 distinto)`);
  mkdirSync(join(destino, ".."), { recursive: true });
  writeFileSync(destino, b);
  console.log("descargado " + f.archivo);
}

// Demo clips for the catalog video: made here from our photos and ffmpeg's own generators.
const demo = join(RAIZ, "assets/demo");
mkdirSync(demo, { recursive: true });
const clip = (nombre, args) => existsSync(join(demo, nombre)) || ffmpeg(...args, "-t", "6", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", join(demo, nombre));
const paneo = (foto) => ["-loop", "1", "-i", join(RAIZ, "assets/img", foto), "-vf", "scale=2160:-2,zoompan=z='1+on/900':d=1:x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':s=720x1280:fps=30"];
clip("illimani.mp4", paneo("illimani.jpg"));
clip("llama.mp4", paneo("llama.jpg"));
clip("llama-ancha.mp4", ["-loop", "1", "-i", join(RAIZ, "assets/img/llama-ancha.jpg"), "-vf", "scale=2560:-2,zoompan=z='1+on/900':d=1:x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':s=1280x720:fps=30"]);
clip("mandelbrot.mp4", ["-f", "lavfi", "-i", "mandelbrot=s=480x640:r=30"]);
clip("automata.mp4", ["-f", "lavfi", "-i", "cellauto=s=480x640:r=30:rule=110"]);
clip("vida.mp4", ["-f", "lavfi", "-i", "life=s=120x160:r=30:mold=12:life_color=#3ddc97:death_color=#104030:seed=7,scale=480:640:flags=neighbor"]);
clip("degradado.mp4", ["-f", "lavfi", "-i", "gradients=s=480x640:r=30:n=4:c0=#ff4d2e:c1=#ffd23f:c2=#3ddc97:c3=#5ab0ff:speed=0.08:type=radial"]);
console.log("listo");
