// A number that counts up to its real value, with optional bars to compare.
CAPACIDADES.dato = (c) => {
  const p = c.props;
  const fmt = (v) => v.toLocaleString("de-DE", { maximumFractionDigits: p.decimales || 0 });
  const num = V.el(c.z, "grande", fmt(p.valor)); num.style.color = "#ffd23f";
  V.ajustar(num, c.zona.w * 0.92, c.vertical ? 230 : 170);
  V.el(c.z, "medio", p.etiqueta).style.fontSize = "64px";
  const max = Math.max(...(p.barras || []).map((b) => b.v));
  const barras = (p.barras || []).map((b) => {
    const f = V.el(c.z, ""); f.style.cssText = "display:flex;align-items:center;gap:14px;width:96%;font-size:38px";
    V.el(f, "", b.n).style.cssText = "width:32%;text-align:right";
    const pista = V.el(f, ""); pista.style.cssText = "flex:1;height:44px;background:rgba(255,255,255,.12)";
    const barra = V.el(pista, ""); barra.style.cssText = "height:100%;background:#3ddc97;width:0";
    V.el(f, "", fmt(b.v)).style.cssText = "width:28%;text-align:left";
    return { barra, frac: b.v / max };
  });
  if (p.fuente) V.el(c.z, "nota", "Fuente: " + p.fuente);
  const t0 = c.palabra(p.en ?? 0);
  return (t) => {
    // always moving until the real value: a frozen counter reads as a broken video
    const k = V.out(V.seg(t, t0, Math.max(t0 + 1, c.dur * 0.7)));
    num.textContent = fmt(p.decimales ? p.valor * k : Math.round(p.valor * k));
    barras.forEach((b, i) => (b.barra.style.width = (100 * b.frac * V.out(V.seg(t, t0 + i * 0.2, t0 + 1.2 + i * 0.2))).toFixed(2) + "%"));
  };
};
