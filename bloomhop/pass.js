// The pass: films without our name on them. It is paid on Polar's page, and this browser only remembers the pass.
// Before the visitor leaves to pay, their photo and lines are put aside in this browser, and taken back when they return.
const KEY = "bloomhop-pass", PAY = "/bloomhop/pay", PASS = "/bloomhop/pass";
export const PRICES = { week: "$4.99", year: "$19.99" };

let now = null; // for browsers that don't let a page remember anything
export function read() {
  try { now = JSON.parse(localStorage.getItem(KEY)) || now; } catch {}
  return now && Date.parse(now.until) > Date.now() ? now : null;
}
function write(pass) { now = pass; try { localStorage.setItem(KEY, JSON.stringify(pass)); } catch {} }
export const day = (pass) => new Date(pass.until).toLocaleDateString("en-US", { day: "numeric", month: "long", ...(pass.pass === "year" ? { year: "numeric" } : {}) });

// "?try=pass" at the end of the address shows the shop in this tab before it opens to everybody, to test it.
const trying = (() => { try { if (new URLSearchParams(location.search).get("try") === "pass") sessionStorage.setItem("bloomhop-try", "1"); return sessionStorage.getItem("bloomhop-try") === "1"; } catch { return false; } })();
export async function selling() {
  if (!/(^|\.)plainrootstudio\.com$|^localhost$/.test(location.hostname)) return false;
  try { const r = await fetch(PAY), a = r.ok ? await r.json() : {}; return a.on === true || (a.ready === true && trying); } catch { return false; }
}
// Opens Polar's page for this pass.
export async function buy(pass) {
  const r = await fetch(PAY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass, page: location.pathname.replace(/index\.html$/, "") }) });
  const { url } = r.ok ? await r.json() : {};
  if (!url || !/^https:\/\/([a-z-]+\.)*polar\.sh\//.test(url)) throw new Error("no-checkout");
  location.assign(url);
}
// Asks whether this payment went through. The bank can need a few seconds.
export async function check(id) {
  for (let n = 0; n < 15; n++) {
    try {
      const a = await fetch(`${PASS}?id=${encodeURIComponent(id)}`).then((r) => r.json());
      if (a.ok) { const fresh = read()?.id !== id; write({ id, pass: a.pass, until: a.until }); return { ...now, fresh }; }
      if (!a.wait) return null;
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  return null;
}

// ---------- what was being made, kept aside while paying ----------
const open = () => new Promise((ok, no) => { const r = indexedDB.open("bloomhop", 1); r.onupgradeneeded = () => r.result.createObjectStore("work"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const act = async (mode, job) => { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction("work", mode), r = job(t.objectStore("work")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
const blobOf = (canvas) => new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.92));
export async function putAside({ photo, more, state }) {
  const work = { state, at: Date.now(), photo: photo && (await (await blobOf(photo)).arrayBuffer()), more: await Promise.all(more.map(async (c) => (await blobOf(c)).arrayBuffer())) };
  await act("readwrite", (s) => s.put(work, "now"));
}
// A visitor who never came back: nothing of theirs stays longer than a day.
export async function tidy() { try { const work = await act("readonly", (s) => s.get("now")); if (work && Date.now() - work.at > 864e5) await act("readwrite", (s) => s.delete("now")); } catch {} }
export async function takeBack() {
  try {
    const work = await act("readonly", (s) => s.get("now")); await act("readwrite", (s) => s.delete("now"));
    if (!work || Date.now() - work.at > 864e5) return null;
    const file = (b) => new Blob([b], { type: "image/jpeg" });
    return { state: work.state, photo: work.photo && file(work.photo), more: work.more.map(file) };
  } catch { return null; }
}
