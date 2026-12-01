// The site's Worker. Every page and file is served straight from the static assets; wrangler.jsonc sends only
// /gradino/api/* and /go/* here first (run_worker_first), so this script sees nothing but the Gradino waitlist and
// the App Store links below.
//
// The Lexmio page counts, for each day in Turkey's time (UTC+3), how many times it was opened and how many times
// its App Store links were tapped, as two totals in the D1 table lexmio_page_days (the WAITLIST database, a table of
// its own). Nothing about a visitor is kept: no IP address, user agent, cookie or row per visit. A GET of the page
// that a person makes adds one open; HEAD requests, prefetches, link previews and crawlers add nothing. The page's
// App Store links go to /lexmio/app, which adds one tap and answers 302 with the App Store link for campaign web.
//
// GET or HEAD /go/lexmio and /go/paperhop answer 302 with the app's App Store link and nothing else: no page, no
// cookie, no script, and nothing is stored or logged. The link carries Apple's campaign parameters, so App Store
// Connect's App Analytics counts the store visits and installs under the campaign: pt and mt as on the App Store
// badge links in lexmio/index.html (pt is the developer account's provider token, the same for both apps, which
// share that account; mt=8 means an app), and ct from the link's ?ct= when it is 1 to 40 letters, digits or
// dashes, otherwise ig. Every other query parameter is dropped.
//
// POST /gradino/api/waitlist stores one row in the WAITLIST D1 database: the email, the time (UTC, ISO 8601) and
// the source from the form's h field (mess, private or between; anything else is "none"). It never stores or logs
// the IP address, the user agent or any other header. A filled-in honeypot field and a repeated email both get the
// normal success answer and store nothing new.

const PATH = "/gradino/api/waitlist";
const SOURCES = new Set(["mess", "private", "between"]);
const MAX_BODY = 4096;

const GO = "/go/";
const APPS = new Map([
  ["lexmio", "6822015059"],
  ["paperhop", "6830088746"],
]);
const PT = "128753951";
const MT = "8";
const CT = /^[A-Za-z0-9-]{1,40}$/;
const DEFAULT_CT = "ig";

// The App Store link for /go/<app>, or null for an app this site doesn't know. search is the request's query.
export function storeLink(app, search) {
  const id = APPS.get(app);
  if (!id) return null;
  const ct = new URLSearchParams(search).get("ct");
  return `https://apps.apple.com/app/id${id}?pt=${PT}&ct=${ct !== null && CT.test(ct) ? ct : DEFAULT_CT}&mt=${MT}`;
}

const LEXMIO_PAGE = new Set(["/lexmio/", "/lexmio/index.html"]);
const LEXMIO_APP = "/lexmio/app";
const NOT_A_PERSON =
  /bot|crawl|spider|slurp|preview|externalhit|externalagent|externalfetcher|whatsapp|telegram|discord|skype|embedly|curl|wget|python|go-http|java\/|okhttp|headless|lighthouse|pingdom|uptime/i;

// A request a person made: a GET that is not a prefetch, from a browser that is not a crawler or a link preview.
export function byAPerson(request) {
  if (request.method !== "GET") return false;
  const purpose = `${request.headers.get("Sec-Purpose") || ""} ${request.headers.get("Purpose") || ""}`;
  if (/prefetch|prerender/i.test(purpose)) return false;
  const agent = request.headers.get("User-Agent") || "";
  return agent !== "" && !NOT_A_PERSON.test(agent);
}

// Today's date in Turkey (UTC+3 all year), as YYYY-MM-DD.
export function turkeyDay(now = Date.now()) {
  return new Date(now + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

let tableReady = null;

// Adds one open or one tap to today's totals. Counting never holds up or breaks the page.
async function count(env, column) {
  try {
    tableReady ??= env.WAITLIST.prepare(
      "CREATE TABLE IF NOT EXISTS lexmio_page_days (day TEXT PRIMARY KEY, opens INTEGER NOT NULL DEFAULT 0, taps INTEGER NOT NULL DEFAULT 0)",
    ).run();
    await tableReady;
    const opens = column === "opens" ? 1 : 0;
    await env.WAITLIST.prepare(
      "INSERT INTO lexmio_page_days (day, opens, taps) VALUES (?1, ?2, ?3) ON CONFLICT(day) DO UPDATE SET opens = opens + excluded.opens, taps = taps + excluded.taps",
    )
      .bind(turkeyDay(), opens, 1 - opens)
      .run();
  } catch {
    tableReady = null;
  }
}

async function lexmioPage(request, env, ctx) {
  const response = await env.ASSETS.fetch(request);
  if (response.status === 200 && byAPerson(request)) ctx.waitUntil(count(env, "opens"));
  return response;
}

function lexmioApp(request, env, ctx) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" } });
  }
  if (byAPerson(request)) ctx.waitUntil(count(env, "taps"));
  return new Response(null, { status: 302, headers: { Location: storeLink("lexmio", "?ct=web"), "Cache-Control": "no-store" } });
}

function go(request, url, env) {
  const app = url.pathname.slice(GO.length).replace(/\/$/, "").toLowerCase();
  const location = storeLink(app, url.search);
  if (!location) return env.ASSETS.fetch(request);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" } });
  }
  return new Response(null, { status: 302, headers: { Location: location, "Cache-Control": "no-store" } });
}

// A practical check, not RFC 5322: a local part of up to 64 characters without spaces, @, and a domain of
// letters, digits and hyphens with a top-level part of at least two characters.
const LOCAL = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

export function normalizeEmail(raw) {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length < 6 || email.length > 254) return null;
  const at = email.lastIndexOf("@");
  if (at < 1 || email.indexOf("@") !== at) return null;
  const local = email.slice(0, at);
  const labels = email.slice(at + 1).split(".");
  if (local.length > 64 || !LOCAL.test(local)) return null;
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return null;
  const top = labels[labels.length - 1];
  if (!/^([a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(top)) return null;
  return email;
}

export function normalizeSource(raw) {
  const source = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return SOURCES.has(source) ? source : "none";
}

function answer(request, status, body) {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
  if ((request.headers.get("Accept") || "").includes("application/json")) {
    return new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
  }
  // A form sent without the page's script: back to the page, where #joined or #bad-email shows the message.
  const hash = body.ok ? "#joined" : body.error === "email" ? "#bad-email" : "#try-again";
  return new Response(null, { status: 303, headers: { ...headers, Location: "/gradino/" + hash } });
}

async function join(request, env) {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  }
  // Only this site's own page may post here.
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY) return answer(request, 413, { ok: false, error: "size" });

  let form;
  try {
    form = await request.formData();
  } catch {
    return answer(request, 400, { ok: false, error: "email" });
  }

  // The honeypot: people never see this field, so anything in it is a bot. It is told it worked.
  if ((form.get("website") || "") !== "") return answer(request, 200, { ok: true });

  const email = normalizeEmail(form.get("email"));
  if (!email) return answer(request, 400, { ok: false, error: "email" });
  const source = normalizeSource(form.get("h"));

  try {
    // A repeated email keeps its first row; the answer is the same either way.
    await env.WAITLIST.prepare("INSERT OR IGNORE INTO signups (email, source, created_at) VALUES (?1, ?2, ?3)")
      .bind(email, source, new Date().toISOString())
      .run();
  } catch {
    return answer(request, 503, { ok: false, error: "server" });
  }
  return answer(request, 200, { ok: true });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === PATH) return join(request, env);
    if (url.pathname.startsWith(GO)) return go(request, url, env);
    if (url.pathname === LEXMIO_APP) return lexmioApp(request, env, ctx);
    if (LEXMIO_PAGE.has(url.pathname)) return lexmioPage(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
