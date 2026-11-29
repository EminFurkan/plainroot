// The site's Worker. Every page and file is served straight from the static assets; wrangler.jsonc sends only
// /gradino/api/* here first (run_worker_first), so this script sees nothing but the Gradino waitlist.
//
// POST /gradino/api/waitlist stores one row in the WAITLIST D1 database: the email, the time (UTC, ISO 8601) and
// the source from the form's h field (mess, private or between; anything else is "none"). It never stores or logs
// the IP address, the user agent or any other header. A filled-in honeypot field and a repeated email both get the
// normal success answer and store nothing new.

const PATH = "/gradino/api/waitlist";
const SOURCES = new Set(["mess", "private", "between"]);
const MAX_BODY = 4096;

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
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === PATH) return join(request, env);
    return env.ASSETS.fetch(request);
  },
};
