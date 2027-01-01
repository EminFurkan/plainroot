# Plainroot Studio

The public pages for Plainroot Studio's apps, served by Cloudflare at https://plainrootstudio.com. Every push to `main` deploys.

- `index.html`: the studio home page, at https://plainrootstudio.com. Its CSS and its one script (the hero's mouse parallax) are inline, and it loads nothing from other sites: its fonts, Bricolage Grotesque, Inter and JetBrains Mono, are the Latin and Latin Extended files Google Fonts serves, in `fonts/` with their SIL Open Font Licenses beside them. Its app icons in `img/` are each app's 1024 × 1024 App Store icon from its project's `AppIcon.appiconset` (Lexmio from lexmio-1.0, Paperhop from kids-drawings, Gradino from glp1-tracker), resized to 512 × 512 JPEG at quality 90 so they stay sharp at the hero's size; the app pages keep their own `img/icon.png`. Its Lexmio, Paperhop and Gradino buttons link straight to the App Store. Its link preview, `img/og.jpg` (1200 × 630), is an HTML composition of the hero (the rings, the headline and the three app icons, in the page's own font) rendered in headless Chrome, not drawn by hand.
- `favicon.svg` and `apple-touch-icon.png` (180 × 180): the plainroot mark from the home page's nav, lime on #0B120E. The home page, the ten support and privacy pages and Hairhop's terms link both; the three app pages have their own icons.
- `lexmio/index.html`: the Lexmio page in English and Turkish, at https://plainrootstudio.com/lexmio (the App Store marketing URL)
- `lexmio/support.html`: Lexmio support, at https://plainrootstudio.com/lexmio/support
- `lexmio/privacy.html`: Lexmio privacy policy, at https://plainrootstudio.com/lexmio/privacy
- `gradino/index.html`: the Gradino page, at https://plainrootstudio.com/gradino, in English: its one button is the App Store badge
- `gradino/support.html`: Gradino support, at https://plainrootstudio.com/gradino/support
- `gradino/privacy.html`: Gradino privacy policy, at https://plainrootstudio.com/gradino/privacy
- `gradino/get.html` and `gradino/get.js`: the link on Gradino's share card, https://plainrootstudio.com/gradino/get?c=card. It goes straight on to the App Store with the `c` value as App Analytics' campaign (`ct`), or `web` without one. The redirect is a script file of its own, since `_headers` allows no inline script on the Gradino pages.
- `paperhop/support.html`: Paperhop support, at https://plainrootstudio.com/paperhop/support
- `paperhop/privacy.html`: Paperhop privacy policy, at https://plainrootstudio.com/paperhop/privacy
- `hairhop/support.html`: Hairhop support, in English and Turkish, at https://plainrootstudio.com/hairhop/support
- `hairhop/privacy.html`: Hairhop privacy policy, in English and Turkish, at https://plainrootstudio.com/hairhop/privacy
- `hairhop/terms.html`: Hairhop terms of use, in English and Turkish, at https://plainrootstudio.com/hairhop/terms: Apple's standard licence agreement plus Hairhop's rules for photos and looks, how they're checked and how to report a look (the Hairhop project's D110). It is Hairhop's terms link, and the support and privacy pages link to it instead of Apple's licence alone.
- `dashhop/support.html`: Dashhop support, in English only for now, at https://plainrootstudio.com/dashhop/support
- `dashhop/privacy.html`: Dashhop privacy policy, in English only for now, at https://plainrootstudio.com/dashhop/privacy
- `lexmio/vocabulary-test.html`, `lexmio/vocabulary-widgets.html`, `quiz/general-knowledge.html` and `dashhop/carplay-widgets.html`: the search pages (below), at https://plainrootstudio.com/lexmio/vocabulary-test, /lexmio/vocabulary-widgets, /quiz/general-knowledge and /dashhop/carplay-widgets
- `bloomhop/` and `bloomhop-worker/`: Bloomhop, at its own address, https://bloomhop.app: turns a photo into a 12-second film in ten styles: flowers, a bouquet, butterflies, own words, hearts, diamonds, stars, confetti, "I love you" in 60 languages, many photos (below)
- `_redirects`: sends Bloomhop's old addresses (`/bloomhop/...`) to https://bloomhop.app.
- `robots.txt`: keeps crawlers off `/go/`, the App Store links for ads, and `/count/`, the search pages' daily totals (both below); everything else may be crawled.
- `google92a707d33b051d30.html`, and the `google-site-verification` line in the home page: they prove to Google Search Console that the site is ours. Keep both.
- `15dc982e446a9d0c1f868304f2bef9a3.txt`: the key that lets us tell Bing about a new page (IndexNow): open `https://api.indexnow.org/indexnow?url=<page>&key=15dc982e446a9d0c1f868304f2bef9a3`.
- `sitemap.xml`: the pages Google should know. Add each new search page to it, and to "Play and read" in the home page's footer.

The Hairhop pages are written and kept here too, not in the Hairhop project (`hairhop`). The app links to them, with `#tr` for Turkish. The privacy page follows the project's `Docs/API.md` (what the Worker keeps and for how long) and the consent screen's words: when the app starts to send something new or uses a new AI service, update it in the same release.

The Dashhop pages are written and kept here too, not in the Dashhop project (`dashhop`), in English only for now. The privacy page follows the project's `Docs/API.md`: when the app starts to send something new, update the page in the same release. The home page doesn't link to them yet.

The Paperhop pages are written and kept here, not in the Paperhop project. The app links to them, with `#tr` for Turkish. When the app starts to send something new or uses a new AI service, update the privacy page in the same release, so it and the app's consent screen say the same thing.

The Lexmio pages are generated from `Site/` in the Lexmio project, with the support address filled in and links without the `.html` ending. Edit them there and copy them here, so the app and these pages stay in step. The Gradino pages come from `Site/` in the Gradino project (the glp1-tracker repository) the same way. The Gradino page itself is kept here, not in the Gradino project. The Lexmio and Gradino support and privacy pages here carry two lines their `Site/` sources don't yet: the links to `/favicon.svg` and `/apple-touch-icon.png` after the description. Keep them when you copy a page over, or add them to `Site/`.

The Lexmio page is kept here, not in the Lexmio project, because the app doesn't link to it. Its screenshots in `lexmio/img/` and the press kit in `lexmio/press/` come from the Lexmio project's `Docs/Evidence/Store-1.0/raw/` captures and its app icon. Its headings use Fraunces from the app, subset to Latin and Turkish in `lexmio/fonts/` with its SIL Open Font License beside it. Lexmio was released on 11 November 2026. The page links to the App Store through Apple's official App Store badge in each language (`lexmio/img/app-store-badge-en.svg` and `-tr.svg`, the black badges from Apple's Marketing Tools, used unmodified). Every App Store link on the page goes to `/lexmio/app`, which answers 302 with the web campaign link, https://apps.apple.com/app/id6822015059?pt=128753951&ct=web&mt=8, so App Store Connect's App Analytics counts the store visits and installs that come from the page under the campaign `web`. The visible address in its press facts stays the plain one.

Since 1 December 2026 the page keeps two totals a day, as its privacy page says: how many times it was opened and how many times its App Store links were tapped, in the D1 table `lexmio_page_days` (`worker/schema.sql`; the `gradino-waitlist` database, a table of its own). Days are Turkey's (UTC+3). Only GETs a person makes count: HEAD requests, prefetches, link previews and crawlers don't, and `robots.txt` keeps crawlers off `/lexmio/app`. Nothing about a visitor is kept: no IP address, user agent, cookie or row per visit. The totals:

    npx wrangler d1 execute gradino-waitlist --remote --command "SELECT day, opens, taps FROM lexmio_page_days ORDER BY day DESC" The studio home page and the press kit keep the plain link, https://apps.apple.com/app/id6822015059, the home page through its own "Download on the App Store" button.

## The Gradino page

`gradino/index.html` has one button, Apple's official App Store badge (`gradino/img/app-store-badge-en.svg`, the same unmodified file as Lexmio's). It links to https://apps.apple.com/app/apple-store/id6825029511?pt=128753951&ct=site&mt=8, so App Store Connect's App Analytics counts the visits and downloads from the page under the campaign `site`; the share card's `gradino/get` link counts under `card`. Safari on iPhone also shows Apple's own banner for the app (`apple-itunes-app`). `_headers` lets the Gradino pages load only this site's own files.

The screenshots are `gradino/today.png` (Today, top: the ring and the countdown), `gradino/level.png` (Trends with the estimated level on top) and `gradino/intake.png` (Trends further down: protein by day against the user's goal, then Patterns). They are the Gradino project's `build/promo/` captures `today.png`, `trends-level.png` and `trends-intake.png` (`Scripts/capture_promo.sh stills trends`, 1206 × 2622) at two-thirds size, 804 × 1748, in 256 colours: sharp at three device pixels per point in the page's frames, about 270 KB for all three. The two Trends captures use the demo without its weights and waists, so no frame shows a weight or waist number, a "Down … since …" line or the medicine's name.

Until 24 December 2026 the page was a waitlist: a form that kept an email, the time and the link it came from, in the table `signups` of the D1 database `gradino-waitlist`. The form, its address (`/gradino/api/waitlist`) and the privacy page's section about it are gone, and nothing reads or writes `signups` any more. Nobody real had signed up, so it holds at most test addresses at `example.com`. To check, and then to remove the table:

    npx wrangler d1 execute gradino-waitlist --remote --command "SELECT email, source, created_at FROM signups"
    npx wrangler d1 execute gradino-waitlist --remote --command "DROP TABLE signups"

The database stays: the Lexmio page's daily totals are in it.

## The search pages

Pages that answer what people type into Google and ask ChatGPT, and lead on to an app. They are built from `search-pages/`, which `.assetsignore` keeps off the site: a template for each page, the questions, words and apps as JSON, one quiz script for both quizzes (`quiz.js`), the quiz’s 20 drawings (`art.py`), and `build.py`, which writes the page into its folder and a self-contained preview. `og.py` makes the pictures people see when a page is shared.

    python3 search-pages/build.py . /tmp/preview
    python3 search-pages/og.py .

- **Vocabulary test** leads to Lexmio's App Store page under the campaign `vocabulary-test`. The words are in order of their frequency in the Python package `wordfreq`, and “once in N words” comes from the same number.
- **Vocabulary widgets** compares Lexmio with five other word apps and leads to Lexmio under the campaign `vocabulary-widgets`. The prices in `word-apps.json` were read from the US App Store on 31 December 2026.
- On both widget guides our app comes first and is marked as ours, and the other apps get no links.
- **General knowledge quiz** tests an app that doesn't exist yet. Its button, "Yes, make it", only adds one to the day's `tap` total.
- **CarPlay widgets** leads to Dashhop. Dashhop isn't in the App Store yet: put its link in "The one we make" when it is. The prices of the six apps in `carplay-apps.json` were read from their US App Store pages on 31 December 2026. Read them again when the page is updated, and change the date in `build.py`.

Each page adds up its opens, finished quizzes and taps by day, with nothing about a visitor (`page_days` in `worker/schema.sql`):

    npx wrangler d1 execute gradino-waitlist --remote --command "SELECT day, page, event, total FROM page_days ORDER BY day DESC, page, event"

`dashhop/fonts/` holds Young Serif from the app, cut down to Latin, with its SIL Open Font License beside it.

## Bloomhop

Bloomhop lives at https://bloomhop.app since 1 January 2027, and has its own Worker in Cloudflare, `bloomhop`: Workers Builds publishes it on every push to `main` with `bloomhop-worker` as its root directory. The site is the folder `bloomhop/`, and `bloomhop-worker/index.js` runs only for its daily totals and the pass. `.assetsignore` keeps both folders off plainrootstudio.com. To try it locally, run `npx wrangler dev` in `bloomhop-worker/`.

`bloomhop/` is a whole web app without a server part. `looks.js` lists the styles with their lines, `plan.js` decides where every flower, piece or letter goes, `scene.js` draws and times the film (WebGL 2), `find.js` finds the faces and cuts the person out with Google's two small models in `models/` (Apache 2.0, from the npm packages `@mediapipe/face_mesh` and `@mediapipe/selfie_segmentation`), `save.js` makes the MP4 (`mp4.js` is mediabunny, MPL 2.0), and `app.js` runs the page. The photo, the name and the video never leave the visitor's browser: `bloomhop/_headers` lets the page load only this site's own files. The models' loader needs `unsafe-eval`, so that is allowed on this site only.

It adds up its opens, films watched to the end (`finish`) and videos saved (`tap`) by day, in the same table as the search pages. The pass has its own line there, `bloomhop-clean`: its button was seen (`open`), pressed (`tap`), paid (`finish`).

**Pages for one search each**: `digital-bouquet/`, `ecards/`, `picture-made-of-words/`, `photo-mosaic/` and `i-love-you-in-different-languages/` are the same app opened in another style, with their own texts below it. `data-look`, `data-why` and `data-hold` on `<body>` set the style, the occasion and that the sample stays on that style; buttons with `data-make` (and `data-colours`) start one. All of them, and the head of the main page, are written by a script outside this repository, so change the texts there or in every page by hand.

**The pass** ($4.99 for 7 days, $19.99 for 365 days, paid once). Making and watching is free. Once the shop is open, saving a video or a picture needs a pass, and a film that isn't paid for has our name across the whole picture, drawn into it, so a screenshot is no use. With a pass there is no name at all, and pictures are saved at 2160 x 3840. `pass.js` is the page's side. `checkout.html` with `checkout.js` is the payment page: it loads the script of [Paddle](https://www.paddle.com), the seller on the receipt, which opens Paddle's own window there. It is the only page that loads something from another company, and `bloomhop/_headers` has its own rule for it. `/pay` gives that page the public token and the ids of the two prices, and `/pass?id=` asks Paddle whether a payment went through (`bloomhop-worker/index.js`). Nothing about the buyer is stored here.

The shop is closed, the page says so, and saving is free with our name at the end, until three things are there: the token and the two price ids in `bloomhop-worker/wrangler.jsonc`, the secret `PADDLE_KEY` for the Worker `bloomhop` in Cloudflare (Settings, Variables and Secrets, type Secret; an API key that may only read transactions), and `PADDLE_OPEN` at `"1"`. Before the last one it can be tried at `/?try=pass`. In Paddle, the default payment link is `https://bloomhop.app/checkout`. With a token that starts with `test_`, everything runs in Paddle's test environment, which has its own key and prices.

The prices on the page are in `pass.js`, `index.html` and `terms.html`; the price that is charged is the one in Paddle. What the page promises about money back is in `refunds.html` and `terms.html`.

## The Worker

`worker/index.js` runs only for `/go/*`, `/count/*` and the Lexmio page with its App Store link (`run_worker_first` in `wrangler.jsonc`); everything else is served straight from the static files. `.assetsignore` keeps `worker/` and `wrangler.jsonc` off the site, and Workers Logs are off. To try it locally: `npx wrangler d1 execute gradino-waitlist --local --file worker/schema.sql`, then `npx wrangler dev`.

## App Store links for ads

`/go/lexmio` and `/go/paperhop` answer `302` straight to the app's App Store page: no page in between, no cookie, no script, and nothing is stored or logged (`worker/index.js`; `/go/*` runs the Worker first). The link carries Apple's campaign parameters, so App Store Connect's App Analytics counts the store visits and installs from each ad: `pt=128753951` and `mt=8` as on the Lexmio page's App Store badges (the Paperhop page's badges link without them; `pt` is the developer account's provider token, which both apps share, and `mt=8` means an app), and `ct` from the link's own `?ct=` when it is 1 to 40 letters, digits or dashes, otherwise `ig`. Every other query parameter is dropped. Any other `/go/` path gets the site's normal 404, and methods other than GET and HEAD get 405.

    /go/lexmio                  -> https://apps.apple.com/app/id6822015059?pt=128753951&ct=ig&mt=8
    /go/lexmio?ct=ig-reel1      -> https://apps.apple.com/app/id6822015059?pt=128753951&ct=ig-reel1&mt=8
    /go/paperhop?ct=x&foo=bar   -> https://apps.apple.com/app/id6830088746?pt=128753951&ct=x&mt=8

`robots.txt` keeps crawlers off `/go/`. To try them locally: `npx wrangler dev`, then `curl -I "http://localhost:8787/go/lexmio?ct=ig-reel1"`.
