// The page: shows the sample film, takes a photo, asks who it is for, plays the film and saves it.
import { planFlowers, planWords, planPieces, planBouquet, planHeart, planPhotos, letterSheet, eyesLast, STYLES, BOUQUETS } from "./plan.js";
import { makeStage, paintCaptions, openingPicture, SECONDS } from "./scene.js";
import { makeFinder, openPicture, prepare } from "./find.js";
import { unpack } from "./pack.js";
import { LOOKS, ORDER, WHY } from "./looks.js";
import * as pass from "./pass.js";
import { makeFront, wall } from "./front.js";

const $ = (id) => document.getElementById(id), body = document.body, view = $("view");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(pointer: coarse)").matches;
const show = (el, on = true) => { el.hidden = !on; };
const press = (group, key, value) => { for (const b of group.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset[key] === value)); };
// Only on our own site: counts openings, finished films and saves. No names, no photos.
const count = (what, page = "bloomhop") => { if (location.hostname === "bloomhop.app") fetch(`/count/${page}/${what}`, { method: "POST", keepalive: true }).catch(() => {}); };

const here = (f) => new URL(f, import.meta.url).href; // our files, whatever page uses them
const FIRST = body.dataset.look || "flowers"; // the style a page opens with

let stage = null, front = null, downloads = null;
const atStart = () => body.dataset.step === "start" && front;
window.claude?.use?.("downloads").then((d) => (downloads = d)).catch(() => {});
const finder = makeFinder((name) => new URL(`models/${name}`, import.meta.url).href);

// ---------- music ----------
const music = {
  on: true, ctx: null, buffer: null, source: null, gain: null, bytes: null,
  // Phones only allow sound after a touch, so this is called from taps. "playback" lets an iPhone in silent mode play it too.
  wake() { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {} if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); } if (this.ctx.state !== "running") this.ctx.resume().catch(() => {}); this.load(); },
  async load() { if (!this.bytes) this.bytes = fetch(here("tune.mp4")).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); const b = await this.bytes; if (b && this.ctx && !this.buffer) this.buffer = await this.ctx.decodeAudioData(b.slice(0)).catch(() => null); return b; },
  raw() { return this.bytes || fetch(here("tune.mp4")).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); },
  play(at = 0) { this.stop(); if (!this.ctx || !this.buffer) return; this.gain.gain.value = this.on ? 1 : 0; const s = (this.source = this.ctx.createBufferSource()); s.buffer = this.buffer; s.connect(this.gain); s.start(this.ctx.currentTime + Math.max(0, -at), Math.max(0, at)); },
  stop() { try { this.source?.stop(); } catch {} this.source = null; },
  set(on) { this.on = on; if (this.gain) this.gain.gain.value = on ? 1 : 0; $("sound").setAttribute("aria-pressed", String(on)); },
};

// ---------- the film on the screen ----------
const film = { scene: FIRST, t: 0, t0: 0, going: false, id: 0, until: Infinity, then: null, slow: 0, sharp: true };
function fit() {
  if (atStart()) return front.resize();
  const want = view.clientWidth * Math.min(3, devicePixelRatio || 1), w = want > 760 && film.sharp ? 1080 : want > 460 ? 720 : 540;
  stage.size(w, (w * 16) / 9);
}
function frame(now) {
  film.id = 0;
  if (!film.going) return;
  const was = film.t, start = atStart(); film.t = start ? front.frame(now, film.scene, film.t, sample.pieces) : (now - film.t0) / 1000;
  if (!film.going) return;
  stage.draw(film.scene, film.t); view.style.opacity = 1;
  // A phone that can't keep up gets a smaller picture instead of a stuttering one.
  if (!start && film.t > 1 && view.width > 720) { film.slow = film.t - was > 0.03 ? film.slow + 1 : Math.max(0, film.slow - 1); if (film.slow > 14) { film.sharp = false; film.slow = 0; fit(); } }
  if (film.t >= film.until && !(start && front.telling())) { const f = film.then; film.until = Infinity; film.then = null; f && f(); }
  if (film.going) film.id = requestAnimationFrame(frame);
}
function run(scene, { from = -0.25, until = Infinity, then = null, sound = false } = {}) {
  film.scene = scene; film.t = from; film.t0 = performance.now() - from * 1000; film.until = until; film.then = then; film.slow = 0; film.going = true;
  if (!atStart()) front?.leave(); fit();
  if (sound) music.play(from); else music.stop();
  if (!film.id) film.id = requestAnimationFrame(frame);
}
function rest() { film.going = false; music.stop(); if (film.id) cancelAnimationFrame(film.id); film.id = 0; }
document.addEventListener("visibilitychange", () => {
  if (body.dataset.step === "busy") return;
  if (document.hidden) { film.left = film.going ? { scene: film.scene, from: film.t, until: film.until, then: film.then, sound: !!music.source } : null; rest(); } else if (film.left) { run(film.left.scene, film.left); film.left = null; }
});

// ---------- one way to hand any plan to the stage ----------
const put = (scene, plan, photo) => (STYLES[scene] ? stage.pieces(plan) : scene === "bouquet" ? stage.bouquet(plan, photo) : stage[scene](plan));
const countOf = (scene, plan) => (scene === "words" ? plan.times : scene === "heart" ? plan.languages : scene === "photos" ? plan.photos : plan.count);
const linesFor = (scene, plan, why, card, photo) => { const [one, two, line2] = LOOKS[scene].lines(countOf(scene, plan), why); return { one, two, line1: card, line2, night: !!LOOKS[scene].night, photo }; };
const covers = (scene) => scene === "flowers" || !!STYLES[scene]; // styles that can start with the photo, because their pieces land right on it

// ---------- the sample on the first screen ----------
const sample = { meta: null, loaded: {}, scene: FIRST, shown: "", pieces: 0, hold: !!body.dataset.hold }; // hold: stay with one style
const PHRASE = "I love you, Maya.";
const CARD = { words: ["love", "I love you, Maya"], heart: ["love", "I love you, Maya"], butterflies: ["love", "I love you, Maya"], diamonds: ["valentine", "Be my Valentine, Maya"], hearts: ["valentine", "Be my Valentine, Maya"] };
const picture = async (src) => { const i = new Image(); i.src = here(src); await i.decode(); return i; };
async function loadSample(scene) {
  sample.meta ||= await fetch(here("sample/sample.json")).then((r) => r.json());
  return (sample.loaded[scene] ||= (async () => {
    if (scene === "bouquet") return { ...planBouquet({ colours: "red" }), photo: await picture("sample/face.webp") };
    if (scene === "heart") return planHeart();
    const data = unpack(await fetch(here(`sample/${scene}.bin`)).then((r) => r.arrayBuffer())), meta = sample.meta[scene];
    if (scene === "photos") { const [sheet, face, first] = await Promise.all(["tiles", "tone", "first"].map((n) => picture(`sample/${n}.webp`))); return { ...meta, data, sheet, face, first }; }
    if (scene !== "words") return { ...meta, data, person: await (sample.person ||= picture("sample/person.webp")) };
    const s = letterSheet(PHRASE);
    return { ...meta, data, letters: s.sheet, grid: s.grid, light: await picture("sample/light.webp") };
  })());
}
const BLANK = Object.assign(document.createElement("canvas"), { width: 2, height: 2 });
const nextOf = (scene) => ORDER[(ORDER.indexOf(scene) + 1) % ORDER.length];
async function playSample(scene) {
  sample.scene = scene; choose(scene);
  const plan = await loadSample(scene), stale = () => sample.scene !== scene || body.dataset.step !== "start";
  if (stale()) return;
  if (STYLES[scene] || scene === "heart") { await stage.warm(); if (stale()) return; }
  const [why, card] = CARD[scene] || ["birthday", "Happy birthday, Maya"];
  if (sample.shown) front.keep();
  put(scene, plan, plan.photo); stage.opening(plan.person ? (sample.opening ||= openingPicture(plan.person, sample.meta.frame, undefined, front.reach())) : null);
  stage.captions({ ...paintCaptions({ ...linesFor(scene, plan, why, card, !!plan.person), mark: false }, 1), one: BLANK, two: BLANK }); // the page does the talking here
  sample.shown = scene; sample.pieces = countOf(scene, plan); front.plant(scene);
  if (calm) { rest(); front.still(scene); stage.draw(scene, 11.4); view.style.opacity = 1; return; }
  run(scene, { from: plan.person ? (STYLES[scene] ? 1.3 : 0.3) : 1.4, until: 11.5, then: () => playSample(sample.hold ? scene : nextOf(scene)) });
}

// ---------- making one ----------
const me = { scene: FIRST, why: body.dataset.why || "birthday", garden: "auto", start: "photo", colours: "red", own: {}, photo: null, more: [], reading: null, read: null, plans: {}, key: {}, blob: null, stop: null };
const who = () => $("who").value.trim();
const text = { line1: () => me.own.line1 ?? WHY[me.why].card(who()), words: () => (me.own.words ?? WHY[me.why].words(who())) || "I love you.", line2: () => me.own.line2 };

function step(name) {
  body.dataset.step = name;
  show($("ask"), name === "ask"); show($("tray"), name === "done" || name === "busy");
  const home = name === "start" ? $("act") : $("tray-done"); if ($("looks").parentNode !== home) home.prepend($("looks")); // one row of styles, used in both places
  show($("close"), ["play", "done"].includes(name)); show($("sound"), ["play", "done"].includes(name));
  if (name === "busy") body.dataset.step = "done";
}
function tray(which) { for (const k of ["done", "busy", "ready"]) show($(`tray-${k}`), k === which); }

$("why").innerHTML = Object.entries(WHY).map(([k, v]) => `<button type="button" data-why="${k}" aria-pressed="${k === me.why}">${v.label}</button>`).join("");
$("looks").innerHTML = ORDER.map((k) => `<button type="button" data-look="${k}" aria-pressed="${k === FIRST}"><img src="${here(`img/look-${k}.webp`)}" width="96" height="120" alt="" loading="lazy"><span>${LOOKS[k].name}</span></button>`).join("");
$("colours").innerHTML = Object.entries(BOUQUETS).map(([k, v]) => `<button type="button" data-colours="${k}" aria-pressed="${k === me.colours}" aria-label="${k}"><i style="background:rgb(${v.flowers[0][2][0]})"></i></button>`).join("");
const hints = () => { const look = LOOKS[me.scene]; $("line1").placeholder = WHY[me.why].card(who()); $("words").placeholder = WHY[me.why].words(who()); $("line2").placeholder = look.lines(me.scene === "heart" ? 60 : me.scene === "photos" ? me.more.length : 12000, me.why)[2]; };
const TITLE = $("headline").textContent; // a page's own headline belongs to the style it opens with
// The buttons and fields that belong to the chosen style.
function choose(scene) {
  me.scene = scene; press($("looks"), "look", scene);
  const look = LOOKS[scene], b = $("looks").querySelector(`[data-look=${scene}]`), list = $("looks");
  if (b) list.scrollTo({ left: b.offsetLeft - (list.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  for (const el of document.querySelectorAll("[data-for]")) show(el, el.dataset.for.split(" ").includes(scene));
  for (const el of document.querySelectorAll("#pick-text, [data-pick]")) el.textContent = look.go || "Choose a photo"; $("headline").textContent = scene === FIRST ? TITLE : look.head; show($("from"), !look.bare); $("bloom").textContent = look.verb || "Make the film";
  const bare = look.bare && !me.reading;
  $("other").textContent = bare || !me.photo ? "Add a photo" : "Other photo"; show($("other"), scene !== "heart");
  hints();
}
$("why").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; me.why = b.dataset.why; press($("why"), "why", me.why); hints(); });
$("garden").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; me.garden = b.dataset.garden; press($("garden"), "garden", me.garden); });
$("start").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; me.start = b.dataset.start; press($("start"), "start", me.start); });
$("colours").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; me.colours = b.dataset.colours; press($("colours"), "colours", me.colours); });
$("who").addEventListener("input", hints);

$("pick").addEventListener("pointerdown", () => { music.wake(); if (!LOOKS[me.scene].bare) finder.warm().catch(() => {}); });
$("pick").addEventListener("click", () => { music.wake(); sample.hold = true; if (LOOKS[me.scene].bare) askFor(); else $("file").click(); });
for (const b of document.querySelectorAll("[data-pick]")) { b.addEventListener("pointerdown", () => { music.wake(); if (!LOOKS[me.scene].bare) finder.warm().catch(() => {}); }); b.addEventListener("click", () => $("pick").click()); }
for (const b of document.querySelectorAll("[data-tile]")) b.addEventListener("click", () => { choose(b.dataset.tile); $("pick").click(); });
$("from").addEventListener("click", () => { music.wake(); takePhoto(here("sample/person.webp")); });
$("file").addEventListener("change", async () => {
  const file = $("file").files[0]; $("file").value = "";
  if (!file) return;
  takePhoto(file);
});
$("files").addEventListener("change", async () => {
  const list = [...$("files").files].slice(0, 100); $("files").value = "";
  if (list.length) await addPhotos(list);
});
$("more-photos").addEventListener("click", () => $("files").click());
$("bouquet-photo").addEventListener("click", () => $("file").click());
async function addPhotos(list) {
  const was = body.dataset.step; if (was !== "ask") { rest(); step("ask"); }
  $("bloom").disabled = true; let n = 0;
  for (const file of list) {
    $("more-text").textContent = `Opening ${++n} of ${list.length}`;
    try { me.more.push(facePicture(await openPicture(file), [], me.more.length ? 160 : 720)); } catch (e) { console.warn(e); }
    await new Promise((r) => setTimeout(r));
  }
  $("bloom").disabled = false; $("more-text").textContent = me.more.length ? `${me.more.length} photos added` : "None of these could be opened"; $("more-photos").textContent = "Add more photos"; hints();
}
// A square around the face, for the small picture on the bouquet and the tiles.
function facePicture(photo, faces, size) {
  const c = Object.assign(document.createElement("canvas"), { width: size, height: size }), g = c.getContext("2d"); let side = Math.min(photo.width, photo.height), x = (photo.width - side) / 2, y = (photo.height - side) * 0.3;
  if (faces.length) { const q = faces.flat(), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); side = Math.min(side, Math.max(x1 - x0, y1 - y0) * 2); x = Math.max(0, Math.min(photo.width - side, (x0 + x1) / 2 - side / 2)); y = Math.max(0, Math.min(photo.height - side, (y0 + y1) / 2 - side * 0.52)); }
  g.imageSmoothingQuality = "high"; g.drawImage(photo, x, y, side, side, 0, 0, size, size); return c;
}
function askFor() { rest(); $("wait").textContent = ""; $("bloom").disabled = false; step("ask"); choose(me.scene); if (!touch) $("who").focus(); }
// Pictures further down a page that start one style, and for the bouquet its colours.
for (const b of document.querySelectorAll("[data-make]")) b.addEventListener("click", () => {
  music.wake(); sample.hold = true;
  if (b.dataset.colours) { me.colours = b.dataset.colours; press($("colours"), "colours", me.colours); }
  scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); choose(b.dataset.make);
  if (LOOKS[b.dataset.make].bare) askFor(); else playSample(b.dataset.make);
});
for (const name of ["dragover", "drop"]) addEventListener(name, (e) => { e.preventDefault(); const f = name === "drop" && e.dataTransfer.files[0]; if (f) takePhoto(f); });

function takePhoto(file) {
  rest(); me.read = null; me.photo = null; me.plans = {}; me.key = {}; me.blob = null;
  $("bloom").disabled = false; $("wait").textContent = finder.progress() < 1 ? "Getting the face finder" : "Looking at the photo…";
  step("ask");
  if (!touch) $("who").focus();
  const mine = (me.reading = (async () => {
    const photo = await openPicture(file), p = await prepare(photo, finder);
    if (me.reading === mine) { me.read = p; me.photo = photo; $("wait").textContent = p.faces.length > 1 ? "Found them. Ready when you are." : p.face ? "Found the face. Ready when you are." : "No face found, so we use the whole picture."; }
    return p;
  })());
  choose(me.scene);
  // The first time, the face finder has to be fetched: show how far it is.
  const tick = setInterval(() => { const v = finder.progress(); if (me.reading !== mine || me.read || body.dataset.step !== "ask") return clearInterval(tick); $("wait").textContent = v < 1 ? `Getting the face finder, ${Math.round(v * 100)}%` : "Looking at the photo…"; }, 200);
  mine.catch((e) => { if (me.reading !== mine) return; clearInterval(tick); console.warn(e); $("wait").textContent = "This picture can’t be opened. Try another one."; });
}

const first = (scene) => covers(scene) && me.start === "photo"; // does this film start with the photo?
const keyOf = (scene, words) => (({ flowers: me.garden, words, bouquet: me.colours, photos: String(me.more.length) })[scene] ?? "one") + (first(scene) ? "+photo" : "");
function planOf(scene, p, words) {
  if (first(scene)) return eyesLast(scene === "flowers" ? planFlowers(p, { garden: me.garden }) : planPieces(p, scene), p);
  if (scene === "flowers") return planFlowers(p, { garden: me.garden });
  if (scene === "words") return planWords(p, { text: words });
  if (scene === "bouquet") return planBouquet({ colours: me.colours });
  if (scene === "heart") return planHeart();
  if (scene === "photos") return planPhotos(p, me.more.length ? me.more : [facePicture(me.photo, p.source.faces, 720)]);
  return planPieces(p, scene);
}
async function watch() {
  const scene = me.scene, words = text.words(), p = me.reading ? await me.reading : null;
  if (!p && !LOOKS[scene].bare) return $("file").click();
  await Promise.all([document.fonts.load("700 40px Caveat", text.line1() + (text.line2() || "") + "Iwo"), document.fonts.load("800 40px Figtree", words), STYLES[scene] || scene === "heart" ? stage.warm() : null, Promise.race([music.load(), new Promise((r) => setTimeout(r, 1500))])]).catch(() => {}); // never let the film wait long for the music
  const key = keyOf(scene, words);
  if (me.key[scene] !== key) { me.plans[scene] = planOf(scene, p, words); me.key[scene] = key; }
  const plan = me.plans[scene], lines = linesFor(scene, plan, me.why, text.line1(), first(scene));
  if (text.line2()) lines.line2 = text.line2();
  me.lines = { ...lines, mark: !pass.read(), cover: !may() };
  rest(); put(scene, plan, scene === "bouquet" && p && me.photo ? facePicture(me.photo, p.source.faces, 400) : null); stage.opening(first(scene) ? openingPicture(me.photo, p.source.frame, p.face ? p.faces : []) : null); stage.captions(paintCaptions(me.lines)); sample.shown = ""; me.blob = null;
  choose(scene); step("play"); tray("done"); show($("tray"), false);
  requestAnimationFrame(() => run(scene, { from: calm ? 11.4 : -0.35, until: calm ? 11.5 : SECONDS, sound: !calm, then: finished }));
}
function finished() { if (body.dataset.step !== "play") return; step("done"); tray("done"); offered(); count("finish"); setTimeout(() => body.dataset.step === "done" && film.going && fit(), 700); }

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  for (const k of ["line1", "line2", "words"]) me.own[k] = $(k).value.trim() || undefined;
  document.activeElement?.blur(); music.wake();
  $("bloom").disabled = true; $("bloom").textContent = "One moment…";
  await new Promise((r) => setTimeout(r, 30));
  try { await watch(); } catch (err) { console.warn(err); if (!me.read) $("wait").textContent = "This picture can’t be opened. Try another one."; step(me.read ? "ask" : "start"); if (!me.read) playSample(sample.scene); }
  $("bloom").disabled = false; $("bloom").textContent = LOOKS[me.scene].verb || "Make the film";
});
$("looks").addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const scene = b.dataset.look;
  if (body.dataset.step === "start") { sample.hold = true; return playSample(scene); }
  choose(scene); music.wake();
  if (!me.reading && !LOOKS[scene].bare) return $("file").click(); // this one needs a photo
  await new Promise((r) => setTimeout(r, 30)); watch();
});
$("again").addEventListener("click", () => { music.wake(); watch(); });
$("change").addEventListener("click", () => { rest(); step("ask"); $("wait").textContent = ""; });
$("other").addEventListener("click", () => $("file").click());
$("sound").addEventListener("click", () => { music.wake(); music.set(!music.on); });
$("close").addEventListener("click", home);
$("view").addEventListener("click", () => { if (body.dataset.step === "done" && !calm) { music.wake(); watch(); } }); // tap the film to see it again
$("ask").addEventListener("click", (e) => { if (e.target === $("ask")) me.key[me.scene] !== undefined ? watch() : home(); });
$("ask-close").addEventListener("click", () => (me.key[me.scene] !== undefined ? watch() : home()));
addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (!$("offer").hidden) closeOffer(); else if (body.dataset.step !== "start") home(); });
function home() { me.stop?.abort(); rest(); step("start"); tray("done"); show($("tray"), false); me.reading = null; me.photo = null; me.more = []; $("more-text").textContent = ""; playSample(me.scene); }

// ---------- saving ----------
const fileName = (end) => `bloomhop-${(who() || me.why).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "film"}.${end}`;
$("save").addEventListener("click", async () => {
  if (!may()) return sell();
  if (me.blob) return ready();
  rest(); step("busy"); tray("busy"); $("meter").style.width = "0"; $("busy-text").textContent = "Making your video";
  me.stop = new AbortController();
  try {
    const { makeVideo } = await import("./save.js"), t0 = performance.now(); // loaded only when needed
    me.blob = await makeVideo({ view, size: stage.size, draw: (t) => stage.draw(me.scene, t), tune: await music.raw(), seconds: SECONDS, signal: me.stop.signal, onProgress: (v) => { $("meter").style.width = `${(v * 100).toFixed(1)}%`; const left = ((performance.now() - t0) / 1000 / v) * (1 - v); $("busy-text").textContent = v > 0.08 && left > 3 ? `Making your video, about ${Math.ceil(left / 5) * 5} seconds left` : "Making your video"; } });
    count("tap"); ready();
  } catch (e) { if (e.name !== "AbortError") { console.warn(e); $("busy-text").textContent = "This browser can’t make the video. Try Safari or Chrome."; await new Promise((r) => setTimeout(r, 3500)); } if (body.dataset.step === "done") { tray("done"); } }
  me.stop = null;
  if (body.dataset.step === "done") { step("done"); run(me.scene, { from: 12 }); }
});
function ready() { step("done"); tray("ready"); const mb = me.blob.size / 1048576; $("ready-text").textContent = `Your video is ready, ${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`; $("send").textContent = touch ? "Send or save it" : "Download it"; }
async function hand(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  try {
    if (downloads) return void (await downloads.save({ filename: name, data: blob }));
    if (touch && navigator.canShare?.({ files: [file] })) return void (await navigator.share({ files: [file] }));
  } catch (e) { if (e.name === "AbortError") return; console.warn(e); }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$("send").addEventListener("click", () => hand(me.blob, fileName(/webm/.test(me.blob.type) ? "webm" : "mp4")));
$("back").addEventListener("click", () => tray("done"));

// ---------- a still picture ----------
// 1080 x 1920 with our name, twice that without it: enough for a 9 x 16 inch print.
$("picture").addEventListener("click", async () => {
  if (!may()) return sell();
  const clean = !me.lines.mark, k = clean ? 2 : 1, at = film.t, blank = Object.assign(document.createElement("canvas"), { width: 2, height: 2 });
  rest(); $("picture").textContent = "One moment…"; await new Promise((r) => setTimeout(r, 30));
  try {
    stage.captions({ ...paintCaptions(me.lines, 1.5 * k), one: blank, two: blank }); stage.size(1080 * k, 1920 * k); stage.draw(me.scene, 12.2);
    const blob = await new Promise((r) => view.toBlob(r, "image/jpeg", 0.94)); if (!blob) throw new Error("no-picture");
    await hand(blob, fileName("jpg"));
  } catch (e) { console.warn(e); $("picture").textContent = "That didn’t work"; await new Promise((r) => setTimeout(r, 1500)); }
  $("picture").textContent = "Save a picture"; stage.captions(paintCaptions(me.lines)); run(me.scene, { from: Math.max(12, at) });
});

// ---------- the pass: without it people make and watch, with it they save ----------
let shop = false; // whether it can be bought right now. As long as it can't, everybody saves for free, with our name on it
const may = () => !shop || Boolean(pass.read());
const offered = () => { show($("save-price"), !may()); if (!may() && !offered.told) { offered.told = true; count("open", "bloomhop-clean"); } };
const sell = () => { count("tap", "bloomhop-clean"); rest(); show($("offer")); $("offer-note").textContent = "You pay once. It doesn’t renew."; $("buy").disabled = false; };
const closeOffer = () => { show($("offer"), false); if (body.dataset.step === "done") run(me.scene, { from: 12 }); };
$("offer-close").addEventListener("click", closeOffer);
$("offer").addEventListener("click", (e) => { if (e.target === $("offer")) closeOffer(); });
$("offer-form").addEventListener("submit", async (e) => {
  e.preventDefault(); $("buy").disabled = true; $("offer-note").textContent = "Opening the payment page…";
  try {
    await pass.putAside({ photo: me.photo, more: me.more, state: { scene: me.scene, why: me.why, garden: me.garden, start: me.start, colours: me.colours, own: me.own, who: who() } }).catch((err) => console.warn(err));
    pass.buy(new FormData($("offer-form")).get("pass"));
  } catch (err) { console.warn(err); $("buy").disabled = false; $("offer-note").textContent = "The payment page didn’t open. Please try again in a minute."; }
});
for (const b of document.querySelectorAll("[data-buy]")) b.addEventListener("click", () => { count("tap", "bloomhop-clean"); pass.buy(b.dataset.buy); });
// The browser's own "back" can show this page again just as it was left.
addEventListener("pageshow", (e) => { if (e.persisted) { $("buy").disabled = false; $("offer-note").textContent = "You pay once. It doesn’t renew."; } });
// Coming back from the payment page, or opening the link of a pass on another phone.
async function comeBack() {
  const q = new URLSearchParams(location.search), id = q.get("paid") || q.get("pass");
  if (!id && !q.has("back") && performance.getEntriesByType("navigation")[0]?.type !== "back_forward") return false;
  history.replaceState(null, "", location.pathname);
  $("note").textContent = "Checking your payment…"; show($("note"), !!id);
  const got = id ? await pass.check(id) : null, work = q.has("pass") ? null : await pass.takeBack();
  show($("note"), false);
  if (id && !got) { $("note").textContent = `We can’t see a payment yet. If you paid, write to support@plainrootstudio.com with this number: ${id}`; show($("note")); }
  if (got) { if (got.fresh && q.has("paid")) count("finish", "bloomhop-clean"); thank(got); if (!work) { thank(got, $("price-line")); $("price-line").scrollIntoView({ block: "center" }); } }
  if (!work) return false;
  Object.assign(me, { scene: work.state.scene, why: work.state.why, garden: work.state.garden, start: work.state.start || "photo", colours: work.state.colours, own: work.state.own || {} }); $("who").value = work.state.who || "";
  press($("why"), "why", me.why); press($("garden"), "garden", me.garden); press($("start"), "start", me.start); press($("colours"), "colours", me.colours);
  for (const k of ["line1", "line2", "words"]) $(k).value = me.own[k] || "";
  me.more = (await Promise.all(work.more.map((f) => openPicture(f).catch(() => null)))).filter(Boolean);
  if (work.photo) { takePhoto(work.photo); await me.reading; }
  await watch();
  return true;
}
let thanked = false;
function thank(p, where = $("thanks")) {
  const link = `${location.origin}/?pass=${p.id}`, b = Object.assign(document.createElement("button"), { type: "button", textContent: "Copy the link for your other devices" });
  b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(link); b.textContent = "Copied. Keep it somewhere safe."; } catch { b.textContent = link; } });
  where.replaceChildren(`Thank you! Save whatever you make until ${pass.day(p)}. `, b); show(where); thanked = true;
}
$("stop").addEventListener("click", () => me.stop?.abort());
wall(calm);
{ // once the button on the first screen is out of sight, another one stays within reach
  const seen = new Set(), eye = new IntersectionObserver((list) => { for (const e of list) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); body.toggleAttribute("data-far", !seen.size); });
  for (const b of document.querySelectorAll("#pick, .last [data-pick]")) eye.observe(b);
}

// ---------- start ----------
// Without motion, or without a film, the steps are a plain list under the first screen.
const plainly = () => { body.classList.add("still"); if ($("says")) $("how").append($("says")); };
(async () => {
  choose(FIRST); if (calm) plainly();
  try { stage = await makeStage(view, { flowers: here("flowers.webp"), pieces: here("pieces.webp") }); } catch (e) { console.warn(e); plainly(); $("note").textContent = "This browser can’t draw the film. Try Safari or Chrome."; show($("note")); return; } // the still picture stays
  front = makeFront({ stage, view, film, go: (scene) => { if (sample.scene !== scene) playSample(scene); } }); front.measure(); front.listen();
  let width = innerWidth; addEventListener("resize", () => { if (innerWidth === width && touch) return; width = innerWidth; front.measure(); sample.opening = null; if (body.dataset.step === "start" && sample.shown) playSample(sample.shown); });
  await Promise.all([document.fonts.load("700 40px Caveat", "Iwo’"), document.fonts.load("800 40px Figtree", PHRASE)]).catch(() => {});
  pass.shop().then(({ open }) => {
    shop = open; const have = pass.read();
    if (have && !thanked) $("price-line").textContent = `Save whatever you make until ${pass.day(have)}. Your photo is never uploaded.`;
    if (!open) return;
    if (!have && !thanked) $("price-line").textContent = `Free to watch, ${pass.PRICES.week} to save. Photo never uploaded.`;
    $("cost-answer").textContent = `Making and watching is free, in every style. Saving costs ${pass.PRICES.week} for a week or ${pass.PRICES.year} for a year. You pay once and it doesn’t renew.`;
    $("save-price").textContent = `${pass.PRICES.week} for a week, paid once. Watching is free.`;
    show($("soon"), false); for (const b of document.querySelectorAll("[data-buy]")) show(b);
  });
  if (!(await comeBack().catch((e) => (console.warn(e), false))) && body.dataset.step === "start") await playSample(FIRST);
  count("open"); pass.tidy();
  new IntersectionObserver(([e]) => { if (body.dataset.step !== "start" || calm) return; if (e.isIntersecting && !film.going && sample.shown) run(sample.shown, { from: film.t, until: 11.5, then: () => playSample(sample.hold ? sample.shown : nextOf(sample.shown)) }); else if (!e.isIntersecting) rest(); }).observe($("film"));
  setTimeout(() => { stage.warm().catch(() => {}); loadSample(nextOf(FIRST)).catch(() => {}); }, 2500);
  if (window.bloomReady) window.bloomReady({ stage, front, film, sample, me, takePhoto, watch, music, playSample, addPhotos });
})();
