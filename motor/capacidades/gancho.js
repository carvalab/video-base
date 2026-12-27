// The dullest slide possible (or your picture, `imagen`), then it shatters on word `romperEn` and the answer lands.
CAPACIDADES.gancho = (c) => {
  const { W, H } = c, p = c.props, fondo = p.fondo && V.img(p.fondo), imagen = p.imagen && V.img(p.imagen);
  const cv = c.lienzo(), cx = cv.getContext("2d");
  const off = document.createElement("canvas"); off.width = W; off.height = H;
  const o = off.getContext("2d");
  const boom = c.palabra(p.romperEn ?? -1);
  const resp = V.el(c.z, "grande", p.respuesta); resp.style.color = "#ff7a5c"; V.ajustar(resp, c.zona.w * 0.9, 360);
  const u = Math.min(W, H) / 1080;
  function lamina(t) {
    o.fillStyle = "#b9bcc0"; o.fillRect(0, 0, W, H);
    const bw = c.vertical ? 960 : 1400, bh = c.vertical ? 760 : 640, x = (W - bw) / 2, y = c.zona.y + 260 * u;
    if (imagen) {
      o.save(); const z = 1 + 0.04 * t; o.translate(W / 2, H / 2); o.scale(z, z); o.translate(-W / 2, -H / 2);
      if (imagen.complete && imagen.naturalWidth) V.cubrir(o, imagen, W, H);
      o.restore();
    } else {
    o.save(); const k = 0.97 + 0.05 * t; o.translate(W / 2, y + bh / 2); o.scale(k, k); o.translate(-W / 2, -y - bh / 2);
    o.fillStyle = "#fff"; o.fillRect(x, y, bw, bh);
    o.fillStyle = "#1f3864"; o.fillRect(x, y, bw, 150);
    o.fillStyle = "#fff"; o.font = '400 54px "Inter"'; o.textAlign = "left"; o.fillText(p.lamina || "Resultados del trimestre", x + 50, y + 95);
    o.fillStyle = "#444"; o.font = '400 40px "Inter"';
    (p.vinetas || ["Sinergias operativas", "Optimización de procesos", "Hoja de ruta", "Próximos pasos"]).forEach((s, i) => o.fillText("• " + s, x + 50, y + 260 + i * 72));
    o.restore();
    }
    o.textAlign = "center"; o.font = '400 120px "Anton"';
    o.shadowColor = imagen ? "rgba(0,0,0,.85)" : "transparent"; o.shadowBlur = imagen ? 30 : 0;
    const lineas = p.pregunta.split("|");
    lineas.forEach((s, i) => { o.fillStyle = imagen ? (i ? "#ffd23f" : "#fff") : i ? "#c22d12" : "#14161c"; o.fillText(s, c.zona.x + c.zona.w / 2, c.zona.y + 90 * u + i * 140 * u, c.zona.w * 0.9); });
  }
  const r = V.rnd(11), COLS = c.vertical ? 6 : 10, FIL = c.vertical ? 10 : 6, P = [], trozos = [];
  for (let j = 0; j <= FIL; j++) { P.push([]); for (let i = 0; i <= COLS; i++) {
    const borde = i === 0 || j === 0 || i === COLS || j === FIL;
    P[j].push([(i * W) / COLS + (borde ? 0 : (r() - 0.5) * 110), (j * H) / FIL + (borde ? 0 : (r() - 0.5) * 110)]);
  } }
  for (let j = 0; j < FIL; j++) for (let i = 0; i < COLS; i++) {
    const a = P[j][i], b = P[j][i + 1], d = P[j + 1][i + 1], e = P[j + 1][i];
    for (const tri of [[a, b, d], [a, d, e]]) {
      const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      const dx = mx - W / 2, dy = my - H / 2, dist = Math.hypot(dx, dy) + 1, v = 500 + r() * 900;
      trozos.push({ tri, mx, my, vx: (dx / dist) * v, vy: (dy / dist) * v - 250, giro: (r() - 0.5) * 9, crece: r() * 0.9, tarde: (dist / 1200) * 0.12 });
    }
  }
  return (t) => {
    lamina(Math.min(t, boom));
    cx.fillStyle = "#14161c"; cx.fillRect(0, 0, W, H);
    if (fondo && fondo.complete && fondo.naturalWidth) { V.cubrir(cx, fondo, W, H); cx.fillStyle = "rgba(5,6,14,.62)"; cx.fillRect(0, 0, W, H); }
    if (t < boom) cx.drawImage(off, 0, 0);
    else for (const s of trozos) {
      const q = Math.max(0, t - boom - s.tarde), k = 1 + s.crece * q;
      cx.save();
      cx.translate(s.mx + s.vx * q, s.my + s.vy * q + 1500 * q * q);
      cx.rotate(s.giro * q); cx.scale(k, k); cx.translate(-s.mx, -s.my);
      cx.beginPath(); cx.moveTo(...s.tri[0]); cx.lineTo(...s.tri[1]); cx.lineTo(...s.tri[2]); cx.closePath();
      cx.clip(); cx.drawImage(off, 0, 0);
      cx.restore();
    }
    const temblor = t >= boom ? 30 * Math.exp(-(t - boom) * 7) : 0;
    V.pop(resp, t, boom, 1e9, "translate(" + (Math.sin(t * 90) * temblor).toFixed(1) + "px," + (Math.cos(t * 70) * temblor).toFixed(1) + "px)");
  };
};
