"""Builds the search pages: one copy for plainrootstudio.com and one self-contained preview.
   python3 build.py <site folder> <preview folder>"""
import base64, html, json, mimetypes, pathlib, re, sys
import art

here = pathlib.Path(__file__).parent
site, preview = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
HOME = "https://plainrootstudio.com"
UPDATED, SAID = "2026-12-31", "December 31, 2026"
esc = lambda s: html.escape(str(s), quote=False)
load = lambda name: json.loads((here / name).read_text("utf8"))
mimetypes.add_type("font/woff2", ".woff2"); mimetypes.add_type("image/webp", ".webp")

def data_uri(path):
    f = site / path.lstrip("/")
    return f"data:{mimetypes.guess_type(f.name)[0]};base64,{base64.b64encode(f.read_bytes()).decode()}"

def first(q, n, step, note="", picture=""):
    """The first question as plain HTML, for the moment before the script runs."""
    order = [q["options"][i] for i in (1, 0, 3, 2)]
    short = " two" if all(len(o) < 15 for o in order) else ""
    return ((f'<div class="scene">{picture}</div>' if picture else "") + '<div class="parts" aria-hidden="true"><i class="now"></i>' + "<i></i>" * (n - 1) + f'</div><p class="step">{step}</p><h2 class="ask">{esc(q["ask"])}</h2>'
            + (f'<p class="note">{esc(note)}</p>' if note else "") + f'<div class="options{short}">' + "".join(f'<button type="button" class="option"><i aria-hidden="true">{"ABCD"[i]}</i><span>{esc(o)}</span></button>' for i, o in enumerate(order)) + "</div>")

def schema(kind, name, about, path, **more):
    maker = {"@type": "Organization", "name": "Plainroot Studio", "url": HOME + "/"}
    page = {"@context": "https://schema.org", "@type": kind, "name": name, "description": about, "url": HOME + path, "inLanguage": "en", "dateModified": UPDATED, "author": maker, "publisher": maker, **more}
    return '<script type="application/ld+json">' + json.dumps(page, ensure_ascii=False).replace("</", "<\\/") + "</script>"

def rows(apps, icon, tail):
    """Our own app comes first, with its icon and a button. The others get no links."""
    return "".join(f'<tr class="own"><td><img src="{{{{{icon}}}}}" alt="" width="52" height="52">{esc(a["name"])}<span class="tag">Ours</span></td><td>{esc(a["price"])}</td><td>{esc(a["pick"])}<br>{tail}</td></tr>' if a.get("ours")
                   else f'<tr><td>{esc(a["name"])}</td><td>{esc(a["price"])}</td><td>{esc(a["pick"])}</td></tr>' for a in apps)

def vocabulary():
    words = load("vocabulary-test.json")
    data = [{"ask": w["word"], "note": f'{w["say"]} · {w["kind"]}', "options": w["options"], "why": [f'“{w["example"]}”', w["from"]], "once": w["once"], "zipf": w["zipf"]} for w in words]
    items = "".join(f'<li><h3>{esc(w["word"])}</h3><p class="small">{esc(w["say"])} · {w["kind"]} · once in {w["once"]} words</p><p><b>{esc(w["options"][0][0].upper() + w["options"][0][1:])}.</b> {esc(w["example"])}</p><p class="small">{esc(w["from"])}</p></li>' for w in words)
    return {"DATA": data, "LIST": items, "OCTOPUS": art.svg("octopus", "An orange octopus"), "FIRST": first(data[0], len(data), f'<b>Word test</b><span>1 of {len(data)}</span>', data[0]["note"]),
            "STORE": "https://apps.apple.com/app/apple-store/id6822015059?pt=128753951&amp;ct=vocabulary-test&amp;mt=8",
            "SCHEMA": schema("Quiz", "Vocabulary test: 20 words, from common to rare", "A free vocabulary test of 20 English words, ordered by how often they turn up in real English.", "/lexmio/vocabulary-test", learningResourceType="Quiz", isAccessibleForFree=True),
            "SEARCH": "A free vocabulary test of 20 English words, from common to rare. You pick the meaning, see how often the word turns up in real English, and get a level and a score to share. Deep green and white, with a fox who reacts to your answers. Also called a word quiz."}

def knowledge():
    facts = load("general-knowledge.json")
    data = [{"ask": q["ask"], "options": q["options"], "why": [q["why"]], "fact": q["fact"], "subject": q["subject"], "art": "art-" + q["art"], "alt": q["alt"]} for q in facts]
    def item(q):
        source = f' <a href="{q["source"]}">Source</a>' if q.get("source") else ""
        return f'<li><div class="scene done">{art.svg(q["art"], q["fact"]).replace("<svg ", f"""<svg id="art-{q["art"]}" """, 1)}</div><h3>{esc(q["ask"])}</h3><p><b>{esc(q["options"][0])}.</b> {esc(q["why"])}{source}</p></li>'
    return {"DATA": data, "LIST": "".join(map(item, facts)), "FIRST": first(data[0], 10, f'<b>{facts[0]["subject"]}</b><span>Round 1 · 1 of 10</span>', picture=art.svg(facts[0]["art"], facts[0]["alt"])),
            "STORE": "https://apps.apple.com/app/apple-store/id6822015059?pt=128753951&amp;ct=general-knowledge&amp;mt=8",
            "SCHEMA": schema("Quiz", "General knowledge quiz: 20 trivia questions with answers", "A free general knowledge quiz in two rounds of 10, with a picture that explains every answer.", "/quiz/general-knowledge", learningResourceType="Quiz", isAccessibleForFree=True),
            "SEARCH": "A free general knowledge quiz with 20 trivia questions and answers, in two rounds of 10. Each question has its own drawn picture, which changes to explain the answer. Bright lime with a stack of cards. Ends with a score to share. Also called a trivia quiz."}

def carplay():
    apps, sets = load("carplay-apps.json"), load("carplay-sets.json")
    tail = '<span class="soon">Not on the App Store yet</span>'
    picks = "".join(f'<button type="button" class="pick" data-set="{s["id"]}" aria-pressed="{"true" if i == 0 else "false"}"><img src="{{{{/dashhop/img/set-{s["id"]}-1.webp}}}}" alt="" width="56" height="56" loading="lazy"><span>{esc(s["name"])}</span></button>' for i, s in enumerate(sets))
    stage = "".join(f'<div class="trio" data-set="{s["id"]}"{"" if i == 0 else " hidden"}>' + "".join(f'<img src="{{{{/dashhop/img/set-{s["id"]}-{k}.webp}}}}" alt="{esc(s["alt"][k - 1])}" width="360" height="360"{"" if i == 0 else " loading=lazy"}>' for k in (1, 2, 3)) + "</div>" for i, s in enumerate(sets))
    return {"ROWS": rows(apps, "/dashhop/img/icon.png", tail), "PICKS": picks, "STAGE": stage,
            "SCHEMA": schema("Article", "Best CarPlay widgets: the free ones, and 6 apps compared", "The CarPlay widgets you already have for free, how to add them, and six widget apps compared.", "/dashhop/carplay-widgets", headline="Best CarPlay widgets: the free ones, and 6 apps compared", image=HOME + "/dashhop/img/og-carplay-widgets.jpg"),
            "SEARCH": "A guide to CarPlay widgets: the free ones already on an iPhone, how to add them to a car’s screen, and six widget apps compared. Black, with a car’s screen you can change between six widget themes."}

def word_widgets():
    apps = load("word-apps.json")
    store = "https://apps.apple.com/app/apple-store/id6822015059?pt=128753951&amp;ct=vocabulary-widgets&amp;mt=8"
    return {"ROWS": rows(apps, "/lexmio/img/icon.png", f'<a class="mini" data-tap href="{store}">Get Lexmio</a>'), "STORE": store,
            "SCHEMA": schema("Article", "The best vocabulary widgets for iPhone: 6 apps compared", "Six iPhone apps that put a new word on your Home Screen or Lock Screen, compared.", "/lexmio/vocabulary-widgets", headline="The best vocabulary widgets for iPhone: 6 apps compared", image=HOME + "/lexmio/img/og-vocabulary-widgets.jpg"),
            "SEARCH": "A guide to vocabulary widgets for iPhone: six word apps compared, with Lexmio first, with steps for adding one to the Home Screen or Lock Screen. Yellow, with a phone whose word widget you can tap."}

PAGES = {"lexmio/vocabulary-widgets.html": ("vocabulary-widgets.html", word_widgets), "lexmio/vocabulary-test.html": ("vocabulary-test.html", vocabulary), "quiz/general-knowledge.html": ("general-knowledge.html", knowledge), "dashhop/carplay-widgets.html": ("carplay-widgets.html", carplay)}

for target, (template, facts) in PAGES.items():
    if not (here / template).exists(): continue
    v = facts(); search = v.pop("SEARCH", "")
    v = {k: json.dumps(x, ensure_ascii=False).replace("</", "<\\/") if k == "DATA" else x for k, x in v.items()}
    v |= {"QUIZ": (here / "quiz.js").read_text("utf8"), "UPDATED": UPDATED, "SAID": SAID}
    page = (here / template).read_text("utf8")
    for k, x in v.items(): page = page.replace("{{" + k + "}}", x)
    live = re.sub(r"\{\{(/[^}]+)\}\}", r"\1", page.replace("{{SEARCH}}\n", ""))
    left = re.findall(r"\{\{[^}]*\}\}", live); assert not left, left
    out = site / target; out.parent.mkdir(exist_ok=True); out.write_text(live, "utf8")
    copy = page.replace("{{SEARCH}}", f'<meta name="claude:search" content="{html.escape(search)}">')
    copy = re.sub(r"\{\{(/[^}]+)\}\}", lambda m: data_uri(m[1]), copy)
    out = preview / pathlib.Path(target).stem / "index.html"; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(copy, "utf8")
    print(target, len(live), "preview", len(copy))
