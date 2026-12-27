// A real photo: scan out the background, put a word behind the subject, then run WebGL looks over it.
// `sujeto` is a transparent PNG of the same size as `foto`. With `fondo`, the subject steps back onto
// that background when the word appears, so the word can be read behind it.
CAPACIDADES.foto = (c) => {
  const { W, H } = c, p = c.props;
  const cv = c.lienzo(), gl = cv.getContext("webgl", { preserveDrawingBuffer: true });
  const VS = "attribute vec2 p; varying vec2 uv; void main(){ uv = vec2((p.x+1.0)/2.0, (1.0-p.y)/2.0); gl_Position = vec4(p,0.0,1.0); }";
  const FS = `precision mediump float; varying vec2 uv; uniform sampler2D full, fg, word, back; uniform vec2 size, cover, coverBack; uniform float scan, mode, t, rise, shrink, hasBack, shift, edge, soft;
    float lum(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
    vec2 img(vec2 q){ return (q-0.5)*cover+0.5; }
    void main(){
      vec2 px = uv*size; vec4 o = texture2D(full, img(uv)); vec4 s = texture2D(fg, img(uv)); vec3 col = o.rgb;
      if (mode < 0.5) {
        vec3 chk = mod(floor(px.x/54.0)+floor(px.y/54.0),2.0) < 1.0 ? vec3(0.82) : vec3(0.62);
        col = uv.x < scan ? mix(chk, s.rgb, s.a) : o.rgb;
        if (scan > 0.001 && scan < 0.999) col = mix(col, vec3(1.0,0.82,0.25), 1.0 - smoothstep(0.0, 0.008, abs(uv.x-scan)));
      } else {
        vec4 w = texture2D(word, vec2(uv.x, uv.y - rise));
        vec3 behind = o.rgb; vec4 f = s;
        if (hasBack > 0.5) {
          behind = texture2D(back, (uv-0.5)*coverBack+0.5).rgb;
          float k = mix(1.0, 0.64, shrink); vec2 q = vec2((uv.x-0.5)/k+0.5+shift*shrink, 1.0-(1.0-uv.y)/k);
          vec2 iq = img(q); f = texture2D(fg, iq);
          f.a *= step(0.0, iq.x) * step(iq.x, 1.0) * smoothstep(0.0, 0.025, iq.y);
          if (soft > 0.5) f.a *= smoothstep(0.0, 0.09, edge - iq.x);
        }
        col = mix(mix(behind, w.rgb, w.a), f.rgb, f.a);
        if (mode > 1.5 && mode < 2.5) { vec2 g = mod(vec2(px.x+px.y, px.y-px.x)*0.7071, 20.0)-10.0;
          col = mix(vec3(0.957,0.937,0.886), vec3(0.05,0.05,0.2), step(length(g), 13.0*(1.0-lum(col))+0.5)); }
        if (mode > 2.5 && mode < 3.5) { float l = lum(col);
          col = l < 0.5 ? mix(vec3(0.05,0.0,0.25), vec3(0.9,0.1,0.35), l*2.0) : mix(vec3(0.9,0.1,0.35), vec3(1.0,0.95,0.6), l*2.0-1.0); }
        if (mode > 3.5) { vec2 e = vec2(2.0)/size; vec2 i = img(uv);
          float gx = lum(texture2D(full,i+vec2(e.x,0.)).rgb) - lum(texture2D(full,i-vec2(e.x,0.)).rgb);
          float gy = lum(texture2D(full,i+vec2(0.,e.y)).rgb) - lum(texture2D(full,i-vec2(0.,e.y)).rgb);
          col = vec3(0.03,0.02,0.09) + (0.5+0.5*cos(vec3(0.0,2.1,4.2)+uv.y*6.0+t*3.0)) * clamp(length(vec2(gx,gy))*7.0,0.0,1.0); }
      }
      gl_FragColor = vec4(col, 1.0);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(pr, n);
  const texturas = ["full", "fg", "word", "back"].map((n, i) => {
    const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(u(n), i);
    return tx;
  });
  const subir = (i, src) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texturas[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  const palabra = document.createElement("canvas"); palabra.width = W; palabra.height = H;
  const fuentes = [V.img(p.foto), V.img(p.sujeto), p.fondo ? V.img(p.fondo) : new Image()], listo = [];
  const unidad = [0, 1, 3];
  // where the cutout starts and ends, and whether the photo's frame sliced it on the right (a straight
  // edge that shows once the subject shrinks)
  let caja = { x0: 0, x1: 1, cortado: false };
  function medir(im) {
    const c = document.createElement("canvas"), w = (c.width = 200), h = (c.height = 200);
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(im, 0, 0, w, h);
    const a = g.getImageData(0, 0, w, h).data, col = (x) => { let n = 0; for (let y = 0; y < h; y++) n += a[(y * w + x) * 4 + 3] > 128; return n; };
    let x0 = 0, x1 = w - 1;
    while (x0 < x1 && !col(x0)) x0++;
    while (x1 > x0 && !col(x1)) x1--;
    return { x0: x0 / w, x1: (x1 + 1) / w, cortado: col(Math.max(x0, x1 - 1)) > h * 0.12 };
  }
  const chips = p.etiquetas.map((e) => V.el(c.z, "chip", e.t));
  chips.forEach((e) => (e.style.position = "absolute", e.style.top = "0"));
  const [tRecorte, tDetras, tPieles] = [p.recorteEn ?? 0, p.detrasEn, p.pielesEn].map((i) => c.palabra(i));
  return (t) => {
    fuentes.forEach((im, i) => {
      if (listo[i] || !im.complete || !im.naturalWidth) return;
      subir(unidad[i], im); listo[i] = true;
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      if (i === 1) caja = medir(im);
      if (i !== 1) gl.uniform2f(u(i ? "coverBack" : "cover"), W / (im.naturalWidth * k), H / (im.naturalHeight * k));
    });
    const w = palabra.getContext("2d"); w.clearRect(0, 0, W, H); w.textAlign = "center"; w.textBaseline = "middle";
    w.font = '400 ' + Math.round(c.zona.h * 0.55) + 'px "Anton"'; w.fillStyle = "#fff6e0"; w.fillText(p.palabra, W / 2, H * 0.34, W * 0.92);
    subir(2, palabra);
    const modo = t >= tPieles ? 2 + (Math.floor((t - tPieles) / 0.5) % 3) : t >= tDetras ? 1 : 0;
    gl.uniform2f(u("size"), W, H);
    gl.uniform1f(u("scan"), V.inOut(V.seg(t, tRecorte, tDetras - 0.2)) * 1.002);
    gl.uniform1f(u("mode"), modo); gl.uniform1f(u("t"), t);
    gl.uniform1f(u("rise"), 0.16 * (1 - V.back(V.seg(t, tDetras, tDetras + 0.5))));
    // a sliced side goes flush against the frame edge if the subject still covers the word, else it fades
    const cx = gl.getUniform(pr, u("cover"))[0] || 1, pegar = caja.cortado && 1 - 0.64 * (caja.x1 - caja.x0) / cx < 0.45;
    gl.uniform1f(u("shift"), pegar ? (caja.x1 - 0.5) / cx - 0.5 / 0.64 : 0);
    gl.uniform1f(u("soft"), caja.cortado && !pegar ? 1 : 0); gl.uniform1f(u("edge"), caja.x1);
    gl.uniform1f(u("hasBack"), p.fondo ? 1 : 0); gl.uniform1f(u("shrink"), V.inOut(V.seg(t, tDetras - 0.05, tDetras + 0.55)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const marcas = [tRecorte, tDetras, tPieles, 1e9];
    chips.forEach((e, i) => V.pop(e, t, marcas[i], marcas[i + 1]));
  };
};
