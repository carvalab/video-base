// End card: one question, one action, readable credits that cover nothing.
CAPACIDADES.cierre = (c) => {
  const p = c.props, fondo = p.fondo && V.img(p.fondo);
  const cv = c.lienzo(), cx = cv.getContext("2d");
  const preg = V.el(c.z, "medio");
  p.texto.split("|").forEach((s) => V.ajustar(V.el(preg, "", s), c.zona.w * 0.92, c.vertical ? 130 : 120));
  const cta = V.el(c.z, "chip", p.accion);
  const creditos = V.el(c.z, "nota", (p.creditos || []).join("\n"));
  creditos.style.cssText = "white-space:pre-line;margin-top:30px;max-width:100%";
  return (t) => {
    // without a picture, a soft light drifts across so the card never looks frozen
    const x = c.W * (0.25 + 0.5 * V.seg(t, 0, c.dur)), luz = cx.createRadialGradient(x, c.H * 0.35, 0, x, c.H * 0.35, Math.max(c.W, c.H) * 0.7);
    luz.addColorStop(0, "#1e2140"); luz.addColorStop(1, "#0d0e18");
    cx.fillStyle = luz; cx.fillRect(0, 0, c.W, c.H);
    if (fondo && fondo.complete && fondo.naturalWidth) {
      cx.save(); const k = 1.02 + 0.06 * V.seg(t, 0, c.dur); cx.translate(c.W / 2, c.H / 2); cx.scale(k, k); cx.translate(-c.W / 2, -c.H / 2);
      V.cubrir(cx, fondo, c.W, c.H); cx.restore(); cx.fillStyle = "rgba(6,7,16,.62)"; cx.fillRect(0, 0, c.W, c.H);
    }
    V.pop(preg, t, 0); // on screen from the first frame: no empty moment after the cut
    V.pop(cta, t, c.palabra(-1) + 0.4);
    creditos.style.opacity = String(V.seg(t, 0.1, 0.4)); // on from the start: long lines need the time
  };
};
