// A phone built in three.js (no third-party model). The screen shows real frames of a video
// (extracted at build time), so it can never be black or out of sync.
CAPACIDADES.telefono = (c) => {
  const { W, H } = c, p = c.props;
  const cv = c.lienzo();
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(W, H, false); r.outputColorSpace = THREE.SRGBColorSpace;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
  cam.position.z = c.vertical ? 15 : 13;
  escena.add(new THREE.HemisphereLight(0xffffff, 0x303048, 1.1 * Math.PI));
  const luz = new THREE.DirectionalLight(0xff6a4d, 1.6 * Math.PI); luz.position.set(-5, 1, 3); escena.add(luz);
  const redondeado = (w, h, rad) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + rad, y); s.lineTo(x + w - rad, y); s.quadraticCurveTo(x + w, y, x + w, y + rad);
    s.lineTo(x + w, y + h - rad); s.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    s.lineTo(x + rad, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rad);
    s.lineTo(x, y + rad); s.quadraticCurveTo(x, y, x + rad, y);
    return s;
  };
  const grupo = new THREE.Group(); escena.add(grupo);
  const cuerpo = new THREE.ExtrudeGeometry(redondeado(2.45, 4.9, 0.36), { depth: 0.24, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 24 });
  cuerpo.translate(0, 0, -0.12);
  grupo.add(new THREE.Mesh(cuerpo, new THREE.MeshStandardMaterial({ color: 0x8b8f99, metalness: 0.6, roughness: 0.35 })));
  const tela = document.createElement("canvas"); tela.width = 540; tela.height = 1140;
  const tx = tela.getContext("2d"), textura = new THREE.CanvasTexture(tela); textura.colorSpace = THREE.SRGBColorSpace;
  const pantalla = new THREE.ShapeGeometry(redondeado(2.25, 4.7, 0.28), 24);
  const pos = pantalla.attributes.position, uv = pantalla.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 2.25 + 0.5, pos.getY(i) / 4.7 + 0.5);
  const cara = new THREE.Mesh(pantalla, new THREE.MeshBasicMaterial({ map: textura, toneMapped: false })); cara.position.z = 0.18; grupo.add(cara);
  const cuadros = c.cuadros.map((u) => V.img(u));
  const chip = V.el(c.z, "chip", p.etiqueta || ""); chip.style.alignSelf = "center"; c.z.style.justifyContent = "flex-start";
  if (!p.etiqueta) chip.style.display = "none";
  return (t) => {
    const im = cuadros[Math.min(cuadros.length - 1, Math.floor(t * c.cuadrosFps) % cuadros.length)];
    tx.fillStyle = "#101218"; tx.fillRect(0, 0, 540, 1140);
    if (im.complete && im.naturalWidth) V.cubrir(tx, im, 540, 1140);
    textura.needsUpdate = true;
    // swings, but never turns its back to the viewer
    grupo.rotation.set(0.06 * Math.sin(t * 1.3), 0.45 * Math.sin(t * 1.1 - 1.2), -0.04);
    grupo.position.y = (c.vertical ? -0.2 : 0.15) - 3 * (1 - V.out(V.seg(t, 0, 0.6)));
    r.render(escena, cam);
    if (p.etiqueta) V.pop(chip, t, c.palabra(p.en ?? 1));
  };
};
