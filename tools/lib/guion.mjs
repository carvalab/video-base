// guion.json → scenes with word times and captions.
import { existsSync, copyFileSync } from "node:fs";
import { join, resolve, isAbsolute } from "node:path";
import { execFileSync } from "node:child_process";
import { RAIZ, HF, VERSIONES, entorno, sha, leer, escribir, uv, ffmpeg, duracion, salir } from "./comun.mjs";
import "../../motor/compartido.js";
const { norm } = globalThis;

export function carpeta(nombre) {
  const dir = join(RAIZ, "videos", nombre || "");
  if (!nombre || !existsSync(join(dir, "guion.json"))) salir(`no existe videos/${nombre}/guion.json (usa: nuevo <nombre>)`);
  return dir;
}

// A path written in guion.json: inside the video folder first, then the repo root.
export function ruta(dir, p) {
  if (isAbsolute(p) || p.includes("..")) salir(`ruta no permitida en guion.json: ${p}`);
  for (const base of [dir, RAIZ]) if (existsSync(join(base, p))) return resolve(base, p);
  salir(`falta el archivo ${p} (¿corriste npm run preparar?)`);
}

// "{dos mil veinticuatro|2024}" is spoken on the left and shown on the right.
export function partes(texto) {
  const tokens = [];
  for (const m of texto.matchAll(/(\S*?)\{([^|}]+)\|([^}]+)\}(\S*)|(\S+)/g)) {
    if (m[5]) tokens.push({ dicho: m[5], visto: m[5] });
    else tokens.push({ dicho: m[1] + m[2] + m[4], visto: m[1] + m[3] + m[4] });
  }
  return tokens;
}

// Give every written token the time of the spoken words that carry its letters.
function alinear(tokens, palabras) {
  const letras = [];
  for (const w of palabras) for (const _ of norm(w.t)) letras.push(w);
  let i = 0, ultimo = 0;
  return tokens.map((tk) => {
    const n = norm(tk.dicho).length;
    const a = letras[Math.min(i, letras.length - 1)], b = letras[Math.min(i + Math.max(n, 1) - 1, letras.length - 1)];
    i += n;
    const s = n ? a.s : ultimo;
    ultimo = n ? b.e : ultimo;
    return { t: tk.visto, s, e: ultimo };
  });
}

export function voces(dir, guion) {
  const cache = join(dir, ".cache/voz");
  const proveedor = process.env.VOZ || guion.voz?.proveedor || "edge";
  const trabajos = [], escenas = [];
  for (const e of guion.escenas) {
    const tokens = partes(e.voz || "");
    const dicho = tokens.map((t) => t.dicho).join(" ");
    let origen = null;
    if (proveedor === "archivos" && tokens.length) origen = ["mp3", "wav", "m4a", "ogg"].map((x) => join(dir, "voz", `${e.id}.${x}`)).find(existsSync) || salir(`falta voz/${e.id}.mp3`);
    const clave = sha(JSON.stringify([proveedor, proveedor === "silencio" && 2, VERSIONES.python["edge-tts"], guion.voz?.voz, guion.voz?.ritmo, dicho, origen && sha(String(duracion(origen)))]));
    const mp3 = join(cache, `${e.id}-${clave}.mp3`), json = mp3.replace(/mp3$/, "json");
    escenas.push({ e, tokens, mp3: tokens.length ? mp3 : null, json, silencio: proveedor === "silencio" });
    if (!tokens.length || existsSync(json)) continue;
    escribir(join(cache, ".gitignore"), "*\n");
    if (proveedor === "silencio") {
      // no network, no voice: estimated word times, for CI and for trying layouts
      // paced like the real voice: longer words take longer and punctuation pauses
      let s = 0;
      const palabras = tokens.map((t) => {
        const w = { t: t.dicho, s: +s.toFixed(3), e: +(s + 0.12 + 0.065 * t.dicho.length).toFixed(3) };
        s = w.e + (/[.?!]$/.test(t.dicho) ? 0.6 : /[,;:]$/.test(t.dicho) ? 0.3 : 0.02);
        return w;
      });
      ffmpeg("-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", String(palabras.at(-1).e + 0.1), mp3);
      escribir(json, JSON.stringify(palabras));
    } else {
      const t = { id: e.id, proveedor, texto: dicho, voz: guion.voz?.voz || "es-BO-SofiaNeural", ritmo: guion.voz?.ritmo || "+0%", mp3, json, idioma: guion.idioma || "es", origen };
      if (origen) (t.wav = mp3 + ".wav"), ffmpeg("-i", origen, "-ac", "1", "-ar", "16000", t.wav);
      trabajos.push(t);
    }
  }
  if (trabajos.length) uv(proveedor === "edge" ? ["edge-tts"] : ["faster-whisper"], [join(RAIZ, "tools/voz.py")], { input: JSON.stringify(trabajos) });
  return escenas;
}

// Beat times of the music as measured (not assumed from a bpm), counted from where the video starts it.
function compases(dir, musica) {
  const origen = ruta(dir, musica.archivo), f = join(dir, ".cache", `golpes-${sha(origen + duracion(origen))}.json`);
  if (!existsSync(f)) {
    const r = JSON.parse(execFileSync(HF, ["beats", origen, "--json"], { env: entorno(), maxBuffer: 32e6 }).toString());
    escribir(f, JSON.stringify(r.beatTimes));
  }
  return leer(f).map((g) => g - (musica.desde || 0)).filter((g) => g > 0);
}

export function tiempos(dir, guion) {
  let inicio = 0;
  const golpes = guion.musica && guion.musica.cortarAlRitmo !== false ? compases(dir, guion.musica) : [];
  const escenas = voces(dir, guion).map(({ e, tokens, mp3, json }, n) => {
    const entra = n ? 0.2 : 0.3;
    const palabras = tokens.length ? alinear(tokens, leer(json)).map((w) => ({ t: w.t, s: +(w.s + entra).toFixed(3), e: +(w.e + entra).toFixed(3) })) : [];
    let fin = inicio + Math.max(e.minimo ?? 2, (palabras.at(-1)?.e ?? 0) + (e.cola ?? 0.45));
    fin = golpes.find((g) => g >= fin - 0.03) ?? fin; // cut on the beat: the scene only ever gets longer
    const s = { voz: tokens.map((t) => t.visto).join(" "), id: e.id, tipo: e.tipo, props: e.props || {}, transicion: e.transicion || "corte", subtitulos: e.subtitulos !== false, sonidos: e.sonidos || [], inicio: +inicio.toFixed(3), dur: +(fin - inicio).toFixed(3), entra, palabras, mp3 };
    inicio = fin;
    return s;
  });
  return { escenas, total: +inicio.toFixed(3) };
}

export function subtitulos(escenas, maxLetras) {
  const grupos = [];
  for (const sc of escenas) {
    if (!sc.subtitulos) continue;
    let frase = [];
    sc.palabras.forEach((w, i) => {
      frase.push({ t: w.t, s: +(sc.inicio + w.s).toFixed(3), e: +(sc.inicio + w.e).toFixed(3) });
      const sig = sc.palabras[i + 1];
      if (sig && !/[.:?!;,]$/.test(w.t)) return;
      // split the phrase into even groups, so no word is left alone at the end
      let partes;
      for (let k = Math.ceil(frase.length / 4); k <= frase.length; k++) {
        partes = Array.from({ length: k }, (_, n) => frase.slice(Math.round((n * frase.length) / k), Math.round(((n + 1) * frase.length) / k)));
        if (partes.every((g) => g.length === 1 || g.map((x) => x.t).join(" ").length <= maxLetras)) break;
      }
      partes.forEach((g, n) => {
        const fin = partes[n + 1]?.[0].s ?? (sig ? sc.inicio + sig.s : sc.inicio + sc.dur);
        grupos.push({ s: g[0].s, e: +Math.min(fin, g.at(-1).e + 0.4).toFixed(3), palabras: g });
      });
      frase = [];
    });
  }
  return grupos;
}

export const indice = (palabras, ref) => globalThis.indicePalabra(palabras, ref);
