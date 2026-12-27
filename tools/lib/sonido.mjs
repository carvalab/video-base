// Voice on top, music ducked under it, effects on cuts and hits, -14 LUFS.
import { existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { RAIZ, ffmpeg, salir } from "./comun.mjs";
import { ruta, indice } from "./guion.mjs";

const SFX = join(RAIZ, "assets/sfx"); // CC0, see assets/FUENTES.json
const ANTES = 0.07; // a sound reads as in sync when it lands a couple of frames before the picture

// Where the sound really is inside its file: whooshes and risers are placed by their loudest point,
// everything else by where it starts. Also the file's peak, to even out their levels.
function medir(f, porPico) {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], { maxBuffer: 32e6 });
  const x = Array.from({ length: b.length >> 1 }, (_, i) => Math.abs(b.readInt16LE(i * 2)));
  const pico = x.reduce((a, v) => Math.max(a, v), 1);
  if (!porPico) return { golpe: x.findIndex((v) => v > pico * 0.1) / 8000, pico: pico / 32768 };
  let mejor = 0, donde = 0;
  for (let i = 0; i < x.length; i += 80) { const e = x.slice(i, i + 80).reduce((a, v) => a + v * v, 0); if (e > mejor) (mejor = e), (donde = i); }
  return { golpe: donde / 8000, pico: pico / 32768 };
}

// Effects each kind of scene brings with it: [name, word reference or seconds, volume, max length].
const PROPIOS = {
  gancho: (s) => [["impact-soft-2", s.props.romperEn ?? -1, 0.9], ["glitch-soft-1", s.props.romperEn ?? -1, 0.45]],
  letras: (s) => s.props.palabras.map((p) => ["pop-1", p.en, 0.5]),
  foto: (s) => [["notification-2", s.props.recorteEn ?? 0, 0.4], ["impact-soft-1", s.props.detrasEn, 0.5]],
  mapa: (s) => [["impact-soft-1", s.props.tituloEn ?? -1, 0.7]],
  dato: (s) => [["success-chime", s.props.en ?? 0, 0.4]],
  codigo: (s) => [["keyboard-typing-fast-4s", s.props.cambioEn, 0.45, 1.2], ["appear", s.props.listoEn ?? -1, 0.5]],
  telefono: () => [["whoosh-long-2s", "0.3s", 0.4]],
  cierre: () => [["success-bell", -1, 0.35]],
};

export function mezcla(dir, guion, escenas, total, salida) {
  const entradas = [], cadenas = [], voces = [], efectos = [];
  const agregar = (f) => (entradas.push("-i", f), entradas.length / 2 - 1);
  const estereo = "aformat=sample_rates=48000:channel_layouts=stereo";
  for (const s of escenas) {
    if (!s.mp3) continue;
    const i = agregar(s.mp3);
    cadenas.push(`[${i}:a]${estereo},highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=4,adelay=${Math.round((s.inicio + s.entra) * 1000)}:all=1[v${i}]`);
    voces.push(`[v${i}]`);
  }
  if (guion.sonidos !== false) {
    for (const s of escenas) {
      // a whoosh only where the picture really moves; on every cut it gets tiresome
      const lista = [...(s.inicio > 0 && s.transicion !== "corte" ? [["whoosh-short", "0s", 0.35]] : []), ...(PROPIOS[s.tipo]?.(s) || []), ...s.sonidos.map((x) => [x.sfx, x.en ?? "0s", x.vol ?? 0.5])];
      for (const [nombre, en, vol, largo] of lista) {
        const f = join(SFX, nombre + ".wav");
        if (!existsSync(f)) salir(`no hay efecto "${nombre}" en assets/sfx`);
        const seg = typeof en === "string" && /^-?[\d.]+s$/.test(en) ? parseFloat(en) : s.palabras[indice(s.palabras, en)]?.s ?? 0;
        const i = agregar(f);
        const { golpe, pico } = medir(f, /whoosh|riser|sweep|swell/.test(nombre));
        const ms = Math.round((s.inicio + seg - ANTES - golpe) * 1000);
        const corte = [ms < 0 && `atrim=start=${-ms / 1000},asetpts=PTS-STARTPTS`, largo && `atrim=duration=${largo},afade=t=out:st=${largo - 0.15}:d=0.15`].filter(Boolean);
        cadenas.push(`[${i}:a]${[estereo, ...corte, `volume=${Math.min(4, (vol * 0.45) / pico).toFixed(3)}`, `adelay=${Math.max(0, ms)}:all=1`].join(",")}[f${i}]`);
        efectos.push(`[f${i}]`);
      }
    }
  }
  const bus = (lista, nombre) => {
    if (lista.length) cadenas.push(`${lista.join("")}amix=inputs=${lista.length}:normalize=0,apad=whole_dur=${total}[${nombre}]`);
    else cadenas.push(`anullsrc=r=48000:cl=stereo,atrim=duration=${total}[${nombre}]`);
  };
  bus(voces, "voz");
  bus(efectos, "efx");
  const finales = ["[efx]"];
  if (guion.musica) {
    const m = agregar(ruta(dir, guion.musica.archivo));
    cadenas.push("[voz]asplit=2[voz1][llave]");
    cadenas.push(`[${m}:a]atrim=start=${guion.musica.desde || 0}:duration=${total},asetpts=PTS-STARTPTS,${estereo},volume=${guion.musica.volumen ?? 0.34},afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, total - 2.2)}:d=2.2,apad=whole_dur=${total}[mus]`);
    cadenas.push("[mus][llave]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=350[baja]");
    finales.unshift("[voz1]", "[baja]");
  } else finales.unshift("[voz]");
  cadenas.push(`${finales.join("")}amix=inputs=${finales.length}:normalize=0,atrim=duration=${total}[pre]`);
  const pre = salida + ".pre.wav";
  ffmpeg(...entradas, "-filter_complex", cadenas.join(";"), "-map", "[pre]", pre);
  // two-pass loudness to -14 LUFS
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", pre, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const j = JSON.parse(r.slice(r.lastIndexOf("{"), r.lastIndexOf("}") + 1));
  if (!Number.isFinite(+j.input_i)) return copyFileSync(pre, salida); // silent draft
  ffmpeg("-i", pre, "-af", `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`, "-ar", "48000", salida);
}
