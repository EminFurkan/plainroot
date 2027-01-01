// Draws the scenes with WebGL. Every flower and letter is one small square; the graphics chip moves them all.
import { W, H, FIELDS, KINDS, ramp, dice } from "./plan.js";

export const SECONDS = 12.6;
const ease = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const spring = (t, s = 1.5) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2; // opens a touch too far, then settles

const HEAD = "#version 300 es\nprecision highp float;\n";

// Flowers: each opens at its own time, turns while it opens, then sways.
const FLOWER_VS = HEAD + `
layout(location=0) in vec2 corner; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec3 c;
uniform float t; uniform vec4 cam; uniform float still;
out vec2 uv; flat out vec2 cell; out vec3 colour; out float alpha; out float light;
void main(){
  vec2 at=a.xy; float size=a.z, turn=a.w, kind=b.x; colour=b.yzw; float born=c.x, life=c.y, part=c.z;
  float u=clamp((t-born)/life,0.,1.), s=max(1.+2.5*pow(u-1.,3.)+1.5*pow(u-1.,2.),0.);
  if(still>.5){ u=1.; s=1.; }
  float sw=still>.5?0.:clamp((t-born-.4)/1.2,0.,1.), br=sin(2.0735*t-at.x*.011-at.y*.006), amp=(part>2.5?.25:1.)*clamp(size/26.,.35,1.6);
  vec2 p=vec2((at.x+sw*br*amp*1.5-cam.x)*cam.z+cam.w,(at.y+sw*cos(1.8221*t-at.x*.013)*amp*.8-cam.y)*cam.z+cam.y);
  float an=turn+(1.-u)*1.5+sw*br*.07*amp, h=size*s*cam.z/.8*1.02; vec2 q=corner*h;
  q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));
  uv=corner*1.02+.5; cell=vec2(mod(kind,5.),floor(kind/5.)); alpha=u<=0.?0.:clamp(u*3.,0.,1.)*(still>.5?c.x:1.); light=1.+.035*br*sw;
  gl_Position=u<=0.?vec4(2.,2.,2.,1.):vec4((p+q)/vec2(${W}.,${H}.)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const FLOWER_FS = HEAD + `
uniform sampler2D art; uniform float shade; in vec2 uv; flat in vec2 cell; in vec3 colour; in float alpha; in float light; out vec4 o;
void main(){
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) discard;
  vec4 x=texture(art,(cell+clamp(uv,.004,.996))/vec2(5.,4.)); float l=x.r*1.6*light, a=x.g*alpha, s=x.a*shade*alpha;
  vec3 c=mix(colour,vec3(.97,.72,.20),x.b)*l; o=vec4(c*a,1.-(1.-s)*(1.-a));
}`;
// Letters: the same idea, flat and glowing.
const LETTER_VS = HEAD + `
layout(location=0) in vec2 corner; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec3 c;
uniform float t; uniform vec4 cam; uniform vec2 grid; out vec2 uv; flat out vec2 cell; out vec3 colour; out float alpha;
void main(){
  float u=clamp((t-c.x)/c.y,0.,1.), wave=.5+.5*sin(1.9*t-a.x*.012-a.y*.009);
  vec2 p=vec2((a.x-cam.x)*cam.z+cam.w,(a.y-cam.y)*cam.z+cam.y)+corner*a.z*cam.z;
  p.y+=(1.-u)*(1.-u)*6.*cam.z; uv=corner+.5; cell=vec2(mod(b.x,grid.x),floor(b.x/grid.x)); colour=b.yzw*(.90+.16*wave*step(6.5,t)); alpha=u;
  gl_Position=u<=0.?vec4(2.,2.,2.,1.):vec4(p/vec2(${W}.,${H}.)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const LETTER_FS = HEAD + `
uniform sampler2D art; uniform vec2 grid; in vec2 uv; flat in vec2 cell; in vec3 colour; in float alpha; out vec4 o;
void main(){ float a=texture(art,(cell+clamp(uv,.01,.99))/grid).r*alpha; o=vec4(colour*a,a); }`;
// Whole-picture layers: paper, night, glow, captions, the card, darker corners.
const LAYER_VS = HEAD + `layout(location=0) in vec2 corner; uniform vec4 box; out vec2 uv; out vec2 px;
void main(){ uv=corner+.5; px=box.xy+uv*box.zw; gl_Position=vec4(px/vec2(${W}.,${H}.)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); }`;
const LAYER_FS = HEAD + `uniform sampler2D art; uniform int what; uniform float alpha; uniform vec4 cam; in vec2 uv; in vec2 px; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  if(what==0){ float g=(n(px*.9)-.5)*.022+(n(px*.018)-.5)*.022; o=vec4(vec3(.955,.930,.885)+g,1.); }
  else if(what==1){ float d=distance(px,vec2(360.,470.))/820.; o=vec4(mix(vec3(.105,.045,.095),vec3(.035,.014,.045),clamp(d,0.,1.)),1.); }
  else if(what==2){ vec4 c=texture(art,uv); o=c*alpha; }
  else if(what==3){ vec2 d=vec2((px.x-360.)/576.,(px.y-640.)/896.); o=vec4(vec3(1.-.20*clamp(length(d)-.55,0.,1.)),1.); }
  else { vec2 q=vec2((px.x-cam.w)/cam.z+cam.x,(px.y-cam.y)/cam.z+cam.y)/vec2(720.,1280.); vec3 c=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?vec3(0.):texture(art,q).rgb; o=vec4(c*alpha,0.); }
}`;

export async function makeStage(view, files) {
  const gl = view.getContext("webgl2", { alpha: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  if (!gl) throw new Error("no-webgl");
  const build = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); at[u.name] = gl.getUniformLocation(p, u.name); }
    return { p, at };
  };
  const flower = build(FLOWER_VS, FLOWER_FS), letter = build(LETTER_VS, LETTER_FS), layer = build(LAYER_VS, LAYER_FS);
  const square = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  const group = () => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[1, 4, 0], [2, 4, 4], [3, 3, 8]].forEach(([loc, size, from]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, FIELDS * 4, from * 4); gl.vertexAttribDivisor(loc, 1); });
    gl.bindVertexArray(null);
    return { vao, count: 0, set(data, use) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); this.count = data.length / FIELDS; } };
  };
  const plain = gl.createVertexArray(); gl.bindVertexArray(plain); gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const texture = (source, { mip = false, w, h, deepest = 5 } = {}) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, deepest); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  };

  // The picture of flowers: top half shade, outline and yellow middle; bottom half the soft shadow.
  const img = new Image(); img.src = files.flowers; await img.decode();
  const c = Object.assign(document.createElement("canvas"), { width: 1280, height: 2048 }), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const top = g.getImageData(0, 0, 1280, 1024).data, low = g.getImageData(0, 1024, 1280, 1024).data;
  for (let i = 0; i < top.length; i += 4) top[i + 3] = low[i];
  const flowers = texture(new Uint8Array(top.buffer), { w: 1280, h: 1024, mip: true });

  const many = group(), few = group(), corners = group(), letters = group();
  let plan = null, words = null, art = {};
  const LEAF = KINDS.leaf[0] + 1, ROSE = KINDS.rose[0];

  // Loose petals in the wind.
  const d = dice(5), petals = Array.from({ length: 46 }, () => ({ x: d.between(-900, W), y: d.between(-60, H * 0.95), v: d.between(120, 230), s: d.between(13, 30), w: d.between(0, 6.28), c: d.pick([[1, 0.72, 0.72], [1, 0.92, 0.86], [0.95, 0.42, 0.46], [0.99, 0.8, 0.62]]) }));

  const layerDraw = (what, { tex = null, alpha = 1, box = [0, 0, W, H], cam = [0, 0, 1, 0], mode = "over" } = {}) => {
    gl.useProgram(layer.p); gl.bindVertexArray(plain);
    if (mode === "times") gl.blendFunc(gl.ZERO, gl.SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (tex) gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(layer.at.what, what); gl.uniform1f(layer.at.alpha, alpha); gl.uniform4f(layer.at.box, ...box); gl.uniform4f(layer.at.cam, ...cam);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const flowerDraw = (set, t, cam, still = 0, shade = 0.55) => {
    if (!set.count) return;
    gl.useProgram(flower.p); gl.bindVertexArray(set.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, flowers);
    gl.uniform1f(flower.at.t, t); gl.uniform4f(flower.at.cam, ...cam); gl.uniform1f(flower.at.still, still); gl.uniform1f(flower.at.shade, shade);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
  };
  const row = (x, y, size, turn, kind, colour, alpha = 1) => [x, y, size, turn, kind, ...colour, alpha, 1, 0];

  function card(t) {
    const k = ease((t - 7.7) / 0.75);
    if (k <= 0) return;
    layerDraw(2, { tex: art.card, alpha: Math.min(1, k * 1.6), box: [0, (1 - k) * 170, W, H] });
    const spots = [[128, 1004, 84, 0.3, ROSE, [0.93, 0.25, 0.33]], [118, 1050, 58, 1.2, KINDS.five[0], [1, 0.8, 0.76]], [160, 972, 54, 2.6, LEAF, [0.52, 0.66, 0.48]], [586, 1126, 88, 2, KINDS.peony[0], [1, 0.62, 0.62]], [604, 1080, 60, 0.5, KINDS.daisy[0], [1, 0.99, 0.95]], [560, 1158, 56, -0.6, LEAF, [0.52, 0.66, 0.48]]];
    const out = [];
    spots.forEach((s, n) => { const q = clamp((t - 8.25 - n * 0.08) / 0.6, 0, 1); if (q > 0) out.push(...row(s[0], s[1], s[2] * Math.max(0, spring(q)), s[3] + (1 - q) * 1.2 + 0.04 * Math.sin(t * 2 + n), s[4], s[5], clamp(q * 3, 0, 1))); });
    if (out.length) { corners.set(new Float32Array(out), gl.DYNAMIC_DRAW); flowerDraw(corners, t, [0, 0, 1, 0], 1, 0.6); }
  }
  const mark = () => art.mark && layerDraw(2, { tex: art.mark, box: [W - 190, H - 62, 170, 42], alpha: 0.9 });

  function drawFlowers(t) {
    layerDraw(0);
    const [fx, fy0] = plan.focus, fy = fy0 + 40, z = 1.17 - 0.17 * ease((t - 3.4) / 4.2) + 0.055 * ease((t - 8.6) / 4.4), mid = fx + (W / 2 - fx) * ease((t - 3) / 3), cam = [fx, fy, z, mid];
    flowerDraw(many, t, cam);
    // The first rose opens alone, then flies to its place. Petals drift past.
    const out = [], a = clamp((t + 0.45) / 1.05, 0, 1), m = ease((t - 2.55) / 1.35), ex = (plan.rose[0] - fx) * z + mid, ey = (plan.rose[1] - fy) * z + fy;
    out.push(...row(W / 2 + (ex - W / 2) * m, 560 + (ey - 560) * m - 90 * Math.sin(Math.PI * m), 455 * Math.max(0, spring(a, 1.1)) * (1 + 0.012 * Math.sin(t * 2.2)) * (1 - m) + plan.roseSize * z * m, 0.35 - (1 - a) * 1.3 + m * 2.2 + 0.03 * Math.sin(t * 1.7), ROSE, [0.93, 0.25, 0.33]));
    if (t > 6.2) { const s = t - 6.2, q = clamp(s, 0, 1) * (1 - clamp((t - 11.6) / 1, 0, 1) * 0.4); for (const p of petals) { const x = p.x + p.v * s * 1.15; if (x > -40 && x < W + 40) out.push(...row(x, p.y + 34 * Math.sin(s * 1.5 + p.w) + s * 16, p.s * (0.55 + 0.45 * Math.abs(Math.cos(s * 2.1 + p.w))), p.w + s * 1.8, LEAF, p.c, 0.95 * q)); } }
    few.set(new Float32Array(out), gl.DYNAMIC_DRAW); flowerDraw(few, t, [0, 0, 1, 0], 1, 0.4);
    layerDraw(3, { mode: "times" });
    const a1 = ease((t - 0.1) / 0.45) * (1 - ease((t - 1.75) / 0.3)), a2 = ease((t - 2.05) / 0.35) * (1 - ease((t - 3.35) / 0.45));
    if (a1 > 0) layerDraw(2, { tex: art.one, alpha: a1 }); if (a2 > 0) layerDraw(2, { tex: art.two, alpha: a2 });
    card(t); mark();
  }

  function drawWords(t) {
    layerDraw(1);
    const k = ease((t - 2.25) / 4.6), z = Math.exp(Math.log(words.near) * (1 - k)) * (1 + 0.05 * ease((t - 8.6) / 4.4)), f = words.focus, cam = [f[0], f[1], z, f[0] + (W / 2 - f[0]) * ease((t - 2.3) / 3) * 0];
    layerDraw(4, { tex: words.glow, alpha: 0.42 * ease((t - 3.6) / 2.6), cam });
    gl.useProgram(letter.p); gl.bindVertexArray(letters.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, words.art);
    gl.uniform1f(letter.at.t, t); gl.uniform4f(letter.at.cam, ...cam); gl.uniform2f(letter.at.grid, ...words.grid); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, letters.count);
    layerDraw(3, { mode: "times" });
    const a1 = ease((t - 0.1) / 0.45) * (1 - ease((t - 1.85) / 0.3)), a2 = ease((t - 2.25) / 0.35) * (1 - ease((t - 4.35) / 0.45));
    if (a1 > 0) layerDraw(2, { tex: art.one, alpha: a1 }); if (a2 > 0) layerDraw(2, { tex: art.two, alpha: a2 });
    card(t); mark();
  }

  return {
    gl,
    flowers(p) { plan = p; many.set(p.data); },
    words(p) { words = { ...p, art: texture(p.letters, { mip: true, deepest: 4 }), glow: texture(p.light) }; letters.set(p.data); },
    captions({ one, two, card: cd, mark: mk }) { for (const k of Object.keys(art)) gl.deleteTexture(art[k]); art = { one: texture(one), two: texture(two), card: texture(cd), mark: mk && texture(mk) }; },
    size(w, h) { if (view.width !== w || view.height !== h) { view.width = w; view.height = h; } gl.viewport(0, 0, w, h); },
    draw(scene, t) { gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, view.width, view.height); (scene === "words" ? drawWords : drawFlowers)(t); },
  };
}

// Handwritten captions and the card, painted once.
const sheet = (s, paint) => { const c = Object.assign(document.createElement("canvas"), { width: W * s, height: H * s }), g = c.getContext("2d"); g.scale(s, s); paint(g); return c; };
const fit = (g, text, size, room, font) => { do { g.font = `700 ${size}px ${font}`; if (g.measureText(text).width <= room) break; size -= 1; } while (size > 14); return size; };
export function paintCaptions({ one, two, line1, line2, night, mark = true }, s = 1.5) {
  const font = "Caveat, cursive", ink = night ? "#ffe9dc" : "#421e28";
  const caption = (text, size, y) => sheet(s, (g) => {
    if (night) { const q = g.createLinearGradient(0, y - 150, 0, y + 110); q.addColorStop(0, "rgba(14,5,17,0)"); q.addColorStop(0.45, "rgba(14,5,17,.9)"); q.addColorStop(0.7, "rgba(14,5,17,.9)"); q.addColorStop(1, "rgba(14,5,17,0)"); g.fillStyle = q; g.fillRect(0, y - 150, W, 260); }
    g.textAlign = "center"; g.fillStyle = ink; if (night) { g.shadowColor = "rgba(20,6,18,.9)"; g.shadowBlur = 18 * s; } fit(g, text, size, 640, font); g.fillText(text, W / 2, y); if (night) g.fillText(text, W / 2, y); });
  const y = night ? 1120 : 955;
  return {
    one: caption(one, 62, y), two: caption(two, 66, y),
    card: sheet(s, (g) => {
      const w = 476, h = 172; g.translate(W / 2, 1062); g.rotate((-2.2 * Math.PI) / 180);
      g.save(); g.shadowColor = "rgba(40,10,24,.45)"; g.shadowBlur = 26 * s; g.shadowOffsetY = 10 * s; g.fillStyle = "#fffbf2"; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.fill(); g.restore();
      g.strokeStyle = "#d6968c"; g.lineWidth = 1.5; g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 6); g.stroke();
      g.textAlign = "center"; g.fillStyle = "#781834"; const big = fit(g, line1, 54, w - 92, font); g.fillText(line1, 0, line2 ? 4 : 16);
      if (line2) { g.fillStyle = "#96605f"; fit(g, line2, 33, w - 92, font); g.fillText(line2, 0, 50); }
    }),
    mark: mark ? (() => { const c = Object.assign(document.createElement("canvas"), { width: 170 * 3, height: 42 * 3 }), g = c.getContext("2d"); g.scale(3, 3); g.textAlign = "right"; g.font = `700 30px ${font}`; g.fillStyle = "rgba(255,251,242,.96)"; g.shadowColor = "rgba(30,8,20,.75)"; g.shadowBlur = 9; g.fillText("bloomhop", 166, 30); return c; })() : null,
  };
}
