// The first screen: the film fills it, the wind blows, and scrolling runs the film until it lands in a chat.
import { W, planField, STYLES } from "./plan.js";

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const NOUN = { flowers: "flowers", butterflies: "butterflies", hearts: "hearts", diamonds: "diamonds", stars: "stars", confetti: "pieces of confetti" }; // the styles that start with the photo
// How far down the story (in screens) each moment of the film is, and when each line can be read.
const TIMES = [[0.62, 0.3], [1.02, 0.45], [2.35, 6.9], [2.95, 9.6], [3.7, 12]], LINES = [[0.5, 1.08], [1.2, 2.34], [2.46, 3.06], [3.5, 99]], IRIS = [3.06, 3.72];

export function makeFront({ stage, view, film, go }) {
  const $ = (id) => document.getElementById(id), root = $("film"), show = $("show"), pane = $("stage"), slot = $("slot"), was = $("was"), lines = [...document.querySelectorAll("#says > li")], shade = $("shade"), above = $("above");
  const wide = matchMedia("(min-aspect-ratio: 21/20) and (min-width: 640px)");
  let w = 1, h = 1, tall = 1, side = false, sharp = 1, slow = 0, last = 0, clock = 0, from = null, fields = {}, planted = "", landed = false, count = 0, clipped = "", telling = false;
  const hand = { x: 0, y: 0, ax: 0, ay: 0, force: 0 };

  // Where the picture lies on the screen: left edge, top edge, pixels per unit.
  const near = () => { if (side) { const s = h / 900; return [w * 0.7 - 360 * s, 0, s]; } const s = Math.max(w / W, h / 1280); return [(w - W * s) / 2, 0, s]; };
  const far = () => { if (!side) { const [x, , s] = near(); return [x, Math.min(0, tall - 104 - 1150 * s), s]; } const s = h / 1290; return [w * 0.7 - 360 * s, 0, s]; };
  const small = () => { const a = slot.getBoundingClientRect(), b = show.getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width / W]; };
  const between = (a, b, k) => { const s = Math.exp(mix(Math.log(a[2]), Math.log(b[2]), k)), x = mix(a[0] + 360 * a[2], b[0] + 360 * b[2], k), y = mix(a[1] + 470 * a[2], b[1] + 470 * b[2], k); return [x - 360 * s, y - 470 * s, s]; };
  const boxOf = ([x, y, s]) => [-x / s, -y / s, w / s, h / s];

  function resize() { const k = Math.min(devicePixelRatio || 1, 2.2, (side ? 2300 : 1000) / w) * sharp; stage.size(Math.round(w * k), Math.round(h * k)); }
  function measure() { w = show.clientWidth || 1; h = show.clientHeight || 1; tall = innerHeight || 1; side = wide.matches; fields = {}; planted = ""; }
  // Everything a wide screen can show of this style, so that the opening photo and the field reach the edges.
  const reach = () => { if (!side) return null; const a = boxOf(far()); return [a[0], -40, a[2], a[3] + 80]; };
  const plot = () => { const a = boxOf(far()); return side ? [a[0] - 30, -40, a[0] + a[2] + 30, a[3] + 40] : [-20, 1290, W + 20, a[1] + a[3] + 30]; };
  function plant(scene) { // the flowers beside the picture
    if (planted === scene) return; planted = scene;
    stage.field(scene === "flowers" || STYLES[scene] ? (fields[scene] ||= planField(scene, plot())) : null);
  }
  function look(at, k = 0) {
    stage.frame(boxOf(at));
    let clip = "";
    if (k > 0) { // the picture closes around the film until only the message is left
      const q = ease(Math.min(1, k * 1.7)), edge = (v) => Math.max(0, v), l = edge(at[0]), t = edge(at[1]), r = edge(w - at[0] - W * at[2]), b = edge(h - at[1] - 1280 * at[2]);
      clip = `inset(${(t * q).toFixed(1)}px ${(r * q).toFixed(1)}px ${(b * q).toFixed(1)}px ${(l * q).toFixed(1)}px round ${(22 * q).toFixed(1)}px)`;
    }
    if (clip !== clipped) pane.style.clipPath = clipped = clip;
  }
  const at = (p) => { let a = [0.06, from ?? 0.3]; for (const b of TIMES) { if (p < b[0]) return mix(a[1], b[1], (p - a[0]) / (b[0] - a[0])); a = b; } return a[1]; };

  return {
    measure, resize, reach, plant,
    telling: () => telling, // the film belongs to the scrolling now, so it doesn't move on to the next style by itself
    // One picture of the film on the first screen. Returns the film's new time.
    frame(now, scene, t, pieces) {
      const dt = clamp((now - last) / 1000, 0.001, 0.05), real = now - last; last = now; clock += dt; count = pieces;
      const p = Math.max(0, -root.getBoundingClientRect().top) / tall; telling = Boolean(slot) && p > 0.06;
      if (telling) {
        if (!NOUN[scene]) { go("flowers"); return t; }
        from ??= t; t += (at(p) - t) * (1 - Math.exp(-dt * 11));
      } else { from = null; t += dt * 1.15; }
      const open = telling ? ease((p - 1.9) / 1) : 0, k = telling ? clamp((p - IRIS[0]) / (IRIS[1] - IRIS[0])) : 0;
      look(k > 0 ? between(far(), small(), ease(k)) : open > 0 ? between(near(), far(), open) : near(), k);
      if (k > 0.75 && planted) { stage.field(null); planted = ""; } else if (k <= 0.75) plant(scene);
      const s = near()[2]; hand.x += (hand.ax - hand.x) * (1 - Math.exp(-dt * 14)); hand.y += (hand.ay - hand.y) * (1 - Math.exp(-dt * 14)); hand.force *= Math.exp(-dt * 2.6);
      const b = boxOf(k > 0 ? small() : near());
      stage.air({ clock, blow: scene === "flowers", touch: hand.force > 0.02 && k === 0 && open === 0 ? [b[0] + hand.x / s, b[1] + hand.y / s, 34 * hand.force, side ? 120 : 90] : null });
      if (slot) {
        lines.forEach((el, n) => { const [a, z] = LINES[n], v = telling ? Math.min(clamp((p - a) / 0.14), clamp((z - p) / 0.14)) : 0; el.style.opacity = v.toFixed(3); el.style.visibility = v > 0 ? "visible" : "hidden"; });
        shade.style.opacity = telling ? Math.min(clamp((p - 0.3) / 0.3), clamp(((side ? 3.12 : 2.5) - p) / 0.2)).toFixed(3) : 0;
        above.style.opacity = telling && !side ? Math.min(clamp((p - 2.3) / 0.2), clamp((3.12 - p) / 0.12)).toFixed(3) : 0;
        if (telling && p > 1 && p < 2.6) { const n = clamp((t - 0.7) / 5.6), all = Math.round(count * n).toLocaleString("en-US"); $("tally").textContent = n < 1 ? `${all} so far. Keep scrolling.` : `All ${all} of them.`; $("noun").textContent = NOUN[scene]; }
        show.classList.toggle("closing", k > 0); if (landed !== k > 0.97) show.classList.toggle("landed", (landed = k > 0.97));
      }
      // A device that can't keep up gets fewer pixels instead of a stutter.
      if (real > 27 && real < 200) slow++; else if (slow > 0) slow -= 0.5;
      if (slow > 30 && sharp > 0.62) { sharp *= 0.8; slow = 0; resize(); }
      return t;
    },
    still(scene) { plant(scene); look(near()); stage.air({ blow: false }); resize(); },
    leave() { stage.frame(null); stage.field(null); planted = ""; stage.air(); pane.style.clipPath = clipped = ""; },
    // Keeps the last picture on top while the next style begins.
    keep() { if (!view.width || view.style.opacity === "0") return; was.width = view.width; was.height = view.height; was.getContext("2d").drawImage(view, 0, 0); was.style.transition = "none"; was.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { was.style.transition = "opacity .8s"; was.style.opacity = 0; })); },
    listen() {
      const move = (e, force) => { const b = show.getBoundingClientRect(); hand.ax = e.clientX - b.left; hand.ay = e.clientY - b.top; if (hand.force < 0.05) { hand.x = hand.ax; hand.y = hand.ay; } hand.force = Math.min(1.6, Math.max(hand.force, 0.2) + force); };
      addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") move(e, 0.09); }, { passive: true });
      addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && e.target.closest?.("#film")) move(e, 1.5); }, { passive: true });
    },
  };
}

// The wall of styles: each film loads when it comes near and runs only while it can be seen.
export function wall(calm) {
  const films = document.querySelectorAll("video[data-film]"); if (!films.length) return;
  const near = new IntersectionObserver((list) => { for (const { target: v, isIntersecting } of list) if (isIntersecting) { near.unobserve(v); v.poster = `${v.dataset.film}.webp`; if (!calm) { v.muted = true; v.preload = "auto"; v.src = `${v.dataset.film}.mp4`; seen.observe(v); } } }, { rootMargin: "500px 0px" });
  const seen = new IntersectionObserver((list) => { for (const { target: v, isIntersecting } of list) isIntersecting ? v.play().catch(() => {}) : v.pause(); });
  for (const v of films) near.observe(v);
}
