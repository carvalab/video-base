import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const VERSIONES = JSON.parse(readFileSync(join(RAIZ, "VERSIONES.json"), "utf8"));
export const HF = join(RAIZ, "node_modules/.bin/hyperframes");
export const sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
export const leer = (f) => JSON.parse(readFileSync(f, "utf8"));
// shared assets are listed in assets/FUENTES.json, a video's own in videos/<name>/FUENTES.json
export const fuentes = (dir) => [join(RAIZ, "assets"), dir].map((d) => join(d, "FUENTES.json")).filter(existsSync).flatMap(leer);
export const escribir = (f, s) => (mkdirSync(dirname(f), { recursive: true }), writeFileSync(f, s));

export const hayNvidia = () => spawnSync("nvidia-smi", ["-L"]).status === 0 && !process.env.SIN_GPU;

// Telemetry off, and the discrete GPU for the browser when there is one.
export function entorno() {
  const e = { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", DO_NOT_TRACK: "1" };
  if (!hayNvidia()) return e;
  const icd = "/usr/share/vulkan/icd.d/nvidia_icd.json", egl = "/usr/share/glvnd/egl_vendor.d/10_nvidia.json";
  Object.assign(e, { __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia", __VK_LAYER_NV_optimus: "NVIDIA_only" });
  if (existsSync(icd)) e.VK_DRIVER_FILES = icd;
  if (existsSync(egl)) e.__EGL_VENDOR_LIBRARY_FILENAMES = egl;
  return e;
}

export function correr(cmd, args, opciones = {}) {
  return execFileSync(cmd, args, { stdio: ["pipe", "inherit", "inherit"], env: entorno(), ...opciones });
}
export const ffmpeg = (...args) => correr("ffmpeg", ["-v", "error", "-y", ...args]);
export const duracion = (f) => +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString();
export const uv = (paquetes, args, opciones) =>
  correr("uv", ["run", "-q", "--python", VERSIONES.python_runtime, ...paquetes.flatMap((p) => ["--with", `${p}==${VERSIONES.python[p]}`]), "python3", ...args], opciones);
export const salir = (msg) => { console.error("✗ " + msg); process.exit(1); };
