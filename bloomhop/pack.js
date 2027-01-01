// Squeezes a plan into a small file and back, for the sample films.
import { FIELDS } from "./plan.js";
const WIDE = [[0, -40, 800], [1, -40, 1400], [2, 0, 260], [3, 0, 6.3], [8, 0, 13]], THIN = [[4, 0, 255], [5, 0, 1.2], [6, 0, 1.2], [7, 0, 1.2], [9, 0, 2], [10, 0, 255]];
export function pack(data) {
  const n = data.length / FIELDS, out = new Uint8Array(4 + n * 16), v = new DataView(out.buffer); v.setUint32(0, n, true);
  let at = 4;
  for (const [f, lo, span] of WIDE) for (let i = 0; i < n; i++, at += 2) v.setUint16(at, Math.max(0, Math.min(65535, Math.round(((data[i * FIELDS + f] - lo) / span) * 65535))), true);
  for (const [f, lo, span] of THIN) for (let i = 0; i < n; i++) out[at++] = Math.max(0, Math.min(255, Math.round(((data[i * FIELDS + f] - lo) / span) * 255)));
  return out;
}
export function unpack(buffer) {
  const v = new DataView(buffer), n = v.getUint32(0, true), data = new Float32Array(n * FIELDS);
  let at = 4;
  for (const [f, lo, span] of WIDE) for (let i = 0; i < n; i++, at += 2) data[i * FIELDS + f] = lo + (v.getUint16(at, true) / 65535) * span;
  for (const [f, lo, span] of THIN) for (let i = 0; i < n; i++) data[i * FIELDS + f] = lo + (v.getUint8(at++) / 255) * span;
  return data;
}
