// Real footage or a screen recording, whole frame, with a short label.
CAPACIDADES.clip = (c) => {
  const v = c.el.querySelector("video");
  v.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;object-fit:${c.props.ajuste || "cover"}`;
  const chip = V.el(c.z, "chip", c.props.etiqueta);
  c.z.style.justifyContent = "flex-start";
  return (t) => V.pop(chip, t, c.palabra(c.props.en ?? 0));
};
