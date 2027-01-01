// The page: shows the sample film, takes a photo, asks who it is for, plays the film and saves it.
import { planFlowers, planWords, letterSheet } from "./plan.js";
import { makeStage, paintCaptions, SECONDS } from "./scene.js";
import { makeFinder, openPicture, prepare } from "./find.js";
import { unpack } from "./pack.js";

const $ = (id) => document.getElementById(id), body = document.body, view = $("view");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(pointer: coarse)").matches;
const show = (el, on = true) => { el.hidden = !on; };
const many = (n) => n.toLocaleString("en-US");
const press = (group, key, value) => { for (const b of group.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset[key] === value)); };
// Only on our own site: counts openings, finished films and saves. No names, no photos.
const count = (what) => { if (/(^|\.)plainrootstudio\.com$/.test(location.hostname)) fetch(`/count/bloomhop/${what}`, { method: "POST", keepalive: true }).catch(() => {}); };

const WHY = {
  birthday: { label: "Birthday", card: (n) => (n ? `Happy birthday, ${n}` : "Happy birthday"), words: (n) => (n ? `Happy birthday, ${n}!` : "Happy birthday!") },
  love: { label: "Love", card: (n) => (n ? `I love you, ${n}` : "I love you"), words: (n) => (n ? `I love you, ${n}.` : "I love you.") },
  valentine: { label: "Valentine’s", card: (n) => (n ? `Be my Valentine, ${n}` : "Be my Valentine"), words: (n) => (n ? `Be mine, ${n}.` : "Be mine.") },
  thanks: { label: "Thank you", card: (n) => (n ? `Thank you, ${n}` : "Thank you"), words: (n) => (n ? `Thank you, ${n}.` : "Thank you.") },
  miss: { label: "Miss you", card: (n) => (n ? `I miss you, ${n}` : "I miss you"), words: (n) => (n ? `I miss you, ${n}.` : "I miss you.") },
};

let stage = null, downloads = null;
window.claude?.use?.("downloads").then((d) => (downloads = d)).catch(() => {});
const finder = makeFinder((name) => new URL(`models/${name}`, import.meta.url).href);

// ---------- music ----------
const music = {
  on: true, ctx: null, buffer: null, source: null, gain: null, bytes: null,
  // Phones only allow sound after a touch, so this is called from taps. "playback" lets an iPhone in silent mode play it too.
  wake() { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {} if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); } if (this.ctx.state !== "running") this.ctx.resume().catch(() => {}); this.load(); },
  async load() { if (!this.bytes) this.bytes = fetch("tune.mp4").then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); const b = await this.bytes; if (b && this.ctx && !this.buffer) this.buffer = await this.ctx.decodeAudioData(b.slice(0)).catch(() => null); return b; },
  raw() { return this.bytes || fetch("tune.mp4").then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); },
  play(at = 0) { this.stop(); if (!this.ctx || !this.buffer) return; this.gain.gain.value = this.on ? 1 : 0; const s = (this.source = this.ctx.createBufferSource()); s.buffer = this.buffer; s.connect(this.gain); s.start(this.ctx.currentTime + Math.max(0, -at), Math.max(0, at)); },
  stop() { try { this.source?.stop(); } catch {} this.source = null; },
  set(on) { this.on = on; if (this.gain) this.gain.gain.value = on ? 1 : 0; $("sound").setAttribute("aria-pressed", String(on)); },
};

// ---------- the film on the screen ----------
const film = { scene: "flowers", t: 0, t0: 0, going: false, id: 0, until: Infinity, then: null, slow: 0, sharp: true };
function fit() {
  const want = view.clientWidth * Math.min(3, devicePixelRatio || 1), w = want > 760 && film.sharp ? 1080 : want > 460 ? 720 : 540;
  stage.size(w, (w * 16) / 9);
}
function frame(now) {
  film.id = 0;
  if (!film.going) return;
  const was = film.t; film.t = (now - film.t0) / 1000;
  stage.draw(film.scene, film.t); view.style.opacity = 1;
  // A phone that can't keep up gets a smaller picture instead of a stuttering one.
  if (film.t > 1 && view.width > 720) { film.slow = film.t - was > 0.03 ? film.slow + 1 : Math.max(0, film.slow - 1); if (film.slow > 14) { film.sharp = false; film.slow = 0; fit(); } }
  if (film.t >= film.until) { const f = film.then; film.until = Infinity; film.then = null; f && f(); }
  if (film.going) film.id = requestAnimationFrame(frame);
}
function run(scene, { from = -0.25, until = Infinity, then = null, sound = false } = {}) {
  film.scene = scene; film.t = from; film.t0 = performance.now() - from * 1000; film.until = until; film.then = then; film.slow = 0; film.going = true;
  fit();
  if (sound) music.play(from); else music.stop();
  if (!film.id) film.id = requestAnimationFrame(frame);
}
function rest() { film.going = false; music.stop(); if (film.id) cancelAnimationFrame(film.id); film.id = 0; }
document.addEventListener("visibilitychange", () => {
  if (body.dataset.step === "busy") return;
  if (document.hidden) { film.left = film.going ? { scene: film.scene, from: film.t, until: film.until, then: film.then, sound: !!music.source } : null; rest(); } else if (film.left) { run(film.left.scene, film.left); film.left = null; }
});

// ---------- the sample on the first screen ----------
const sample = { meta: null, loaded: {}, scene: "flowers", shown: "" };
const PHRASE = "I love you, Maya.";
async function loadSample(scene) {
  sample.meta ||= await fetch("sample/sample.json").then((r) => r.json());
  return (sample.loaded[scene] ||= (async () => {
    const data = unpack(await fetch(`sample/${scene}.bin`).then((r) => r.arrayBuffer()));
    if (scene === "flowers") return { ...sample.meta.flowers, data };
    const light = new Image(); light.src = "sample/light.webp"; await light.decode();
    const s = letterSheet(PHRASE);
    return { ...sample.meta.words, data, letters: s.sheet, grid: s.grid, light };
  })());
}
const LINES = {
  flowers: (n, card) => ({ one: "I couldn’t pick one flower.", two: "So I picked them all.", line1: card, line2: `${many(n)} flowers, only one you`, night: false }),
  words: (n, card) => ({ one: "I only had one thing to say.", two: `So I wrote it ${many(n)} times.`, line1: card, line2: "and I mean every one", night: true }),
};
async function playSample(scene) {
  sample.scene = scene; press($("swap"), "scene", scene);
  const plan = await loadSample(scene);
  if (sample.scene !== scene || body.dataset.step !== "start") return;
  stage[scene](plan);
  stage.captions(paintCaptions(LINES[scene](scene === "flowers" ? plan.count : plan.times, scene === "flowers" ? "Happy birthday, Maya" : "I love you, Maya"), 1));
  sample.shown = scene;
  if (calm) { rest(); fit(); stage.draw(scene, 11.4); view.style.opacity = 1; return; }
  run(scene, { until: 15.5, then: () => playSample(scene === "flowers" ? "words" : "flowers") });
}

// ---------- making one ----------
const me = { scene: "flowers", why: "birthday", garden: "auto", own: {}, reading: null, read: null, plans: {}, key: {}, blob: null, stop: null };
const who = () => $("who").value.trim();
const text = { line1: () => me.own.line1 ?? WHY[me.why].card(who()), words: () => (me.own.words ?? WHY[me.why].words(who())) || "I love you.", line2: () => me.own.line2 };

function step(name) {
  body.dataset.step = name;
  show($("ask"), name === "ask"); show($("tray"), name === "done" || name === "busy");
  show($("close"), ["play", "done"].includes(name)); show($("sound"), ["play", "done"].includes(name));
  if (name === "busy") body.dataset.step = "done";
}
function tray(which) { for (const k of ["done", "busy", "ready"]) show($(`tray-${k}`), k === which); show($("swap"), which === "done" || body.dataset.step === "start"); }

$("why").innerHTML = Object.entries(WHY).map(([k, v]) => `<button type="button" data-why="${k}" aria-pressed="${k === me.why}">${v.label}</button>`).join("");
const hints = () => { $("line1").placeholder = WHY[me.why].card(who()); $("words").placeholder = WHY[me.why].words(who()); $("line2").placeholder = "12,000 flowers, only one you"; };
hints();
$("why").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; me.why = b.dataset.why; press($("why"), "why", me.why); hints(); });
$("garden").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; me.garden = b.dataset.garden; press($("garden"), "garden", me.garden); });
$("who").addEventListener("input", hints);

$("pick").addEventListener("pointerdown", () => { music.wake(); finder.warm().catch(() => {}); });
$("pick").addEventListener("click", () => music.wake());
$("from").addEventListener("click", () => { music.wake(); takePhoto("sample/person.webp"); });
$("file").addEventListener("change", async () => {
  const file = $("file").files[0]; $("file").value = "";
  if (!file) return;
  takePhoto(file);
});
for (const name of ["dragover", "drop"]) addEventListener(name, (e) => { e.preventDefault(); const f = name === "drop" && e.dataTransfer.files[0]; if (f) takePhoto(f); });

function takePhoto(file) {
  rest(); me.read = null; me.plans = {}; me.key = {}; me.blob = null;
  $("bloom").disabled = false; $("bloom").textContent = "Make it bloom"; $("wait").textContent = finder.progress() < 1 ? "Getting the face finder" : "Looking at the photo…";
  step("ask");
  if (!touch) $("who").focus();
  const mine = (me.reading = (async () => {
    const p = await prepare(await openPicture(file), finder);
    if (me.reading === mine) { me.read = p; $("wait").textContent = p.faces.length > 1 ? "Found them. Ready when you are." : p.face ? "Found the face. Ready when you are." : "No face found, so the whole picture will bloom."; }
    return p;
  })());
  // The first time, the face finder has to be fetched: show how far it is.
  const tick = setInterval(() => { const v = finder.progress(); if (me.reading !== mine || me.read || body.dataset.step !== "ask") return clearInterval(tick); $("wait").textContent = v < 1 ? `Getting the face finder, ${Math.round(v * 100)}%` : "Looking at the photo…"; }, 200);
  mine.catch((e) => { if (me.reading !== mine) return; clearInterval(tick); console.warn(e); $("wait").textContent = "This picture can’t be opened. Try another one."; });
}

async function watch() {
  const p = await me.reading, scene = me.scene, words = text.words();
  await Promise.all([document.fonts.load("700 40px Caveat", text.line1() + (text.line2() || "") + "Iwo"), document.fonts.load("800 40px Figtree", words)]).catch(() => {});
  const key = scene === "flowers" ? me.garden : words;
  if (me.key[scene] !== key) { me.plans[scene] = scene === "flowers" ? planFlowers(p, { garden: me.garden }) : planWords(p, { text: words }); me.key[scene] = key; }
  const plan = me.plans[scene], lines = LINES[scene](scene === "flowers" ? plan.count : plan.times, text.line1());
  if (text.line2()) lines.line2 = text.line2();
  stage[scene](plan); stage.captions(paintCaptions(lines)); sample.shown = ""; me.blob = null;
  // Never let the film wait long for the music.
  await Promise.race([music.load(), new Promise((r) => setTimeout(r, 1500))]);
  press($("swap"), "scene", scene); step("play"); tray("done"); show($("tray"), false); show($("swap"), true);
  requestAnimationFrame(() => run(scene, { from: calm ? 11.4 : -0.35, until: calm ? 11.5 : SECONDS, sound: !calm, then: finished }));
}
function finished() { if (body.dataset.step !== "play") return; step("done"); tray("done"); count("finish"); setTimeout(() => body.dataset.step === "done" && film.going && fit(), 700); }

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  for (const k of ["line1", "line2", "words"]) me.own[k] = $(k).value.trim() || undefined;
  document.activeElement?.blur(); music.wake();
  $("bloom").disabled = true; $("bloom").textContent = "Planting the flowers…";
  await new Promise((r) => setTimeout(r, 30));
  try { await watch(); } catch (err) { console.warn(err); if (!me.read) $("wait").textContent = "This picture can’t be opened. Try another one."; step(me.read ? "ask" : "start"); if (!me.read) playSample(sample.scene); }
  $("bloom").disabled = false; $("bloom").textContent = "Make it bloom";
});
$("swap").addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (body.dataset.step === "start") return playSample(b.dataset.scene);
  me.scene = b.dataset.scene; press($("swap"), "scene", me.scene); music.wake();
  await new Promise((r) => setTimeout(r, 30)); watch();
});
$("again").addEventListener("click", () => { music.wake(); watch(); });
$("change").addEventListener("click", () => { rest(); step("ask"); $("wait").textContent = ""; });
$("other").addEventListener("click", () => $("file").click());
$("sound").addEventListener("click", () => { music.wake(); music.set(!music.on); });
$("close").addEventListener("click", home);
$("ask").addEventListener("click", (e) => { if (e.target === $("ask")) me.key[me.scene] !== undefined ? watch() : home(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && body.dataset.step !== "start") home(); });
function home() { me.stop?.abort(); rest(); step("start"); tray("done"); show($("tray"), false); show($("swap"), true); me.reading = null; playSample(sample.scene); }

// ---------- saving ----------
const fileName = () => `bloomhop-${(who() || me.why).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "film"}.${me.blob && /webm/.test(me.blob.type) ? "webm" : "mp4"}`;
$("save").addEventListener("click", async () => {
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
function ready() { step("done"); tray("ready"); show($("swap"), false); const mb = me.blob.size / 1048576; $("ready-text").textContent = `Your video is ready, ${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`; $("send").textContent = touch ? "Send or save it" : "Download it"; }
$("send").addEventListener("click", async () => {
  const name = fileName(), file = new File([me.blob], name, { type: me.blob.type });
  try {
    if (downloads) return void (await downloads.save({ filename: name, data: me.blob }));
    if (touch && navigator.canShare?.({ files: [file] })) return void (await navigator.share({ files: [file] }));
  } catch (e) { if (e.name === "AbortError") return; console.warn(e); }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
});
$("back").addEventListener("click", () => tray("done"));
$("stop").addEventListener("click", () => me.stop?.abort());

// ---------- start ----------
(async () => {
  try { stage = await makeStage(view, { flowers: "flowers.webp" }); } catch (e) { console.warn(e); $("note").textContent = "This browser can’t draw the flowers. Try Safari or Chrome."; show($("note")); return; } // the still picture stays
  await Promise.all([document.fonts.load("700 40px Caveat", "Iwo’"), document.fonts.load("800 40px Figtree", PHRASE)]).catch(() => {});
  await playSample("flowers");
  count("open");
  new IntersectionObserver(([e]) => { if (body.dataset.step !== "start" || calm) return; if (e.isIntersecting && !film.going && sample.shown) run(sample.shown, { from: film.t, until: 15.5, then: () => playSample(sample.shown === "flowers" ? "words" : "flowers") }); else if (!e.isIntersecting) rest(); }, { threshold: 0.05 }).observe($("stage"));
  setTimeout(() => loadSample("words").catch(() => {}), 2500);
  if (window.bloomReady) window.bloomReady({ stage, film, me, takePhoto, watch, music });
})();
