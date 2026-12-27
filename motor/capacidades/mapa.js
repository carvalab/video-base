// Flight over real satellite imagery. tools/mapa.mjs bakes the camera move to a video first;
// the HUD uses the same camera formula, so the numbers are true for every frame.
CAPACIDADES.mapa = (c) => {
  const p = c.props;
  const video = c.el.querySelector("video");
  const hud = V.el(c.z, "nota");
  hud.style.cssText = "font-family:JetBrains Mono;position:absolute;left:0;top:0;text-align:left;white-space:pre;background:rgba(5,8,18,.65);padding:16px 24px;border-left:6px solid #ffd23f";
  const titulo = V.el(c.z, "grande", p.titulo), sub = V.el(c.z, "chip", p.subtitulo || "");
  V.ajustar(titulo, c.zona.w * 0.9, 240);
  if (!p.subtitulo) sub.style.display = "none";
  const credito = V.el(c.el, "nota", p.credito);
  credito.style.cssText = "position:absolute;left:0;width:100%;text-align:center;bottom:36px";
  credito.dataset.fuera = "1"; credito.setAttribute("data-layout-allow-safe-zone", "");
  const coord = (v, pos, neg) => Math.abs(v).toFixed(4).replace(".", ",") + "° " + (v >= 0 ? pos : neg);
  return (t) => {
    const cam = window.camaraMapa(p, V.clamp(t / (c.dur - 0.5)));
    hud.textContent = "LAT  " + coord(cam.lat, "N", "S") + "\nLON  " + coord(cam.lon, "E", "O") + "\nZOOM " + cam.zoom.toFixed(1).replace(".", ",");
    const tTitulo = c.palabra(p.tituloEn ?? -1);
    V.pop(titulo, t, tTitulo);
    if (p.subtitulo) V.pop(sub, t, tTitulo + 0.35);
    video.style.transform = "scale(" + (1 + 0.1 * V.seg(t, c.dur - 2, c.dur)).toFixed(4) + ")";
  };
};
