// Runtime shared by every scene. Each animation is a pure function of time, so any frame can be sought.
window.CAPACIDADES = {};
window.V = {
  clamp: (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  seg(t, a, b) { return this.clamp((t - a) / (b - a || 1e-6)); },
  out: (p) => 1 - Math.pow(1 - p, 3),
  inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  back(p) { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
  rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; },
  pop(el, t, from, to = 1e9, base = "") {
    const p = this.clamp((t - from) / 0.28);
    el.style.opacity = t >= from && t < to ? String(Math.min(1, p * 2.5)) : "0";
    el.style.transform = base + " scale(" + (0.6 + 0.4 * this.back(p)).toFixed(4) + ")";
  },
  el(padre, clase, texto) {
    const e = document.createElement("div");
    e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    padre.appendChild(e);
    return e;
  },
  img(url) { const i = new Image(); i.src = url; return i; },
  // Shrink the font until the element fits in one line of `ancho` px. Never cut a word off.
  ajustar(el, ancho, max) {
    let px = max;
    el.style.whiteSpace = "pre";
    el.style.width = "max-content"; // measure the text itself, not the box it sits in
    el.style.fontSize = px + "px";
    while (el.scrollWidth > ancho && px > 36) el.style.fontSize = (px -= 4) + "px";
    el.style.width = "";
    return px;
  },
  // Draw `im` covering a w×h box.
  cubrir(cx, im, w, h) {
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    cx.drawImage(im, (w - im.naturalWidth * k) / 2, (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
  },
};

window.arrancar = function (D) {
  const { W, H, zona, subs } = D.formato;
  const pintores = D.escenas.map((s) => {
    const el = document.getElementById("e-" + s.id);
    const z = V.el(el, "zona");
    Object.assign(z.style, { left: zona.x + "px", top: zona.y + "px", width: zona.w + "px", height: zona.h + "px" });
    const ctx = {
      ...s, el, z, W, H, zona, vertical: H > W,
      // scene time at which the narrator starts a word (number or the written word)
      palabra: (ref) => (s.palabras[window.indicePalabra(s.palabras, ref)] || s.palabras.at(-1) || { s: 0 }).s,
      lienzo() { const c = document.createElement("canvas"); c.width = W; c.height = H; c.className = "lienzo"; el.insertBefore(c, z); return c; },
    };
    const pintar = window.CAPACIDADES[s.tipo](ctx);
    return { s, el, pintar };
  });

  const linea = document.getElementById("subs");
  Object.assign(linea.style, { left: subs.x + "px", top: subs.y + "px", width: subs.w + "px" });
  let visto = "";
  function subtitulos(t) {
    const g = D.subtitulos.find((c) => t >= c.s - 0.05 && t < c.e);
    let on = -1;
    if (g) g.palabras.forEach((w, i) => { if (t >= w.s - 0.03) on = i; });
    const clave = g ? g.s + ":" + on : "";
    if (clave === visto) return;
    visto = clave;
    linea.textContent = "";
    if (!g) return;
    g.palabras.forEach((w, i) => { const e = document.createElement("span"); e.textContent = w.t; if (i === on) e.className = "on"; linea.append(e, " "); });
  }

  const flash = document.getElementById("flash");
  let ahora = 0;
  function pintar(t) {
    ahora = t;
    let f = 0;
    for (const [n, p] of pintores.entries()) {
      // the last scene holds its final frame; a scene about to be wiped stays underneath
      const sobra = n === pintores.length - 1 ? 1 : pintores[n + 1].s.transicion === "barrido" ? 0.35 : 0;
      const dentro = t >= p.s.inicio && t < p.s.inicio + p.s.dur + sobra;
      p.el.style.visibility = dentro ? "visible" : "hidden";
      if (!dentro) continue;
      const u = t - p.s.inicio;
      p.pintar(u);
      // entry transition: "flash", "barrido" (wipe) or "corte" (hard cut)
      if (p.s.transicion === "flash" && p.s.inicio > 0) f = 0.8 * Math.exp(-u * 16);
      p.el.style.clipPath = p.s.transicion === "barrido" ? "inset(0 0 0 " + (100 * (1 - V.out(V.seg(u, 0, 0.3)))).toFixed(2) + "%)" : "none";
    }
    flash.style.opacity = f.toFixed(3);
    subtitulos(t);
  }

  const d = {};
  Object.defineProperty(d, "t", { configurable: true, get: () => ahora, set: pintar });
  const tl = gsap.timeline({ paused: true });
  tl.fromTo(d, { t: 0 }, { t: D.total, duration: D.total, ease: "none" }, 0);
  pintar(0);
  window.__timelines = { main: tl };
  // repaint when images and fonts arrive
  window.addEventListener("load", () => pintar(ahora));
  document.fonts.ready.then(() => pintar(ahora));
  window.__repintar = () => pintar(ahora);
};
