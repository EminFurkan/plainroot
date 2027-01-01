// Draws the scenes with WebGL. Every flower and letter is one small square; the graphics chip moves them all.
import { W, H, FIELDS, KINDS, ramp, dice } from "./plan.js";

export const SECONDS = 12.6;
const ease = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const spring = (t, s = 1.5) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2; // opens a touch too far, then settles

const HEAD = "#version 300 es\nprecision highp float;\nprecision highp int;\n";

// Flowers: each opens at its own time, turns while it opens, then sways.
const FLOWER_VS = HEAD + `
layout(location=0) in vec2 corner; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec3 c;
uniform float t; uniform float w; uniform float gale; uniform vec4 cam; uniform vec4 fr; uniform vec4 hand; uniform float still;
out vec2 uv; flat out vec2 cell; out vec3 colour; out float alpha; out float light;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 at=a.xy; float size=a.z, turn=a.w, kind=b.x; colour=b.yzw; float born=c.x, life=c.y, part=c.z, spin=0.; vec2 off=vec2(0.);
  float u=clamp((t-born)/life,0.,1.), s=max(1.+2.5*pow(u-1.,3.)+1.5*pow(u-1.,2.),0.);
  if(gale>.5&&part<.5&&still<.5){ // on the front page the garden blows in from the left and lands
    float r=h1(at), r2=h1(at.yx+37.7), g=.5+clamp((at.x-fr.x)/fr.z,0.,1.)*1.9+(1.-at.y/${H}.)*.9+r*.8, f=clamp((t-g+1.5)/1.5,0.,1.), e=1.-pow(1.-f,2.4);
    off=(1.-e)*vec2(-(fr.z*.55+620.*r),(r2-.5)*640.-150.)+vec2(0.,sin(f*5.+r*6.28)*70.*(1.-e)); spin=(1.-e)*(r-.5)*15.; u=f; s=mix(2.1,1.,e); born=g-.6;
  }
  if(still>.5){ u=1.; s=1.; }
  float sw=still>.5?0.:clamp((t-born-.4)/1.2,0.,1.), br=sin(2.0735*w-at.x*.011-at.y*.006), amp=(part>2.5?.25:1.)*clamp(size/26.,.35,1.6);
  vec2 p=vec2((at.x+off.x+sw*br*amp*1.5-cam.x)*cam.z+cam.w,(at.y+off.y+sw*cos(1.8221*w-at.x*.013)*amp*.8-cam.y)*cam.z+cam.y);
  vec2 from=p-hand.xy; float push=still>.5?0.:hand.z*exp(-dot(from,from)/(hand.w*hand.w))*clamp(size/24.,.25,1.3); p+=from/max(length(from),1.)*push;
  float an=turn+(1.-u)*1.5+sw*br*.07*amp+spin+push*.012, h=size*s*cam.z/.8*1.02; vec2 q=corner*h;
  q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));
  uv=corner*1.02+.5; cell=vec2(mod(kind,5.),floor(kind/5.)); alpha=u<=0.?0.:clamp(u*3.,0.,1.)*(still>.5?c.x:1.); light=1.+.035*br*sw;
  gl_Position=u<=0.?vec4(2.,2.,2.,1.):vec4((p+q-fr.xy)/fr.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const FLOWER_FS = HEAD + `
uniform sampler2D art; uniform float shade; in vec2 uv; flat in vec2 cell; in vec3 colour; in float alpha; in float light; out vec4 o;
void main(){
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) discard;
  vec4 x=texture(art,(cell+clamp(uv,.004,.996))/vec2(5.,4.)); float l=x.r*1.6*light, a=x.g*alpha, s=x.a*shade*alpha;
  vec3 c=mix(colour,vec3(.97,.72,.20),x.b)*l; o=vec4(c*a,1.-(1.-s)*(1.-a));
}`;
// Butterflies, diamonds, hearts, stars and confetti: the same pieces-on-a-portrait idea, each with its own way to arrive.
const PIECE_VS = HEAD + `
layout(location=0) in vec2 corner; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec3 c;
uniform float t; uniform float w; uniform vec4 cam; uniform vec4 fr; uniform vec4 hand; uniform float still; uniform int move;
out vec2 uv; flat out vec2 cell; out vec3 colour; out float alpha; out float light; flat out float seed;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 at=a.xy; float size=a.z, an=a.w, kind=b.x, part=c.z; colour=b.yzw;
  float r=h1(at), r2=h1(at.yx+37.7), u=clamp((t-c.x)/c.y,0.,1.), e=1.-pow(1.-u,3.), sx=1., s=1.; vec2 off=vec2(0.); alpha=clamp(u*6.,0.,1.); light=1.; seed=r;
  if(still>.5){ alpha=c.x; sx=c.y; u=1.; light=1.; }
  else if(move==1){ // hearts fall like leaves
    off=vec2(sin(u*7.+r*6.28)*70.*(1.-e),-(1.-e)*(950.+500.*r)); an+=(1.-e)*(r-.5)*7.; sx=mix(cos((1.-u)*(6.+6.*r)),1.,smoothstep(.7,1.,u)); s=mix(1.6,1.,e);
    float beat=smoothstep(6.,7.,t)*pow(max(0.,sin(w*2.6-length(at-vec2(360.,470.))*.006)),8.); s*=1.+.16*beat; light=1.+.18*beat;
  } else if(move==2){ // butterflies fly in from all sides and settle
    float th=r*6.2832; vec2 d=vec2(cos(th),sin(th)*.8-.35); off=d*(780.+320.*r2)*(1.-e)+vec2(-d.y,d.x)*sin(u*8.+r*6.)*80.*(1.-e);
    float flap=abs(cos(w*(12.+5.*r)+r*6.28)), rest=1.-(part>2.5?.07:.36)*(.5+.5*sin(w*(1.7+1.6*r)+r*6.28)); sx=mix(mix(.22,1.,flap),rest,smoothstep(.86,1.,u)); an+=(1.-e)*(r-.5)*5.; s=mix(2.,1.,e);
  } else if(move==4){ // diamonds pour down and bounce once
    float q=u<.62?1.-(u/.62)*(u/.62):.055*(1.-pow((u-.81)/.19,2.)); off=vec2((r-.5)*90.*(1.-e),-q*1200.); an+=(1.-u)*(r-.5)*9.; light=part>2.5?.35:1.;
  } else if(move==5){ // confetti shoots up from below, then comes down
    vec2 from=vec2(360.+(r-.5)*160.,1340.); off=mix(from,at,e)-at+vec2((r2-.5)*460.*sin(3.1416*u),-(380.+560.*r)*sin(3.1416*u)); sx=mix(cos(u*(14.+10.*r)),1.,smoothstep(.82,1.,u)); an+=(1.-u)*(r2-.5)*16.; s=mix(1.8,1.,e);
  } else { // stars swirl and close on the face
    vec2 d=at-vec2(360.,470.); float k=1.-e, g=k*(1.9+.8*r)*(.5+320./(length(d)+300.)); off=mat2(cos(g),sin(g),-sin(g),cos(g))*d*(1.+k*(1.1+1.3*r))-d; alpha=clamp(u*4.,0.,1.)*(.4+.6*e); light=.80+.24*sin(w*(1.4+3.2*r)+r2*40.); s=mix(.75,1.,e);
  }
  vec2 p=vec2((at.x+off.x-cam.x)*cam.z+cam.w,(at.y+off.y-cam.y)*cam.z+cam.y), q=corner*(size*s*cam.z/.8*1.02); q.x*=sx;
  vec2 from=p-hand.xy; float push=still>.5?0.:hand.z*exp(-dot(from,from)/(hand.w*hand.w))*clamp(size/24.,.25,1.3); p+=from/max(length(from),1.)*push; an+=push*.012;
  q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an)); uv=corner*1.02+.5; cell=vec2(mod(kind,5.),floor(kind/5.));
  gl_Position=alpha<=0.?vec4(2.,2.,2.,1.):vec4((p+q-fr.xy)/fr.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const PIECE_FS = HEAD + `
uniform sampler2D art; uniform float shade; uniform vec3 accent; uniform int move; uniform float t; in vec2 uv; flat in vec2 cell; in vec3 colour; in float alpha; in float light; flat in float seed; out vec4 o;
void main(){
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) discard;
  vec4 x=texture(art,(cell+clamp(uv,.004,.996))/vec2(5.,4.));
  if(move==3){ o=vec4(mix(colour,vec3(max(colour.r,max(colour.g,colour.b))),x.b*.5)*x.g*alpha*light,0.); return; }
  float l=x.r*1.6, a=x.g*alpha, s=x.a*shade*alpha; if(move==4) l=mix(1.02,l,.45+.55*light); else l*=light; vec3 c=mix(colour,accent,x.b)*l;
  if(move==4){ float g=pow(max(0.,sin(t*(1.3+1.5*seed)+seed*40.)),mix(60.,26.,light)); c*=1.+.34*light*sin(dot(uv-.5,vec2(8.,6.))+t*1.8+seed*20.); c+=g*(1.-smoothstep(.05,.5,length(uv-.5)))*(.5+.6*light); }
  o=vec4(c*a,1.-(1.-s)*(1.-a));
}`;
// Words on a puffy heart that turns and beats.
const HEART_VS = HEAD + `
layout(location=0) in vec2 corner; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec3 c;
uniform float t; uniform float turn; uniform vec4 fr; uniform vec3 cam; uniform vec2 grid; uniform float ratio; out vec2 uv; flat out vec2 cell; out vec3 colour; out float alpha;
void main(){
  float u=clamp((t-c.x)/c.y,0.,1.), e=1.-pow(1.-u,3.), beat=smoothstep(5.2,6.,t)*(pow(max(0.,sin(t*3.6)),10.)+.5*pow(max(0.,sin(t*3.6-.9)),10.));
  vec3 p=a.xyz*(1.+.055*beat)*(1.+(1.-e)*1.5), q=vec3(p.x*cos(turn)+p.z*sin(turn),p.y,-p.x*sin(turn)+p.z*cos(turn));
  float f=900./(900.-q.z), h=a.w*f*cam.z; vec2 at=cam.xy+q.xy*f*cam.z+corner*vec2(h*ratio,h);
  uv=corner+.5; cell=vec2(mod(b.x,grid.x),floor(b.x/grid.x)); colour=b.yzw*mix(.2,1.12,smoothstep(-90.,110.,q.z))*(1.+.35*beat); alpha=e;
  gl_Position=u<=0.?vec4(2.,2.,2.,1.):vec4((at-fr.xy)/fr.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
// Small photos in a grid; from far away each takes the colour of its spot in the big picture.
const TILE_VS = HEAD + `
layout(location=0) in vec2 corner; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec3 c;
uniform vec4 cam; uniform vec4 fr; uniform vec2 grid; out vec2 uv; flat out vec2 cell; out vec3 colour; out vec2 spot; flat out float strong;
void main(){ vec2 p=vec2((a.x-cam.x)*cam.z+cam.w,(a.y-cam.y)*cam.z+cam.y)+corner*a.z*cam.z*mix(1.01,.97,smoothstep(3.,9.,cam.z)); uv=corner+.5; spot=(a.xy+corner*a.z)/vec2(${W}.,${H}.); strong=c.x; cell=vec2(mod(b.x,grid.x),floor(b.x/grid.x)); colour=b.yzw;
  gl_Position=vec4((p-fr.xy)/fr.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); }`;
const TILE_FS = HEAD + `
uniform sampler2D art; uniform sampler2D face; uniform vec2 grid; uniform float far; in vec2 uv; flat in vec2 cell; in vec3 colour; in vec2 spot; flat in float strong; out vec4 o;
void main(){ vec3 x=texture(art,(cell+clamp(uv,.01,.99))/grid).rgb; float l=dot(x,vec3(.299,.587,.114)); vec3 f=mix(colour,texture(face,spot).rgb,.7); o=vec4(mix(x,f*(.62+.76*l),far*strong),1.); }`;
// Letters: the same idea, flat and glowing.
const LETTER_VS = HEAD + `
layout(location=0) in vec2 corner; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec3 c;
uniform float t; uniform vec4 cam; uniform vec4 fr; uniform vec2 grid; out vec2 uv; flat out vec2 cell; out vec3 colour; out float alpha;
void main(){
  float u=clamp((t-c.x)/c.y,0.,1.), wave=.5+.5*sin(1.9*t-a.x*.012-a.y*.009);
  vec2 p=vec2((a.x-cam.x)*cam.z+cam.w,(a.y-cam.y)*cam.z+cam.y)+corner*a.z*cam.z;
  p.y+=(1.-u)*(1.-u)*6.*cam.z; uv=corner+.5; cell=vec2(mod(b.x,grid.x),floor(b.x/grid.x)); colour=b.yzw*(.90+.16*wave*step(6.5,t)); alpha=u;
  gl_Position=u<=0.?vec4(2.,2.,2.,1.):vec4((p-fr.xy)/fr.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const LETTER_FS = HEAD + `
uniform sampler2D art; uniform vec2 grid; in vec2 uv; flat in vec2 cell; in vec3 colour; in float alpha; out vec4 o;
void main(){ float a=texture(art,(cell+clamp(uv,.01,.99))/grid).r*alpha; o=vec4(colour*a,a); }`;
// Whole-picture layers: paper, night, glow, captions, the card, darker corners.
const LAYER_VS = HEAD + `layout(location=0) in vec2 corner; uniform vec4 box; uniform vec4 fr; out vec2 uv; out vec2 px;
void main(){ uv=corner+.5; px=box.xy+uv*box.zw; gl_Position=vec4((px-fr.xy)/fr.zw*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); }`;
const LAYER_FS = HEAD + `uniform sampler2D art; uniform int what; uniform float alpha; uniform vec4 cam; in vec2 uv; in vec2 px; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  if(what==0){ float g=(n(px*.9)-.5)*.022+(n(px*.018)-.5)*.022; o=vec4(vec3(.955,.930,.885)+g,1.); }
  else if(what==1){ float d=distance(px,vec2(360.,470.))/820.; o=vec4(mix(vec3(.105,.045,.095),vec3(.035,.014,.045),clamp(d,0.,1.)),1.); }
  else if(what==2){ vec4 c=texture(art,uv); o=c*alpha; }
  else if(what==5){ float y=px.y/1280., m=exp(-pow((px.x*.55+px.y*.42-520.)/230.,2.)), c=n(px*.006)*.6+n(px*.014)*.4; vec3 q=mix(vec3(.020,.024,.085),vec3(.060,.048,.150),y)+vec3(.085,.060,.150)*m*c+vec3(.05,.02,.06)*pow(c,3.); o=vec4(q,1.); }
  else if(what==6){ float d=distance(px,vec2(360.,500.))/860.; o=vec4(mix(vec3(.130,.040,.085),vec3(.030,.010,.026),clamp(d,0.,1.))*(1.+(n(px*.5)-.5)*.10),1.); }
  else if(what==7){ float y=px.y/1280.; vec3 q=mix(vec3(.700,.850,.930),vec3(.985,.945,.865),smoothstep(0.,.9,y)); q+=(smoothstep(.45,.85,n(px*.0045+vec2(3.,0.))*.65+n(px*.011)*.35))*.10; o=vec4(q+(n(px*.9)-.5)*.014,1.); }
  else if(what==8){ float g=(n(px*.9)-.5)*.020+(n(px*.018)-.5)*.022; o=vec4(vec3(.985,.895,.890)+g,1.); }
  else if(what==10){ float d=distance(px,vec2(360.,470.)); o=vec4(vec3(.42,.05,.13)*exp(-pow(d/300.,2.))*alpha,0.); }
  else if(what==9){ float g=(n(px*.9)-.5)*.018+(n(px*.018)-.5)*.018; o=vec4(vec3(.988,.968,.925)+g,1.); }
  else if(what==11){ float d=distance(px,vec2(360.,470.))/820., e=smoothstep(0.,150.,px.x)*(1.-smoothstep(570.,720.,px.x)); o=vec4(mix(vec3(.105,.045,.095),vec3(.035,.014,.045),clamp(d,0.,1.)),1.)*(1.-e); }
  else if(what==12){ vec2 d=(uv-.5)*2.; o=vec4(vec3(1.-.13*clamp(length(d)-.75,0.,1.)),1.); }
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
  const flower = build(FLOWER_VS, FLOWER_FS), letter = build(LETTER_VS, LETTER_FS), piece = build(PIECE_VS, PIECE_FS), heart = build(HEART_VS, LETTER_FS), tile = build(TILE_VS, TILE_FS), layer = build(LAYER_VS, LAYER_FS);
  const square = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  const group = () => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, square); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[1, 4, 0], [2, 4, 4], [3, 3, 8]].forEach(([loc, size, from]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, FIELDS * 4, from * 4); gl.vertexAttribDivisor(loc, 1); });
    gl.bindVertexArray(null);
    return { vao, count: 0, set(data, use) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); this.count = data.length / FIELDS; } };
  };
  let fr = [0, 0, W, H], wind = null, gale = 0, hand = [0, 0, 0, 1]; // the part of the picture on the canvas, the clock of the wind when it isn't the film's, and a hand that parts the flowers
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

  // A picture of pieces: top half shade, outline and accent; bottom half the soft shadow.
  const pieceSheet = async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = Object.assign(document.createElement("canvas"), { width: 1280, height: 2048 }), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const top = g.getImageData(0, 0, 1280, 1024).data, low = g.getImageData(0, 1024, 1280, 1024).data;
    for (let i = 0; i < top.length; i += 4) top[i + 3] = low[i];
    return texture(new Uint8Array(top.buffer), { w: 1280, h: 1024, mip: true });
  };
  const flowers = await pieceSheet(files.flowers);
  let pieces = null, loading = null; // loaded when one of the other styles is used for the first time

  const many = group(), few = group(), corners = group(), letters = group(), field = group(); // field: what grows beside the picture when the canvas shows more than it
  let plan = null, words = null, art = {}, extra = {}; // extra: pictures that belong to one style, such as the paper of the bouquet
  const LEAF = KINDS.leaf[0] + 1, ROSE = KINDS.rose[0];

  // Loose petals in the wind.
  const d = dice(5), petals = Array.from({ length: 46 }, () => ({ x: d.between(-900, W), y: d.between(-60, H * 0.95), v: d.between(120, 230), s: d.between(13, 30), w: d.between(0, 6.28), c: d.pick([[1, 0.72, 0.72], [1, 0.92, 0.86], [0.95, 0.42, 0.46], [0.99, 0.8, 0.62]]) }));

  const GROUND = new Set([0, 1, 3, 5, 6, 7, 8, 9, 10, 11]); // these fill the canvas, whatever part of the picture it shows
  const layerDraw = (what, { tex = null, alpha = 1, box = GROUND.has(what) ? fr : [0, 0, W, H], cam = [0, 0, 1, 0], mode = "over" } = {}) => {
    gl.useProgram(layer.p); gl.uniform4f(layer.at.fr, ...fr); gl.bindVertexArray(plain);
    if (mode === "times") gl.blendFunc(gl.ZERO, gl.SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (tex) gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(layer.at.what, what === 3 && fr[2] > W ? 12 : what); gl.uniform1f(layer.at.alpha, alpha); gl.uniform4f(layer.at.box, ...box); gl.uniform4f(layer.at.cam, ...cam);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const flowerDraw = (set, t, cam, still = 0, shade = 0.55) => {
    if (!set.count) return;
    gl.useProgram(flower.p); gl.bindVertexArray(set.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, flowers);
    gl.uniform1f(flower.at.t, t); gl.uniform1f(flower.at.w, wind ?? t); gl.uniform1f(flower.at.gale, gale); gl.uniform4f(flower.at.fr, ...fr); gl.uniform4f(flower.at.hand, ...hand); gl.uniform4f(flower.at.cam, ...cam); gl.uniform1f(flower.at.still, still); gl.uniform1f(flower.at.shade, shade);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
  };
  const MOVE = { hearts: 1, butterflies: 2, stars: 3, diamonds: 4, confetti: 5 };
  const pieceDraw = (set, t, cam, name, still = 0, shade = 0.5) => {
    if (!set.count) return;
    gl.useProgram(piece.p); gl.bindVertexArray(set.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, pieces);
    gl.uniform1f(piece.at.t, t); gl.uniform1f(piece.at.w, wind ?? t); gl.uniform4f(piece.at.fr, ...fr); gl.uniform4f(piece.at.hand, ...hand); gl.uniform4f(piece.at.cam, ...cam); gl.uniform1f(piece.at.still, still); gl.uniform1i(piece.at.move, MOVE[name]); gl.uniform1f(piece.at.shade, shade); gl.uniform3f(piece.at.accent, 0.13, 0.07, 0.1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
  };
  const one = (x, y, size, turn, cell, colour, alpha = 1, wide = 1) => [x, y, size, turn, cell, ...colour, alpha, wide, 0];
  const row = (x, y, size, turn, kind, colour, alpha = 1) => [x, y, size, turn, kind, ...colour, alpha, 1, 0];

  // What sits on the corners of the card: x, y, size, turn, cell, colour.
  const CORNERS = {
    butterflies: [[126, 1004, 104, -0.5, 0, [0.98, 0.58, 0.2]], [164, 960, 62, 0.5, 1, [0.33, 0.55, 0.98]], [590, 1124, 96, 0.4, 1, [0.33, 0.55, 0.98]], [552, 1162, 56, -0.4, 2, [1, 0.95, 0.86]]],
    hearts: [[126, 1006, 92, -0.35, 5, [0.93, 0.2, 0.34]], [160, 962, 54, 0.3, 4, [1, 0.6, 0.66]], [588, 1124, 88, 0.3, 4, [0.86, 0.12, 0.28]], [552, 1162, 50, -0.3, 7, [1, 0.72, 0.76]]],
    diamonds: [[126, 1006, 86, 0.2, 8, [1, 1, 1]], [166, 966, 52, 0.7, 10, [0.86, 0.14, 0.32]], [590, 1124, 82, 0.4, 9, [1, 0.72, 0.78]], [552, 1160, 50, 0.1, 8, [1, 1, 1]]],
    confetti: [[124, 1008, 62, 0.5, 15, [1, 0.36, 0.47]], [160, 968, 46, 0.2, 16, [0.3, 0.66, 1]], [110, 1052, 48, 1.1, 18, [0.45, 0.82, 0.6]], [590, 1122, 60, -0.5, 17, [1, 0.8, 0.27]], [556, 1160, 44, 0.3, 19, [0.74, 0.48, 0.94]], [612, 1078, 40, 0.9, 15, [0.3, 0.66, 1]]],
    stars: [],
  };
  function card(t, name) {
    const k = ease((t - 7.7) / 0.75);
    if (k <= 0) return;
    layerDraw(2, { tex: art.card, alpha: Math.min(1, k * 1.6), box: [0, (1 - k) * 170, W, H] });
    const spots = [[128, 1004, 84, 0.3, ROSE, [0.93, 0.25, 0.33]], [118, 1050, 58, 1.2, KINDS.five[0], [1, 0.8, 0.76]], [160, 972, 54, 2.6, LEAF, [0.52, 0.66, 0.48]], [586, 1126, 88, 2, KINDS.peony[0], [1, 0.62, 0.62]], [604, 1080, 60, 0.5, KINDS.daisy[0], [1, 0.99, 0.95]], [560, 1158, 56, -0.6, LEAF, [0.52, 0.66, 0.48]]];
    const out = [];
    spots.forEach((s, n) => { const q = clamp((t - 8.25 - n * 0.08) / 0.6, 0, 1); if (q > 0) out.push(...row(s[0], s[1], s[2] * Math.max(0, spring(q)), s[3] + (1 - q) * 1.2 + 0.04 * Math.sin(t * 2 + n), s[4], s[5], clamp(q * 3, 0, 1))); });
    if (name) {
      const mine = []; CORNERS[name].forEach((c, n) => { const q = clamp((t - 8.25 - n * 0.08) / 0.6, 0, 1); if (q > 0) mine.push(...one(c[0], c[1], c[2] * Math.max(0, spring(q)), c[3] + (1 - q) * 1.2 + 0.04 * Math.sin(t * 2 + n), c[4], c[5], clamp(q * 3, 0, 1), name === "butterflies" ? 0.82 + 0.18 * Math.cos(t * 2.4 + n * 2) : 1)); });
      if (mine.length) { corners.set(new Float32Array(mine), gl.DYNAMIC_DRAW); pieceDraw(corners, t, [0, 0, 1, 0], name, 1, 0.6); }
      return;
    }
    if (out.length) { corners.set(new Float32Array(out), gl.DYNAMIC_DRAW); flowerDraw(corners, t, [0, 0, 1, 0], 1, 0.6); }
  }
  // Our name: small in the corner while the film runs, then readable under the card. Once it can be bought, a film that isn't paid for
  // also has it across the whole picture, so that a screenshot of it is worth nothing. With a pass there is none of this.
  // A film can start with the photo itself. It lies exactly where the pieces will land, comes from a little closer, and is gone once they cover it.
  let open = null; // { tex, box, closer }
  const LEAVES = { flowers: [5.5, 0.7], hearts: [5.1, 0.8], diamonds: [4.6, 0.9], butterflies: [3.9, 1.5], confetti: [3.4, 1.5], stars: [2.3, 2] }; // when the photo starts to fade, and for how long
  const closer = (t) => (open ? open.closer * (1 - ease((t - 0.1) / 3.4)) : 0);
  const opening = (t, name, [fx, fy, z, mid]) => {
    const a = open ? 1 - ease((t - LEAVES[name][0]) / LEAVES[name][1]) : 0, [x, y, w, h] = open ? open.box : [];
    if (a > 0) layerDraw(2, { tex: open.tex, alpha: a, box: [(x - fx) * z + mid, (y - fy) * z + fy, w * z, h * z] });
  };
  const mark = (t) => { if (!art.mark) return; const k = ease((t - 8.5) / 0.6); if (k < 1) layerDraw(2, { tex: art.mark, box: [W - 262, H - 74, 240, 56], alpha: 1 - k }); if (k > 0) layerDraw(2, { tex: art.sign, box: [W / 2 - 270, 1172, 540, 84], alpha: k }); if (art.cover) layerDraw(2, { tex: art.cover, alpha: ease((t - 1) / 2.4) }); };

  function drawFlowers(t) {
    layerDraw(0);
    const [fx, fy0] = plan.focus, fy = fy0 + 40, z = 1.17 + closer(t) - 0.17 * ease((t - 3.4) / 4.2) + 0.055 * ease((t - 8.6) / 4.4), mid = fx + (W / 2 - fx) * ease((t - 3) / 3), cam = [fx, fy, z, mid];
    opening(t, "flowers", cam);
    flowerDraw(field, t, cam); flowerDraw(many, t, cam);
    // The first rose opens alone, then flies to its place; after a photo it is the last one to open. Petals drift past.
    const out = [], a = clamp((t + 0.45) / 1.05, 0, 1), m = ease((t - 2.55) / 1.35), ex = (plan.rose[0] - fx) * z + mid, ey = (plan.rose[1] - fy) * z + fy;
    if (open) { const q = clamp((t - 5.9) / 0.7, 0, 1); if (q > 0) out.push(...row(ex, ey, plan.roseSize * z * Math.max(0, spring(q)), 2.55 - (1 - q) * 1.2 + 0.03 * Math.sin(t * 1.7), ROSE, [0.93, 0.25, 0.33])); }
    else out.push(...row(W / 2 + (ex - W / 2) * m, 560 + (ey - 560) * m - 90 * Math.sin(Math.PI * m), 455 * Math.max(0, spring(a, 1.1)) * (1 + 0.012 * Math.sin(t * 2.2)) * (1 - m) + plan.roseSize * z * m, 0.35 - (1 - a) * 1.3 + m * 2.2 + 0.03 * Math.sin(t * 1.7), ROSE, [0.93, 0.25, 0.33]));
    if (t > 6.2) { const s = t - 6.2, q = clamp(s, 0, 1) * (1 - clamp((t - 11.6) / 1, 0, 1) * 0.4); for (const p of petals) { const x = p.x + p.v * s * 1.15; if (x > fr[0] - 40 && x < fr[0] + fr[2] + 40) out.push(...row(x, p.y + 34 * Math.sin(s * 1.5 + p.w) + s * 16, p.s * (0.55 + 0.45 * Math.abs(Math.cos(s * 2.1 + p.w))), p.w + s * 1.8, LEAF, p.c, 0.95 * q)); } }
    if (out.length) { few.set(new Float32Array(out), gl.DYNAMIC_DRAW); flowerDraw(few, t, [0, 0, 1, 0], 1, 0.4); }
    layerDraw(3, { mode: "times" });
    const a1 = ease((t - 0.1) / 0.45) * (1 - ease((t - 1.75) / 0.3)), a2 = ease((t - 2.05) / 0.35) * (1 - ease((t - 3.35) / 0.45));
    if (a1 > 0) layerDraw(2, { tex: art.one, alpha: a1 }); if (a2 > 0) layerDraw(2, { tex: art.two, alpha: a2 });
    card(t); mark(t);
  }

  // ground, the single piece at the start (cell, colour, size), and what drifts by at the end
  const LOOK = {
    butterflies: { ground: 7, first: [1, [0.3, 0.52, 0.98], 430], drift: 9 },
    diamonds: { ground: 6, first: [8, [1, 1, 1], 380], drift: 26 },
    hearts: { ground: 8, first: [5, [0.9, 0.14, 0.3], 400], drift: 22 },
    stars: { ground: 5, first: [13, [1, 0.96, 0.86], 620], drift: 1 },
    confetti: { ground: 9, first: [15, [1, 0.36, 0.47], 190], drift: 40 },
  };
  const wander = (() => { const q = dice(9); return Array.from({ length: 48 }, () => [q.next(), q.next(), q.next(), q.next(), q.next()]); })();
  const GAY = [[1, 0.36, 0.47], [0.31, 0.66, 1], [1, 0.8, 0.27], [0.47, 0.83, 0.61], [0.75, 0.49, 0.95], [1, 0.57, 0.24]];
  function drawPieces(t) {
    const { name } = plan, look = LOOK[name], [cell, colour, size] = look.first;
    layerDraw(look.ground);
    const [fx, fy0] = plan.focus, fy = fy0 + 40, z = 1.15 + closer(t) - 0.15 * ease((t - 3.2) / 3.6) + 0.055 * ease((t - 8.6) / 4.4), mid = fx + (W / 2 - fx) * ease((t - 3) / 3), cam = [fx, fy, z, mid];
    opening(t, name, cam);
    for (const set of [field, many]) pieceDraw(set, t, cam, name, 0, name === "diamonds" ? 0.75 : 0.5);
    const out = [], a = clamp((t + 0.45) / 1.05, 0, 1), m = ease((t - 2.2) / 1.1), fade = 1 - ease((t - 2.6) / 0.9);
    if (fade > 0 && !open) {
      const x = W / 2 + 60 * m * (name === "butterflies" ? 4 : 0), y = 560 - m * (name === "confetti" ? -500 : name === "hearts" ? 40 : 320);
      const beat = name === "hearts" ? 1 + 0.07 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 6) : 1, wide = name === "butterflies" ? 0.62 + 0.38 * Math.cos(t * 5.2) : name === "confetti" ? Math.cos(t * 1.8) : 1;
      out.push(...one(x, name === "confetti" ? 180 + 420 * clamp((t + 0.4) / 2.4, 0, 1) + 500 * m : y, size * Math.max(0, spring(a, 1.1)) * beat * (1 - 0.35 * m), (name === "confetti" ? t * 1.2 : 0.06 * Math.sin(t * 1.7)) - (1 - a) * 0.8, cell, colour, fade * (name === "stars" ? 0.85 + 0.15 * Math.sin(t * 5) : 1), wide));
    }
    if (t > 5.8 && name !== "stars" && name !== "diamonds") {
      const s = t - 5.8;
      wander.slice(0, look.drift).forEach(([q, w, e, r, k], n) => {
        if (name === "butterflies") { const x = -120 + (s * (70 + 90 * w) + q * 900) % 980, y = (n % 2 ? 60 + e * 150 : 730 + e * 150) + 40 * Math.sin(s * 1.4 + r * 6); out.push(...one(x, y, 46 + 60 * k, 0.5 + 0.35 * Math.sin(s * 1.3 + q * 6), [0, 1, 2, 3][n % 4], [[0.98, 0.58, 0.2], [0.33, 0.55, 0.98], [1, 0.95, 0.86], [0.99, 0.8, 0.33]][n % 4], clamp(s * 2, 0, 1), 0.3 + 0.7 * Math.abs(Math.cos(s * (7 + 3 * q) + r * 6)))); }
        if (name === "hearts") { const y = H + 40 - ((s * (110 + 90 * w) + q * 1400) % 1400); out.push(...one(40 + e * 640 + 30 * Math.sin(s + r * 6), y, 18 + 26 * k, 0.3 * Math.sin(s * 1.2 + q * 6), n % 3 ? 5 : 4, [[0.93, 0.2, 0.34], [1, 0.6, 0.66], [1, 0.78, 0.8]][n % 3], 0.95 * clamp(s * 2, 0, 1))); }
        if (name === "confetti") { const y = -40 + ((s * (150 + 120 * w) + q * 1400) % 1400); out.push(...one(20 + e * 680 + 24 * Math.sin(s * 1.6 + r * 6), y, 16 + 20 * k, s * (1 + 2 * q) + r * 6, 15 + (n % 5), GAY[n % 6], clamp(s * 2, 0, 1), Math.cos(s * (3 + 3 * w) + r * 6))); }
      });
    }
    if (out.length) { few.set(new Float32Array(out), gl.DYNAMIC_DRAW); pieceDraw(few, t, [0, 0, 1, 0], name, 1, name === "stars" ? 0 : 0.4); }
    if (t > 3.6 && (name === "diamonds" || name === "stars")) {
      // flashes of light on the diamonds, a shooting star in the sky
      const fl = [], s = t - 3.6;
      if (name === "diamonds") wander.slice(0, look.drift).forEach(([q, w, e, r, k]) => { const v = Math.pow(Math.max(0, Math.sin(s * (0.9 + 0.9 * q) + r * 20)), 22); if (v > 0.02) fl.push(...one(40 + w * 640, 90 + e * 820, (110 + 130 * k) * (0.5 + 0.5 * v), 0.2 * q, 13, [1, 0.97, 0.94], v)); });
      else for (const [from, x0, y0] of [[2.9, 80, 90], [6.3, 420, 40]]) { const q = (s - from) / 0.9; if (q > 0 && q < 1) for (let n = 0; n < 26; n++) { const b = q - n * 0.012; if (b > 0) fl.push(...one(x0 + b * 420, y0 + b * 210, 26 * (1 - n / 28), 0, 12, [0.8, 0.88, 1], (1 - n / 26) * (1 - q) * 1.1)); } }
      if (fl.length) { few.set(new Float32Array(fl), gl.DYNAMIC_DRAW); pieceDraw(few, t, [0, 0, 1, 0], "stars", 1, 0); }
    }
    layerDraw(3, { mode: "times" });
    const a1 = ease((t - 0.1) / 0.45) * (1 - ease((t - 1.75) / 0.3)), a2 = ease((t - 2.05) / 0.35) * (1 - ease((t - 3.55) / 0.45));
    if (a1 > 0) layerDraw(2, { tex: art.one, alpha: a1 }); if (a2 > 0) layerDraw(2, { tex: art.two, alpha: a2 });
    card(t, name); mark(t);
  }

  const keep = (set) => { for (const k of Object.keys(extra)) gl.deleteTexture(extra[k]); extra = {}; for (const [k, c] of Object.entries(set)) if (c) extra[k] = texture(c, { mip: k === "tiles" || k === "phrases", deepest: 3 }); };

  function drawBouquet(t) {
    layerDraw(8);
    const [fx, fy] = plan.focus, z = 0.98 + 0.06 * ease((t - 7.6) / 5), cam = [fx, fy, z, fx], rise = (1 - ease((t - 1.9) / 1.1)) * 760, at = (dy, k = 1) => [(0 - fx) * z * k + fx, (0 - fy) * z * k + fy + dy, W * z * k, H * z * k];
    if (t > 1.9) layerDraw(2, { tex: extra.back, box: at(rise) });
    flowerDraw(many, t, cam, 0, 0.6);
    if (t > 1.9) layerDraw(2, { tex: extra.front, box: at(rise) });
    const out = [], a = clamp((t + 0.45) / 1.05, 0, 1), m = ease((t - 2.2) / 1.1), c = plan.petal;
    if (m < 1) out.push(...row(360, 560 - 150 * m, 455 * Math.max(0, spring(a, 1.1)) * (1 - m) + 120 * m, 0.35 - (1 - a) * 1.3 + m * 1.6, ROSE, c[0], 1 - ease((t - 3) / 0.3)));
    if (t > 6) { const s = t - 6, q = clamp(s, 0, 1); petals.slice(0, 26).forEach((p, n) => { const y = -40 + ((p.y + 60 + s * p.v * 0.55) % (H + 80)); out.push(...row(((p.x + 900) % W) + 30 * Math.sin(s * 1.3 + p.w), y, p.s * (0.5 + 0.5 * Math.abs(Math.cos(s * 2 + p.w))), p.w + s * 1.5, LEAF, c[n % c.length], 0.9 * q)); }); }
    if (out.length) { few.set(new Float32Array(out), gl.DYNAMIC_DRAW); flowerDraw(few, t, [0, 0, 1, 0], 1, 0.4); }
    if (extra.photo) { const k = clamp((t - 6.3) / 0.7, 0, 1); if (k > 0) { const s = Math.max(0, spring(k)), w = 300 * s, h = 340 * s, x = 556, y = 560; layerDraw(2, { tex: extra.photo, alpha: clamp(k * 3, 0, 1), box: [x - w / 2, y - h / 2, w, h] }); } }
    layerDraw(3, { mode: "times" });
    captions(t); card(t); mark(t);
  }
  function drawHeart(t) {
    layerDraw(1);
    layerDraw(10, { alpha: ease((t - 2.6) / 2) * (1 + 0.5 * Math.pow(Math.max(0, Math.sin(t * 3.6)), 10) * ease((t - 5.2) / 0.8)) });
    const k = ease((t - 2.1) / 3.4), z = Math.exp(Math.log(5) * (1 - k)) * (1 + 0.05 * ease((t - 8.6) / 4.4)), cam = [360, 560 + (470 - 560) * k, z];
    gl.useProgram(heart.p); gl.bindVertexArray(letters.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.bindTexture(gl.TEXTURE_2D, extra.phrases);
    gl.uniform1f(heart.at.t, t); gl.uniform4f(heart.at.fr, ...fr); gl.uniform1f(heart.at.turn, 0.78 * Math.sin((t - 2.1) * 0.62) * ease((t - 2.1) / 2.4)); gl.uniform3f(heart.at.cam, ...cam); gl.uniform2f(heart.at.grid, ...plan.grid); gl.uniform1f(heart.at.ratio, plan.ratio);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, letters.count);
    layerDraw(3, { mode: "times" });
    captions(t); card(t, "hearts"); mark(t);
  }
  function drawPhotos(t) {
    layerDraw(1);
    const k = ease((t - 2) / 4.8), z = Math.exp(Math.log(plan.near) * (1 - k)) * (1 + 0.05 * ease((t - 8.6) / 4.4)), f = plan.focus, cam = [f[0], f[1], z, f[0]], wide = plan.step * z;
    gl.useProgram(tile.p); gl.bindVertexArray(letters.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, extra.tiles);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, extra.face); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(tile.at.face, 1);
    gl.uniform4f(tile.at.cam, ...cam); gl.uniform4f(tile.at.fr, ...fr); gl.uniform2f(tile.at.grid, ...plan.grid); gl.uniform1f(tile.at.far, 0.9 * (1 - clamp((Math.log(wide) - Math.log(16)) / (Math.log(90) - Math.log(16)), 0, 1)));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, letters.count);
    const near = clamp((wide - 190) / 200, 0, 1); if (near > 0) layerDraw(2, { tex: extra.first, alpha: near, box: [(plan.start[0] - f[0]) * z + f[0] - wide / 2, (plan.start[1] - f[1]) * z + f[1] - wide / 2, wide, wide] });
    if (fr[2] > W) layerDraw(11); layerDraw(3, { mode: "times" });
    captions(t); card(t); mark(t);
  }
  function captions(t) { const a1 = ease((t - 0.1) / 0.45) * (1 - ease((t - 1.85) / 0.3)), a2 = ease((t - 2.15) / 0.35) * (1 - ease((t - 3.9) / 0.45)); if (a1 > 0) layerDraw(2, { tex: art.one, alpha: a1 }); if (a2 > 0) layerDraw(2, { tex: art.two, alpha: a2 }); }

  function drawWords(t) {
    layerDraw(1);
    const k = ease((t - 2.25) / 4.6), z = Math.exp(Math.log(words.near) * (1 - k)) * (1 + 0.05 * ease((t - 8.6) / 4.4)), f = words.focus, cam = [f[0], f[1], z, f[0] + (W / 2 - f[0]) * ease((t - 2.3) / 3) * 0];
    layerDraw(4, { tex: words.glow, alpha: 0.42 * ease((t - 3.6) / 2.6), cam });
    gl.useProgram(letter.p); gl.bindVertexArray(letters.vao); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, words.art);
    gl.uniform1f(letter.at.t, t); gl.uniform4f(letter.at.fr, ...fr); gl.uniform4f(letter.at.cam, ...cam); gl.uniform2f(letter.at.grid, ...words.grid); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, letters.count);
    if (fr[2] > W) layerDraw(11); layerDraw(3, { mode: "times" });
    const a1 = ease((t - 0.1) / 0.45) * (1 - ease((t - 1.85) / 0.3)), a2 = ease((t - 2.25) / 0.35) * (1 - ease((t - 4.35) / 0.45));
    if (a1 > 0) layerDraw(2, { tex: art.one, alpha: a1 }); if (a2 > 0) layerDraw(2, { tex: art.two, alpha: a2 });
    card(t); mark(t);
  }

  return {
    gl,
    flowers(p) { plan = p; many.set(p.data); },
    // Loads the second sheet of drawings; call it before pieces() and heart().
    async warm() { if (!pieces) pieces = await (loading ||= pieceSheet(files.pieces)); },
    pieces(p) { plan = p; many.set(p.data); },
    bouquet(p, photo) { plan = p; many.set(p.data); keep({ ...paintWrap(p), photo: photo && paintPolaroid(photo) }); },
    heart(p) { plan = p; letters.set(p.data); words = null; keep({ phrases: p.sheet }); },
    photos(p) { plan = p; letters.set(p.data); words = null; keep({ tiles: p.sheet, first: p.first, face: p.face }); },
    words(p) { words = { ...p, art: texture(p.letters, { mip: true, deepest: 4 }), glow: texture(p.light) }; letters.set(p.data); },
    // The photo to start with, from openingPicture(); null for a film that starts with a single piece.
    opening(o) { if (open) gl.deleteTexture(open.tex); open = o && { tex: texture(o.picture), box: o.box, closer: o.closer }; },
    captions({ one, two, card: cd, mark: mk, sign: sg, cover: cv }) { for (const k of Object.keys(art)) gl.deleteTexture(art[k]); art = { one: texture(one), two: texture(two), card: texture(cd), mark: mk && texture(mk), sign: sg && texture(sg), cover: cv && texture(cv) }; },
    // Shows another part of the picture (x, y, width, height), or the whole of it again.
    frame(box) { fr = box || [0, 0, W, H]; },
    field(data) { field.set(data || new Float32Array(0)); },
    air({ clock = null, blow = false, touch = null } = {}) { wind = clock; gale = blow ? 1 : 0; hand = touch || [0, 0, 0, 1]; },
    size(w, h) { if (view.width !== w || view.height !== h) { view.width = w; view.height = h; } gl.viewport(0, 0, w, h); },
    draw(scene, t) { gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, view.width, view.height); (scene === "words" ? drawWords : scene === "flowers" ? drawFlowers : scene === "bouquet" ? drawBouquet : scene === "heart" ? drawHeart : scene === "photos" ? drawPhotos : drawPieces)(t); },
  };
}

// The photo for the start of a film, painted where it lies in the picture. Around it, its own edges go on, out of focus.
// wide: the part of the picture a wide screen shows (x, y, width, height).
export function openingPicture(photo, { ox, oy, w, h }, faces, wide = null) {
  // How much closer it starts: as close as it can without cutting a face.
  const xs = faces ? faces.flat().map((p) => p[0]) : [], closer = !faces ? 0.33 : xs.length ? clamp(340 / ((Math.max(...xs) - Math.min(...xs)) / 2 + 30) - 1.17, 0, 0.33) : 0.16;
  const S = wide ? 1.3 : 1.8, X = Math.min(-80, wide ? wide[0] - 120 : 0), Y = -120, BW = Math.max(W + 80, wide ? wide[0] + wide[2] + 120 : 0) - X, BH = H + 240, make = (a, b) => Object.assign(document.createElement("canvas"), { width: Math.round(a), height: Math.round(b) });
  const put = (g, k) => { // the photo with its outermost lines drawn on to the rim
    const l = (ox - X) * k, t = (oy - Y) * k, r = l + w * k, b = t + h * k, R = BW * k, B = BH * k, pw = photo.width, ph = photo.height, e = 3;
    g.drawImage(photo, l, t, r - l, b - t);
    if (l > 0) g.drawImage(photo, 0, 0, e, ph, 0, t, l + 1, b - t); if (r < R) g.drawImage(photo, pw - e, 0, e, ph, r - 1, t, R - r + 1, b - t);
    if (t > 0) g.drawImage(g.canvas, 0, t + 1, g.canvas.width, 1, 0, 0, g.canvas.width, t + 1); if (b < B) g.drawImage(g.canvas, 0, b - 2, g.canvas.width, 1, 0, b - 1, g.canvas.width, B - b + 1);
  };
  const picture = make(BW * S, BH * S), g = picture.getContext("2d"), small = make(BW / 2, BH / 2), tiny = make(9, 16);
  const q = small.getContext("2d"), v = tiny.getContext("2d"); q.imageSmoothingQuality = v.imageSmoothingQuality = g.imageSmoothingQuality = "high";
  put(q, 0.5); v.drawImage(small, 0, 0, 9, 16); g.drawImage(tiny, 0, 0, picture.width, picture.height);
  const sharp = make(picture.width, picture.height), s = sharp.getContext("2d"), l = (ox - X) * S, t = (oy - Y) * S, r = l + w * S, b = t + h * S, soft = 60 * S;
  s.imageSmoothingQuality = "high"; s.drawImage(photo, l, t, r - l, b - t); s.globalCompositeOperation = "destination-in";
  const melt = (x0, y0, x1, y1) => { const c = s.createLinearGradient(x0, y0, x1, y1); c.addColorStop(0, "rgba(0,0,0,0)"); c.addColorStop(1, "#000"); s.fillStyle = c; s.fillRect(0, 0, sharp.width, sharp.height); };
  if (l > 0) melt(l, 0, l + soft, 0); if (t > 0) melt(0, t, 0, t + soft); if (r < sharp.width) melt(r, 0, r - soft, 0); if (b < sharp.height) melt(0, b, 0, b - soft);
  g.drawImage(sharp, 0, 0);
  return { picture, box: [X, Y, BW, BH], closer };
}

// Handwritten captions and the card, painted once.
const sheet = (s, paint) => { const c = Object.assign(document.createElement("canvas"), { width: W * s, height: H * s }), g = c.getContext("2d"); g.scale(s, s); paint(g); return c; };
const fit = (g, text, size, room, font) => { do { g.font = `700 ${size}px ${font}`; if (g.measureText(text).width <= room) break; size -= 1; } while (size > 14); return size; };
const name = (text, w, h, size, align) => {
  const c = Object.assign(document.createElement("canvas"), { width: w * 3, height: h * 3 }), g = c.getContext("2d");
  g.scale(3, 3); g.textAlign = align; g.font = `700 ${size}px Caveat, cursive`; g.fillStyle = "rgba(255,251,242,.98)"; g.shadowColor = "rgba(30,8,20,.85)"; g.shadowBlur = size * 0.36;
  for (let n = 0; n < (align === "center" ? 2 : 1); n++) g.fillText(text, align === "right" ? w - 4 : w / 2, h * 0.5 + size * 0.28);
  return c;
};
export function paintCaptions({ one, two, line1, line2, night, photo, mark = true, cover = false }, s = 1.5) {
  night ||= photo;
  const font = "Caveat, cursive", ink = night ? "#ffe9dc" : "#421e28";
  const caption = (text, size, y) => sheet(s, (g) => {
    if (photo) { const q = g.createLinearGradient(0, y - 330, 0, H); q.addColorStop(0, "rgba(14,5,17,0)"); q.addColorStop(0.6, "rgba(14,5,17,.5)"); q.addColorStop(1, "rgba(14,5,17,.66)"); g.fillStyle = q; g.fillRect(0, y - 330, W, H - y + 330); }
    else if (night) { const q = g.createLinearGradient(0, y - 150, 0, y + 110); q.addColorStop(0, "rgba(14,5,17,0)"); q.addColorStop(0.45, "rgba(14,5,17,.9)"); q.addColorStop(0.7, "rgba(14,5,17,.9)"); q.addColorStop(1, "rgba(14,5,17,0)"); g.fillStyle = q; g.fillRect(0, y - 150, W, 260); }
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
    mark: mark ? name("bloomhop.app", 240, 56, 42, "right") : null,
    sign: mark ? name("made with bloomhop.app", 540, 84, 56, "center") : null,
    cover: cover ? sheet(s, (g) => {
      g.translate(W / 2, H / 2); g.rotate(-0.42); g.textAlign = "center"; g.font = `700 90px ${font}`; g.lineWidth = 3; g.lineJoin = "round";
      for (let r = -6; r <= 6; r++) for (let c = -2; c <= 2; c++) { const x = c * 372 + (r % 2 ? 186 : 0), y = r * 138; g.strokeStyle = "rgba(52,12,32,.42)"; g.strokeText("bloomhop", x, y); g.fillStyle = "rgba(255,251,242,.6)"; g.fillText("bloomhop", x, y); }
    }) : null,
  };
}

// The paper around the bouquet, folded and tied, painted once.
function paintWrap({ paper, ribbon }, s = 1.5) {
  const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))); return `rgb(${c})`; };
  const path = (g, pts) => { g.beginPath(); pts.forEach((p, n) => (n ? (p.length === 2 ? g.lineTo(...p) : g.quadraticCurveTo(...p)) : g.moveTo(...p))); g.closePath(); };
  const shade = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, k]) => q.addColorStop(at, mix(paper, k))); return q; };
  const fold = (g, pts, fill, blur = 16) => { g.save(); g.shadowColor = "rgba(60,20,30,.34)"; g.shadowBlur = blur * s; g.shadowOffsetY = 6 * s; g.fillStyle = fill; path(g, pts); g.fill(); g.restore(); };
  const crease = (g, x0, y0, x1, y1, dark = 0.1) => { g.strokeStyle = `rgba(70,30,20,${dark})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = "rgba(255,255,255,.32)"; g.beginPath(); g.moveTo(x0 + 2, y0); g.lineTo(x1 + 2, y1); g.stroke(); };
  return {
    back: sheet(s, (g) => {
      fold(g, [[330, 800], [64, 452], [96, 300], [150, 372], [212, 196], [292, 250], [360, 166], [430, 252], [512, 192], [574, 374], [628, 304], [656, 452], [392, 800]], shade(g, 60, 200, 660, 760, [[0, 0.24], [0.45, 0.06], [1, -0.16]]), 24);
      crease(g, 340, 790, 212, 200); crease(g, 380, 790, 512, 196); crease(g, 352, 790, 96, 304, 0.07); crease(g, 370, 790, 628, 308, 0.07);
    }),
    front: sheet(s, (g) => {
      fold(g, [[330, 806], [272, 968], [300, 984], [336, 958], [360, 990], [392, 958], [424, 982], [452, 964], [392, 806]], shade(g, 270, 800, 450, 990, [[0, -0.14], [0.5, 0.06], [1, -0.18]]));
      crease(g, 348, 812, 322, 968); crease(g, 372, 812, 396, 962);
      fold(g, [[656, 452], [392, 812], [328, 812], [300, 742], [430, 640, 560, 540]], shade(g, 656, 452, 320, 780, [[0, 0.20], [0.55, 0.02], [1, -0.20]]));
      crease(g, 640, 470, 372, 800, 0.12);
      fold(g, [[64, 452], [328, 812], [394, 812], [430, 736], [290, 650, 166, 540]], shade(g, 64, 452, 410, 780, [[0, 0.30], [0.55, 0.10], [1, -0.12]]));
      crease(g, 84, 474, 350, 800, 0.12); crease(g, 168, 542, 380, 796, 0.07);
      // the ribbon with its bow
      const silk = (x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); [[0, -0.18], [0.3, 0.22], [0.55, 0], [0.8, 0.28], [1, -0.22]].forEach(([at, k]) => q.addColorStop(at, mix(ribbon, k))); return q; };
      const loop = (pts, grad) => { g.save(); g.shadowColor = "rgba(50,10,20,.36)"; g.shadowBlur = 10 * s; g.shadowOffsetY = 4 * s; g.fillStyle = grad; g.beginPath(); g.moveTo(...pts[0]); for (let n = 1; n < pts.length; n += 3) g.bezierCurveTo(...pts[n], ...pts[n + 1], ...pts[n + 2]); g.closePath(); g.fill(); g.restore(); };
      loop([[352, 812], [318, 860], [300, 905], [262, 938], [278, 938], [290, 930], [298, 944], [334, 912], [356, 870], [368, 820]], silk(260, 940, 370, 810));
      loop([[366, 812], [398, 858], [420, 900], [462, 930], [444, 934], [434, 928], [428, 944], [390, 910], [366, 868], [354, 820]], silk(360, 810, 464, 940));
      loop([[360, 812], [300, 742], [196, 742], [206, 806], [214, 858], [308, 852], [360, 812]], silk(200, 760, 360, 830));
      loop([[360, 812], [420, 742], [524, 742], [514, 806], [506, 858], [412, 852], [360, 812]], silk(360, 830, 520, 760));
      g.fillStyle = "rgba(40,6,16,.28)"; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(360 + k * 84, 802, 44, 15, k * 0.12, 0, 7); g.fill(); }
      loop([[336, 796], [346, 784], [374, 784], [384, 796], [390, 812], [388, 826], [382, 834], [372, 842], [348, 842], [338, 834], [332, 826], [330, 812], [336, 796]], silk(334, 790, 386, 840));
    }),
  };
}
// A small instant photo with the face in it.
function paintPolaroid(photo) {
  const c = Object.assign(document.createElement("canvas"), { width: 600, height: 680 }), g = c.getContext("2d");
  g.translate(300, 340); g.rotate(0.12); g.shadowColor = "rgba(40,10,24,.5)"; g.shadowBlur = 34; g.shadowOffsetY = 12; g.fillStyle = "#fffdf7"; g.beginPath(); g.roundRect(-214, -252, 428, 504, 10); g.fill(); g.shadowColor = "transparent"; g.imageSmoothingQuality = "high"; g.drawImage(photo, -190, -228, 380, 380);
  return c;
}
