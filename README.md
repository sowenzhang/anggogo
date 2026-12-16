# angGoGo Studio · 昂狗狗工作室

A self-contained bilingual game studio website. `site/` is the publishable directory; neither source checkout is needed to serve it.

## Preview

Run `npm start` from this repository (Python 3 on PATH), then open **http://127.0.0.1:4173/**. English is at `index.html`; Simplified Chinese is at `zh.html`. Use HTTP rather than opening the files directly: the RPG loads JavaScript modules and game assets.

To publish, serve the contents of `site/` together from one static HTTP(S) location. No API, login, build server, or external media host is required. Keep the same scheme, hostname and port across releases: browser game saves belong to that origin. Clearing site data removes those saves.

The pages load Google Tag Manager container `GTM-MCJ6MBZF`. To collect Google Analytics data, configure and publish a Google Analytics tag in that container. Tag Manager requires a connection to Google and is not needed for the site to function.

## Updating the site

- **Pages:** edit `scripts/build-pages.mjs`, then run `npm run build:pages`. Both homepages open with the bulldog in a pointer-lit spotlight on a palace stage, scene navigation on the left, and two game thumbnails on the right (below the stage on phones). Choose either game to bring its thumbnail into the center and preview the muted pickleball reel or the RPG's River Street scene. Each links to its dedicated page; the RPG can also be played directly. Language switching keeps the selected scene. With reduced motion, scenes switch immediately and the reel waits for Play. Without JavaScript, the thumbnails link directly to the game pages. The About pages (`about.html`, `about-zh.html`) are placeholders until the studio story is ready.
- **Mascot and motion:** `site/showtime.css` and `site/studio.js` control the stage. Both the home stage and the About page show `site/media/bulldog-eyeless.webp` under CSS pupils from `site/studio.css`. The pupils follow the pointer or the last tap, blink, and settle back into the logo’s original stare after a few seconds without movement. A stroke, tap or keyboard press on the home dog deals one of seven reactions from a shuffled deck: ear flick, hop, head shake, happy melt, wink, dizzy wobble or a pickleball bonk. Each shows a speech bubble and updates a screen-reader status. Every fifth pet in a quick streak adds a spinning leap. The ear flick steps through `site/media/ear-flick.webp`, seven frames cut from the blank-eyed artwork. With reduced motion, the eyes keep the original stare and a pet shows only the speech bubble.
- **Juan Zhong Ke:** `npm run build:game` rebuilds `site/play/juan-zhong-ke/` from the neighboring `juanzhongke` checkout, using its installed dependencies, then reruns the page build to restore the game page's search tags. Use `npm run build:game -- "C:\path\to\juanzhongke"` for another location. The studio build disables web telemetry uploads. The six gallery scenes in `site/media/scenes/` were captured from the running game at 2560×1440, with 960px alternatives for smaller displays. No test profiles are distributed.
- **Windows demo:** the free demo is headed for Microsoft Store, so the site hosts no installer. Until the listing is live, both pickleball pages show a “coming soon” notice (the `soon` snippet in `scripts/build-pages.mjs`); replace it with a link to the listing once it is published. The demo offers Chairman Growl and Sir Ribbit in the Practice Dojo, the first Story rival and local 2P Versus; Compete Mode and the rest of the roster are full-game only.
- **Gameplay reel:** `site/media/courtside.mp4` is a 30-second, 720p capture of the full Unity game. The in-game rally bot drove the player in an isolated recording copy. Story (00:00), Compete (00:11), and Dojo exhibition (00:21) feature Chairman Growl, Sir Ribbit, and Honkenstein respectively. The demo lets players select the first two. Both caption tracks describe controls and action; the soundtrack is the game’s edit of [Game Emulation by iamoneabe](https://opengameart.org/content/game-emulation), credited as CC0 in the game’s credits.

The theater uses the existing WebVTT tracks as synchronized commentary **below** the video; its fullscreen button expands the picture and commentary together. Native CC is still available by choice, and a text transcript works without JavaScript.

The generated studio mascot is `site/media/bulldog.webp`. If it changes, update `bulldog-eyeless.webp` and `ear-flick.webp` to match, and re-check the eye positions in `site/studio.css`. Display type is Fredoka, self-hosted from `site/fonts/` under the SIL Open Font License 1.1 (`site/fonts/OFL.txt`). The RPG’s bundled font notices are in `site/play/juan-zhong-ke/font-licenses.txt`.

## Search and sharing

`npm run build:pages` writes the search metadata for Google and Baidu along with the pages: titles, descriptions, absolute canonical URLs, `en`/`zh-Hans`/`x-default` hreflang pairs, Open Graph cards, schema.org and Baidu JSON-LD, `site/sitemap.xml`, `site/robots.txt` and the bilingual `site/404.html`. It also places the same tags and the Tag Manager script in the RPG's `site/play/juan-zhong-ke/index.html` between `<!-- studio-seo -->` markers. Settings at the top of `scripts/build-pages.mjs`:

- **`ORIGIN`** is the public address (`https://anggogo.com/`). Canonical, sitemap and share-card URLs derive from it, so change it if the site moves to another hostname.
- **`ABOUT_READY`** keeps the About placeholders out of search. While it is `false`, they carry `noindex`, stay out of the sitemap, and `robots.txt` disallows them for Baiduspider, which does not honor `noindex`. Set it to `true` once the About pages are written.
- **`VERIFY`** takes the HTML-tag codes from Google Search Console and Baidu 搜索资源平台. Fill them in and rebuild to add the tags to the English homepage, verify ownership, then submit `https://anggogo.com/sitemap.xml` in both.

`scripts/page-dates.json` records a content hash plus first-published and last-changed times for each page. A rebuild only moves a page's date when its title, description or body changes, not for metadata switches such as `ABOUT_READY`. The dates feed sitemap `lastmod` and Baidu's `pubDate`/`upDate`, so commit the file with the pages.

`npm run build:share` regenerates the 1200×630 link-preview cards (`site/media/share-*.jpg`), `site/favicon.ico`, the PNG icons and logo, and the header logos (`site/media/brand-*.jpg`) with Playwright and sharp from the neighboring `juanzhongke` checkout. Pass another path after `--` as with `build:game`.

When publishing, make the server answer unknown paths with `404.html` and a real 404 status (nginx: `error_page 404 /404.html;`). Make sure `https://anggogo.com/` presents a certificate for that hostname and that `www.anggogo.com` redirects to it; search engines index neither a certificate error nor a dead hostname.
