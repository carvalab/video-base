// A wall of real clips. Every tile is a different source (the checks refuse duplicates).
CAPACIDADES.muro = (c) => {
  const videos = [...c.el.querySelectorAll("video")], n = videos.length;
  const cols = c.vertical ? 3 : 4, filas = Math.ceil(n / cols), w = c.W / cols, h = c.H / filas;
  videos.forEach((v, i) => (v.style.cssText = `position:absolute;object-fit:cover;left:${(i % cols) * w + 4}px;top:${Math.floor(i / cols) * h + 4}px;width:${w - 8}px;height:${h - 8}px`));
  const chip = V.el(c.z, "chip", c.props.titulo);
  return (t) => {
    videos.forEach((v, i) => {
      v.style.opacity = String(V.seg(t, i * 0.06, i * 0.06 + 0.25));
      v.style.transform = "scale(" + (1 + 0.05 * V.seg(t, 0, c.dur)).toFixed(4) + ")";
    });
    V.pop(chip, t, c.palabra(c.props.en ?? 0));
  };
};
