// One template, many videos: a card per data row.
CAPACIDADES.variantes = (c) => {
  const p = c.props, n = p.items.length, cols = Math.min(n, c.vertical ? 3 : Math.ceil(n / 2));
  if (p.titulo) V.el(c.z, "medio", p.titulo).style.fontSize = "80px";
  const grilla = V.el(c.z, ""); grilla.style.cssText = `display:grid;grid-template-columns:repeat(${cols},1fr);gap:18px;width:100%`;
  const colores = ["#ff4d2e", "#ffd23f", "#3ddc97", "#5ab0ff"];
  const cartas = p.items.map((it, i) => {
    const carta = V.el(grilla, ""); carta.style.cssText = `background:${it.color || colores[i % 4]};color:#0b0b10;border-radius:18px;padding:18px 8px;min-height:${c.vertical ? 140 : 180}px;display:flex;flex-direction:column;justify-content:center`;
    const titulo = V.el(carta, "", it.titulo);
    const dato = V.el(carta, "", it.dato); dato.style.cssText = "font-family:Inter;font-weight:900;font-size:34px";
    return { carta, titulo };
  });
  cartas.forEach(({ carta, titulo }) => V.ajustar(titulo, carta.clientWidth - 20, 56));
  return (t) => cartas.forEach(({ carta }, i) => V.pop(carta, t, (p.en != null ? c.palabra(p.en) : 0.1) + i * 0.12));
};
