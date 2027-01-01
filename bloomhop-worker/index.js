// The bloomhop Worker. Every page and file of https://bloomhop.app is served straight from the static assets; wrangler.jsonc
// sends only /count/*, /pay and /pass here (run_worker_first), so this script sees nothing else.

const NOT_A_PERSON =
  /bot|crawl|spider|slurp|preview|externalhit|externalagent|externalfetcher|whatsapp|telegram|discord|skype|embedly|curl|wget|python|go-http|java\/|okhttp|headless|lighthouse|pingdom|uptime/i;
const COUNT = /^\/count\/(bloomhop|bloomhop-clean)\/(open|finish|tap)$/;

// Today's date in Turkey (UTC+3 all year), as YYYY-MM-DD.
const turkeyDay = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Adds one to today's total for an event: "bloomhop" counts opens of the page, films watched to the end and videos saved,
// "bloomhop-clean" counts how often the price was shown, tapped and paid. Nothing about a visitor is kept: no IP address,
// user agent, cookie or row per visit. Counting never holds up or breaks the page.
async function count(env, page, event) {
  try {
    await env.TOTALS.prepare(
      "INSERT INTO page_days (day, page, event, total) VALUES (?1, ?2, ?3, 1) ON CONFLICT(day, page, event) DO UPDATE SET total = total + 1",
    )
      .bind(turkeyDay(), page, event)
      .run();
  } catch {}
}

// ---------- the pass ----------
// People make and watch films for free, and save them with a pass. They pay in Paddle's window on /checkout (Paddle is the
// seller on the receipt). This Worker hands that page the numbers the window needs and, when they come back, asks Paddle whether it was
// paid. It keeps nothing about them.
//   PADDLE_KEY                secret, set in Cloudflare: an API key that may only read transactions (transaction.read)
//   PADDLE_TOKEN              the client-side token, in wrangler.jsonc. It is public, Paddle's script needs it on the page.
//                             One that starts with "test_" belongs to Paddle's test environment, and so must the key and the prices
//   PADDLE_WEEK, PADDLE_YEAR  the ids of the two prices (pri_...), in wrangler.jsonc
//   PADDLE_OPEN               "1" once Paddle has approved the website and the account, in wrangler.jsonc. Before that the page
//                             keeps the shop closed for everybody except an address that ends in ?try=pass
// As long as the key is missing, the page says that nothing is on sale yet.
const PASS_DAYS = { week: 7, year: 365 };
const answer = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const selling = (env) => Boolean(env.PADDLE_KEY && env.PADDLE_TOKEN && env.PADDLE_WEEK && env.PADDLE_YEAR);
const testing = (env) => (env.PADDLE_TOKEN ?? "").startsWith("test_");

function pay(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" } });
  if (!selling(env)) return answer({ on: false, ready: false });
  return answer({ on: env.PADDLE_OPEN === "1", ready: true, test: testing(env), token: env.PADDLE_TOKEN, week: env.PADDLE_WEEK, year: env.PADDLE_YEAR });
}

async function readPass(request, url, env) {
  const id = url.searchParams.get("id") ?? "";
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET", "Cache-Control": "no-store" } });
  if (!selling(env) || !/^txn_[a-z\d]{26}$/.test(id)) return answer({ ok: false });
  try {
    const response = await fetch(`https://${testing(env) ? "sandbox-api" : "api"}.paddle.com/transactions/${id}`, {
      headers: { Authorization: `Bearer ${env.PADDLE_KEY}`, "Paddle-Version": "1" },
    });
    if (!response.ok) return answer({ ok: false, wait: response.status >= 500 || response.status === 429 });
    const { data } = await response.json();
    const bought = data.items.map((item) => item.price?.id);
    const pass = bought.includes(env.PADDLE_YEAR) ? "year" : bought.includes(env.PADDLE_WEEK) ? "week" : null;
    if (!pass) return answer({ ok: false });
    if (data.status === "ready" || data.status === "billed") return answer({ ok: false, wait: true }); // the payment is still on its way
    if (data.status !== "completed" && data.status !== "paid") return answer({ ok: false });
    const until = new Date(Date.parse(data.billed_at ?? data.created_at) + PASS_DAYS[pass] * 864e5);
    return answer({ ok: until > new Date(), pass, until: until.toISOString() });
  } catch {
    return answer({ ok: false, wait: true });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), counted = COUNT.exec(url.pathname);
    if (counted) {
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
      const agent = request.headers.get("User-Agent") || "", ours = request.headers.get("Origin") === url.origin || request.headers.get("Sec-Fetch-Site") === "same-origin";
      if (ours && agent !== "" && !NOT_A_PERSON.test(agent)) ctx.waitUntil(count(env, counted[1], counted[2]));
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/pay") return pay(request, env);
    if (url.pathname === "/pass") return readPass(request, url, env);
    return env.ASSETS.fetch(request);
  },
};
