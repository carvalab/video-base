// Any item of the HyperFrames catalog. tools/lib/bloque.mjs mounts it as a sub-composition, so the item
// runs its own timeline; this scene only paints the background behind it.
CAPACIDADES.bloque = (c) => {
  c.el.style.background = c.props.fondo || "#0b0b10";
  return () => {};
};
