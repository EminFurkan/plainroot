{
  // One quiz on a page. The questions are in #quiz-data and the words in #quiz-words. A page can add its own parts in window.quizPage.
  const box = document.getElementById("quiz"), Q = JSON.parse(document.getElementById("quiz-data").textContent);
  const page = box.dataset.page, words = JSON.parse(document.getElementById("quiz-words").textContent), own = window.quizPage || {};
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sent = new Set(), count = event => { if (sent.has(event)) return; sent.add(event); try { navigator.sendBeacon(`/count/${page}/${event}`); } catch { /* the totals can wait */ } };
  const size = words.round || Q.length, rounds = Math.ceil(Q.length / size);
  let round = 0, list = Q.slice(0, size), at = 0, got = [], all = [], again = false;

  const say = (text, mood) => { const b = document.getElementById("say"); if (b) b.textContent = text; own.mood?.(mood); };
  const parts = () => `<div class="parts" role="img" aria-label="Question ${at + 1} of ${list.length}">${list.map((_, i) => `<i class="${got[i] ? (got[i].right ? "yes" : "no") : i === at ? "now" : ""}"></i>`).join("")}</div>`;
  const label = q => `<p class="step"><b>${esc(q.subject || (again ? "Second try" : rounds > 1 ? `Round ${round + 1}` : words.unit))}</b><span>${again || rounds < 2 ? "" : `Round ${round + 1} · `}${at + 1} of ${list.length}</span></p>`;

  function ask(focus) {
    const q = list[at], short = q.options.every(o => o.length < 15);
    say(at === 0 ? words.start : words.next[at % words.next.length], "ask");
    box.innerHTML = `${q.art ? `<div class="scene" id="scene"></div>` : ""}${parts()}${label(q)}
      <h2 class="ask" id="ask" tabindex="-1">${esc(q.ask)}</h2>
      ${q.note ? `<p class="note">${esc(q.note)}</p>` : ""}${own.extra ? own.extra(q) : ""}
      <div class="options${short ? " two" : ""}" role="group" aria-labelledby="ask">${mix(q.options).map((o, i) => `<button type="button" class="option"><i aria-hidden="true">${"ABCD"[i]}</i><span>${esc(o)}</span></button>`).join("")}</div>
      <div class="after" id="after" aria-live="polite"></div>`;
    if (q.art) { const art = document.getElementById(q.art).cloneNode(true); art.removeAttribute("id"); art.setAttribute("aria-label", q.alt); document.getElementById("scene").append(art); }
    box.querySelectorAll(".option").forEach(b => b.addEventListener("click", () => answer(q, b)));
    if (focus) document.getElementById("ask").focus({ preventScroll: true });
  }

  function answer(q, button) {
    const text = b => b.querySelector("span").textContent, right = text(button) === q.options[0];
    got.push({ q, right }); if (!again) all.push({ q, right });
    box.querySelectorAll(".option").forEach(b => {
      b.disabled = true;
      if (text(b) === q.options[0]) b.classList.add("right");
      else b.classList.add(b === button ? "wrong" : "rest");
    });
    box.querySelector(".parts").children[at].className = right ? "yes" : "no";
    const scene = document.getElementById("scene");
    if (scene) { scene.classList.add("done"); scene.firstChild.setAttribute("aria-label", q.fact || q.options[0]); }
    say(right ? words.right[got.length % words.right.length] : words.wrong[got.length % words.wrong.length], right ? "right" : "wrong");
    document.getElementById("after").innerHTML = `<p class="verdict ${right ? "yes" : "no"}">${right ? "Right" : "Not quite"}</p>${q.why.map(w => `<p>${esc(w)}</p>`).join("")}
      <button type="button" class="go" id="next">${at === list.length - 1 ? "See your score" : "Next"}</button>`;
    const next = document.getElementById("next");
    next.addEventListener("click", () => { at++; at < list.length ? ask(true) : finish(); if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" }); });
    next.focus({ preventScroll: true });
    if (next.getBoundingClientRect().bottom > innerHeight) next.scrollIntoView({ block: "end", behavior: calm ? "auto" : "smooth" });
  }

  function finish() {
    const score = got.filter(g => g.right).length, n = got.length, missed = got.filter(g => !g.right), more = !again && round + 1 < rounds;
    count("finish");
    say(more ? words.half : words.end, score / n > .5 ? "right" : "ask");
    const text = words.share.replace("{score}", score).replace("{all}", n) + "\n" + got.map(g => g.right ? "🟩" : "🟥").join("") + (own.brag ? "\n" + own.brag(got) : "");
    const total = !again && round > 0 ? `<p class="total">That makes ${all.filter(g => g.right).length} of ${all.length} in all.</p>` : "";
    box.innerHTML = `<p class="step"><b>${again ? "Second try" : rounds > 1 ? `Round ${round + 1}` : words.unit}</b><span>Your score</span></p>
      <h2 class="score" id="ask" tabindex="-1">${score}<span> of ${n}</span></h2>
      ${own.result && !again ? own.result(got) : `<div class="marks" aria-hidden="true">${got.map(g => `<i class="${g.right ? "yes" : "no"}"></i>`).join("")}</div>`}
      <p class="band">${esc(words.bands.find(b => score / n <= b[0])[1])}</p>${total}
      <div class="pair">${more ? `<button type="button" class="go" id="more">Play round ${round + 2}</button>` : missed.length ? `<button type="button" class="go" id="again">${esc(words.again)}</button>` : ""}<button type="button" class="soft" id="share">Share your score</button></div>
      <p class="small" id="shared" aria-live="polite"></p>
      ${own.offer || ""}
      ${missed.length ? `<h3>${esc(words.missed)}</h3><ul class="missed">${missed.map(g => `<li>${g.q.fact ? esc(g.q.fact) : `<b>${esc(g.q.ask)}</b> ${esc(g.q.options[0])}`}</li>`).join("")}</ul>` : ""}`;
    document.getElementById("ask").focus({ preventScroll: true });
    document.getElementById("more")?.addEventListener("click", () => { round++; list = Q.slice(round * size, (round + 1) * size); at = 0; got = []; ask(true); box.scrollIntoView({ block: "start" }); });
    document.getElementById("again")?.addEventListener("click", () => { again = true; list = missed.map(g => g.q); at = 0; got = []; ask(true); });
    document.getElementById("share").addEventListener("click", async () => {
      const url = document.querySelector("link[rel=canonical]").href, note = document.getElementById("shared");
      try { await navigator.share({ text: `${text}\n${url}` }); return; } catch (e) { if (e.name === "AbortError") return; }
      try { await navigator.clipboard.writeText(`${text}\n${url}`); note.textContent = "Copied. Paste it anywhere."; } catch { note.textContent = `${text} ${url}`; }
    });
  }

  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input,textarea,summary")) return;
    const r = box.getBoundingClientRect(), b = box.querySelectorAll(".option:not(:disabled)")["abcd".indexOf(e.key.toLowerCase())];
    if (b && r.bottom > 0 && r.top < innerHeight) b.click();
  });
  document.addEventListener("click", e => {
    if (e.target.closest("[data-tap]")) count("tap");
    if (!e.target.closest("[data-vote]")) return;
    count("tap");
    document.querySelectorAll(".vote").forEach(v => { const p = document.createElement("p"); p.className = "thanks"; p.textContent = words.thanks; v.replaceChildren(p); });
    say(words.thanks, "right");
  });
  count("open");
  ask(false);
}
