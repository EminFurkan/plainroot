// Decides where every flower (or letter) goes, how big it is and what colour it has,
// so that together they show the photo. No drawing here. All sizes are for a 720 x 1280 picture.

export const W = 720, H = 1280;
const N = W * H;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Random numbers that come out the same every time for the same seed.
export function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (lo, hi) => lo + (hi - lo) * next();
  const bell = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(6.283185307 * next());
  const pick = (list) => list[Math.floor(next() * list.length)];
  return { next, between, bell, pick };
}

// Gaussian blur in two passes.
function blur(src, sigma, w = W, h = H) {
  const r = Math.max(1, Math.ceil(sigma * 2.6)), k = new Float32Array(2 * r + 1);
  let sum = 0;
  for (let i = -r; i <= r; i++) sum += k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  const mid = new Float32Array(src.length), out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[row + clamp(x + i, 0, w - 1)] * k[i + r];
      mid[row + x] = s;
    }
  }
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let i = -r; i <= r; i++) {
      const from = clamp(y + i, 0, h - 1) * w, f = k[i + r];
      for (let x = 0; x < w; x++) out[row + x] += mid[from + x] * f;
    }
  }
  return out;
}

// More contrast in each part of the picture, so that small features survive as flowers.
function localContrast(lum, cols = 6, rows = 8, limit = 2.2) {
  const tw = W / cols, th = H / rows, area = tw * th, cap = Math.max(1, (limit * area) / 256);
  const maps = [];
  for (let ty = 0; ty < rows; ty++)
    for (let tx = 0; tx < cols; tx++) {
      const bins = new Float32Array(256), map = new Float32Array(256);
      for (let y = ty * th; y < (ty + 1) * th; y++)
        for (let x = tx * tw; x < (tx + 1) * tw; x++) bins[clamp(Math.round(lum[y * W + x] * 255), 0, 255)]++;
      let extra = 0;
      for (let i = 0; i < 256; i++) if (bins[i] > cap) { extra += bins[i] - cap; bins[i] = cap; }
      let sum = 0;
      for (let i = 0; i < 256; i++) { sum += bins[i] + extra / 256; map[i] = clamp(sum / area, 0, 1); }
      maps.push(map);
    }
  const out = new Float32Array(N);
  for (let y = 0; y < H; y++) {
    const fy = y / th - 0.5, y0 = Math.floor(fy), wy = fy - y0, a = clamp(y0, 0, rows - 1), b = clamp(y0 + 1, 0, rows - 1);
    for (let x = 0; x < W; x++) {
      const fx = x / tw - 0.5, x0 = Math.floor(fx), wx = fx - x0, c = clamp(x0, 0, cols - 1), d = clamp(x0 + 1, 0, cols - 1);
      const v = clamp(Math.round(lum[y * W + x] * 255), 0, 255);
      out[y * W + x] = (maps[a * cols + c][v] * (1 - wx) + maps[a * cols + d][v] * wx) * (1 - wy) + (maps[b * cols + c][v] * (1 - wx) + maps[b * cols + d][v] * wx) * wy;
    }
  }
  return out;
}

// Points of Google's face mesh that outline each feature.
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const EYES = [[33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]];
const BROWS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];
const LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
const NOSE = [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 327, 129, 358, 48, 278];
const CHEEKS = [50, 101, 118, 205, 425, 330, 347, 280, 151, 9, 108, 337];

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop(); out.push(q); }
    out.pop();
    return out;
  };
  return half(p).concat(half(p.reverse()));
}

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const median = (list) => { const s = Float32Array.from(list).sort(); return s.length ? s[s.length >> 1] : 0; };

// Where the photo sits in the frame. faces: lists of [x, y] in the photo's pixels. subject: [x0, y0, x1, y1] when there is no face.
export function frameOf(photo, faces, subject) {
  const pw = photo.width, ph = photo.height;
  let scale, ox, oy;
  if (faces.length) {
    const b = faces.map(boxOf), x0 = Math.min(...b.map((v) => v[0])), x1 = Math.max(...b.map((v) => v[2])), y0 = Math.min(...b.map((v) => v[1])), y1 = Math.max(...b.map((v) => v[3]));
    const tall = Math.max(...b.map((v) => v[3] - v[1]));
    const room = (ph - (y0 + y1) / 2) / tall, short = clamp((1.42 - room) / 0.5, 0, 1), size = 305 + 95 * short, mid = 430 + 85 * short;
    scale = Math.min(size / tall, 540 / (x1 - x0), 430 / (y1 - y0));
    ox = W / 2 - ((x0 + x1) / 2) * scale;
    oy = mid - ((y0 + y1) / 2) * scale;
  } else if (subject) {
    const [x0, y0, x1, y1] = subject;
    scale = Math.min(660 / (x1 - x0), 780 / (y1 - y0));
    ox = W / 2 - ((x0 + x1) / 2) * scale;
    oy = Math.min(520 - ((y0 + y1) / 2) * scale, 950 - y1 * scale + 40);
  } else {
    // Nobody in it, or a pet: an oval medallion with the shape of the photo.
    const shape = clamp(pw / ph, 0.76, 1.3), rx = shape > 0.8 ? 330 : 312, ry = Math.min(405, rx / shape);
    scale = Math.max((2 * rx + 8) / pw, (2 * ry + 8) / ph);
    ox = W / 2 - (pw * scale) / 2;
    oy = 480 - (ph * scale) / 2;
    return { scale, ox, oy, w: pw * scale, h: ph * scale, oval: [rx, ry, 480] };
  }
  return { scale, ox, oy, w: pw * scale, h: ph * scale };
}
const boxOf = (f) => { const xs = f.map((p) => p[0]), ys = f.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };

// Puts the photo into the frame and sorts it into parts: garden 0, clothes 1, hair 2, skin 3, face 4, eyes and mouth 5.
// photo: canvas. mask: canvas in frame pixels whose alpha is the cut-out, or null. faces: lists of [x, y] in the photo's pixels.
const breathe = () => new Promise((r) => setTimeout(r));
export async function readPhoto(photo, frame, mask, faces) {
  let face = faces.length > 0;
  const { scale, ox, oy } = frame;
  const draw = (src, x, y, w, h) => {
    const c = canvas(W, H), g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high";
    g.drawImage(src, x, y, w, h);
    return g.getImageData(0, 0, W, H).data;
  };
  const px = draw(photo, ox, oy, frame.w, frame.h), cut = mask ? draw(mask, 0, 0, W, H) : null;
  const red = new Float32Array(N), green = new Float32Array(N), blue = new Float32Array(N), raw = new Float32Array(N), sat = new Float32Array(N), person = new Float32Array(N);
  for (let i = 0, j = 0; i < N; i++, j += 4) {
    const r = px[j] / 255, g = px[j + 1] / 255, b = px[j + 2] / 255, hi = Math.max(r, g, b);
    red[i] = r; green[i] = g; blue[i] = b;
    raw[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    sat[i] = hi > 0 ? (hi - Math.min(r, g, b)) / hi : 0;
  }
  // Outside the photo, carry its edge colour on, so the contrast step isn't fooled by black.
  const left = clamp(Math.ceil(ox), 0, W - 1), right = clamp(Math.floor(ox + frame.w) - 1, 0, W - 1), top = clamp(Math.ceil(oy), 0, H - 1), bottom = clamp(Math.floor(oy + frame.h) - 1, 0, H - 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < left || x > right || y < top || y > bottom) raw[y * W + x] = raw[clamp(y, top, bottom) * W + clamp(x, left, right)];

  // Where the flower bed begins: lower down if the photo reaches that far, higher if it ends early.
  const bedTop = face ? clamp(bottom - 30, 650, 930) : 930;
  const edge = (x, y) => Math.min(x - left, right - x) + 9 * Math.sin(y / 23) + 6 * Math.sin(y / 9.5 + 2);
  if (cut) {
    for (let i = 0, j = 3; i < N; i++, j += 4) person[i] = cut[j] / 255;
    keepBiggest(person, faces.length > 1 ? 2 : 1);
    person.set(blur(person, 2));
    for (let i = 0; i < N; i++) person[i] = clamp((person[i] - 0.45) / 0.2, 0, 1);
  } else {
    // Nothing to cut out (a pet, a thing): an oval medallion of the photo.
    const [rx, ry, cy] = frame.oval || [318, 405, 470];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - W / 2) / rx, (y - cy) / ry); person[y * W + x] = clamp((1 - d) * 24, 0, 1); }
  }
  // fade: how much of the subject shows in the words scene, where it ends softly. bed: the same for the flowers, where it ends in the flower bed.
  const fade = new Float32Array(N), bed = new Float32Array(N), low = Math.min(bottom, 950), soften = !face ? 24 : low > 860 ? 180 : 70;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x, wave = 26 * Math.sin(x / 61) + 18 * Math.sin(x / 23 + 1);
      if (cut) person[i] *= clamp(edge(x, y) / 14, 0, 1) * (y < top || y > bottom ? 0 : 1);
      fade[i] = person[i] * clamp((low - y) / soften, 0, 1);
      bed[i] = person[i] * clamp((bedTop + wave * (bedTop > 900 ? 1 : 0.5) - y) / 70, 0, 1);
    }

  // A photo taken in the dark gets more light, so the face can be read.
  if (face) {
    const g = [];
    for (const f of faces) for (let k = 0; k < 468; k += 3) { const x = Math.round(f[k][0] * scale + ox), y = Math.round(f[k][1] * scale + oy); if (x >= 0 && y >= 0 && x < W && y < H) g.push(raw[y * W + x]); }
    g.sort((a, b) => a - b);
    const bright = g[Math.floor(g.length * 0.9)] || 1;
    if (bright < 0.66) { const k = Math.max(0.5, Math.log(0.66) / Math.log(Math.max(0.05, bright))); for (let i = 0; i < N; i++) { const was = raw[i] + 1e-4, now = Math.pow(was, k), q = now / was; raw[i] = now; red[i] = Math.min(1, red[i] * q); green[i] = Math.min(1, green[i] * q); blue[i] = Math.min(1, blue[i] * q); } }
  }
  await breathe();
  let lum = localContrast(raw);
  for (let i = 0; i < N; i++) lum[i] = 0.45 * raw[i] + 0.55 * lum[i];
  const soft = blur(lum, 3);
  for (let i = 0; i < N; i++) lum[i] = clamp(lum[i] + 0.7 * (lum[i] - soft[i]), 0, 1);

  await breathe();
  // Face points in the frame, and the parts of the face as three painted masks.
  const at = faces.map((f) => f.map((p) => [p[0] * scale + ox, p[1] * scale + oy]));
  const c = canvas(W, H), g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighter"; g.lineJoin = "round";
  const paint = (f, ids, colour, grow) => { const q = hull(ids.map((k) => f[k])); g.beginPath(); q.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = g.strokeStyle = colour; g.fill(); g.lineWidth = grow; g.stroke(); };
  for (const f of at) {
    const s = (Math.max(...f.map((p) => p[1])) - Math.min(...f.map((p) => p[1]))) / 305;
    paint(f, OVAL, "#f00", 9 * s);
    EYES.forEach((e) => paint(f, e, "#0f0", 15 * s)); paint(f, LIPS, "#0f0", 9 * s);
    BROWS.forEach((e) => paint(f, e, "#00f", 9 * s)); paint(f, NOSE, "#00f", 7 * s);
  }
  const parts = g.getImageData(0, 0, W, H).data;

  const zone = new Uint8Array(N), info = { light: false, hue: "dark", long: false };
  { const some = []; for (let i = 0; i < N; i += 53) if (raw[i] > 0.12) some.push(sat[i]); some.sort((a, b) => a - b); info.grey = some.length > 0 && some[Math.floor(some.length * 0.92)] < 0.08; } // a black and white photo
  if (face) sortParts({ zone, person, parts, at, red, green, blue, raw, sat, info });
  else for (let i = 0; i < N; i++) if (person[i] > 0.4) zone[i] = 3;

  await breathe();
  // How bright the subject is at its edge decides which garden stands out behind it.
  const rim = [], wide = blur(bed, 9);
  for (let y = 0; y < Math.min(820, bedTop - 60); y += 2) for (let x = 0; x < W; x += 2) { const i = y * W + x; if (bed[i] > 0.5 && wide[i] < 0.86) rim.push(raw[i] * 0.5 + lum[i] * 0.5); }
  info.rim = median(rim);
  return { face, faces: at, person: bed, fade, zone, lum, tone: blur(lum, 1.1), raw: blur(raw, 2), sat: blur(sat, 4), red: blur(red, 2), green: blur(green, 2), blue: blur(blue, 2), bedTop, info };
}

// Keeps the largest connected pieces of the cut-out and drops stray bits.
function keepBiggest(mask, keep) {
  const s = 4, w = W / s, h = H / s, lab = new Int32Array(w * h), size = [0], stack = [];
  const on = (x, y) => mask[y * s * W + x * s] > 0.45;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (lab[y * w + x] || !on(x, y)) continue;
      const id = size.length; size.push(0); stack.push(y * w + x); lab[y * w + x] = id;
      while (stack.length) {
        const p = stack.pop(), qx = p % w, qy = (p - qx) / w; size[id]++;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + dx, ny = qy + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && !lab[ny * w + nx] && on(nx, ny)) { lab[ny * w + nx] = id; stack.push(ny * w + nx); } }
      }
    }
  const order = size.map((v, i) => [v, i]).slice(1).sort((a, b) => b[0] - a[0]), ok = new Set(order.slice(0, keep).filter((o) => o[0] > order[0][0] * 0.25).map((o) => o[1]));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const cx = Math.floor(x / s), cy = Math.floor(y / s);
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = clamp(cx + dx, 0, w - 1), ny = clamp(cy + dy, 0, h - 1); if (ok.has(lab[ny * w + nx])) { near = true; break; } }
      if (!near) mask[y * W + x] = 0;
    }
}

// Tells hair, skin and clothes apart: by what colour the cheeks and the top of the head are, and by where things sit.
function sortParts({ zone, person, parts, at, red, green, blue, raw, sat, info }) {
  const r = blur(red, 3), g = blur(green, 3), b = blur(blue, 3), l = blur(raw, 3);
  const key = (i) => { const s = r[i] + g[i] + b[i] + 1e-4; return [r[i] / s, g[i] / s, l[i]]; };
  const middle = (list) => [0, 1, 2].map((k) => median(list.map((v) => v[k])));
  const gap = (a, m, wl) => Math.hypot((a[0] - m[0]) * 7, (a[1] - m[1]) * 7, (a[2] - m[2]) * wl);
  const grey = info.grey;
  const F = at.map((f) => {
    // Measure along the head, so that a tilted head works too: "up" runs from the chin to the forehead.
    const up = [f[10][0] - f[152][0], f[10][1] - f[152][1]], tall = Math.hypot(...up), u = up.map((v) => v / tall), c = [(f[10][0] + f[152][0]) / 2, (f[10][1] + f[152][1]) / 2];
    const local = (x, y) => [(x - c[0]) * -u[1] + (y - c[1]) * u[0], -((x - c[0]) * u[0] + (y - c[1]) * u[1])]; // across, down
    const ears = [local(...f[234]), local(...f[454])], x0 = Math.min(ears[0][0], ears[1][0]), x1 = Math.max(ears[0][0], ears[1][0]), skin = [], hair = [];
    for (const k of CHEEKS) for (let dy = -6; dy <= 6; dy += 3) for (let dx = -6; dx <= 6; dx += 3) { const x = Math.round(f[k][0] + dx), y = Math.round(f[k][1] + dy); if (x >= 0 && y >= 0 && x < W && y < H) skin.push(key(y * W + x)); }
    // Hair: a band above the forehead and one beside each temple, inside the cut-out, leaving out what looks like skin.
    const ms = middle(skin), spot = (q, n, m) => { const x = Math.round(q[0] + u[0] * n * tall - u[1] * m * tall), y = Math.round(q[1] + u[1] * n * tall + u[0] * m * tall), i = y * W + x; if (y >= 0 && x >= 0 && x < W && y < H && person[i] > 0.8) hair.push(key(i)); };
    for (let n = 0.08; n < 0.36; n += 0.014) for (let m = -0.24; m < 0.24; m += 0.014) spot(f[10], n, m);
    for (let n = 0; n < 0.3; n += 0.014) for (let m = 0.03; m < 0.15; m += 0.014) { spot(f[127], n, -m); spot(f[356], n, m); }
    const off = hair.filter((v) => gap(v, ms, 1.1) > (grey ? 0.08 : 0.13)), bald = off.length < 60 || off.length < hair.length * 0.25, mh = bald ? null : middle(off);
    return { local, c, tall, half: tall / 2, x0, x1, skin: ms, hair: mh, bald, ear: (ears[0][1] + ears[1][1]) / 2 };
  });
  info.people = F.map((f) => ({ skin: f.skin.map((v) => +v.toFixed(3)), hair: f.hair && f.hair.map((v) => +v.toFixed(3)), bald: f.bald, gap: f.hair && +gap(f.hair, f.skin, 1.1).toFixed(3) }));
  const near = (x, y) => F.reduce((a, f) => (Math.hypot(f.c[0] - x, (f.c[1] - y) * 0.5) < Math.hypot(a.c[0] - x, (a.c[1] - y) * 0.5) ? f : a));
  const fine = new Uint8Array(N);
  let longHair = 0;
  // Twice: the first round finds the hair roughly, the second knows its real colour.
  for (let round = 0; round < 2; round++) {
  longHair = 0;
  for (const f of F) f.apart = f.hair ? gap(f.hair, f.skin, 1.1) : 0;
  const seen = F.map(() => []);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x, j = i * 4;
      if (person[i] <= 0.4) continue;
      if (parts[j + 1] || parts[j + 2]) { zone[i] = 5; if (!parts[j + 1]) fine[i] = 1; continue; }
      if (parts[j]) { zone[i] = 4; continue; }
      const f = near(x, y), [ax, ay] = f.local(x, y), side = Math.abs(ax), v = key(i), dark = v[2] < f.skin[2];
      // Skin in shadow is still skin, so being darker than the cheeks counts less than being lighter.
      const ds = gap(v, f.skin, dark ? 0.55 : 1.1), dh = f.hair ? gap(v, f.hair, 1.3) : 9;
      if (ay < f.half) {
        // Beside and above the face nearly everything is hair. Skin only counts at the forehead and the ears.
        const ear = Math.abs(ay - f.ear - f.tall * 0.05) < f.tall * 0.2 && Math.min(Math.abs(ax - f.x0), Math.abs(ax - f.x1)) < f.tall * 0.1;
        const brow = ay < f.ear && ay > -f.half - f.tall * 0.2 && side < f.tall * 0.4;
        zone[i] = f.bald ? (ay < f.ear || ds < 0.3 ? 3 : 2) : (ear && ds < dh * 0.8) || (brow && (f.apart > 0.3 ? ds < dh : ds < dh * 0.62 && ds < 0.34)) ? 3 : 2;
        if (zone[i] === 2 && !(x % 4) && !(y % 4) && person[i] > 0.95) seen[F.indexOf(f)].push(v);
      } else {
        // Below the chin: the neck is skin even in shadow, unless hair hangs in front of it.
        const neck = Math.hypot(ax / (f.tall * 0.42), (ay - f.half) / (f.tall * 0.56)) < 1;
        const beard = neck && ay < f.half + f.tall * 0.2 && v[2] < f.skin[2] * 0.45;
        const hairy = !f.bald && dh < 0.26 && dh < ds * (neck && !beard ? 0.45 : 1);
        if (hairy) { zone[i] = 2; if (ay > f.half + f.tall * 0.12 && !neck) longHair++; } else zone[i] = (neck && v[2] < f.skin[2] * 0.5 && (grey || v[0] > 0.352)) || ds < (neck ? (grey ? 0.3 : 0.6) : grey ? 0.07 : 0.34) ? 3 : 1;
      }
    }
  F.forEach((f, n) => { if (!f.bald && seen[n].length > 120) f.hair = middle(seen[n]); });
  }
  info.long = longHair > 2600;
  info.fine = fine;
  // One smoothing pass: a point joins the part most of its neighbours belong to.
  const copy = zone.slice();
  for (let y = 9; y < H - 9; y++)
    for (let x = 9; x < W - 9; x++) {
      const i = y * W + x; if (!copy[i] || copy[i] > 3) continue;
      const votes = [0, 0, 0, 0, 0, 0];
      for (let dy = -9; dy <= 9; dy += 3) for (let dx = -9; dx <= 9; dx += 3) votes[copy[i + dy * W + dx]]++;
      let best = copy[i]; for (let k = 1; k <= 3; k++) if (votes[k] > votes[best]) best = k;
      zone[i] = best;
    }
  // Which colour scale the hair gets, from its own colour all the way down, not only at the roots.
  info.hue = "dark"; info.lift = 0.2;
  const all = [];
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const i = y * W + x; if (zone[i] === 2 && person[i] > 0.95) all.push(key(i)); }
  if (all.length > 60 && !F.every((f) => f.bald)) {
    const m = middle(all), c = [m[0], m[1], 1 - m[0] - m[1]], hi = Math.max(...c), lo = Math.min(...c), s = (hi - lo) / hi, v = m[2];
    const h = hi === lo ? 0 : hi === c[0] ? (((c[1] - c[2]) / (hi - lo)) * 60 + 360) % 360 : hi === c[1] ? ((c[2] - c[0]) / (hi - lo)) * 60 + 120 : ((c[0] - c[1]) / (hi - lo)) * 60 + 240;
    const pale = s < 0.2 || (s < 0.3 && v > 0.5);
    info.hue = v < 0.2 ? "dark" : h > 200 && h < 355 && s > 0.07 && s < 0.32 ? "violet" : h > 200 && h < 335 && s >= 0.32 ? (h < 290 ? "violet" : "pink") : (h >= 335 || h < 9) && s > 0.12 && s < 0.45 && v > 0.45 ? "pink" : pale ? (v > 0.36 ? "grey" : "dark") : h >= 335 || h < 9 ? (v > 0.45 && s < 0.45 ? "pink" : "red") : s > 0.6 && h < 24 ? "copper" : v > 0.43 ? "blond" : v > 0.25 ? "chestnut" : "dark";
    info.shade = [+h.toFixed(0), +s.toFixed(2), +v.toFixed(2)]; info.lift = v;
  }
  info.light = info.hue === "grey" || info.hue === "blond";
}

const RAMPS = {
  monarch: [[0, 36, 14, 26], [0.16, 92, 30, 30], [0.34, 178, 62, 24], [0.5, 232, 112, 30], [0.66, 252, 164, 54], [0.82, 255, 212, 122], [1, 255, 246, 220]],
  morpho: [[0, 14, 14, 52], [0.24, 30, 40, 120], [0.44, 44, 92, 200], [0.62, 96, 160, 240], [0.8, 178, 214, 255], [1, 240, 248, 255]],
  valentine: [[0, 58, 4, 26], [0.2, 122, 8, 38], [0.4, 196, 22, 54], [0.58, 238, 72, 98], [0.76, 255, 146, 160], [0.9, 255, 202, 206], [1, 255, 236, 234]],
  berry: [[0, 38, 6, 38], [0.28, 92, 14, 68], [0.48, 150, 32, 100], [0.68, 216, 96, 154], [0.86, 250, 176, 206], [1, 255, 226, 238]],
  party: [[0, 34, 18, 84], [0.18, 92, 30, 152], [0.36, 206, 34, 132], [0.52, 246, 84, 74], [0.68, 255, 152, 46], [0.84, 255, 214, 72], [1, 255, 250, 224]],
  partycool: [[0, 16, 20, 74], [0.28, 30, 62, 164], [0.48, 22, 132, 202], [0.68, 84, 202, 220], [0.86, 176, 238, 240], [1, 232, 252, 250]],
  starlight: [[0, 22, 26, 92], [0.25, 62, 72, 196], [0.48, 146, 138, 244], [0.66, 244, 190, 200], [0.84, 255, 226, 190], [1, 255, 250, 238]],
  rose: [[0, 34, 10, 38], [0.14, 78, 14, 52], [0.3, 140, 24, 62], [0.46, 206, 58, 78], [0.6, 236, 112, 92], [0.74, 250, 166, 128], [0.88, 255, 214, 180], [1, 255, 246, 230]],
  violet: [[0, 40, 18, 64], [0.25, 84, 44, 120], [0.45, 140, 96, 176], [0.62, 214, 196, 236], [1, 240, 232, 250]],
  grey: [[0, 52, 34, 74], [0.22, 104, 82, 132], [0.42, 160, 140, 178], [0.6, 212, 196, 214], [0.76, 240, 228, 230], [0.94, 255, 249, 240]],
  blond: [[0, 84, 36, 26], [0.2, 150, 78, 38], [0.4, 214, 136, 62], [0.58, 246, 190, 100], [0.76, 255, 226, 158], [0.95, 255, 246, 216]],
  copper: [[0, 62, 14, 20], [0.2, 138, 34, 24], [0.4, 204, 78, 36], [0.6, 242, 136, 70], [0.8, 255, 196, 136], [1, 255, 236, 206]],
  chestnut: [[0, 42, 14, 34], [0.2, 98, 30, 40], [0.4, 156, 62, 50], [0.6, 208, 116, 78], [0.8, 244, 184, 134], [1, 255, 232, 200]],
  red: [[0, 50, 6, 24], [0.2, 118, 12, 36], [0.4, 190, 24, 50], [0.6, 232, 66, 82], [0.8, 255, 142, 138], [1, 255, 222, 212]],
  pink: [[0, 92, 28, 66], [0.2, 158, 60, 104], [0.4, 216, 112, 148], [0.6, 244, 166, 186], [0.8, 255, 210, 216], [1, 255, 240, 238]],
  cloth: [[0, 30, 26, 74], [0.2, 62, 54, 128], [0.4, 116, 110, 184], [0.6, 182, 178, 226], [0.78, 246, 240, 238], [1, 255, 248, 232]],
};
export function ramp(name, v) {
  const s = RAMPS[name];
  let k = 1;
  while (k < s.length - 1 && v > s[k][0]) k++;
  const a = s[k - 1], b = s[k], f = clamp((v - a[0]) / (b[0] - a[0]), 0, 1);
  return [1, 2, 3].map((c) => (a[c] + (b[c] - a[c]) * f) / 255);
}
const rgb = (list) => list.map((c) => c.map((v) => v / 255));

// The flowers in the picture of flowers: first cell and how many of that kind.
export const KINDS = { rose: [0, 3], peony: [3, 3], dahlia: [6, 2], daisy: [8, 2], five: [10, 3], four: [13, 2], leaf: [15, 3] };
const MIX = {
  1: [["daisy", 0.35], ["five", 0.3], ["peony", 0.2], ["rose", 0.15]],
  2: [["dahlia", 0.42], ["rose", 0.28], ["peony", 0.18], ["four", 0.12]],
  3: [["rose", 0.4], ["peony", 0.3], ["five", 0.3]],
  4: [["rose", 0.42], ["peony", 0.33], ["five", 0.25]],
  5: [["rose", 0.4], ["peony", 0.4], ["four", 0.2]],
  garden: [["five", 0.34], ["daisy", 0.24], ["peony", 0.16], ["rose", 0.14], ["four", 0.12]],
  bed: [["rose", 0.3], ["peony", 0.26], ["dahlia", 0.16], ["daisy", 0.14], ["five", 0.14]],
};
const GROW = { 1: 1.12, 2: 1.16, 3: 1.12, 4: 1.12, 5: 1.1 };
const LEAF_LIGHT = rgb([[112, 148, 108], [146, 176, 134], [92, 130, 100], [170, 192, 150], [126, 160, 140]]);
const LEAF_DEEP = rgb([[34, 74, 58], [46, 92, 66], [28, 62, 56], [60, 104, 74], [40, 84, 80]]);
const WHITE = rgb([[255, 250, 240], [255, 244, 226], [250, 232, 214], [246, 240, 250], [255, 238, 232]]);
const DEEP = rgb([[74, 58, 140], [104, 72, 160], [140, 40, 84], [52, 80, 150], [170, 60, 96]]);
const BED = rgb([[232, 92, 92], [250, 150, 120], [255, 205, 120], [196, 160, 226], [255, 190, 190], [206, 58, 88], [255, 246, 232], [240, 120, 150]]);

// The colour of one spot of the subject: its brightness, on the colour scale of its part.
function colourOf(p, i, d) {
  const { zone, tone, raw, sat, info } = p, z = zone[i];
  let v = tone[i];
  // A colour of the photo itself, a little brighter and fuller, the way petals are.
  const own = (lift, full) => { const c = [p.red[i], p.green[i], p.blue[i]], m = raw[i] + 1e-3, want = clamp(m * lift + 0.06, 0, 1); return c.map((k) => clamp(want + (k / m - 1) * want * full, 0, 1)); };
  const mix = (a, b, k) => a.map((q, n) => q + (b[n] - q) * k);
  if (z === 1) {
    v = 0.25 * v + 0.75 * raw[i]; v = v > 0.62 ? 0.84 + 0.16 * v : v;
    return mix(ramp("cloth", clamp(v, 0, 1)), own(1.12, 1.1), clamp((sat[i] - 0.28) / 0.25, 0, 0.85) * clamp((raw[i] - 0.14) / 0.16, 0, 1));
  }
  if (z === 2) {
    if (info.hue === "dark") { v = clamp(v * 0.95, 0, 0.36 + 0.35 * info.lift); return ramp(d.next() < 0.26 ? "violet" : "rose", v); }
    // Spread the hair's own light and dark around the middle of its colour scale.
    const centre = { grey: 0.66, blond: 0.6, copper: 0.43, chestnut: 0.36, red: 0.38, pink: 0.58, violet: 0.5 }[info.hue];
    v = clamp(centre + (raw[i] - info.lift) * 0.85 + (tone[i] - 0.5) * 0.34, 0.02, info.light ? 0.98 : 0.9);
    return ramp(info.hue, v);
  }
  v = clamp(0.02 + 0.9 * Math.pow(clamp((v - 0.06) / 0.86, 0, 1), 1.12), 0, 0.9);
  if (!p.face) {
    // A pet or a thing: its own colours, leaning on the rose scale where it has little colour of its own.
    const plain = clamp((0.3 - sat[i]) / 0.12, 0, 1) * clamp((raw[i] - 0.22) / 0.15, 0, 1);
    if (d.next() < plain) return ramp("grey", clamp(0.55 * raw[i] * 1.02 + 0.45 * tone[i], 0, 1));
    return mix(ramp("rose", v), own(1.1, 1.25), clamp(0.25 + (sat[i] - 0.3) * 0.9, 0.25, 0.75));
  }
  return ramp("rose", clamp(v, 0, 1));
}

// x, y, size, turn, kind, red, green, blue, opens at, takes, part
export const FIELDS = 11;

// Scatters points over the picture: random spots, kept when they are far enough from every point already there.
// free[] holds, for each half pixel, the largest spacing that still fits there.
function scatter(p, gap, d) {
  const Q = 2, fw = (W + 60) * Q, fh = (H + 60) * Q, free = new Float32Array(fw * fh).fill(1e9), xs = [], ys = [], rs = [];
  const box = p.face ? [Math.min(...p.faces.flat().map((q) => q[0])) - 15, Math.min(...p.faces.flat().map((q) => q[1])) - 15, Math.max(...p.faces.flat().map((q) => q[0])) + 15, Math.max(...p.faces.flat().map((q) => q[1])) + 15] : [60, 80, W - 60, 880];
  for (let n = 0; n < 1400000; n++) {
    const inFace = n % 14 > 8, x = inFace ? d.between(box[0], box[2]) : d.between(-25, W + 25), y = inFace ? d.between(box[1], box[3]) : d.between(-25, H + 25);
    const r = gap[clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(x), 0, W - 1)], fx = Math.floor((x + 30) * Q), fy = Math.floor((y + 30) * Q);
    if (fx < 0 || fy < 0 || fx >= fw || fy >= fh || r > free[fy * fw + fx]) continue;
    xs.push(x); ys.push(y); rs.push(r);
    const reach = Math.ceil(((21 + r) / 2) * Q);
    for (let v = Math.max(0, fy - reach); v <= Math.min(fh - 1, fy + reach); v++) { const dy = (v + 0.5) / Q - 30 - y; for (let u = Math.max(0, fx - reach); u <= Math.min(fw - 1, fx + reach); u++) { const dx = (u + 0.5) / Q - 30 - x, k = 2 * Math.sqrt(dx * dx + dy * dy) - r; if (k < free[v * fw + u]) free[v * fw + u] = k; } }
  }
  return [xs, ys, rs];
}

export function planFlowers(p, { garden = "auto", seed = 11 } = {}) {
  const d = dice(seed), { zone, person, bedTop, info } = p;
  const deep = garden === "auto" ? info.rim > 0.5 : garden === "deep";
  // How far apart flowers stand in each part.
  const gapOf = [13.5, 7.2, 6.2, 5.2, 3.5, 2.05], space = new Float32Array(N);
  const small = p.face ? clamp((Math.max(...p.faces[0].map((q) => q[1])) - Math.min(...p.faces[0].map((q) => q[1]))) / 305, 0.55, 1) : 1;
  let detail = null;
  if (!p.face) { detail = new Float32Array(N); const s = blur(p.lum, 4); for (let i = 0; i < N; i++) detail[i] = Math.abs(p.lum[i] - s[i]); detail = blur(detail, 6); const list = []; for (let i = 0; i < N; i += 37) if (person[i] > 0.4) list.push(detail[i]); list.sort((a, b) => a - b); const hi = list[Math.floor(list.length * 0.9)] || 1; for (let i = 0; i < N; i++) detail[i] = clamp(detail[i] / hi, 0, 1); }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x, z = person[i] > 0.4 ? zone[i] : 0;
      let s = gapOf[z];
      if (z === 5 && info.fine && info.fine[i]) s = 2.7;
      if (z >= 3) s *= 0.35 + 0.65 * small;
      if (detail && z) s = 6.4 - 3.6 * detail[i];
      if (!z) s *= 1 + 0.55 * clamp((y - (bedTop - 90)) / 150, 0, 1);
      space[i] = s;
    }
  const gap = blur(space, 1.6);

  const [xs, ys, rs] = scatter(p, gap, d);

  const draw = (mix) => { let u = d.next(); for (const [name, share] of mix) { if ((u -= share) < 0) return name; } return mix[0][0]; };
  const cell = (name) => KINDS[name][0] + Math.floor(d.next() * KINDS[name][1]);
  const f0 = p.face ? p.faces : null, // The face opens from the eyes and the mouth outward.
  eyes = f0 ? f0.flatMap((f) => [[33, 133, 159, 145], [263, 362, 386, 374], [61, 291, 13, 14]].map((e, n) => [...[0, 1].map((c) => e.reduce((s, k) => s + f[k][c], 0) / 4), n === 2 ? 22 : 0])) : [[W / 2, 420, 0]];
  const list = [];
  for (let n = 0; n < xs.length; n++) {
    const x = xs[n], y = ys[n], r = rs[n], i = clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(x), 0, W - 1), z = person[i] > 0.4 ? zone[i] : 0;
    let size = r * 2.95, name, colour, leaf = false, layer = 2, sort;
    if (z) {
      colour = colourOf(p, i, d);
      name = draw(MIX[z]); size *= GROW[z];
    } else {
      const bed = clamp((y - (bedTop - 70) + 22 * Math.sin(x / 57)) / 70, 0, 1);
      leaf = d.next() < 0.6 - 0.2 * bed;
      layer = leaf && d.next() > 0.42 ? 0 : 1;
      if (leaf) { name = "leaf"; size *= 1.75; const s = d.between(0.88, 1.12); colour = d.pick(deep && bed < 0.5 ? LEAF_DEEP : LEAF_LIGHT).map((c) => c * s); }
      else {
        name = draw(MIX.garden); size *= d.between(0.95, 1.45); const s = d.between(0.94, 1.02); colour = d.pick(WHITE).map((c) => c * s);
        if (deep && bed < 0.5) { const q = d.between(0.85, 1.1); colour = d.pick(DEEP).map((c) => c * q); if (d.next() < 0.45) { name = "leaf"; size *= 1.35; colour = d.pick(LEAF_DEEP).map((c) => c * d.between(0.95, 1.2)); } }
        if (d.next() < bed * 0.86) { const q = d.between(0.9, 1.05); colour = d.pick(BED).map((c) => c * q); name = draw(MIX.bed); size *= 1.25; }
      }
    }
    // A little warmer or cooler, so no two flowers are quite the same.
    const j = d.bell() * 0.55, tilt = j > 0 ? [1.05, 0.98, 0.92] : [0.96, 0.97, 1.06];
    if (z) colour = colour.map((c, k) => clamp(c * Math.pow(tilt[k], Math.abs(j)), 0, 1));
    // When it opens: the garden from the bottom up, the face outward from the eyes.
    let born = 2.35 + (1 - y / H) * 2.7 + d.bell() * 0.2 + 0.18 * Math.sin(x / 70), life = 0.8;
    if (z >= 4 || (!p.face && z)) { const e = Math.min(...eyes.map((q) => Math.hypot(x - q[0], y - q[1]) + q[2] * small)); born = 4.3 + (e / (p.face ? 120 * small : 330)) * 1.2 + d.bell() * 0.1; }
    if (z >= 3) life = 0.55;
    if (leaf) born -= 0.35;
    sort = layer * 1000 - size + d.bell() + (z ? 0 : d.between(-30, 30));
    list.push([sort, x, y, size, d.between(0, 6.2832), cell(name), ...colour, Math.max(0, born), life, z]);
  }
  list.sort((a, b) => a[0] - b[0]);
  const data = new Float32Array(list.length * FIELDS);
  list.forEach((v, n) => data.set(v.slice(1), n * FIELDS));
  // Where the first rose ends up: in long hair, on the chest otherwise.
  const f = f0 && f0[0], fx = f ? f.map((q) => q[0]) : [], fy = f ? f.map((q) => q[1]) : [], tall = f ? Math.max(...fy) - Math.min(...fy) : 0;
  const rose = !f ? [W / 2 + 196, 760] : f0.length > 1 ? [W / 2, bedTop - 8] : info.long || info.light ? [Math.max(...fx) + tall * 0.11, Math.min(...fy) + tall * 0.07] : [(Math.min(...fx) + Math.max(...fx)) / 2 + tall * 0.5, Math.min(Math.max(...fy) + tall * 0.66, bedTop - 20)];
  const everyone = f0 ? f0.flat() : null, gx = everyone ? [Math.min(...everyone.map((q) => q[0])), Math.max(...everyone.map((q) => q[0]))] : [0, W], gy = everyone ? [Math.min(...everyone.map((q) => q[1])), Math.max(...everyone.map((q) => q[1]))] : [460, 480];
  return { data, count: list.length, deep, rose, roseSize: f ? 104 * clamp(tall / 305, 0.7, 1) : 96, focus: [clamp((gx[0] + gx[1]) / 2, W * 0.44, W * 0.56), (gy[0] + gy[1]) / 2] };
}

// ---------- more styles: other pieces on the same portrait ----------
// cells: which drawings of pieces.webp each part uses. gap: how far apart they stand (garden, clothes, hair, skin, face, eyes and mouth).
export const STYLES = {
  butterflies: { gap: [34, 9, 7.6, 6.4, 3.7, 2.15], grow: 3.15, cells: { 1: [1, 2], 2: [1, 3], 3: [0, 2], 4: [0, 2], 5: [0, 1], 0: [0, 1, 2, 3] }, scale: { skin: "monarch", hair: "morpho", cloth: "morpho" }, bed: 20, turn: 0.55 },
  diamonds: { gap: [15, 7.6, 6.6, 5.6, 3.7, 2.15], grow: 2.7, cells: { 1: [8, 9], 2: [10, 11], 3: [8, 10], 4: [8, 10], 5: [8, 10], 0: [8, 9, 10, 11] }, lift: 1.12, turn: 3.2 },
  hearts: { gap: [20, 8, 7, 5.8, 3.6, 2.1], grow: 3.0, cells: { 1: [5, 7], 2: [4, 6], 3: [4, 5, 6], 4: [4, 5, 6], 5: [5, 6], 0: [4, 5, 6, 7] }, scale: { skin: "valentine", hair: "berry", cloth: "valentine" }, turn: 0.5 },
  stars: { gap: [17, 7, 6.2, 5, 3.4, 2.05], grow: 3.5, cells: { 1: [12], 2: [12], 3: [12], 4: [12], 5: [12], 0: [12, 12, 12, 13, 14] }, scale: { skin: "starlight", hair: "starlight", cloth: "starlight" }, turn: 0 },
  confetti: { gap: [24, 8.4, 7.2, 6, 3.6, 2.1], grow: 2.9, cells: { 1: [15, 16, 19], 2: [15, 16, 17, 19], 3: [15, 16, 19], 4: [15, 16, 19], 5: [16, 19], 0: [15, 16, 17, 18, 19] }, scale: { skin: "party", hair: "partycool", cloth: "party" }, turn: 3.2 },
};
const PASTEL = rgb([[255, 196, 204], [255, 214, 208], [250, 176, 190], [255, 232, 226], [240, 150, 172]]);
const BRIGHT = rgb([[255, 92, 120], [80, 168, 255], [255, 204, 70], [120, 212, 156], [190, 124, 242], [255, 146, 60], [255, 250, 236]]);
const WINGS = rgb([[250, 150, 50], [84, 140, 250], [255, 244, 224], [252, 206, 84], [240, 120, 90], [140, 180, 255]]);

export function planPieces(p, name, { seed = 23 } = {}) {
  const st = STYLES[name], d = dice(seed), { zone, person, info, tone, raw } = p, space = new Float32Array(N);
  const small = p.face ? clamp((Math.max(...p.faces[0].map((q) => q[1])) - Math.min(...p.faces[0].map((q) => q[1]))) / 305, 0.55, 1) : 1;
  for (let i = 0; i < N; i++) { const z = person[i] > 0.4 ? zone[i] : 0; let s = st.gap[z]; if (z === 5 && info.fine && info.fine[i]) s = st.gap[5] * 1.32; if (z >= 3) s *= 0.35 + 0.65 * small; if (!p.face && z) s = st.gap[4] * 1.12; space[i] = s; }
  const gap = blur(space, 1.6), [xs, ys, rs] = scatter(p, gap, d), list = [];
  const f0 = p.face ? p.faces : null, all = f0 ? f0.flat() : null, mid = all ? [(Math.min(...all.map((q) => q[0])) + Math.max(...all.map((q) => q[0]))) / 2, (Math.min(...all.map((q) => q[1])) + Math.max(...all.map((q) => q[1]))) / 2] : [W / 2, 470];
  for (let n = 0; n < xs.length; n++) {
    const x = xs[n], y = ys[n], r = rs[n], i = clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(x), 0, W - 1), z = person[i] > 0.4 ? zone[i] : 0;
    let size = r * st.grow, cell = d.pick(st.cells[z]), colour, turn = (d.next() - 0.5) * 2 * st.turn, keep = true, bright = 1;
    if (z) {
      const part = z === 1 ? "cloth" : z === 2 ? "hair" : "skin";
      if (st.scale && p.face) {
        let v = tone[i];
        if (z === 1) { v = 0.25 * v + 0.75 * raw[i]; v = v > 0.62 ? 0.86 + 0.14 * v : v * 0.95; }
        else if (z === 2) v = info.light ? clamp(0.34 + 0.6 * (0.55 * raw[i] + 0.45 * v), 0, 0.96) : clamp(v * 0.95, 0, 0.5 + 0.3 * info.lift);
        else v = clamp(0.02 + 0.94 * Math.pow(clamp((v - 0.06) / 0.86, 0, 1), 1.1), 0, 0.95);
        bright = v; colour = ramp(st.scale[part], v);
        if (name === "confetti" && d.next() < 0.16) { const c = d.pick(BRIGHT), m = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) || 1, w = 0.3 * colour[0] + 0.59 * colour[1] + 0.11 * colour[2]; colour = c.map((q) => clamp((q * w) / m, 0, 1)); }
      } else { colour = colourOf(p, i, d); bright = 0.3 * colour[0] + 0.59 * colour[1] + 0.11 * colour[2]; if (st.lift) colour = colour.map((c) => clamp(c * st.lift + 0.02, 0, 1)); }
      if (name === "stars") { if (!p.face) colour = ramp("starlight", bright); size *= 0.7 + 0.45 * bright; bright = (z === 1 ? 0.75 : 1.3) * clamp(0.08 + 0.95 * Math.pow(bright, 1.7), 0, 1); }
    } else {
      const low = clamp((y - p.bedTop + 40) / 240, 0, 1);
      if (name === "butterflies") { size *= d.between(0.9, 1.6); colour = d.pick(WINGS); keep = d.next() < 0.1 + 0.9 * low; }
      if (name === "hearts") { size *= d.between(0.8, 1.35); colour = low > 0.3 ? ramp("valentine", d.between(0.3, 0.95)) : d.pick(PASTEL); }
      if (name === "diamonds") { size *= d.between(0.7, 1.25); const v = d.between(0.02, 0.2) + 0.5 * low * d.next(); colour = ramp(d.next() < 0.5 ? "violet" : "rose", v).map((c) => c * 0.9); }
      if (name === "confetti") { size *= d.between(0.7, 1.2); colour = d.pick(BRIGHT); keep = d.next() < 0.34 + 0.66 * low; }
      if (name === "stars") { const milky = Math.exp(-Math.pow((x * 0.55 + y * 0.42 - 520) / 210, 2)); size *= cell === 12 ? d.between(0.35, 0.8) : d.between(0.9, 1.7); colour = ramp("starlight", d.between(0.3, 1)); bright = d.between(0.12, 0.6) * (0.5 + milky); keep = cell === 12 || d.next() < 0.1; }
    }
    if (!keep) continue;
    const e = Math.hypot(x - mid[0], (y - mid[1]) * 0.8);
    // When each piece sets off: the surroundings first, the face last, so it appears at the end.
    let born = z >= 3 || (!p.face && z) ? 3.1 + (e / 420) * 0.7 + d.next() * 0.9 : z ? 2.7 + d.next() * 1.3 : 2.3 + d.next() * 1.5, life = 1.5;
    if (name === "diamonds") born = 2.35 + (1 - y / H) * 1.7 + d.next() * 0.5, life = 1.25;
    if (name === "confetti") born = 2.3 + d.next() * 1.5 + (z >= 3 ? 0.4 : 0), life = 1.9;
    if (name === "stars") born = 2.1 + d.next() * 0.9 + (z ? 0.25 : 0), life = 2.6;
    list.push([z >= 3 || (!p.face && z) ? 2 : z ? 1 : 0, x, y, size, turn, cell, ...(name === "stars" ? colour.map((c) => c * bright) : colour), born, life, z]);
  }
  list.sort((a, b) => a[0] - b[0] || b[3] - a[3]);
  const data = new Float32Array(list.length * FIELDS); list.forEach((v, n) => data.set(v.slice(1), n * FIELDS));
  return { name, data, count: list.length, focus: [clamp(mid[0], W * 0.44, W * 0.56), mid[1]] };
}

// ---------- a wide screen: what grows beside the picture ----------
// box: x0, y0, x1, y1 of everything the screen shows. The picture itself stays free. The colourful flowers climb away from it.
export function planField(name, [x0, y0, x1, y1], { bedTop = 940, seed = 41 } = {}) {
  const d = dice(seed), st = STYLES[name], list = [], Q = 12, cols = Math.ceil((x1 - x0) / Q) + 1, rows = Math.ceil((y1 - y0) / Q) + 1, at = Array.from({ length: cols * rows }, () => []);
  const away = (x) => clamp(Math.max(-x, x - W) / 760, 0, 1), near = (x, y) => x > -14 && x < W + 14 && y < H + 14;
  const bedAt = (x, y) => clamp((y - (bedTop - 70 - 980 * Math.pow(away(x), 0.8)) + 26 * Math.sin(x / 57)) / 110, 0, 1);
  const gapAt = (x, y) => (st ? st.gap[0] : 13.5 * (1 + 0.55 * bedAt(x, y))) * (1 + (st ? 0.5 : 0.95) * away(x));
  const tries = Math.round(((x1 - x0) * (y1 - y0)) / 11);
  for (let n = 0; n < tries; n++) {
    const x = d.between(x0, x1), y = d.between(y0, y1); if (near(x, y)) continue;
    const r = gapAt(x, y), cx = Math.floor((x - x0) / Q), cy = Math.floor((y - y0) / Q), k = Math.ceil(r / Q);
    let free = true;
    for (let v = Math.max(0, cy - k); free && v <= Math.min(rows - 1, cy + k); v++) for (let u = Math.max(0, cx - k); free && u <= Math.min(cols - 1, cx + k); u++) for (const q of at[v * cols + u]) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < ((q[2] + r) / 2) ** 2) { free = false; break; }
    if (!free) continue;
    at[cy * cols + cx].push([x, y, r]);
    if (st) {
      let size = r * st.grow, cell = d.pick(st.cells[0]), colour, keep = true, bright = 1; const low = Math.max(clamp((y - bedTop + 40) / 240, 0, 1), bedAt(x, y) * 0.8);
      if (name === "butterflies") { size *= d.between(0.9, 1.6); colour = d.pick(WINGS); keep = d.next() < 0.1 + 0.9 * low; }
      if (name === "hearts") { size *= d.between(0.8, 1.35); colour = low > 0.3 ? ramp("valentine", d.between(0.3, 0.95)) : d.pick(PASTEL); }
      if (name === "diamonds") { size *= d.between(0.7, 1.25); const v = d.between(0.02, 0.2) + 0.5 * low * d.next(); colour = ramp(d.next() < 0.5 ? "violet" : "rose", v).map((c) => c * 0.9); }
      if (name === "confetti") { size *= d.between(0.7, 1.2); colour = d.pick(BRIGHT); keep = d.next() < 0.34 + 0.66 * low; }
      if (name === "stars") { const milky = Math.exp(-Math.pow((x * 0.55 + y * 0.42 - 520) / 210, 2)); size *= cell === 12 ? d.between(0.35, 0.8) : d.between(0.9, 1.7); bright = d.between(0.12, 0.6) * (0.5 + milky); colour = ramp("starlight", d.between(0.3, 1)).map((c) => c * bright); keep = cell === 12 || d.next() < 0.1; }
      if (!keep) continue;
      const [born, life] = { diamonds: [2.35 + (1 - y / H) * 1.7 + d.next() * 0.5, 1.25], confetti: [2.3 + d.next() * 1.5, 1.9], stars: [2.1 + d.next() * 0.9, 2.6] }[name] || [2.3 + d.next() * 1.5, 1.5];
      list.push([-size, x, y, size, (d.next() - 0.5) * 2 * st.turn, cell, ...colour, born, life, 0]);
      continue;
    }
    const bed = bedAt(x, y), leaf = d.next() < 0.56 - 0.2 * bed, layer = leaf && d.next() > 0.42 ? 0 : 1; let size = r * 2.95, kind, colour;
    const any = (mix) => { let u = d.next(); for (const [k, share] of mix) if ((u -= share) < 0) return k; return mix[0][0]; };
    if (leaf) { kind = "leaf"; size *= 1.75; const q = d.between(0.88, 1.12); colour = d.pick(LEAF_LIGHT).map((c) => c * q); }
    else if (d.next() < bed * 0.88) { kind = any(MIX.bed); size *= 1.25 * d.between(0.95, 1.4); const q = d.between(0.9, 1.05); colour = d.pick(BED).map((c) => c * q); }
    else { kind = any(MIX.garden); size *= d.between(0.95, 1.45); const q = d.between(0.94, 1.02); colour = d.pick(WHITE).map((c) => c * q); }
    list.push([layer * 1000 - size + d.between(-30, 30), x, y, size, d.between(0, 6.2832), KINDS[kind][0] + Math.floor(d.next() * KINDS[kind][1]), ...colour, 1, 0.8, 0]);
  }
  list.sort((a, b) => a[0] - b[0]);
  const data = new Float32Array(list.length * FIELDS); list.forEach((v, n) => data.set(v.slice(1), n * FIELDS));
  return data;
}

// ---------- a bouquet: needs no photo ----------
export const BOUQUETS = {
  red: { paper: "#d8b78b", ribbon: "#b3233f", flowers: [["rose", 0.62, [[206, 30, 54], [176, 18, 44], [232, 64, 84]]], ["peony", 0.2, [[236, 92, 104], [214, 44, 70]]], ["five", 0.18, [[255, 246, 236]]]], tiny: [[255, 250, 242], [255, 236, 226]] },
  pink: { paper: "#f0cdc6", ribbon: "#d8738a", flowers: [["peony", 0.4, [[255, 178, 186], [250, 150, 166], [255, 208, 204]]], ["rose", 0.34, [[255, 150, 160], [255, 204, 190], [240, 116, 140]]], ["dahlia", 0.12, [[255, 190, 170]]], ["five", 0.14, [[255, 246, 238]]]], tiny: [[255, 244, 238], [255, 214, 216]] },
  white: { paper: "#e9dfce", ribbon: "#8fa38a", flowers: [["rose", 0.4, [[255, 250, 240], [252, 240, 222]]], ["peony", 0.34, [[255, 246, 238], [250, 232, 218]]], ["daisy", 0.14, [[255, 253, 246]]], ["four", 0.12, [[250, 250, 244]]]], tiny: [[255, 253, 246], [236, 242, 226]] },
  sunny: { paper: "#e6d2a4", ribbon: "#d9822b", flowers: [["dahlia", 0.34, [[255, 190, 60], [250, 150, 50]]], ["daisy", 0.26, [[255, 252, 242], [255, 226, 110]]], ["rose", 0.24, [[255, 206, 110], [252, 160, 90]]], ["five", 0.16, [[255, 236, 170]]]], tiny: [[255, 246, 214], [255, 214, 120]] },
  violet: { paper: "#d9cfe4", ribbon: "#7d5aa8", flowers: [["peony", 0.34, [[196, 160, 232], [170, 130, 214]]], ["rose", 0.26, [[150, 104, 196], [222, 190, 240]]], ["dahlia", 0.2, [[126, 92, 190], [204, 170, 236]]], ["five", 0.2, [[250, 244, 255]]]], tiny: [[246, 240, 255], [214, 196, 240]] },
};
// For a film that starts with the photo: the face is covered last, and the eyes at the very end.
export function eyesLast(plan, p) {
  const { data } = plan;
  if (["butterflies", "confetti", "stars"].includes(plan.name)) return plan; // here the photo is gone before they settle
  for (const face of p.face ? p.faces : []) {
    const xs = face.map((q) => q[0]), ys = face.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 14, ry = (y1 - y0) / 2 + 14, far = (y1 - y0) * 0.62, eyes = [[33, 133], [362, 263]].map(([a, b]) => [(face[a][0] + face[b][0]) / 2, (face[a][1] + face[b][1]) / 2]);
    for (let i = 0; i < data.length; i += FIELDS) {
      const x = data[i], y = data[i + 1];
      if (data[i + 10] < 3 || ((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2 > 1) continue;
      const d = Math.min(...eyes.map((e) => Math.hypot((x - e[0]) * 0.8, (y - e[1]) * 1.25)));
      data[i + 8] = 5.25 - 1.45 * Math.min(1, d / far) + 0.16 * (((i / FIELDS) * 0.618) % 1); data[i + 9] = 0.5;
    }
  }
  return plan;
}

export function planBouquet({ colours = "red", seed = 31 } = {}) {
  const d = dice(seed), b = BOUQUETS[colours], list = [], spots = [], cx = 360, cy = 424, cell = (k) => KINDS[k][0] + Math.floor(d.next() * KINDS[k][1]), tint = (set, j = 0.06) => { const c = d.pick(set), q = 1 + d.bell() * j; return c.map((v) => clamp((v * q) / 255, 0, 1)); };
  // The dome: big flowers in the middle, smaller ones towards the edge.
  for (let n = 0; n < 9000 && spots.length < 74; n++) {
    const a = d.next() * 6.2832, q = Math.sqrt(d.next()), x = cx + Math.cos(a) * q * 232, y = cy + Math.sin(a) * q * (Math.sin(a) > 0 ? 190 : 206), edge = q, gap = 62 - 22 * edge;
    if (spots.every((s) => Math.hypot(s[0] - x, s[1] - y) > (gap + s[3]) / 2)) spots.push([x, y, edge, gap]);
  }
  const pickKind = () => { let u = d.next(); for (const [k, share, set] of b.flowers) { if ((u -= share) < 0) return [k, set]; } return [b.flowers[0][0], b.flowers[0][2]]; };
  for (let n = 0; n < 64; n++) { const a = (n / 64) * 6.2832 + d.bell() * 0.08, q = d.between(0.86, 1.08), x = cx + Math.cos(a) * q * 246, y = cy + Math.sin(a) * q * 214, s = d.between(92, 138); if (y > 640) continue; list.push([0, x, y, s, a + d.bell() * 0.35, cell("leaf"), ...d.pick(d.next() < 0.5 ? LEAF_LIGHT : LEAF_DEEP), 2.55 + d.next() * 0.7, 0.9, 0]); }
  for (const [x, y, edge, gap] of spots) { const [k, set] = pickKind(), s = (gap + 44) * d.between(1.25, 1.55) * (k === "five" ? 0.62 : 1); list.push([1 + (1 - edge) * 0.5, x, y, s, d.next() * 6.28, cell(k), ...tint(set), 2.9 + edge * 1.5 + d.next() * 0.5, 1.1, 0]); }
  for (let n = 0; n < 130; n++) { const a = d.next() * 6.2832, q = Math.pow(d.next(), 0.35) * 1.1, x = cx + Math.cos(a) * q * 240, y = cy + Math.sin(a) * q * 212; if (y > 620) continue; list.push([q > 0.9 ? 0.5 : 2, x, y, d.between(17, 30), d.next() * 6.28, cell(d.next() < 0.7 ? "five" : "four"), ...tint(b.tiny, 0.03), 4.2 + d.next() * 1.1, 0.7, 0]); }
  list.sort((m, n) => m[0] - n[0]);
  const data = new Float32Array(list.length * FIELDS); list.forEach((v, n) => data.set(v.slice(1), n * FIELDS));
  return { data, count: spots.length, colours, paper: b.paper, ribbon: b.ribbon, petal: b.flowers[0][2].map((c) => c.map((v) => v / 255)), focus: [360, 470] };
}

// ---------- a heart made of "I love you" in many languages: needs no photo ----------
export const LOVE = ["I love you", "Seni seviyorum", "Te quiero", "Je t’aime", "Ti amo", "Ich liebe dich", "Eu te amo", "Ik hou van jou", "Jag älskar dig", "Jeg elsker dig", "Jeg elsker deg", "Minä rakastan sinua", "Ég elska þig", "Kocham cię", "Miluji tě", "Ľúbim ťa", "Szeretlek", "Te iubesc", "Обичам те", "Я тебя люблю", "Я тебе кохаю", "Volim te", "Ljubim te", "Волим те", "Те сакам", "Të dua", "Σ’ αγαπώ", "Es tevi mīlu", "Aš tave myliu", "Ma armastan sind", "Rwy’n dy garu di", "Tha gaol agam ort", "Maite zaitut", "T’estimo", "Inħobbok", "أحبك", "دوستت دارم", "Mən səni sevirəm", "Ez ji te hez dikim", "მიყვარხარ", "Ես քեզ սիրում եմ", "मैं तुमसे प्यार करता हूँ", "আমি তোমাকে ভালোবাসি", "ฉันรักเธอ", "Anh yêu em", "Aku cinta kamu", "Mahal kita", "我爱你", "愛してる", "사랑해", "Би чамд хайртай", "Nakupenda", "Ngiyakuthanda", "Ek het jou lief", "Mwen renmen w", "Aloha wau iā ʻoe", "Kei te aroha au ki a koe", "Mi amas vin", "Te amo", "Men seni sevaman"];
export function planHeart({ seed = 17, first = null } = {}) {
  const d = dice(seed), words = LOVE.slice(); if (first) words[0] = first;
  const COLS = 4, ROWS = Math.ceil(words.length / COLS), CW = 512, CH = 128, sheet = canvas(COLS * CW, ROWS * CH), g = sheet.getContext("2d"), wide = [];
  g.fillStyle = "#000"; g.fillRect(0, 0, sheet.width, sheet.height); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  words.forEach((w, n) => { let size = 78; do { g.font = `800 ${size}px Figtree, system-ui, "Noto Sans", sans-serif`; size -= 2; } while (g.measureText(w).width > CW - 24 && size > 24); wide.push(g.measureText(w).width / CH); g.fillText(w, ((n % COLS) + 0.5) * CW, (Math.floor(n / COLS) + 0.53) * CH); });
  // Points on a puffy heart: across, up, towards us.
  const pts = [], out = [];
  for (let n = 0; n < 60000 && pts.length < 620; n++) {
    const t = d.next() * 6.2832, q = Math.sqrt(d.next()), hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), side = d.next() < 0.5 ? -1 : 1;
    const x = hx * q * 19, y = -(hy * q + 1.5 * (1 - q)) * 19, z = side * Math.sqrt(1 - q * q) * 118 + (q > 0.97 ? d.between(-30, 30) : 0);
    if (pts.every((p) => Math.abs(p[1] - y) > 15 || Math.hypot((p[0] - x) * 0.34, p[1] - y, (p[2] - z) * 0.7) > 21)) pts.push([x, y, z, q]);
  }
  pts.forEach(([x, y, z, q], n) => {
    const k = n === 0 ? 0 : 1 + ((n - 1) % (words.length - 1)), v = d.between(0.46, 1), c = ramp("valentine", v), near = clamp(z / 118, -1, 1);
    out.push(n === 0 ? 0 : x, n === 0 ? -10 : y, n === 0 ? 132 : z, d.between(21, 27), k, c[0], c[1], c[2], n === 0 ? 0.2 : 1.9 + 2.6 * Math.pow(Math.hypot(x, y) / 330, 0.9) + d.next() * 0.5 - near * 0.3, 0.7, 0);
  });
  return { data: new Float32Array(out), count: out.length / FIELDS, languages: words.length, sheet, grid: [COLS, ROWS], ratio: CW / CH };
}

// ---------- many photos that become one ----------
// pics: small square canvases of the other photos. The first one is what the film starts on.
export function planPhotos(p, pics, { seed = 7 } = {}) {
  const d = dice(seed), STEP = 8, CELL = 128, n = Math.min(100, pics.length), cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), sheet = canvas(cols * CELL, rows * CELL), g = sheet.getContext("2d", { willReadFrequently: true }), light = [];
  g.imageSmoothingQuality = "high";
  for (let k = 0; k < n; k++) { const x = (k % cols) * CELL, y = Math.floor(k / cols) * CELL; g.drawImage(pics[k], x, y, CELL, CELL); const q = g.getImageData(x, y, CELL, CELL).data; let a = 0; for (let i = 0; i < q.length; i += 64) a += q[i] * 0.3 + q[i + 1] * 0.59 + q[i + 2] * 0.11; light.push(a / (q.length / 64) / 255); }
  const { fade, tone, raw, info } = p, dark = info.rim > 0.5, wall = dark ? [0.1, 0.09, 0.16] : [0.95, 0.91, 0.86];
  const own = (i) => { const m = raw[i] + 1e-3, want = clamp(0.03 + 0.97 * tone[i], 0, 1); return [p.red[i], p.green[i], p.blue[i]].map((c, k) => { const v = clamp(want + (c / m - 1) * want * 1.18, 0, 1); return wall[k] + (v - wall[k]) * fade[i]; }); };
  // The face itself, small, so the picture stays sharp between the tiles.
  const face = canvas(W / 2, H / 2), fg = face.getContext("2d"), px = fg.createImageData(W / 2, H / 2);
  for (let y = 0; y < H / 2; y++) for (let x = 0; x < W / 2; x++) { const c = own(y * 2 * W + x * 2), j = (y * (W / 2) + x) * 4; for (let k = 0; k < 3; k++) px.data[j + k] = c[k] * 255; px.data[j + 3] = 255; }
  fg.putImageData(px, 0, 0);
  const f = p.face ? p.faces[0] : null, xs = f ? f.map((q) => q[0]) : [300, 420], ys = f ? f.map((q) => q[1]) : [380, 520], mid = (v) => (Math.min(...v) + Math.max(...v)) / 2;
  const sx = Math.round(clamp(mid(xs), 200, 520) / STEP - 0.5), sy = Math.round(clamp(mid(ys), 300, 620) / STEP - 0.5), out = [], last = [];
  for (let y = 0; y * STEP < H; y++)
    for (let x = 0; x * STEP < W; x++) {
      const i = Math.min(H - 1, y * STEP + 4) * W + Math.min(W - 1, x * STEP + 4), c = own(i), want = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
      let k = Math.floor(d.next() * n); // of a few, the one that is about as bright as the spot, and not the neighbour's
      for (let q = 0; q < 3; q++) { const o = Math.floor(d.next() * n); if (Math.abs(light[o] - want) + (o === last[x] || o === last[x - 1] ? 0.5 : 0) < Math.abs(light[k] - want) + (k === last[x] || k === last[x - 1] ? 0.5 : 0)) k = o; }
      if (x === sx && y === sy) k = 0;
      last[x] = k;
      out.push((x + 0.5) * STEP, (y + 0.5) * STEP, STEP, 0, k, c[0], c[1], c[2], fade[i] > 0.1 ? 1 : 0.62, 1, 0);
    }
  return { data: new Float32Array(out), count: out.length / FIELDS, photos: n, sheet, grid: [cols, rows], face, first: pics[0], step: STEP, start: [(sx + 0.5) * STEP, (sy + 0.5) * STEP], focus: [(sx + 0.5) * STEP, (sy + 0.5) * STEP], near: 90 };
}

// The same portrait written in one sentence, over and over. Each letter takes the brightness of its spot.
export const ROW = 7.5;
// Every letter of the sentence, painted once into one picture.
export function letterSheet(text, font = "Figtree") {
  const line = text.trim().replace(/\s+/g, " ") + " ", chars = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(line)].map((q) => q.segment) : Array.from(line), glyphs = [...new Set(chars)].filter((c) => c !== " ");
  const CELL = 128, EM = 84, cols = Math.min(8, Math.max(1, glyphs.length)), rows = Math.ceil(glyphs.length / cols) || 1, sheet = canvas(cols * CELL, rows * CELL), g = sheet.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, sheet.width, sheet.height); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `800 ${EM}px ${font}, system-ui, sans-serif`;
  glyphs.forEach((c, n) => g.fillText(c, ((n % cols) + 0.5) * CELL, (Math.floor(n / cols) + 0.5) * CELL + EM * 0.34));
  const k = (ROW * 1.06) / EM, wide = new Map(chars.map((c) => [c, g.measureText(c).width * k * (c === " " ? 1.25 : 1)]));
  return { chars, glyphs, sheet, grid: [cols, rows], wide, size: CELL * k, sentence: chars.reduce((s, c) => s + wide.get(c), 0) };
}

export function planWords(p, { text = "I love you.", seed = 4 } = {}) {
  const d = dice(seed), { zone, fade, info } = p, { chars, glyphs, sheet, grid, wide, size, sentence } = letterSheet(text);
  // Start close on one sentence, on a bright part of the face. A long text runs on from row to row, and the film starts on its first words.
  const f = p.face ? p.faces[0] : null, xs = f ? f.map((q) => q[0]) : [W * 0.3, W * 0.7], ys = f ? f.map((q) => q[1]) : [300, 560], tall = Math.max(...ys) - Math.min(...ys), long = sentence > W * 0.45;
  const focus = f ? [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...ys) + tall * 0.17] : [W / 2, 440], near = long ? 5 : clamp((W * 0.9) / sentence, 2.6, 11);
  const middle = Math.round(focus[1] / ROW - 0.5); focus[1] = (middle + 0.5) * ROW;
  const shown = long ? (W / near) * 0.92 : sentence - wide.get(" "), x0 = focus[0] - shown / 2, starts = []; chars.reduce((s, c) => (starts.push(s), s + wide.get(c)), 0);
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, when = [];
  for (let n = 0; n <= 300; n++) when.push(Math.exp(Math.log(near) * (1 - ease(n / 300))));
  const seenAt = (x, y) => { const dx = x - focus[0], dy = y - focus[1], z = Math.min(dx < 0 ? focus[0] / -dx : dx > 0 ? (W - focus[0]) / dx : 99, dy < 0 ? focus[1] / -dy : dy > 0 ? (H - focus[1]) / dy : 99); if (z >= near) return 0; let a = 0, b = 300; while (b - a > 1) { const m = (a + b) >> 1; if (when[m] > z) a = m; else b = m; } return 2.25 + (b / 300) * 4.6; };
  const out = []; let letters = 0;
  for (let r = 0; r * ROW < H + ROW; r++) {
    const y = (r + 0.5) * ROW; let x = r === middle ? x0 : -d.next() * sentence, at = 0;
    if (long) { const o = ((((r - middle) * W - x0) % sentence) + sentence) % sentence; at = starts.findIndex((v) => v >= o); x = at < 0 ? sentence - o : starts[at] - o; at = Math.max(0, at); }
    else if (r === middle) while (x > 0) x -= sentence;
    for (; x < W + 4; at = (at + 1) % chars.length) {
      const c = chars[at], w = wide.get(c), mx = x + w / 2; x += w; letters++;
      if (c === " ") continue;
      const i = clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(mx), 0, W - 1), z = zone[i];
      let colour;
      const q = d.between(0.75, 1.15); colour = [0.3 * q, 0.13 * q, 0.25 * q];
      if (z && fade[i] > 0.02) { let lit = colourOf(p, i, d).map((v) => Math.min(1, v * 1.16 + 0.015)); if (z === 2 && !info.light) lit = lit.map((v, n) => v + [0.09, 0.03, 0.1][n]); colour = colour.map((v, n) => v + (lit[n] - v) * fade[i]); }
      const first = r === middle && mx >= x0 && mx <= x0 + shown, t = seenAt(mx, y);
      const born = first ? 0.3 + ((mx - x0) / shown) * Math.min(1.25, chars.length * 0.07) : t ? t - 0.1 + d.next() * 0.5 : 1.45 + d.next() * 0.7;
      out.push(mx, y, size, 0, glyphs.indexOf(c), colour[0], colour[1], colour[2], born, first ? 0.12 : 0.35, 0);
    }
  }
  // A faint light behind the letters, so the face holds together when it's small.
  const s = 4, light = canvas(W / s, H / s), lg = light.getContext("2d"), px = lg.createImageData(W / s, H / s);
  for (let y = 0; y < H / s; y++) for (let x = 0; x < W / s; x++) { const i = (y * s + 2) * W + x * s + 2, j = (y * (W / s) + x) * 4, q = zone[i] ? colourOf(p, i, { next: () => 1 }) : [0, 0, 0], a = fade[i]; for (let n = 0; n < 3; n++) px.data[j + n] = q[n] * a * 255; px.data[j + 3] = 255; }
  lg.putImageData(px, 0, 0);
  return { data: new Float32Array(out), count: out.length / FIELDS, letters: sheet, grid, light, focus, near, times: Math.round(letters / chars.length) };
}
