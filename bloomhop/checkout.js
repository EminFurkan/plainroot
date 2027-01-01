// The payment page. It is the only page that loads something from another company: Paddle, who sells the pass for us,
// opens its own window on top of it. The visitor's photo and film are not here; they wait in the browser (pass.js).
import { PRICES, shop } from "./pass.js";

const $ = (id) => document.getElementById(id), ask = new URLSearchParams(location.search);
let pass = ask.get("pass") === "year" ? "year" : "week";
const from = /^\/([a-z-]{1,60}\/)?$/.test(ask.get("from") ?? "") ? ask.get("from") : "/";
const say = (text) => { $("state").textContent = text; };

function write() {
  $("what").textContent = pass === "year" ? "Bloomhop for a year" : "Bloomhop for a week";
  $("days").textContent = pass === "year" ? "365 days" : "7 days";
  $("cost").textContent = PRICES[pass];
  $("pay").textContent = `Pay ${PRICES[pass]}`;
}
write();
$("back").href = `${from}?back=1`;

const load = (src) => new Promise((ok, no) => document.head.append(Object.assign(document.createElement("script"), { src, onload: ok, onerror: no })));

async function start() {
  const now = await shop();
  if (!now.open) return say("The passes go on sale in the next days.");
  await load("https://cdn.paddle.com/paddle/v2/paddle.js");
  if (now.test) window.Paddle.Environment.set("sandbox");
  let paid = false;
  window.Paddle.Initialize({
    token: now.token,
    checkout: { settings: { displayMode: "overlay", variant: "one-page", theme: "light", showAddDiscounts: false, showAddTaxId: false } },
    eventCallback({ name, data }) {
      if (name === "checkout.loaded") { const item = data?.items?.[0]?.price_id; if (item === now.week || item === now.year) { pass = item === now.year ? "year" : "week"; write(); } say(""); }
      if (name === "checkout.completed") { paid = true; say("Thank you! Taking you back to your film…"); location.replace(`${from}?paid=${data.transaction_id}`); }
      if (name === "checkout.closed" && !paid) say("Nothing was paid.");
      if (name === "checkout.error") say("The payment window has a problem. Please try again in a minute.");
    },
  });
  const code = ask.get("code"); // a discount code can come with the link
  const open = () => window.Paddle.Checkout.open({
    items: [{ priceId: now[pass], quantity: 1 }],
    ...(/^[A-Za-z0-9]{1,32}$/.test(code ?? "") && { discountCode: code }),
  });
  $("pay").addEventListener("click", open);
  $("pay").hidden = false;
  if (!ask.has("_ptxn")) open(); // with "_ptxn", a link from one of Paddle's emails, Paddle's script opens that payment itself
}
start().catch((err) => { console.warn(err); say("The payment window didn’t open. If you use a blocker, turn it off for this page and load it again."); });
