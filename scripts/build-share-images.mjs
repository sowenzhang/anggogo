import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Renders the link-preview cards, icons and logos in site/ with the Playwright and sharp installed in the juanzhongke checkout.
const studio = dirname(dirname(fileURLToPath(import.meta.url)));
const site = resolve(studio, 'site');
const root = resolve(process.argv[2] ?? resolve(studio, '..', 'juanzhongke'));
const require = createRequire(resolve(root, 'package.json'));
const { chromium } = require('@playwright/test');
const sharp = require('sharp');

// The cards borrow the RPG's own calligraphy and serif faces from the shipped game stylesheet.
const gameDirectory = resolve(process.env.JUANZHONGKE_DIST ?? resolve(root, 'dist'));
const assets = 'juanzhongke/assets/';
const gameCss = (await readdir(resolve(gameDirectory, 'assets'))).find(name => /^main-.*\.css$/.test(name));
if (!gameCss) throw new Error('Build the juanzhongke repo first: its dist/assets stylesheet is missing.');
const inkFaces = (await readFile(resolve(gameDirectory, 'assets', gameCss), 'utf8'))
  .match(/@font-face\{[^}]*\}/g).filter(rule => /Ma Shan Zheng|Noto Serif SC/.test(rule))
  .map(rule => rule.replaceAll('url(./', `url(${assets}`)).join('');

const base = `@font-face { font-family: Fredoka; font-weight: 400 700; src: url(fonts/fredoka-latin.woff2) format("woff2") }
${inkFaces}
* { margin: 0; box-sizing: border-box }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #1a0f14; color: #fff1d7; font: 500 26px/1.3 Fredoka, "Microsoft YaHei", sans-serif }
.art { position: absolute; inset: 0; background-size: cover }
.copy { position: absolute; left: 72px; top: 0; bottom: 0; width: 600px; display: flex; flex-direction: column; justify-content: center; gap: 18px }
.kicker { color: #ffba68; font: 700 21px/1 Fredoka, "Microsoft YaHei", sans-serif; letter-spacing: .14em }
.chip { position: absolute; left: 72px; bottom: 44px; display: flex; align-items: center; gap: 14px; font-size: 22px }
.chip img { width: 46px; height: 58px; object-fit: contain }
.chip span { color: #dcc5b4 }`;
const chip = '<p class="chip"><img src="media/bulldog.webp" alt=""><b>angGoGo Studio</b><span>昂狗狗工作室</span></p>';

// Each card uses the same key art as the matching stage on the site.
const cards = {
  'share-studio.jpg': `
.art { background-image: url(media/arena-palace.webp); background-position: center 30% }
.shade { position: absolute; inset: 0; background: radial-gradient(circle at 76% 58%, #ffba6840, transparent 34%), linear-gradient(90deg, #1a0f14f5 0 40%, #1a0f14b0 62%, #1a0f1440) }
.dog { position: absolute; right: 84px; bottom: -28px; height: 600px; filter: drop-shadow(0 22px 34px #000a) }
h1 { font: 700 96px/.95 Fredoka, sans-serif; letter-spacing: -.02em }
.cn { font: 700 54px/1 "Microsoft YaHei", sans-serif; color: #ffba68 }
.tag { font-size: 32px } .tag span { font-family: "Microsoft YaHei", sans-serif; margin-left: 12px; color: #dcc5b4 }
.games { display: flex; flex-wrap: wrap; gap: 6px 26px; margin-top: 18px; padding-top: 20px; border-top: 2px solid #6e4d47; color: #dcc5b4; font-size: 23px }
.games span { white-space: nowrap }
</style><div class="art"></div><div class="shade"></div><img class="dog" src="media/bulldog.webp" alt="">
<div class="copy"><p class="kicker">INDEPENDENT GAME STUDIO · 独立游戏工作室</p><h1>angGoGo Studio</h1><p class="cn">昂狗狗工作室</p>
<p class="tag">Good dog. Odd games.<span>乖狗狗，怪游戏。</span></p><p class="games"><span>Fair &amp; Square Pickleball Tournament</span><span>卷中客 Juan Zhong Ke</span></p></div>`,
  'share-pickleball.jpg': `
body { background: #171622 }
.art { background-image: url(media/dojo.webp); background-position: center 72% }
.shade { position: absolute; inset: 0; background: linear-gradient(90deg, #171622f2 0 36%, #171622a0 56%, #17162210 80%), linear-gradient(0deg, #171622c8, transparent 36%) }
.copy { gap: 14px; justify-content: flex-start; padding-top: 58px }
.logo { width: 540px; margin-left: -12px; filter: drop-shadow(0 10px 20px #0009) }
.cn { font: 700 42px/1.1 "Microsoft YaHei", sans-serif }
.rival { position: absolute; filter: drop-shadow(0 18px 26px #000b) }
.growl { right: 250px; bottom: 30px; width: 470px } .ribbit { right: 40px; bottom: 40px; width: 270px }
</style><div class="art"></div><div class="shade"></div><img class="rival growl" src="media/growl.webp" alt=""><img class="rival ribbit" src="media/ribbit.webp" alt="">
<div class="copy"><img class="logo" src="media/fair-square-logo.webp" alt=""><p class="cn">公平对决：匹克球锦标赛</p><p class="kicker">SPORTS COMEDY · WINDOWS PC · 运动喜剧</p></div>${chip}`,
  'share-juan.jpg': `
body { background: #ebe3d3; color: #231d18 }
.art { background-image: url(juanzhongke/art/title.webp); background-position: center 40% }
.shade { position: absolute; inset: 0; background: linear-gradient(90deg, #efe8d9f5 0 36%, #efe8d9b8 54%, #efe8d900 76%) }
.traveler { position: absolute; right: 96px; bottom: -150px; height: 760px; filter: drop-shadow(0 16px 22px #2a211a55) }
.copy { gap: 10px; padding-bottom: 40px }
h1 { font: 400 168px/1 "Ma Shan Zheng", serif; letter-spacing: .04em; color: #1d1814 }
.en { font: 600 34px/1 "Noto Serif SC", serif; letter-spacing: .08em; color: #4b4037 }
.cn { margin-top: 20px; font: 600 38px/1.2 "Noto Serif SC", serif }
.line { font: 600 24px/1.35 "Noto Serif SC", serif; color: #4b4037 }
.kicker { color: #a33a22 }
.chip span { color: #5d5046 }
</style><div class="art"></div><div class="shade"></div><img class="traveler" src="juanzhongke/art/traveler-f-cut.webp" alt="">
<div class="copy"><p class="kicker">FREE · BROWSER RPG · 免费网页游戏</p><h1>卷中客</h1><p class="en">Juan Zhong Ke</p><p class="cn">免费水墨冒险网页游戏</p><p class="line">Free ink-wash RPG in your browser<br>No account · Progress saved on your device</p></div>${chip}`
};

const origin = 'http://card.local/';
let html = '';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.route(`${origin}**`, route => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname.slice(1));
    const file = path.startsWith('juanzhongke/') ? resolve(gameDirectory, path.slice('juanzhongke/'.length)) : resolve(site, path);
    return path === 'card.html' ? route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }) : route.fulfill({ path: file });
  });
  for (const [file, body] of Object.entries(cards)) {
    html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>${base}${body}`;
    await page.goto(`${origin}card.html`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await sharp(await page.screenshot()).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(resolve(site, 'media', file));
  }
} finally {
  await browser.close();
}

// Icons and logos are cut from the mascot sticker (639×800): the face for small sizes, the whole sticker for logos.
const mascot = resolve(site, 'media/bulldog.webp');
const face = { left: 20, top: 0, width: 580, height: 580 }, sticker = { left: 0, top: 0, width: 639, height: 800 };
const draw = async ([width, height], crop, fill = { r: 0, g: 0, b: 0, alpha: 0 }, pad = 0) => {
  const scale = Math.min((width - 2 * pad) / crop.width, (height - 2 * pad) / crop.height);
  const [w, h] = [Math.round(crop.width * scale), Math.round(crop.height * scale)];
  const art = await sharp(mascot).extract(crop).resize(w, h, { kernel: 'lanczos3' }).png().toBuffer();
  return sharp({ create: { width, height, channels: 4, background: fill } })
    .composite([{ input: art, left: Math.round((width - w) / 2), top: Math.round((height - h) / 2) }]);
};
const icon = image => image.png({ palette: true, quality: 92, effort: 10, compressionLevel: 9 });
const logo = image => image.jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' });
const outputs = [
  ['media/icon-192.png', await draw([192, 192], face), icon],
  ['media/apple-touch-icon.png', await draw([180, 180], face, '#1a0f14', 8), icon],
  ['media/logo-512.png', await draw([512, 512], sticker, '#1a0f14', 36), icon],
  // Baidu reads the top-left logo and asks for a non-transparent image of at least 200×133, so the header logos are opaque in each masthead colour.
  ['media/brand-house.jpg', await draw([200, 250], sticker, '#1a0f14'), logo],
  ['media/brand-night.jpg', await draw([200, 250], sticker, '#171622'), logo]
];
for (const [file, image, encode] of outputs) await encode(image).toFile(resolve(site, file));

// favicon.ico holds 32-bit PNG frames directly; browsers and Windows have read PNG-compressed icons since Vista.
const frames = await Promise.all([16, 32, 48].map(async size => [size, await (await draw([size, size], face)).png({ compressionLevel: 9 }).toBuffer()]));
const header = Buffer.alloc(6 + 16 * frames.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach(([size, bytes], i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(size, at);
  header.writeUInt8(size, at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(bytes.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += bytes.length;
});
await writeFile(resolve(site, 'favicon.ico'), Buffer.concat([header, ...frames.map(([, bytes]) => bytes)]));
