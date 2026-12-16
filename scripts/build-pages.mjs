import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const site = new URL('../site/', import.meta.url);
// Public address of the site. Canonical links, hreflang, social cards, structured data, robots.txt and the sitemap all derive from it.
const ORIGIN = 'https://anggogo.com/';
// The About pages are placeholders. Until this is true they carry noindex, stay out of the sitemap and are disallowed for Baiduspider.
const ABOUT_READY = false;
// Optional ownership checks: paste a code from Google Search Console or 百度搜索资源平台 to add its meta tag to the English home page.
const VERIFY = { 'google-site-verification': '', 'baidu-site-verification': '' };
const tagManager = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-MCJ6MBZF');</script>`;
const game = 'play/juan-zhong-ke/';
const scenes = [
  ['street', 'The lights of Tīngcháo Tavern', '听潮酒馆，灯火初上', 'Outside the tiled tavern on River Street.', '河街上，旅人站在听潮酒馆门前。'],
  ['riverbank', '“Another one.”', '「……又来了一个。」', 'The earth god greets a newcomer on the riverbank.', '土地公在河岸迎来一位新旅人。'],
  ['cellar', 'A guest at the counter', '柜台前的酒客', 'An illustrated guest and dialogue choices inside the tavern.', '酒馆里，酒客讲述往事，等待旅人回应。'],
  ['spring', 'Tea at Springwater Town', '春水镇的一盏茶', 'A tea pavilion overlooking an open lake at sunset.', '落日下，湖畔亭边的一盏茶。'],
  ['ferry', 'The ferry in the rain', '雨中的旧渡口', 'The traveler visits the ferry landing from an earlier year.', '旅人来到旧年烟雨中的渡口。'],
  ['snow', 'Wind at the mountain pass', '风口驿站', 'A traveler at the snowy mountain pass.', '旅人沿着雪路来到风口驿站。']
];
const chapters = [
  [0, 'Story', '故事', 'Chairman Growl', '熊主席', 'courtside', 'Return the ball with a folding chair. Two bounces on the other side win the point.', '折叠椅也是球拍。让球在对方场地弹两次，才能拿下这一分。'],
  [11, 'Compete', '竞技', 'Sir Ribbit', '青蛙骑士', 'rally-compete', 'Mix backspin with a sideline monkey. Win two rounds to take the match.', '招牌下旋球搭配场边的猴子，先赢两局就能拿下比赛。'],
  [21, 'Dojo exhibition', '道场表演赛', 'Honkenstein', '铁锅鹅', 'rally-dojo', 'Spend a full Power bar to call the flock. A knockdown alone doesn’t score.', '蓄满能量，召来鹅群助阵。只撞倒对手可不算得分。']
];
const arrow = '<span class="arr" aria-hidden="true">↗</span>';
const filename = (id, zh) => id === 'home' ? (zh ? 'zh.html' : 'index.html') : `${id}${zh ? '-zh' : ''}.html`;
// Links to the English home page use its directory URL, which is also its canonical address.
const href = (id, zh, root = '') => id === 'home' && !zh ? root || './' : root + filename(id, zh);
const address = file => ORIGIN + file.replace(/(^|\/)index\.html$/, '$1');
const time = sec => `00:${String(sec).padStart(2,'0')}`;
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text = value => escape(value).replaceAll('"','&quot;');
const attr = value => text(JSON.stringify(value));
const ld = data => `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>`;
const digest = (...parts) => createHash('sha256').update(parts.join('\n')).digest('hex').slice(0,16);
// Baidu's time-factor markup (ziyuan.baidu.com, spec 2210) takes Beijing time without a zone suffix, and a description of at most 120 characters.
const beijing = iso => new Date(Date.parse(iso) + 8 * 3600e3).toISOString().slice(0,19);
const baidu = (url, title, description, published, updated) => ld({
  '@context': 'https://ziyuan.baidu.com/contexts/cambrian.jsonld', '@id': url, title,
  ...([...description].length <= 120 && { description }), pubDate: beijing(published), upDate: beijing(updated)
});
const social = ({ url, title, description, card, alt, zh }) => [
  `<meta property="og:type" content="website"><meta property="og:site_name" content="${zh ? '昂狗狗工作室' : 'angGoGo Studio'}">`,
  `<meta property="og:title" content="${text(title)}"><meta property="og:description" content="${text(description)}"><meta property="og:url" content="${url}">`,
  `<meta property="og:image" content="${ORIGIN}media/${card}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${text(alt)}">`,
  `<meta property="og:locale" content="${zh ? 'zh_CN' : 'en_US'}"><meta property="og:locale:alternate" content="${zh ? 'en_US' : 'zh_CN'}"><meta name="twitter:card" content="summary_large_image">`
].join('\n');
// Baidu conventions: declare the responsive layout for every device and ask proxies not to transcode the page.
const crawl = '<meta name="applicable-device" content="pc,mobile"><meta http-equiv="Cache-Control" content="no-transform">';
const organization = { '@type': 'Organization', name: 'angGoGo Studio', url: ORIGIN };
// Pet reactions: [EN bubbles, ZH bubbles, EN status, ZH status]. studio.js shuffles them; `zoom` is the combo reward.
const moves = {
  flick: [['Arf!','Itchy ear!'],['汪！','耳朵好痒～'],'The dog flicks an ear.','狗狗抖了抖耳朵。'],
  hop: [['Boing!','Hup!'],['嘿咻！','蹦！'],'The dog hops.','狗狗蹦了一下。'],
  dizzy: [['Whoa…','Round and round…'],['晕乎乎～','转圈圈…'],'The dog gets dizzy.','狗狗转晕了。'],
  wink: [['Heh.','Wink!'],['嘻嘻～','眨眨眼！'],'The dog winks.','狗狗眨了眨眼。'],
  love: [['Mmm…','More pets!'],['好舒服～','再摸摸！'],'The dog melts happily.','狗狗舒服得眯起了眼。'],
  shake: [['Brrr!','Shake it off!'],['甩甩！','抖一抖！'],'The dog shakes its head.','狗狗甩了甩头。'],
  bonk: [['Bonk!','Who threw that?'],['咚！','谁扔的球？'],'A pickleball bonks the dog.','一颗匹克球砸中了狗狗。'],
  zoom: [['Best day ever!','Zoomies!'],['开心到转圈！','今天最开心！'],'The dog spins with joy.','狗狗开心地转了个圈。']
};
async function transcript(lang) {
  const vtt = await readFile(new URL(`media/reel-${lang}.vtt`,site),'utf8');
  return vtt.trim().split(/\r?\n\r?\n/).slice(1).map(block => {
    const [range,...lines] = block.split(/\r?\n/);
    return `<li><time>${range.slice(3,8)}</time><span>${escape(lines.join(' '))}</span></li>`;
  }).join('');
}

// Pages are collected first and rendered once every page's dates are known: the home page reports the newest update on the site.
const pages = [];
for (const zh of [false,true]) {
  const l = (en,cn) => zh ? cn : en;
  const lang = l('en','zh-CN');
  const url = id => href(id,zh);
  const pName = l('Fair &amp; Square Pickleball Tournament','公平对决：匹克球锦标赛');
  const jName = l('Juan Zhong Ke','卷中客');
  const games = l('Our games','工作室游戏');
  const studio = l('angGoGo Studio','昂狗狗工作室');
  // Swap for an action() link to the Store listing once it is live.
  const soon = `<p class="soon">${l('Free Windows demo · Coming soon to Microsoft Store','免费 Windows 试玩版 · 即将登陆 Microsoft Store')}</p>`;
  const play = l('Play free in browser','免费在线玩');
  const action = (href,label,extra='') => `<a class="action" href="${href}" ${extra}>${label} ${arrow}</a>`;
  const dark = id => id === 'home' || id === 'about' || id === '404';
  const studioCard = l('The angGoGo Studio bulldog, head tilted and tongue out','昂狗狗工作室的斗牛犬，歪着头吐着舌头');
  function shell(id,{title,description,keywords = [],card = 'share-studio.jpg',alt = studioCard,schema},content) {
    const file = filename(id,zh);
    // The 404 page is served at any path, so its links start from the site root.
    const root = id === '404' ? '/' : '';
    const go = target => href(target,zh,root);
    const held = id === 'about' && !ABOUT_READY;
    const index = id !== '404' && !held;
    const self = address(file);
    const full = title.includes(studio) ? title : `${title} - ${studio}`;
    const head = ({published,updated,latest}) => [
      `<title>${escape(full)}</title><meta name="description" content="${text(description)}">`,
      index ? `<meta name="keywords" content="${text(keywords.join(','))}">` : '<meta name="robots" content="noindex">',
      `<meta name="theme-color" content="${dark(id) ? '#1a0f14' : '#171622'}">${crawl}`,
      id === 'home' && !zh && Object.entries(VERIFY).filter(([,code]) => code).map(([name,code]) => `<meta name="${name}" content="${text(code)}">`).join(''),
      index && `<link rel="canonical" href="${self}">${[false,true].map(c => `<link rel="alternate" hreflang="${c ? 'zh-Hans' : 'en'}" href="${address(filename(id,c))}">`).join('')}<link rel="alternate" hreflang="x-default" href="${address(filename(id,false))}">`,
      id !== '404' && social({url:self,title,description,card,alt,zh}),
      `<link rel="icon" href="${root}favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="${root}media/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="${root}media/apple-touch-icon.png">`,
      `<link rel="preload" href="${root}fonts/fredoka-latin.woff2" as="font" type="font/woff2" crossorigin>`,
      `<link rel="stylesheet" href="${root}studio.css">${id === 'home' ? '<link rel="stylesheet" href="showtime.css">' : ''}<script defer src="${root}studio.js"></script>`,
      index && schema && ld({'@context':'https://schema.org',...schema(self)}),
      index && baidu(self,title,description,published,id === 'home' ? latest : updated)
    ].filter(Boolean).join('\n');
    pages.push({file,index,held,hash:digest(title,description,content),render:stamp => `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${tagManager}
${head(stamp)}</head><body class="page-${id}" id="top">
<a class="skip" href="#main">${l('Skip to content','跳到正文')}</a>
<header class="mast"><div class="wrap bar"><a class="brand" href="${go('home')}" aria-label="${studio}"><img src="${root}media/brand-${dark(id) ? 'house' : 'night'}.jpg" width="200" height="250" alt=""><span>angGoGo<small>STUDIO</small></span></a>
${id === 'home' ? `<span class="house-sign">${l('Independent game studio','独立游戏工作室')}</span>` : ''}<nav aria-label="${l('Studio navigation','工作室导航')}"><a href="${go('home')}"${id === 'home' ? ' aria-current="page"' : ''}>${l('Games','游戏')}</a><a href="${go('about')}"${id === 'about' ? ' aria-current="page"' : ''}>${l('About','关于我们')}</a></nav>
<div class="language" role="group" aria-label="${l('Language','页面语言')}">${[false,true].map(c=>`<a href="${href(id === '404' ? 'home' : id,c,root)}" lang="${c?'zh-CN':'en'}" hreflang="${c?'zh-Hans':'en'}"${id !== '404' && c===zh?' aria-current="page"':''}>${c?'中文':'EN'}</a>`).join('')}</div>
</div></header><main id="main">${content}</main>
<footer><div class="wrap foot"><span><strong>angGoGo Studio</strong> <span lang="zh-CN">昂狗狗工作室</span></span>
<a href="${id === 'home' ? '#top' : go('home')+'#games'}">${id === 'home' ? l('Back to top ↑','回到顶部 ↑') : l('← Back to our games','← 返回工作室游戏')}</a></div></footer></body></html>`});
  }
  const back = `<button type="button" class="back-dog" data-home>← ${l('Back to the dog','回到狗狗身边')}</button>`;
  const dogAlt = l('The studio bulldog, head tilted and tongue out','歪着头、吐着舌头的工作室斗牛犬');
  // Pupils and lids for the eyeless artwork: studio.css places them, studio.js makes them follow the pointer.
  const eyes = '<span class="eyes" aria-hidden="true"><span class="eye eye-r"><i class="pupil"></i><b class="lid"></b></span><span class="eye eye-l"><i class="pupil"></i><b class="lid"></b></span></span>';
  const petMoves = Object.fromEntries(Object.entries(moves).map(([key,[en,cn,statusEn,statusCn]]) => [key,{say:zh ? cn : en,status:zh ? statusCn : statusEn}]));
  shell('home',{
    title:l('angGoGo Studio - Indie games: pickleball comedy & ink-wash RPG','昂狗狗工作室 - 独立游戏：匹克球喜剧与水墨冒险'),
    description:l('angGoGo Studio makes odd little games: Fair & Square, a pickleball comedy for Windows, and Juan Zhong Ke, a free ink-wash RPG you play in your browser.','昂狗狗工作室的独立游戏：匹克球运动喜剧《公平对决：匹克球锦标赛》，以及打开浏览器就能免费玩的水墨冒险《卷中客》。'),
    keywords:l(['angGoGo Studio','indie games','pickleball game','Juan Zhong Ke','browser game'],['昂狗狗工作室','独立游戏','匹克球游戏','卷中客','网页游戏']),
    schema:() => ({'@graph':[
      {'@type':'WebSite','@id':`${ORIGIN}#website`,url:ORIGIN,name:'angGoGo Studio',alternateName:['昂狗狗工作室','angGoGo'],publisher:{'@id':`${ORIGIN}#organization`}},
      {...organization,'@id':`${ORIGIN}#organization`,alternateName:'昂狗狗工作室',logo:`${ORIGIN}media/logo-512.png`,description:l('Independent game studio behind Fair & Square Pickleball Tournament and Juan Zhong Ke.','独立游戏工作室，作品有《公平对决：匹克球锦标赛》和《卷中客》。')}
    ]})
  },`
<section class="showcase" id="games" aria-label="${l('Studio spotlight and game previews','工作室聚光灯与游戏预览')}">
<div class="arena" aria-hidden="true"><div class="arena-art palace"></div><div class="arena-art court"></div><div class="arena-art ink"></div><div class="rays"></div><canvas class="sky-fx"></canvas></div>
<div class="show-layout"><div class="scene-menu">
<p class="show-label"><i aria-hidden="true"></i>${l('On the bill','今日上演')}</p><h1>${l('Good dog.','乖狗狗，')}<em>${l('Odd games.','怪游戏。')}</em></h1>
<nav class="cues" aria-label="${l('Stage navigation','舞台导航')}">
${[['studio','home','00',l('Studio dog','狗狗登场')],['pickleball','pickleball','01',l('Courtside','球场边')],['juan','juan-zhong-ke','02',l('Inside the scroll','画卷中')]].map(([key,id,n,text])=>`<a href="${url(id)}" data-preview="${key}"><small>${n}</small>${text}<i aria-hidden="true">→</i></a>`).join('')}</nav></div>
<div class="stage-window">
<section id="studio" class="scene dog-scene on-air" aria-labelledby="studio-head"><div class="stage-inner">
<h2 class="sr-only" id="studio-head" tabindex="-1">${l('The studio dog','工作室的狗狗')}</h2>
<div class="dog-set"><div class="pool" aria-hidden="true"></div><div class="floor-mark" aria-hidden="true"></div>
<button type="button" class="studio-dog" disabled aria-label="${l('Pet the studio dog','摸摸工作室的狗狗')}" data-moves="${attr(petMoves)}">
<span class="dog-body"><img src="media/bulldog-eyeless.webp" width="639" height="800" fetchpriority="high" alt="${dogAlt}"><span class="ear-flick" aria-hidden="true"></span>
${eyes}</span>
<span class="fx" aria-hidden="true"><i class="star"></i><i class="star"></i><i class="star"></i><i class="heart"></i><i class="heart"></i><i class="heart"></i><i class="sparkle"></i><i class="ball"></i></span>
<span class="dog-reply" aria-hidden="true">${l('Arf!','汪！')}</span></button>
<span class="pet-note" aria-hidden="true">${l('Pet me!','摸摸我！')}</span><span class="pet-combo" aria-hidden="true">${l('Combo','连击')} <b>×2</b></span><span id="pet-status" class="sr-only" role="status"></span></div></div></section>
<section id="pickleball" class="scene court-scene" inert aria-labelledby="court-head"><div class="stage-inner">
<div class="scene-copy"><p class="show-label"><i aria-hidden="true"></i>${l('Sports comedy · Demo coming soon','运动喜剧 · 试玩版即将推出')} <b aria-hidden="true">/ 01</b></p>
<h2 id="court-head" tabindex="-1">${l('Fair &amp; Square','公平对决')}<small>${l('Pickleball Tournament','匹克球锦标赛')}</small></h2>
<p class="pitch">${l('Swing a folding chair. Call in the monkeys. Two bounces win the point.','抡起折叠椅，叫来猴子搅局。让球在对方场地弹两次，就得分。')}</p>
<div class="scene-actions"><a class="show-cta" href="${url('pickleball')}">${l('Game details &amp; reel','游戏详情与实机演示')} ${arrow}</a>${back}</div></div>
<figure class="screen"><video muted playsinline controls preload="none" poster="media/courtside.webp" src="media/courtside.mp4" aria-label="${l('Fair & Square gameplay preview','公平对决实机演示')}"><track kind="captions" srclang="en" label="English" src="media/reel-en.vtt"><track kind="captions" srclang="zh-CN" label="中文" src="media/reel-zh.vtt"></video><figcaption><span>${l('Gameplay reel','实机演示')}</span><b>00:30</b></figcaption><p class="preview-error" hidden role="status">${l('The reel couldn’t load.','演示视频未能载入。')} <a href="media/courtside.mp4">${l('Open the video file','打开视频文件')}</a></p></figure></div></section>
<section id="juan" class="scene ink-scene" inert aria-labelledby="ink-head"><div class="stage-inner">
<div class="scene-copy"><p class="show-label"><i aria-hidden="true"></i>${l('Browser RPG · In Chinese','中文网页游戏 · 水墨轻冒险')} <b aria-hidden="true">/ 02</b></p>
<h2 id="ink-head" tabindex="-1"><span lang="zh-CN">卷中客</span>${zh ? '' : '<small>Juan Zhong Ke</small>'}</h2>
<p class="pitch">${l('Reopen a tavern in a painting. Trace six lost travelers. Your journey saves in this browser.','在画里重开听潮酒馆，追寻六位前客。旅程自动保存在本机浏览器。')}</p>
<div class="scene-actions"><a class="show-cta" href="${url('juan-zhong-ke')}">${l('About &amp; screenshots','介绍与实景')} ${arrow}</a><a class="play-direct" href="${game}">${l('Play free','免费开玩')} →</a>${back}</div></div>
<figure class="screen"><img src="media/scenes/street-960.webp" srcset="media/scenes/street-960.webp 960w, media/scenes/street.webp 2560w" sizes="(max-width:680px) 90vw, 48vw" width="2560" height="1440" alt="${l(scenes[0][3],scenes[0][4])}"><figcaption><span>${l('In-game scene','实机画面')}</span><b>${l('River Street','河街')}</b></figcaption></figure></div></section>
</div>
<div class="pick-rail"><div class="pick-inner"><div class="pick-label"><h2 class="show-label">${l('Game previews','游戏预览')} <b>/ 02</b></h2></div>
<div class="pick-list" role="group" aria-label="${l('Choose a game preview','选择要预览的游戏')}">
${[['pickleball','pickleball','court-thumb',pName,l('01 / Gameplay','01 / 实机演示')],['juan','juan-zhong-ke','river-thumb',jName,l('02 / Inside the scroll','02 / 走进画卷')]].map(([key,id,img,name,label])=>`<a class="pick" data-preview="${key}" href="${url(id)}"><img src="media/${img}.webp" width="432" height="243" alt=""><span><small>${label}</small><strong>${name}</strong></span><i aria-hidden="true">↗</i></a>`).join('')}
</div></div></div></div></section>`);

  const note = l('Full-game recording · Story, Compete & Dojo exhibition','完整版实机录制 · 故事、竞技与道场表演赛');
  const sportDescription = l('Watch the gameplay reel for Fair & Square Pickleball Tournament, angGoGo Studio’s sports comedy with folding chairs and sideline monkeys. Windows demo coming soon.','昂狗狗工作室的运动喜剧《公平对决：匹克球锦标赛》：折叠椅当球拍，猴子来捣乱。观看实机演示，免费 Windows 试玩版即将登陆 Microsoft Store。');
  shell('pickleball',{
    title:l('Fair & Square Pickleball Tournament - Comedy PC game','公平对决：匹克球锦标赛 - 运动喜剧游戏'),
    description:sportDescription,
    keywords:l(['Fair & Square Pickleball Tournament','pickleball game','sports comedy game','Windows PC game'],['公平对决','匹克球锦标赛','匹克球游戏','运动喜剧游戏','PC游戏']),
    card:'share-pickleball.jpg',
    alt:l('Fair & Square key art: Chairman Growl swings a folding chair at Sir Ribbit','《公平对决》主视觉：熊主席抡起折叠椅，对面是青蛙骑士'),
    schema:self => ({'@graph':[
      {'@type':'VideoGame',name:'Fair & Square Pickleball Tournament',alternateName:'公平对决：匹克球锦标赛',url:self,description:sportDescription,image:`${ORIGIN}media/share-pickleball.jpg`,genre:['Sports','Comedy'],gamePlatform:'PC',operatingSystem:'Windows',applicationCategory:'GameApplication',inLanguage:'en',author:organization,trailer:{'@id':`${self}#reel`}},
      {'@type':'VideoObject','@id':`${self}#reel`,name:l('Fair & Square Pickleball Tournament gameplay reel','《公平对决：匹克球锦标赛》实机演示'),description:l('Thirty seconds of real rallies from Story, Compete and the Dojo exhibition, starring Chairman Growl, Sir Ribbit and Honkenstein.','30 秒实机回合，涵盖故事、竞技与道场表演赛，熊主席、青蛙骑士和铁锅鹅轮番登场。'),thumbnailUrl:`${ORIGIN}media/courtside.webp`,uploadDate:'2026-12-14T12:06:13-08:00',duration:'PT30S',contentUrl:`${ORIGIN}media/courtside.mp4`}
    ]})
  },`
<section class="sport-head"><div class="wrap sport-grid"><div><a class="crumb" href="${url('home')}#games">← ${games}</a>
<p class="eyebrow">01 / ${l('Sports comedy','喜剧运动')}</p><h1><img class="title-mark" src="media/fair-square-logo.webp" width="1100" height="624" alt="Fair &amp; Square Pickleball Tournament"${zh ? ' lang="en"' : ''}><small lang="zh-CN">公平对决：匹克球锦标赛</small></h1>
<p class="lede">${l('Pickleball, played with folding chairs, backspin, and the odd sideline monkey. Take Chairman Growl or Sir Ribbit onto the court; two bounces on the other side win the point.','折叠椅、下旋球，外加场边捣乱的猴子——这也是匹克球。带上熊主席或青蛙骑士上场，让球在对方场地弹两次，就能得分。')}</p>
${soon}<small class="play-note">${l('Windows x64 · English','Windows x64 · 英文游戏')}</small></div>
<div class="rivals" aria-hidden="true"><img class="rival-growl" src="media/growl.webp" width="695" height="394" alt=""><img class="rival-ribbit" src="media/ribbit.webp" width="426" height="460" alt=""></div></div></section>
<section class="wrap theater" aria-labelledby="reel-title"><div class="section-title"><h2 id="reel-title">${l('Courtside','场边放映室')}</h2><span class="eyebrow">00:30 / 720p</span></div>
<figure class="player"><video controls playsinline preload="metadata" poster="media/courtside.webp" aria-label="${l('Gameplay reel','实机演示')}" src="media/courtside.mp4">
<track kind="captions" srclang="en" label="English" src="media/reel-en.vtt"><track kind="captions" srclang="zh-CN" label="中文" src="media/reel-zh.vtt">
<a href="media/courtside.mp4">${l('Open the video','打开视频')}</a></video>
<figcaption class="commentary"><span class="eyebrow">${l('Commentary','场边解说')}</span><span id="comment" data-idle="${note}">${note}</span><button class="expand" hidden type="button" aria-pressed="false" data-open="${l('Fullscreen','全屏')}" data-close="${l('Exit fullscreen','退出全屏')}">${l('Fullscreen','全屏')}</button></figcaption></figure>
<div class="chapter-grid">${chapters.map(([sec,mode,cnMode,hero,cnHero,img,text,cnText])=>`<article><a class="chapter" href="media/courtside.mp4#t=${sec}" data-seconds="${sec}" aria-label="${l('Play','播放')}: ${l(mode,cnMode)}"><img src="media/${img}.webp" width="1280" height="720" loading="lazy" alt=""><span>▶ ${time(sec)}</span></a>
<p class="eyebrow">${l(mode,cnMode)}</p><h3>${l(hero,cnHero)}</h3><p>${l(text,cnText)}</p></article>`).join('')}</div>
<details class="transcript"><summary>${l('Read the full reel transcript','阅读完整解说词')}</summary><ol>${await transcript(l('en','zh'))}</ol></details>
<div class="demo-info"><div><p class="eyebrow">${l('Windows demo','Windows 试玩版')}</p><h2>${l('Your serve is coming.','很快轮到你发球。')}</h2></div><div><p>${l('Play as Chairman Growl or Sir Ribbit: learn the shots in the Practice Dojo, meet your first Story rival, or face a friend in local 2P Versus on one keyboard. Compete Mode, Honkenstein and the rest of the roster are in the full game.','选熊主席或青蛙骑士：在练习道场学招，在故事模式挑战第一位对手，或和朋友共用一个键盘打本地双人对战。竞技模式、铁锅鹅和其他角色收录在完整版中。')}</p>
<p>${l('We’ll link the Microsoft Store listing here as soon as it’s live.','上架后，我们会第一时间在这里放上 Microsoft Store 链接。')}</p>${soon}</div></div>
<p class="credit">${l('Reel music: “Game Emulation” by iamoneabe (CC0).','演示配乐：《Game Emulation》，iamoneabe 作曲（CC0）。')}</p></section>`);

  const scrollDescription = l('Juan Zhong Ke is a free ink-wash RPG from angGoGo Studio. Play in your browser with no account; your progress saves on your device. Game in Chinese.','《卷中客》是昂狗狗工作室的免费水墨冒险网页游戏：在画中重开听潮酒馆，寻找六位前客。免注册，进度保存在本机。');
  shell('juan-zhong-ke',{
    title:l('Juan Zhong Ke 卷中客 - Free ink-wash browser RPG','卷中客 - 免费水墨冒险网页游戏'),
    description:scrollDescription,
    keywords:l(['Juan Zhong Ke','卷中客','ink-wash RPG','free browser game','Chinese RPG'],['卷中客','水墨冒险','国风游戏','免费网页游戏']),
    card:'share-juan.jpg',
    alt:l('Juan Zhong Ke: a young traveler before an ink-wash mountain landscape','《卷中客》：年轻旅人站在水墨山水前'),
    schema:self => ({'@type':'VideoGame',name:'卷中客',alternateName:'Juan Zhong Ke',url:self,description:scrollDescription,image:`${ORIGIN}media/share-juan.jpg`,genre:['Role-playing','Adventure'],gamePlatform:'Web browser',applicationCategory:'GameApplication',inLanguage:'zh-Hans',isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'USD',url:address(game)},screenshot:scenes.map(([id]) => `${ORIGIN}media/scenes/${id}.webp`),author:organization})
  },`
<section class="scroll-head"><div class="wrap scroll-grid"><div><a class="crumb" href="${url('home')}#games">← ${games}</a>
<p class="eyebrow">02 / ${l('Ink-wash adventure','水墨轻冒险')}</p><h1><span lang="zh-CN">卷中客</span><small lang="en">Juan Zhong Ke</small></h1>
<p class="lede">${l('“Another one.” Wake on the banks of a painted river, reopen a tavern, and follow the trail of six travelers who came before you.','「……又来了一个。」在水墨河岸醒来，重开听潮酒馆，沿着前客留下的线索，寻找六位旅人的去向。')}</p>
${action(game,play)}<small class="play-note">${l('No account · Local saves · Game in Chinese','免注册 · 本机存档 · 中文游戏')}</small></div><img class="traveler" src="${game}art/traveler-f-cut.webp" alt="" width="760" height="1140"></div></section>
<section class="wrap journal" aria-labelledby="gallery-title"><div class="section-title"><h2 id="gallery-title">${l('Inside the scroll','画卷实景')}</h2><span class="eyebrow">${l('06 in-game captures','六幅实机画面')}</span></div>
<p class="gallery-help">${l('Open any scene for the full-resolution view.','点开任意画面，即可查看高清原图。')}</p>
<div class="plates">${scenes.map(([id,en,cn,alt,cnAlt],i)=>`<figure class="plate"><a href="media/scenes/${id}.webp" class="scene-link" aria-label="${l('Enlarge','放大')} · ${l(en,cn)}">
<img src="media/scenes/${id}-960.webp" srcset="media/scenes/${id}-960.webp 960w, media/scenes/${id}.webp 2560w" sizes="${i===0||i===scenes.length-1?'(min-width: 1440px) 1376px, 95vw':'(max-width: 760px) 95vw, (min-width: 1440px) 666px, 46vw'}" width="2560" height="1440" loading="lazy" alt="${l(alt,cnAlt)}"><span aria-hidden="true">⤢</span></a><figcaption><span>0${i+1}</span> ${l(en,cn)}</figcaption></figure>`).join('')}</div>
<div class="demo-info"><div><p class="eyebrow">${l('Traveler’s notes','旅人手记')}</p><h2>${l('Your first steps.','从这里入卷。')}</h2></div><div><p>${l('Choose 新的旅程 (New journey), pick a traveler, then 落笔，入卷 (Enter the painting). Walk with A/D or the arrow keys, interact with E, and open the journal with J.','点「新的旅程」，选好旅人，再点「落笔，入卷」。用 A / D 或方向键行走，E 互动，J 查看任务簿。')}</p>
<p>${l('Progress autosaves in this browser on this device. Choose 继续旅程 (Continue) next time. Clearing site data or closing a private session can erase the save; it does not sync across browsers.','进度自动保存在本设备的当前浏览器。下次选择「继续旅程」即可接着玩。清除网站数据或关闭无痕窗口可能会丢失存档；不同浏览器间不会同步。')}</p>${action(game,play)}</div></div></section>
<dialog class="viewer" aria-labelledby="viewer-label"><header><strong id="viewer-label"></strong><button class="close" type="button">${l('Close','关闭')} ×</button></header><img class="enlarged" alt=""><div class="viewer-nav"><button type="button" data-step="-1">← ${l('Previous','上一幅')}</button><a class="original-file">${l('Open original','打开原图')} ↗</a><button type="button" data-step="1">${l('Next','下一幅')} →</button></div></dialog>`);
  shell('about',{
    title:l('About angGoGo Studio','关于我们'),
    description:l('About angGoGo Studio. This page is still being written.','关于昂狗狗工作室。这一页正在撰写中。'),
    keywords:l(['angGoGo Studio','昂狗狗工作室','indie game studio'],['昂狗狗工作室','独立游戏工作室','angGoGo Studio'])
  },`
<section class="about-head"><div class="wrap about-grid"><div><a class="crumb" href="${url('home')}">← ${games}</a>
<p class="eyebrow">${l('About the studio','关于工作室')}</p><h1>${l('angGoGo Studio','昂狗狗工作室')}<small lang="${zh ? 'en' : 'zh-CN'}">${l('昂狗狗工作室','angGoGo Studio')}</small></h1>
<p class="lede">${l('This page is still being written. Check back soon.','这一页还在撰写中，敬请期待。')}</p><p class="soon-tag">${l('Coming soon','即将上线')}</p>
<p class="about-next">${l('Meanwhile, the games are open:','先去玩玩看：')} <a href="${url('pickleball')}">${pName}</a> <span aria-hidden="true">·</span> <a href="${url('juan-zhong-ke')}">${jName}</a></p></div>
<div class="about-dog"><img src="media/bulldog-eyeless.webp" width="639" height="800" alt="${dogAlt}">${eyes}</div></div></section>`);
  if (!zh) shell('404',{title:'Page not found · 页面不存在',description:'This page doesn’t exist. 页面不存在。'},`
<section class="about-head"><div class="wrap about-grid"><div><p class="eyebrow">404 · <span lang="zh-CN">页面不存在</span></p>
<h1>Page not found<small lang="zh-CN">这一页走丢了</small></h1>
<p class="lede">The dog sniffed everywhere, but this page isn’t here. <span lang="zh-CN">狗狗到处闻了闻，还是没找到这一页。</span></p>
<p class="about-next">Try: <a href="${href('home',false,'/')}">Studio home</a> <span aria-hidden="true">·</span> <a href="${href('pickleball',false,'/')}">Fair &amp; Square</a> <span aria-hidden="true">·</span> <a href="${href('juan-zhong-ke',false,'/')}">Juan Zhong Ke</a></p>
<p class="about-next" lang="zh-CN">去看看：<a href="${href('home',true,'/')}">中文首页</a> <span aria-hidden="true">·</span> <a href="${href('pickleball',true,'/')}">公平对决</a> <span aria-hidden="true">·</span> <a href="${href('juan-zhong-ke',true,'/')}">卷中客</a></p></div>
<div class="about-dog"><img src="/media/bulldog-eyeless.webp" width="639" height="800" alt="${dogAlt}">${eyes}</div></div></section>`);
}

// The game build owns its page. Only the marked block is rewritten and the game's own <title> dropped, so this re-applies after every game build.
const playFile = `${game}index.html`;
const gamePage = (await readFile(new URL(playFile,site),'utf8')).replace(/\s*<!-- studio-seo -->[\s\S]*?<!-- \/studio-seo -->/,'').replace(/\s*<title>[\s\S]*?<\/title>/,'');
const viewport = /<meta name="viewport"[^>]*>/;
if (!viewport.test(gamePage)) throw new Error(`${playFile} has no viewport meta to anchor the SEO block`);
const playMeta = {title:'卷中客 · 画中行路 - 免费在线玩',description:'《卷中客》网页版：在浏览器里直接开始的水墨冒险游戏，免注册，进度自动保存在本机。昂狗狗工作室出品。',keywords:['卷中客','卷中客在线玩','水墨冒险','免费网页游戏']};
pages.push({file:playFile,index:true,held:false,hash:digest(playMeta.title,playMeta.description,gamePage),render:({published,updated}) => gamePage.replace(viewport,tag => `${tag}
  <!-- studio-seo -->
${tagManager}
${[`<title>${escape(playMeta.title)} - 昂狗狗工作室</title><meta name="description" content="${text(playMeta.description)}"><meta name="keywords" content="${text(playMeta.keywords.join(','))}">`,
  `<link rel="canonical" href="${address(playFile)}">${crawl}`,
  social({url:address(playFile),title:playMeta.title,description:playMeta.description,card:'share-juan.jpg',alt:'《卷中客》：年轻旅人站在水墨山水前',zh:true}),
  baidu(address(playFile),playMeta.title,playMeta.description,published,updated)].join('\n')}
  <!-- /studio-seo -->`)});

// page-dates.json keeps each page's first publication and its last content change (title, description or body), in UTC.
const datesFile = new URL('page-dates.json',import.meta.url);
const dates = JSON.parse(await readFile(datesFile,'utf8').catch(() => '{}'));
const now = new Date().toISOString().replace(/\.\d+Z$/,'Z');
for (const {file,hash} of pages) {
  const entry = dates[file] ??= {hash:'',published:now,updated:now};
  if (entry.hash !== hash) Object.assign(entry,{hash,updated:now});
}
const indexed = pages.filter(page => page.index);
const latest = indexed.map(({file}) => dates[file].updated).sort().at(-1);
for (const {file,render} of pages) await writeFile(new URL(file,site),render({...dates[file],latest}));
await writeFile(datesFile,`${JSON.stringify(dates,null,2)}\n`);

await writeFile(new URL('sitemap.xml',site),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexed.map(({file}) => `<url><loc>${address(file)}</loc><lastmod>${dates[file].updated.replace(/Z$/,'+00:00')}</lastmod></url>`).join('\n')}
</urlset>
`);
// Baiduspider ignores meta noindex, so held pages are also disallowed for Baidu's crawlers. Other crawlers must still fetch them to see the noindex.
const disallow = pages.filter(page => page.held).map(({file}) => `Disallow: /${file}`);
await writeFile(new URL('robots.txt',site),[
  ...(disallow.length ? ['Baiduspider','Baiduspider-render'].map(agent => `User-agent: ${agent}\n${disallow.join('\n')}\n`) : []),
  'User-agent: *\nAllow: /\n',
  `Sitemap: ${ORIGIN}sitemap.xml\n`
].join('\n'));
