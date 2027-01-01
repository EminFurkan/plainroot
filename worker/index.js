// The site's Worker. Every page and file is served straight from the static assets; wrangler.jsonc sends only
// /go/*, /count/*, Bloomhop's pass and the Lexmio page with its App Store link here first (run_worker_first), so this script sees
// nothing else.
//
// The Lexmio page counts, for each day in Turkey's time (UTC+3), how many times it was opened and how many times
// its App Store links were tapped, as two totals in the D1 table lexmio_page_days (the WAITLIST database, a table of
// its own). Nothing about a visitor is kept: no IP address, user agent, cookie or row per visit. A GET of the page
// that a person makes adds one open; HEAD requests, prefetches, link previews and crawlers add nothing. The page's
// App Store links go to /lexmio/app, which adds one tap and answers 302 with the App Store link for campaign web.
//
// The search pages (the two quizzes and the two widget guides) send POST /count/<page>/<event> when they are opened, when a
// quiz is finished and when someone taps on to an app. Each adds one to that page's total for the day in the D1 table
// page_days. As above, nothing about a visitor is kept, and the answer is always an empty 204.
//
// GET or HEAD /go/lexmio and /go/paperhop answer 302 with the app's App Store link and nothing else: no page, no
// cookie, no script, and nothing is stored or logged. The link carries Apple's campaign parameters, so App Store
// Connect's App Analytics counts the store visits and installs under the campaign: pt and mt as on the App Store
// badge links in lexmio/index.html (pt is the developer account's provider token, the same for both apps, which
// share that account; mt=8 means an app), and ct from the link's ?ct= when it is 1 to 40 letters, digits or
// dashes, otherwise ig. Every other query parameter is dropped.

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

const COUNT = /^\/count\/([a-z-]{1,40})\/(open|finish|tap)$/;
const COUNTED = new Set(["vocabulary-test", "vocabulary-widgets", "general-knowledge", "carplay-widgets", "bloomhop", "bloomhop-clean"]);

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

let pagesReady = null;

// Adds one to today's total for a page's event.
async function countPage(env, page, event) {
  try {
    pagesReady ??= env.WAITLIST.prepare(
      "CREATE TABLE IF NOT EXISTS page_days (day TEXT NOT NULL, page TEXT NOT NULL, event TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, page, event))",
    ).run();
    await pagesReady;
    await env.WAITLIST.prepare(
      "INSERT INTO page_days (day, page, event, total) VALUES (?1, ?2, ?3, 1) ON CONFLICT(day, page, event) DO UPDATE SET total = total + 1",
    )
      .bind(turkeyDay(), page, event)
      .run();
  } catch {
    pagesReady = null;
  }
}

function countRequest(request, url, env, ctx) {
  const [, page, event] = url.pathname.match(COUNT) ?? [];
  if (!COUNTED.has(page)) return env.ASSETS.fetch(request);
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  const agent = request.headers.get("User-Agent") || "";
  const ours = request.headers.get("Origin") === url.origin || request.headers.get("Sec-Fetch-Site") === "same-origin";
  if (ours && agent !== "" && !NOT_A_PERSON.test(agent)) ctx.waitUntil(countPage(env, page, event));
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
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

// ---------- Bloomhop's pass ----------
// A pass takes our name off the films. People pay on Polar's own page (Polar is the seller on the receipt); this Worker
// only opens that page for them and, when they come back, asks Polar whether it was paid. It keeps nothing about them.
//   POLAR_TOKEN               secret, set in Cloudflare: an organization access token with checkouts:read and checkouts:write
//   POLAR_WEEK, POLAR_YEAR    the ids of the two products, in wrangler.jsonc
//   POLAR_SANDBOX             "1" while trying it with Polar's test environment, which has its own token and products
//   POLAR_OPEN                "1" once Polar has approved the account, in wrangler.jsonc. Before that, Polar refuses every card,
//                             so the page keeps the shop closed for everybody except an address that ends in ?try=pass
// As long as the token is missing, the page says that nothing is on sale yet.
const PASS_DAYS = { week: 7, year: 365 };
const PASS_PAGE = /^\/bloomhop\/(?:[a-z-]{1,60}\/)?$/;
const answer = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const selling = (env) => Boolean(env.POLAR_TOKEN && env.POLAR_WEEK && env.POLAR_YEAR);

// Polar drops a version of its interface about nine months after it appears; then the current one is used.
async function polar(env, path, body) {
  const ask = (version) =>
    fetch(`https://${env.POLAR_SANDBOX === "1" ? "sandbox-api" : "api"}.polar.sh/v1/${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${env.POLAR_TOKEN}`, Accept: "application/json", "Content-Type": "application/json", ...version },
      body: body && JSON.stringify(body),
    });
  const response = await ask({ "Polar-Version": "2026-10" });
  return response.status === 404 ? ask({}) : response;
}

async function pay(request, url, env) {
  if (request.method === "GET" || request.method === "HEAD") return answer({ on: selling(env) && env.POLAR_OPEN === "1", ready: selling(env), test: env.POLAR_SANDBOX === "1" });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD, POST", "Cache-Control": "no-store" } });
  if (!selling(env)) return answer({ error: "closed" }, 503);
  if (request.headers.get("Origin") !== url.origin && request.headers.get("Sec-Fetch-Site") !== "same-origin") return answer({ error: "origin" }, 403);
  const { pass, page } = await request.json().catch(() => ({}));
  if (!Object.hasOwn(PASS_DAYS, pass ?? "") || !PASS_PAGE.test(page ?? "")) return answer({ error: "request" }, 400);
  try {
    const response = await polar(env, "checkouts/", {
      products: [pass === "week" ? env.POLAR_WEEK : env.POLAR_YEAR],
      success_url: `${url.origin}${page}?paid={CHECKOUT_ID}`,
      return_url: `${url.origin}${page}?back=1`,
      metadata: { pass },
    });
    const checkout = response.ok ? await response.json() : null;
    return checkout?.url ? answer({ url: checkout.url }) : answer({ error: "polar", status: response.status }, 502);
  } catch {
    return answer({ error: "polar" }, 502);
  }
}

async function readPass(request, url, env) {
  const id = url.searchParams.get("id") ?? "";
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET", "Cache-Control": "no-store" } });
  if (!selling(env) || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return answer({ ok: false });
  try {
    const response = await polar(env, `checkouts/${id}`);
    if (!response.ok) return answer({ ok: false, wait: response.status >= 500 });
    const checkout = await response.json(), days = PASS_DAYS[checkout.metadata?.pass];
    if (checkout.status === "confirmed") return answer({ ok: false, wait: true }); // they pressed Pay, the bank is still busy
    if (checkout.status !== "succeeded" || !days) return answer({ ok: false });
    const until = new Date(Date.parse(checkout.created_at) + days * 864e5);
    return answer({ ok: until > new Date(), pass: checkout.metadata.pass, until: until.toISOString() });
  } catch {
    return answer({ ok: false, wait: true });
  }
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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith(GO)) return go(request, url, env);
    if (url.pathname.startsWith("/count/")) return countRequest(request, url, env, ctx);
    if (url.pathname === "/bloomhop/pay") return pay(request, url, env);
    if (url.pathname === "/bloomhop/pass") return readPass(request, url, env);
    if (url.pathname === LEXMIO_APP) return lexmioApp(request, env, ctx);
    if (LEXMIO_PAGE.has(url.pathname)) return lexmioPage(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
