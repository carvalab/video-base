// "It's all code": one value is retyped and the preview changes.
CAPACIDADES.codigo = (c) => {
  const p = c.props;
  const caja = V.el(c.z, ""); caja.style.cssText = `display:flex;flex-direction:${c.vertical ? "column" : "row"};gap:40px;align-items:center`;
  const carta = V.el(caja, ""); carta.style.cssText = "width:460px;height:300px;border-radius:28px;display:flex;align-items:center;justify-content:center;color:#0b0b10";
  V.ajustar(V.el(carta, "", p.titulo), 420, 130);
  const panel = V.el(caja, ""); panel.style.cssText = "width:700px;background:#161821;border-radius:22px;padding:24px;box-sizing:border-box;font:400 38px/1.7 JetBrains Mono;text-align:left;white-space:pre";
  const [tCambio, tListo] = [c.palabra(p.cambioEn), c.palabra(p.listoEn ?? -1)];
  return (t) => {
    const borrar = Math.floor(V.seg(t, tCambio, tCambio + 0.45) * 6), escribir = Math.floor(V.seg(t, tCambio + 0.5, Math.max(tListo, tCambio + 1.1)) * 6);
    const hex = borrar < 6 ? p.antes.slice(0, 7 - borrar) : "#" + p.despues.slice(1, 1 + escribir);
    panel.textContent = `{\n  "titulo": "${p.titulo}",\n  "color": "${hex}"\n}`;
    carta.style.background = escribir >= 6 ? p.despues : p.antes;
    const flip = V.seg(t, Math.max(tListo, tCambio + 1.1), Math.max(tListo, tCambio + 1.1) + 0.3);
    carta.style.transform = "scale(" + (1 - 0.12 * Math.sin(Math.PI * flip)).toFixed(4) + ")";
  };
};
