// Kinetic words: one huge word at a time, each entering with its own movement on a narrated word.
CAPACIDADES.letras = (c) => {
  const colores = ["#ffd23f", "#3ddc97", "#f4efe2", "#ff4d2e"], r = V.rnd(5);
  const pila = V.el(c.z, ""); pila.style.cssText = "display:grid;place-items:center;width:100%";
  const filas = c.props.palabras.map((w, i) => {
    const fila = V.el(pila, "medio");
    fila.style.cssText = "grid-area:1/1;line-height:1.1;color:" + colores[i % 4] + ";white-space:pre";
    fila.letras = [...w.t].map((l) => { const s = document.createElement("span"); s.style.display = "inline-block"; s.style.whiteSpace = "pre"; s.textContent = l; fila.appendChild(s); return s; });
    fila.caos = fila.letras.map(() => [(r() - 0.5) * 900, (r() - 0.5) * 900, (r() - 0.5) * 500]);
    V.ajustar(fila, c.zona.w * 0.92, c.vertical ? 320 : 380);
    return { fila, ...w };
  });
  // the first word is there from the start: a scene must never open on an empty screen
  const entrada = (n) => (n ? c.palabra(filas[n].en) : Math.min(c.palabra(filas[n].en), 0.15));
  return (t) => filas.forEach(({ fila, efecto }, n) => {
    const t0 = entrada(n), u = Math.max(0, t - t0);
    fila.style.opacity = t >= t0 - 0.15 && (n === filas.length - 1 || t < entrada(n + 1) - 0.15) ? "1" : "0";
    fila.style.transform = "";
    fila.letras.forEach((s, i) => {
      let m = "";
      const p = V.seg(t, t0 - 0.15 + i * 0.03, t0 + 0.25 + i * 0.03);
      if (efecto === "arma") { const q = 1 - V.back(p); m = `translate(${fila.caos[i][0] * q}px,${fila.caos[i][1] * q}px) rotate(${fila.caos[i][2] * q}deg)`; }
      else if (efecto === "salta") m = `translateY(${-Math.abs(Math.sin(Math.max(0, u - i * 0.06) * 7)) * 90 * Math.exp(-u * 1.6)}px)`;
      else if (efecto === "gira") m = `rotateY(${V.out(V.seg(t, t0 + i * 0.06, t0 + 0.9 + i * 0.06)) * 720}deg)`;
      else m = `translateY(${(1 - V.out(p)) * 80}px)`;
      s.style.transform = m;
    });
    if (efecto === "estira") fila.style.transform = `scaleY(${1 + 0.45 * Math.sin(Math.min(u, 1.4) * 6.5) * Math.exp(-u * 1.5)})`;
  });
};
