# angGoGo Studio · 昂狗狗工作室

A bilingual game studio website. `site/` contains only the studio site. The playable RPG is served from the actual `juanzhongke` repository's `dist/`; no game source or build is copied here.

The studio pages load Google Tag Manager container `GTM-MCJ6MBZF`. To collect Google Analytics data, configure and publish a Google Analytics tag in that container. Tag Manager requires a connection to Google and is not needed for the site to function. The separately built RPG needs its own Tag Manager integration.

## Preview

From the repository root, run (Python 3 required):

```sh
python -m http.server 4173 --bind 127.0.0.1 --directory site
```

Open **http://127.0.0.1:4173/**. English is at `index.html`; Simplified Chinese is at `zh.html`. Press Ctrl+C to stop the server. This previews the studio site only; the separately hosted game and its redirects are not available.

Keep the same scheme, hostname and port across releases: browser game saves belong to that origin. Changing only the route does not change that origin. Clearing site data removes those saves.

## VPS: PM2 and nginx

Assuming the studio checkout is `/var/www/anggogo` and the actual game checkout is `/var/www/juanzhongke`, build the game **in its own repo**, then start the studio under PM2:

```sh
cd /var/www/juanzhongke
npm ci
npm run build
cd /var/www/anggogo
JUANZHONGKE_DIST=/var/www/juanzhongke/dist HOST=127.0.0.1 PORT=4173 pm2 start npm --name anggogo -- start
pm2 save
```

Merge `scripts/nginx.conf` into the existing `anggogo.com` HTTPS server block, replacing any conflicting locations and adjusting checkout paths if needed. It proxies the studio to PM2 and serves `/juanzhongke/` directly from `/var/www/juanzhongke/dist/`. Then run `sudo nginx -t` before `sudo systemctl reload nginx`. This is a configuration snippet, not a replacement for the server's TLS, HTTP-to-HTTPS, or `www` redirect settings. Configure `pm2 startup` for reboot persistence if not already done.

Studio updates only need `npm run build:pages`; game updates only need the game's own `npm run build`. Neither copies files into the other repo. nginx serves game assets directly, so game updates do not need a PM2 restart. The Node server uses the same two-directory routing for local preview or requests proxied to it. The game repo owns its HTML, metadata, telemetry settings, and build configuration; review its web deployment settings before publishing.

## Updating the site

### About-page contact form

Both About pages include a localized contact form with three topics: Fair & Square Pickleball Tournament, Juan Zhong Ke, and Other Topic. The selected topic appears in the email subject and body. Messages go to the same `hello@nearbygame.com` inbox as NearbyGame feedback, through Brevo's transactional email API.

Set `BREVO_API_KEY` in the studio server's environment, using the existing NearbyGame Brevo account. Also reuse its verified `BREVO_SENDER_EMAIL` and `BREVO_SENDER_NAME` settings (`DEFAULT_SENDER_EMAIL` / `DEFAULT_SENDER_NAME` are supported fallbacks; defaults are `noreply@nearbygame.com` / `NearbyGame`). Optional `FEEDBACK_CC_EMAILS` is a comma-separated list of valid CC addresses. Never put the API key in browser code or commit it. The server reads process environment variables; it does not automatically load a `.env` file. After changing PM2 environment settings, restart with `pm2 restart anggogo --update-env`.

The form needs the Node server (`npm start`), including for local preview; the static Python preview cannot send messages. `/api/contact` accepts JSON POSTs, validates and limits input, and allows five attempts per IP per minute. Keep Node bound to loopback behind nginx, and include the `X-Real-IP` override from `scripts/nginx.conf` so visitors have independent limits. Limits are in-memory and reset on restart. Missing configuration and delivery failures are shown as errors; failed submissions keep the user's message. With JavaScript disabled, the page offers an email link instead.

- **Pages:** edit `scripts/build-pages.mjs`, then run `npm run build:pages`. Both homepages open with the bulldog in a pointer-lit spotlight on a palace stage, scene navigation on the left, and two game thumbnails on the right (below the stage on phones). Choose either game to bring its thumbnail into the center and preview the muted pickleball reel or the RPG's River Street scene. Each links to its dedicated page; the RPG can also be played directly. Language switching keeps the selected scene. With reduced motion, scenes switch immediately and the reel waits for Play. Without JavaScript, the thumbnails link directly to the game pages. The About pages (`about.html`, `about-zh.html`) share the studio's simple goal: make people happy and give them something fun to play. Every studio page's footer links to `minibreaks.io` and `nearbygame.com`.
- **卷中客 help:** `/juanzhongke-guide/`, `/juanzhongke-offline/` and `/juanzhongke-aoyi/` are Simplified Chinese articles linked from the Chinese game landing page; each one links to the other two at the end. The page generator writes each as a directory index and includes it in the sitemap without a language alternate. The beginner article uses fresh-game screenshots in `site/media/juanzhongke-guide/`; the 奥义 article uses short GIF clips (`aoyi-*.gif`, kept under about 1.2 MB each) from the same folder, with a matching `.webp` still served to reduced-motion visitors. Check the 奥义 numbers against `ULTS` in the game's `src/painted/combat.ts` when updating. Recheck the route and the game's own install/download panel when updating the articles; installation and offline resource download are separate. Write the Chinese copy plainly, in varied sentences, without em dashes.
- **Mascot and motion:** `site/showtime.css` and `site/studio.js` control the stage. Both the home stage and the About page show `site/media/bulldog-eyeless.webp` under CSS pupils from `site/studio.css`. The pupils follow the pointer or the last tap, blink, and settle back into the logo’s original stare after a few seconds without movement. A stroke, tap or keyboard press on the home dog deals one of seven reactions from a shuffled deck: ear flick, hop, head shake, happy melt, wink, dizzy wobble or a pickleball bonk. Each shows a speech bubble and updates a screen-reader status. Every fifth pet in a quick streak adds a spinning leap. The ear flick steps through `site/media/ear-flick.webp`, seven frames cut from the blank-eyed artwork. With reduced motion, the eyes keep the original stare and a pet shows only the speech bubble.
- **Juan Zhong Ke:** links open `/juanzhongke/`, served from the actual game's build directory. There is no studio game-build script and the studio never rewrites the game's HTML. Both landing pages have story, tavern, combat, character and 群英会 sections, with three gallery scenes and six illustrated profiles. Copy in `scripts/build-pages.mjs` is based on game revision `e07ea88`: `docs/GAMEPLAY.md`, `docs/GUILD_ARENA.md`, `src/painted/characters.ts`, `model.ts` and `arena.ts`. Recheck those sources when updating gameplay claims; the six former travelers are story companions but currently excluded from arena draws. `site/media/characters/` contains existing game portraits copied from `public/art/`: `wenzhou` = `yanqing-cut`, `aling` = `xiaoqiao-cut`, `jianggao` = `tiaofu-cut`, `shique` = `likui-cut`, `lingshuo` = `lingshuo-cut`, `baizhu` = `baizhu-cut` (all WebP). The build needs no access to the neighboring repo. The six promotional scenes remain in `site/media/scenes/`, with 960px alternatives.
- **Pickleball purchase and demo:** `demoStore`, `fullStore` and `fullPrice` in `scripts/build-pages.mjs` configure the [free demo](https://apps.microsoft.com/detail/9PP3DX55C31F) and [US$9.99 full version](https://apps.microsoft.com/detail/9P90QQRDPPMG). The owner confirmed the full listing is still being published; deploy these changes only after it is live. Both game pages put Free Demo first and the full-game purchase beside it. Both homepages put Game details first as the filled CTA inside the selected pickleball preview, with an outlined Free Demo link beside it and no demo link above the thumbnails. Both controls remain navigation links; the demo opens Microsoft Store in a new tab and announces that behavior to screen readers. Preview paragraphs use the available width and wrap naturally on smaller screens. The site hosts no installer.
- **Pickleball content:** features and six illustrated power-move profiles are based on `pickleballfury` revision `7d06746`, `docs/gameplay.md` and `unity-feel/Assets/FairSquare2D/Scripts/FairSquare2DRoster.cs`. Portraits in `site/media/pickleball-characters/` are optimized existing sprites: `growl`, `ribbit`, `cluck`, `honkenstein` come from `Art/{bear,frog,rooster,goose}_idle.png`; `rita`, `puck` come from `Resources/Guests/{raccoon,penguin}_idle.png`. The demo offers Chairman Growl and Sir Ribbit in the Practice Dojo, the first Story rival and local 2P Versus; Compete Mode and the rest of the roster are full-game only. Keep these availability labels and the edition descriptions consistent when updating the pages.
- **Gameplay reel:** `site/media/courtside.mp4` is a 30-second, 720p capture of the full Unity game. The in-game rally bot drove the player in an isolated recording copy. Story (00:00), Compete (00:11), and Dojo exhibition (00:21) feature Chairman Growl, Sir Ribbit, and Honkenstein respectively. The demo lets players select the first two. Both caption tracks describe controls and action; the soundtrack is the game’s edit of [Game Emulation by iamoneabe](https://opengameart.org/content/game-emulation), credited as CC0 in the game’s credits.

The theater uses the existing WebVTT tracks as synchronized commentary **below** the video; its fullscreen button expands the picture and commentary together. Native CC is still available by choice, and a text transcript works without JavaScript.

The RPG pages also show `site/media/arena-lineup.webp`, an actual 群英会 lineup captured with the game's isolated development-admin preset. Their floating Play link appears only after the hero's Play button scrolls above the viewport, hides when that button returns, and hides when the image viewer is open. Without JavaScript, the regular Play links remain available. The viewer closes with its button, Esc, or an outside click; dragging from inside to outside does not dismiss it.

The generated studio mascot is `site/media/bulldog.webp`. If it changes, update `bulldog-eyeless.webp` and `ear-flick.webp` to match, and re-check the eye positions in `site/studio.css`. Display type is Fredoka, self-hosted from `site/fonts/` under the SIL Open Font License 1.1 (`site/fonts/OFL.txt`). The RPG's bundled font notices are served at `/juanzhongke/font-licenses.txt` from its own build.

## Search and sharing

`npm run build:pages` writes the search metadata for the studio pages: titles, descriptions, absolute canonical URLs, `en`/`zh-Hans`/`x-default` hreflang pairs, Open Graph cards, schema.org and Baidu JSON-LD, `site/sitemap.xml`, `site/robots.txt` and the bilingual `site/404.html`. Game-page metadata belongs to the game repo; the studio sitemap lists the bilingual game landing pages, not the external game build. Settings at the top of `scripts/build-pages.mjs`:

- **`ORIGIN`** is the public address (`https://anggogo.com/`). Canonical, sitemap and share-card URLs derive from it, so change it if the site moves to another hostname.
- **`ABOUT_READY`** is `true` now that the About pages are written. Set it to `false` to temporarily keep them out of search: they carry `noindex`, stay out of the sitemap, and `robots.txt` disallows them for Baiduspider, which does not honor `noindex`.
- **`VERIFY`** takes the HTML-tag codes from Google Search Console and Baidu 搜索资源平台. Fill them in and rebuild to add the tags to the English homepage, verify ownership, then submit `https://anggogo.com/sitemap.xml` in both.

`scripts/page-dates.json` records a content hash plus first-published and last-changed times for each page. A rebuild only moves a page's date when its title, description or body changes, not for metadata switches such as `ABOUT_READY`. The dates feed sitemap `lastmod` and Baidu's `pubDate`/`upDate`, so commit the file with the pages.

`npm run build:share` regenerates the 1200×630 link-preview cards (`site/media/share-*.jpg`), `site/favicon.ico`, the PNG icons and logo, and the header logos (`site/media/brand-*.jpg`) with Playwright and sharp from the neighboring `juanzhongke` checkout. Pass another game checkout path after `--` if needed; `JUANZHONGKE_DIST` can override its build directory. The script reads game art and fonts from that directory without copying the game.

When publishing, make the server answer unknown paths with `404.html` and a real 404 status (nginx: `error_page 404 /404.html;`). Make sure `https://anggogo.com/` presents a certificate for that hostname and that `www.anggogo.com` redirects to it; search engines index neither a certificate error nor a dead hostname.
