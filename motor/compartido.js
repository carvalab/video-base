// Shared by the Node tools and the browser, so both always agree.
(function (g) {
  const letras = (w) => String(w).toLowerCase().normalize("NFD").replace(/n\u0303/g, "ñ").replace(/[^a-z0-9ñ]/g, "");
  g.norm = letras;
  // Index of the word a prop refers to: a number (negative from the end) or the written word.
  g.indicePalabra = function (palabras, ref) {
    if (typeof ref === "number") return ref < 0 ? palabras.length + ref : ref;
    const r = letras(ref), igual = palabras.findIndex((w) => letras(w.t) === r);
    return igual >= 0 ? igual : palabras.findIndex((w) => letras(w.t).startsWith(r));
  };
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  g.camaraMapa = function (m, p) {
    const s = -(Math.cos(Math.PI * seg(p, 0, 0.35)) - 1) / 2, z = inOut(seg(p, 0.175, 0.9));
    const [a, b] = [m.desde, m.destino], [z0, z1] = m.zoom;
    return { lon: a[0] + (b[0] - a[0]) * s, lat: a[1] + (b[1] - a[1]) * s, zoom: z0 + (z1 - z0) * z };
  };
})(typeof window === "undefined" ? globalThis : window);
