// Finds the faces in a photo and cuts the person out. Google's two small models run on the phone itself, so the photo never leaves it.
import { W, H, frameOf, readPhoto } from "./plan.js";

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
const load = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("no-model")); document.head.append(s); });

// The heavy files, with their size in bytes. They are fetched at the same time, so the wait is short and can be shown.
const HEAVY = { "face_mesh_solution_packed_assets.data": 3986256, "face_mesh_solution_simd_wasm_bin.wasm": 6161697, "selfie_segmentation_solution_simd_wasm_bin.wasm": 5694839, "selfie_segmentation.tflite": 249024 };

export function makeFinder(at) {
  let face = null, body = null, faces = [], mask = null, ready = null, got = 0;
  const here = new Map(), all = Object.values(HEAVY).reduce((a, b) => a + b), locateFile = (name) => here.get(name) || at(name);
  const bring = async (name) => {
    try {
      const r = await fetch(at(name)), parts = [];
      if (!r.ok) return;
      for (const reader = r.body.getReader(); ; ) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; }
      here.set(name, URL.createObjectURL(new Blob(parts, { type: name.endsWith(".wasm") ? "application/wasm" : "application/octet-stream" })));
    } catch { /* the loader then asks for the file itself */ }
  };
  const start = async () => {
    got = 0;
    await Promise.all([load(at("face_mesh.js")), load(at("selfie_segmentation.js")), ...Object.keys(HEAVY).map(bring)]);
    face = new window.FaceMesh({ locateFile });
    face.setOptions({ staticImageMode: true, maxNumFaces: 3, refineLandmarks: true, minDetectionConfidence: 0.5 });
    face.onResults((r) => (faces = r.multiFaceLandmarks || []));
    await face.initialize();
    body = new window.SelfieSegmentation({ locateFile });
    body.setOptions({ modelSelection: 0 });
    body.onResults((r) => { mask = canvas(r.segmentationMask.width, r.segmentationMask.height); mask.getContext("2d").drawImage(r.segmentationMask, 0, 0); });
    await body.initialize();
  };
  // Both models always get a picture of the same size: after ten different sizes they quietly start to fail.
  const SIDE = 768, sheet = canvas(SIDE, SIDE), pen = sheet.getContext("2d"), small = canvas(512, 512), nib = small.getContext("2d");
  // Looks for faces in one part of the photo and gives their points in the photo's own pixels.
  const look = async (photo, x, y, w, h) => {
    const k = SIDE / Math.max(w, h);
    pen.fillStyle = "#808080"; pen.fillRect(0, 0, SIDE, SIDE); pen.imageSmoothingQuality = "high";
    pen.drawImage(photo, x, y, w, h, 0, 0, w * k, h * k);
    faces = [];
    face.reset(); // forget the picture before, or its face bends this one
    await face.send({ image: sheet });
    return faces.map((f) => f.map((p) => [x + (p.x * SIDE) / k, y + (p.y * SIDE) / k]));
  };
  const box = (f) => { const xs = f.map((p) => p[0]), ys = f.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  return {
    warm: () => (ready ||= start().catch((e) => { ready = null; throw e; })),
    progress: () => Math.min(1, got / all),
    async faces(photo) {
      await this.warm();
      const w = photo.width, h = photo.height;
      let found = [];
      const add = (list) => { for (const f of list) { const [x0, y0, x1, y1] = box(f), same = found.some((g) => { const q = box(g); return Math.abs((q[0] + q[2]) / 2 - (x0 + x1) / 2) < (x1 - x0) / 2 && Math.abs((q[1] + q[3]) / 2 - (y0 + y1) / 2) < (y1 - y0) / 2; }); if (!same) found.push(f); } };
      add(await look(photo, 0, 0, w, h));
      // Nobody seen: they may be small in the picture, so look again closer, part by part.
      if (!found.length) face.setOptions({ minDetectionConfidence: 0.7 }); // closer up, only sure finds
      for (const part of found.length ? [] : [0.62, 0.4]) {
        const pw = w * part, ph = h * part, nx = Math.ceil((1 - part) / (part * 0.6)) + 1, ny = nx;
        for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) {
          add(await look(photo, ((w - pw) * a) / (nx - 1), ((h - ph) * b) / (ny - 1), pw, ph));
        }
        if (found.length) break;
      }
      face.setOptions({ minDetectionConfidence: 0.5 });
      // Keep the people the photo is about, not someone small in the background.
      const tall = (f) => { const b = box(f); return b[3] - b[1]; }, most = Math.max(0, ...found.map(tall));
      return found.filter((f) => tall(f) > most * 0.55).sort((a, b) => tall(b) - tall(a)).slice(0, 3);
    },
    // The cut-out for one part of the photo: a canvas whose alpha says how surely a spot belongs to the person.
    async cut(photo, x, y, w, h) {
      await this.warm();
      nib.imageSmoothingQuality = "high";
      nib.drawImage(photo, x, y, w, h, 0, 0, 512, 512);
      mask = null;
      body.reset();
      await body.send({ image: small });
      return mask;
    },
  };
}

// Opens a picture file the right way up and keeps it small enough for a phone.
export async function openPicture(file) {
  const url = typeof file === "string" ? file : URL.createObjectURL(file), img = new Image();
  img.src = url;
  try { await img.decode(); } catch { throw new Error("no-picture"); } finally { if (url !== file) setTimeout(() => URL.revokeObjectURL(url), 1000); }
  const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight)), c = canvas(img.naturalWidth * k, img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c;
}

// How much colour there is in a picture, or around some points of it.
function colourfulness(photo, points) {
  const s = 96, c = canvas(s, s), g = c.getContext("2d", { willReadFrequently: true }), out = [];
  const add = (x, y, w, h) => { g.drawImage(photo, x, y, w, h, 0, 0, s, s); const d = g.getImageData(0, 0, s, s).data; for (let i = 0; i < d.length; i += 64) { const hi = Math.max(d[i], d[i + 1], d[i + 2]); if (hi > 40) out.push((hi - Math.min(d[i], d[i + 1], d[i + 2])) / hi); } };
  if (points) for (const [x, y, r] of points) add(x - r, y - r, 2 * r, 2 * r); else add(0, 0, photo.width, photo.height);
  out.sort((a, b) => a - b);
  return out.length ? out[out.length >> 1] : 0;
}

// From a picture to everything the scenes need to know about it.
export async function prepare(photo, finder) {
  let faces = [], mask = null, subject = null;
  try { faces = await finder.faces(photo); } catch (e) { if (e.message !== "no-model") console.warn(e); }
  if (faces.length) {
    // A dog can pass for a face. People's cheeks have colour; if these have none in a colour photo, it isn't a person.
    const f = faces[0], r = Math.hypot(f[50][0] - f[280][0], f[50][1] - f[280][1]) * 0.12;
    if (colourfulness(photo) > 0.1 && colourfulness(photo, [[...f[50], r], [...f[280], r], [...f[151], r]]) < 0.1) faces = [];
  }
  const cutFrame = async (frame) => {
    const x0 = Math.max(0, -frame.ox / frame.scale), y0 = Math.max(0, -frame.oy / frame.scale), x1 = Math.min(photo.width, (W - frame.ox) / frame.scale), y1 = Math.min(photo.height, (1020 - frame.oy) / frame.scale);
    const m = await finder.cut(photo, x0, y0, x1 - x0, y1 - y0), c = canvas(W, H), g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    if (m) g.drawImage(m, x0 * frame.scale + frame.ox, y0 * frame.scale + frame.oy, (x1 - x0) * frame.scale, (y1 - y0) * frame.scale);
    return c;
  };
  const alpha = (c, step) => { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, hits = []; for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) if (d[(y * c.width + x) * 4 + 3] > 140) hits.push([x, y]); return hits; };
  try {
    if (!faces.length) {
      // No face: see whether one clear figure stands out of the picture.
      const m = await finder.cut(photo, 0, 0, photo.width, photo.height);
      if (m) {
        const d = m.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, m.width, m.height).data, at = (x, y) => d[(y * m.width + x) * 4 + 3];
        const hits = alpha(m, 4), share = hits.length / ((m.width / 4) * (m.height / 4));
        let vague = 0, all = 0, rim = 0, sides = 0;
        for (let i = 3; i < d.length; i += 64) { all += d[i] > 30; vague += d[i] > 30 && d[i] < 225; }
        for (let n = 0; n < m.height; n += 4) { sides += 2; rim += (at(1, n) > 140) + (at(m.width - 2, n) > 140); }
        for (let n = 0; n < m.width; n += 4) { sides++; rim += at(n, 1) > 140; }
        if (window.bloomTalk) window.bloomTalk("no face", { share, vague: vague / all, rim: rim / sides });
        if (share > 0.1 && share < 0.7 && vague / all < 0.25 && rim / sides < 0.12) { const cut = (list, q) => list.sort((a, b) => a - b)[Math.floor(list.length * q)], kx = photo.width / m.width, ky = photo.height / m.height, xs = hits.map((h) => h[0]), ys = hits.map((h) => h[1]); subject = [cut(xs, 0.01) * kx, cut(ys, 0.01) * ky, cut(xs, 0.99) * kx, cut(ys, 0.99) * ky]; }
      }
    }
    const frame = frameOf(photo, faces, subject);
    if (faces.length || subject) mask = await cutFrame(frame);
    if (mask) { const share = alpha(mask, 6).length / ((W / 6) * (900 / 6)); if (share < 0.08) { mask = null; if (!faces.length) subject = null; } }
  } catch (e) { mask = null; console.warn(e); }
  const frame = frameOf(photo, faces, mask || faces.length ? subject : null);
  const read = await readPhoto(photo, frame, mask, faces);
  return Object.assign(read, { source: { frame, mask, faces } });
}
