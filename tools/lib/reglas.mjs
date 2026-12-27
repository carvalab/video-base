// Every past correction that can be checked before rendering. See docs/CORRECCIONES.md.
import { join } from "node:path";
import { indice, ruta } from "./guion.mjs";
import { RAIZ, leer } from "./comun.mjs";

// phrases that say nothing and sound machine-written
const RELLENO = ["en el mundo actual", "en la era", "sin lugar a dudas", "sumérgete", "revoluciona", "al siguiente nivel", "desbloquea", "potencia tu", "no es solo", "en este video", "¿alguna vez te has preguntado"];

export function reglas(dir, guion, escenas, total) {
  const errores = [], avisos = [];
  const ids = new Set();
  const refs = { gancho: ["romperEn"], foto: ["recorteEn", "detrasEn", "pielesEn"], mapa: ["tituloEn"], dato: ["en"], codigo: ["cambioEn", "listoEn"], telefono: ["en"], muro: ["en"], clip: ["en"], variantes: ["en"] };
  for (const s of escenas) {
    const mal = (m) => errores.push(`${s.id}: ${m}`);
    if (ids.has(s.id) || !/^[a-z0-9-]+$/.test(s.id)) mal("id repetido o con caracteres raros (usa a-z, 0-9, -)");
    ids.add(s.id);
    const usados = [...(refs[s.tipo] || []).map((k) => s.props[k]), ...(s.tipo === "letras" ? s.props.palabras.map((p) => p.en) : [])];
    for (const r of usados) if (r !== undefined && !(s.palabras[indice(s.palabras, r)])) mal(`la palabra "${r}" no está en la voz`);
    if (s.tipo === "muro" && new Set(s.original.videos).size !== s.original.videos.length) mal("fuentes repetidas en el muro");
    if (s.tipo === "dato" && !s.props.fuente) mal("un número sin \"fuente\"");
    const relleno = RELLENO.find((r) => `${s.voz} ${JSON.stringify(s.original)}`.toLowerCase().includes(r));
    if (relleno) avisos.push(`${s.id}: frase de relleno «${relleno}»; di lo concreto`);
    if (s.dur > 12) avisos.push(`${s.id}: ${s.dur.toFixed(1)} s en una sola escena (máx. recomendado 12)`);
  }
  const flashes = escenas.filter((s) => s.transicion === "flash");
  if (flashes.length > 2 || flashes.some((s, i) => i && s.inicio - flashes[i - 1].inicio < 8)) avisos.push("demasiados destellos: máx. 2 y separados 8 s");
  const p = escenas[0];
  const rompe = p.tipo === "gancho" ? p.palabras[indice(p.palabras, p.props.romperEn ?? -1)]?.s : p.dur;
  if (!(rompe <= 3)) errores.push(`gancho: el primer cambio grande llega a los ${rompe?.toFixed(1)} s (máx. 3)`);
  const n = escenas.reduce((a, s) => a + s.palabras.length, 0);
  const ppm = (n / total) * 60;
  if (ppm > 185) errores.push(`voz a ${ppm.toFixed(0)} palabras/min (máx. 185)`);
  if (ppm < 90) avisos.push(`voz a ${ppm.toFixed(0)} palabras/min: ritmo lento`);
  if (guion.musica) ruta(dir, guion.musica.archivo);
  // nothing from the shared assets without a recorded source and licence
  const anotados = new Set(leer(join(RAIZ, "assets/FUENTES.json")).map((f) => f.archivo));
  const usados = JSON.stringify([guion.musica, escenas.map((s) => s.original)]).match(/assets\/(?!demo\/)[^"]+\.\w+/g) || [];
  for (const u of new Set(usados)) if (!anotados.has(u) && !u.startsWith("assets/propios/")) errores.push(`${u}: falta en assets/FUENTES.json (autor, licencia, página)`);
  return { errores, avisos };
}
