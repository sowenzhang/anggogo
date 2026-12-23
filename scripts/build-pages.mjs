import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const site = new URL('../site/', import.meta.url);
// Public address of the site. Canonical links, hreflang, social cards, structured data, robots.txt and the sitemap all derive from it.
const ORIGIN = 'https://anggogo.com/';
// Set false to keep the About pages out of search while revising their content.
const ABOUT_READY = true;
// Optional ownership checks: paste a code from Google Search Console or 百度搜索资源平台 to add its meta tag to the English home page.
const VERIFY = { 'google-site-verification': '', 'baidu-site-verification': '' };
const tagManager = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-MCJ6MBZF');</script>`;
const game = 'juanzhongke/';
const demoStore = 'https://apps.microsoft.com/detail/9PP3DX55C31F';
const fullStore = 'https://apps.microsoft.com/detail/9P90QQRDPPMG';
const ariStore = 'https://apps.microsoft.com/detail/9NGSS3X1HR6M';
const ariName = 'Ari & Sam vs. the AI Apocalypse';
const ariNameZh = 'Ari & Sam 决战 AI 末日';
const fullPrice = '9.99';
const ariPrice = '6.99';
const youtube = 'https://www.youtube.com/@HelloMinibreaks';
// Official studio profiles, published as the Organization's sameAs. Add the Microsoft Store publisher page here once it has a public URL.
const profiles = [youtube];
const scenes = [
  ['street', 'Tidewatch Tavern is open', '听潮酒馆开张了', 'The traveler stands outside the open gates of Tidewatch Tavern.', '听潮酒馆大门敞开，旅人站在门前。'],
  ['riverbank', '“Another one.”', '「……又来了一个。」', 'The Earth God greets a newcomer on the riverbank.', '土地公在河岸迎来一位新旅人。'],
  ['cellar', 'A guest at the counter', '柜台前的酒客', 'A guest tells a story at the tavern counter. The traveler can choose a reply.', '酒馆里，酒客讲述往事，等待旅人回应。'],
  ['spring', 'Tea in Springwater Town', '春水镇的一盏茶', 'A tea pavilion overlooking the lake at sunset.', '夕阳下的湖畔茶亭。'],
  ['ferry', 'Rain at the old ferry landing', '雨中的旧渡口', 'The traveler meets an old boatman on the riverbank in the rain.', '细雨中，旅人在渡口遇见一位老船家。'],
  ['snow', 'Wind Pass Station', '风口驿站', 'The traveler and a companion meet a courier at a snowy mountain pass.', '雪山下，旅人和同伴在驿站遇见送信人。']
];
const reel = {src:'media/courtside.mp4',poster:'media/courtside.webp',seconds:36};
const chapters = [
  [6, 'Story', '故事模式', 'Cluck Fortissimo', '帕瓦罗鸡', 'rally-story', 'Sir Ribbit’s got his eye on the ball. He might want to look down.', '对面那只青蛙光顾着盯球，没瞧见脚下的冰壶。'],
  [17, 'Compete', '争霸赛', 'Puck Penguin', '企鹅帕克', 'rally-compete', 'Puck ducks a dodgeball, then dives for the return with a cafeteria tray.', '低头躲过红球，往前一扑，抄起食堂的餐盘就是一记扣杀！'],
  [25, '2P Versus', '双人对战', 'Cluck vs. Puck', '公鸡对企鹅', 'rally-versus', 'You and a friend share a keyboard. Cluck gets a whole choir.', '两人共用一把键盘。说好单挑，怎么还带了个合唱团？']
];
const arrow = '<span class="arr" aria-hidden="true">↗</span>';
const guide = 'juanzhongke-guide';
const offline = 'juanzhongke-offline';
const aoyi = 'juanzhongke-aoyi';
const isJuanArticle = id => id === guide || id === offline || id === aoyi;
// The guides were first published in Chinese at /<id>/; their English editions live one level down at /<id>/en/.
const filename = (id, zh) => isJuanArticle(id) ? `${id}/${zh ? '' : 'en/'}index.html` : id === 'home' ? (zh ? 'zh.html' : 'index.html') : `${id}${zh ? '-zh' : ''}.html`;
// Links to the English home page and to the guides use directory URLs, which are also their canonical addresses.
const href = (id, zh, root = '') => isJuanArticle(id) ? `/${id}/${zh ? '' : 'en/'}` : id === 'home' && !zh ? root || './' : root + filename(id, zh);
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
// Every page repeats the same identity and @id, so a crawler reading one page still resolves the studio and its official profiles.
const organization = { '@type': 'Organization', '@id': `${ORIGIN}#organization`, name: 'angGoGo Studio', alternateName: '昂狗狗工作室', url: ORIGIN, logo: `${ORIGIN}media/logo-512.png`, sameAs: profiles };
const soloPlay = 'https://schema.org/SinglePlayer';
const video = ({ id, name, description, poster, uploaded, seconds, file }) => ({
  '@type': 'VideoObject', '@id': id, name, description, thumbnailUrl: ORIGIN + poster, uploadDate: uploaded, duration: `PT${seconds}S`, contentUrl: ORIGIN + file
});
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
  const jName = l('Guest of the Scroll · 卷中客','卷中客');
  const ariTitle = l(ariName,ariNameZh);
  const gamePages = [
    {id:'pickleball',key:'pickleball',img:'court-thumb',name:pName,short:l('Fair &amp; Square','公平对决'),label:l('01 / Gameplay','01 / 实机演示')},
    {id:'juan-zhong-ke',key:'juan',img:'river-thumb',name:jName,short:l('Guest of the Scroll','卷中客'),label:l('02 / Inside the scroll','02 / 走进画卷')},
    {id:'ari-sam',key:'ari-sam',img:'ari-sam/thumb',name:escape(ariTitle),short:'Ari &amp; Sam',label:l('03 / Arcade','03 / 街机冒险')}
  ];
  const tagline = l('Save the world. It’s not even your job.','拯救世界？这可不在岗位职责里。');
  const reelTitle = l('Fair & Square Pickleball Tournament gameplay trailer','《公平对决：匹克球锦标赛》实机预告片');
  const openReel = `<a href="${reel.src}">${l('Open the video file','打开视频文件')}</a>`;
  const reelPlayer = preview => `<video ${preview ? 'muted ' : ''}controls playsinline preload="${preview ? 'none' : 'metadata'}" poster="${reel.poster}" src="${reel.src}" aria-label="${text(reelTitle)}">
<track kind="captions" srclang="en" label="English" src="media/reel-en.vtt"><track kind="captions" srclang="zh-CN" label="中文" src="media/reel-zh.vtt">
${openReel}</video>`;
  const ariTrailer = 'media/ari-sam/trailer.mp4';
  const openAriTrailer = `<a href="${ariTrailer}">${l('Open the video file','打开视频文件')}</a>`;
  const ariPlayer = preview => `<video ${preview ? 'muted ' : ''}controls playsinline preload="none" poster="media/ari-sam/poster.webp" src="${ariTrailer}" aria-labelledby="trailer-title">
<track kind="captions" srclang="en" label="English" src="media/ari-sam/en.vtt"><track kind="captions" srclang="zh-CN" label="中文" src="media/ari-sam/zh.vtt">
${openAriTrailer}</video>`;
  const ariTrailerError = `${l('The trailer didn’t load.','预告片加载失败。')} ${openAriTrailer}`;
  const games = l('Our games','所有游戏');
  const studio = l('angGoGo Studio','昂狗狗工作室');
  const studioSummary = l(`angGoGo Studio (昂狗狗工作室) is an independent game studio creating games for Windows and the web. Its games include Fair & Square Pickleball Tournament, Guest of the Scroll (卷中客), and ${ariName}.`,`昂狗狗工作室（angGoGo Studio）是一家独立游戏工作室，为 Windows 和网页制作游戏。作品有《公平对决：匹克球锦标赛》《卷中客》和《${ariNameZh}》。`);
  // Each game page opens with the same two things: a plain-language answer to "what is this?" and a facts table that people and AI assistants can lift as is.
  const facts = (name, intro, rows) => `
<section class="wrap game-facts" aria-labelledby="facts-title"><div><p class="eyebrow">${l('At a glance','速览')}</p>
<h2 id="facts-title">${l(`What is ${name}?`,`《${name}》是什么游戏？`)}</h2>
<p class="game-intro">${escape(intro)}</p></div>
<table class="facts"><caption>${l('Game information','游戏信息')}</caption><tbody>
${[[l('Developer','开发者'),`<a href="${url('about')}">${studio}</a>`],...rows].map(([label,value]) => `<tr><th scope="row">${label}</th><td>${value}</td></tr>`).join('\n')}
</tbody></table></section>`;
  const bilingual = l('English &amp; Chinese','中英双语');
  const play = l('Play free in your browser','免费在线玩');
  const action = (href,label,extra='') => `<a class="action" href="${href}" ${extra}>${label} ${arrow}</a>`;
  const demo = action(demoStore,l('Get the free demo','下载免费试玩版'));
  const purchase = action(fullStore,l(`Buy the full game · US$${fullPrice}`,`购买完整版 · US$${fullPrice}`));
  const dark = id => id === 'home' || id === 'about' || id === '404';
  const studioCard = l('The angGoGo Studio bulldog, head tilted and tongue out','昂狗狗工作室的斗牛犬，歪着头吐着舌头');
  function shell(id,{title,description,searchTitle,searchDescription = description,keywords = [],card = 'share-studio.jpg',alt = studioCard,schema},content) {
    const file = filename(id,zh);
    const article = isJuanArticle(id);
    const root = id === '404' || article ? '/' : '';
    const go = target => href(target,zh,root);
    const isGame = gamePages.some(page => page.id === id);
    const gameNav = isGame ? `<nav class="game-switch" aria-label="${games}">${gamePages.map(page => page.id === id
      ? `<span aria-current="page">${page.short}</span>`
      : `<a href="${go(page.id)}">${page.short}</a>`).join('')}</nav>` : '';
    if (isGame) content += `
<nav class="wrap more-games" aria-labelledby="more-games-title">
<h2 id="more-games-title">${l('More games','其他游戏')}</h2>
${gamePages.filter(page => page.id !== id).map(({id,img,name})=>`<a href="${go(id)}"><img src="${root}media/${img}.webp" width="432" height="243" loading="lazy" alt=""><span>${name}</span><span aria-hidden="true">→</span></a>`).join('')}
</nav>`;
    const held = id === 'about' && !ABOUT_READY;
    const index = id !== '404' && !held;
    const self = address(file);
    const full = searchTitle ?? (title.includes(studio) ? title : `${title} - ${studio}`);
    const head = ({published,updated,latest}) => [
      `<title>${escape(full)}</title><meta name="description" content="${text(searchDescription)}">`,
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
${head(stamp)}</head><body class="${article ? 'page-juan-zhong-ke page-juan-article' : `page-${id}`}" id="top">
<a class="skip" href="#main">${l('Skip to content','跳到正文')}</a>
<header class="mast"><div class="wrap bar"><a class="brand" href="${go('home')}" aria-label="${studio}"><img src="${root}media/brand-${dark(id) ? 'house' : 'night'}.jpg" width="200" height="250" alt=""><span>angGoGo<small>STUDIO</small></span></a>${gameNav}
${id === 'home' ? `<span class="house-sign">${l('Independent game studio','独立游戏工作室')}</span>` : ''}<nav aria-label="${l('Studio navigation','工作室导航')}"><a href="${go('home')}"${id === 'home' ? ' aria-current="page"' : ''}>${l('Games','游戏')}</a><a href="${go('about')}"${id === 'about' ? ' aria-current="page"' : ''}>${l('About','关于我们')}</a></nav>
<div class="language" role="group" aria-label="${l('Language','页面语言')}">${[false,true].map(c=>`<a href="${href(id === '404' ? 'home' : id,c,root)}" lang="${c?'zh-CN':'en'}" hreflang="${c?'zh-Hans':'en'}"${id !== '404' && c===zh?' aria-current="page"':''}>${c?'中文':'EN'}</a>`).join('')}</div>
</div></header><main id="main">${content}</main>
<footer><div class="wrap foot"><span><strong>angGoGo Studio</strong> <span lang="zh-CN">昂狗狗工作室</span></span>
<nav class="footer-links" aria-label="${l('Footer links','页脚链接')}"><a href="${youtube}" rel="noreferrer">YouTube</a><a href="https://minibreaks.io/" rel="noreferrer">minibreaks.io</a><a href="https://nearbygame.com/" rel="noreferrer">nearbygame.com</a>
<a href="${id === 'home' ? '#top' : go('home')+'#games'}">${id === 'home' ? l('Back to top ↑','回到顶部 ↑') : l('← Back to our games','← 看看其他游戏')}</a></nav></div></footer></body></html>`});
  }
  const back = `<button type="button" class="back-dog" data-home>← ${l('Back to the dog','回到狗狗身边')}</button>`;
  const dogAlt = l('The studio bulldog, head tilted and tongue out','歪着头、吐着舌头的工作室斗牛犬');
  // Pupils and lids for the eyeless artwork: studio.css places them, studio.js makes them follow the pointer.
  const eyes = '<span class="eyes" aria-hidden="true"><span class="eye eye-r"><i class="pupil"></i><b class="lid"></b></span><span class="eye eye-l"><i class="pupil"></i><b class="lid"></b></span></span>';
  const petMoves = Object.fromEntries(Object.entries(moves).map(([key,[en,cn,statusEn,statusCn]]) => [key,{say:zh ? cn : en,status:zh ? statusCn : statusEn}]));
  shell('home',{
    title:l('angGoGo Studio - Indie games for Windows and the web','昂狗狗工作室 - Windows 游戏和网页游戏'),
    description:l('Save the world on company time with Ari & Sam, play pickleball with a folding chair in Fair & Square, or run a tavern in Guest of the Scroll.','跟 Ari 和 Sam 一起上班，顺便拯救世界。也可以去《公平对决》里抡起折叠椅打匹克球，或是在《卷中客》里开家酒馆。'),
    keywords:l(['angGoGo Studio','indie games',ariTitle,'Fair & Square Pickleball Tournament','Guest of the Scroll','browser game'],['昂狗狗工作室','独立游戏',ariTitle,'公平对决：匹克球锦标赛','卷中客','网页游戏']),
    schema:() => ({'@graph':[
      {'@type':'WebSite','@id':`${ORIGIN}#website`,url:ORIGIN,name:'angGoGo Studio',alternateName:['昂狗狗工作室','angGoGo'],publisher:{'@id':`${ORIGIN}#organization`}},
      {...organization,description:studioSummary}
    ]})
  },`
<section class="showcase" id="games" aria-label="${l('Studio dog and game previews','工作室的狗狗和游戏预览')}">
<div class="arena" aria-hidden="true"><div class="arena-art palace"></div><div class="arena-art court"></div><div class="arena-art ink"></div><div class="arena-art office"></div><div class="rays"></div><canvas class="sky-fx"></canvas></div>
<div class="show-layout"><div class="scene-menu">
<p class="show-label"><i aria-hidden="true"></i>${l('On the bill','今日上演')}</p><h1>${l('Good dog.','乖狗狗，')}<em>${l('Odd games.','怪游戏。')}</em></h1>
<p class="show-intro">${l('Independent games for Windows and the web. Play a free browser RPG, or try our Windows games with a free demo or trial.','独立游戏，覆盖 Windows 和网页。可以直接在浏览器里免费玩 RPG，也能免费试玩我们的 Windows 游戏。')}</p>
<nav class="cues" aria-label="${l('Stage navigation','舞台导航')}">
${[['studio','home','00',l('Studio dog','狗狗登场')],['pickleball','pickleball','01',l('Courtside','球场边')],['juan','juan-zhong-ke','02',l('Inside the scroll','画卷中')],['ari-sam','ari-sam','03',l('At the office','办公室')]].map(([key,id,n,text])=>`<a href="${url(id)}" data-preview="${key}"><small>${n}</small>${text}<i aria-hidden="true">→</i></a>`).join('')}</nav></div>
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
<div class="scene-copy"><p class="show-label"><i aria-hidden="true"></i>${l('Sports comedy','运动喜剧')} · Windows · ${bilingual} <b aria-hidden="true">/ 01</b></p>
<h2 id="court-head" tabindex="-1">${l('Fair &amp; Square','公平对决')}<small>${l('Pickleball Tournament','匹克球锦标赛')}</small></h2>
<p class="pitch">${l('Bring a folding chair and a few monkeys. Two bounces on their side and the point is yours.','折叠椅能当球拍，猴子也能上场。球在对面弹两下，你就得分。')}</p>
<div class="scene-actions"><a class="show-cta" href="${url('pickleball')}">${l('Game details','游戏详情')} →</a><a class="show-secondary" href="${demoStore}" target="_blank" rel="noopener noreferrer" aria-label="${l('Free demo (opens in a new tab)','免费试玩版（在新标签页打开）')}">${l('Free demo','免费试玩版')} ${arrow}</a>${back}</div></div>
<figure class="screen">${reelPlayer(true)}<figcaption><span>${l('Gameplay trailer','实机预告片')}</span><b>${time(reel.seconds)}</b></figcaption><p class="preview-error" hidden role="status">${l('The video didn’t load.','视频加载失败。')} ${openReel}</p></figure></div></section>
<section id="juan" class="scene ink-scene" inert aria-labelledby="ink-head"><div class="stage-inner">
<div class="scene-copy"><p class="show-label"><i aria-hidden="true"></i>${l('Free browser RPG','免费网页 RPG')} · ${bilingual} <b aria-hidden="true">/ 02</b></p>
<h2 id="ink-head" tabindex="-1">${l('Guest of the Scroll <small>· <span lang="zh-CN">卷中客</span></small>','<span lang="zh-CN">卷中客</span>')}</h2>
<p class="pitch">${l('Reopen a tavern inside a painting and find out what happened to the six travelers who came before you. Your game saves in this browser.','在画里重开听潮酒馆，打听六位前客的下落。游戏会在这个浏览器里自动存档。')}</p>
<div class="scene-actions"><a class="show-cta" href="${url('juan-zhong-ke')}">${l('Game details','游戏详情')} →</a><a class="play-direct" href="${game}">${l('Play free','免费玩')} →</a>${back}</div></div>
<figure class="screen"><img src="media/scenes/street-960.webp" srcset="media/scenes/street-960.webp 960w, media/scenes/street.webp 2560w" sizes="(max-width:680px) 90vw, 48vw" width="2560" height="1440" alt="${l(scenes[0][3],scenes[0][4])}"><figcaption><span>${l('In-game scene','游戏截图')}</span><b>${l('Tidewatch Street','听潮河街')}</b></figcaption></figure></div></section>
<section id="ari-sam" class="scene office-scene" inert aria-labelledby="office-head"><div class="stage-inner">
<div class="scene-copy"><p class="show-label"><i aria-hidden="true"></i>${l('Arcade adventure','街机冒险')} · Windows · ${bilingual} <b aria-hidden="true">/ 03</b></p>
<h2 id="office-head" tabindex="-1">Ari &amp; Sam <small>${l('vs. the AI Apocalypse','决战 AI 末日')}</small></h2>
<p class="pitch">${tagline}</p>
<div class="scene-actions"><a class="show-cta" href="${url('ari-sam')}">${l('Game details','游戏详情')} →</a><a class="show-secondary" href="${ariStore}" target="_blank" rel="noopener noreferrer" aria-label="${l('Try free on Microsoft Store (opens in a new tab)','在 Microsoft Store 免费试玩（在新标签页打开）')}">${l('Try free','免费试玩')} ${arrow}</a>${back}</div></div>
<figure class="screen">${ariPlayer(true)}<figcaption><span id="trailer-title">${l('Gameplay trailer','实机预告片')}</span><b>00:40</b></figcaption><p class="preview-error" hidden role="status">${ariTrailerError}</p></figure></div></section>
</div>
<div class="pick-rail"><div class="pick-inner"><div class="pick-label"><h2 class="show-label">${l('Game previews','游戏预览')} <b>/ 03</b></h2></div>
<div class="pick-list" role="group" aria-label="${l('Choose a game preview','选择要预览的游戏')}">
${gamePages.map(({key,id,img,name,label})=>`<a class="pick" data-preview="${key}" href="${url(id)}"><img src="media/${img}.webp" width="432" height="243" alt=""><span><small>${label}</small><strong>${name}</strong></span><i aria-hidden="true">↗</i></a>`).join('')}
</div></div></div></div></section>`);

  const viewer = `<dialog class="viewer" aria-labelledby="viewer-label"><header><strong id="viewer-label"></strong><button class="close" type="button">${l('Close','关闭')} ×</button></header><img class="enlarged" alt=""><div class="viewer-nav"><button type="button" data-step="-1">← ${l('Previous','上一张')}</button><a class="original-file">${l('Open original','打开原图')} ↗</a><button type="button" data-step="1">${l('Next','下一张')} →</button></div></dialog>`;
  const ariDescription = l('A single-player pixel-art arcade adventure for Windows. Race through traffic, fight machines and take to the skies across eight chapters. Free trial.','Windows 单人像素街机冒险游戏。在车流中飞驰，在街头对战机器人，再飞上天空，共八章。可免费试玩。');
  const ariIntro = l(`${ariName} is a single-player pixel-art arcade adventure for Windows. Race through traffic, climb an office tower, fight machines in the streets and take to the skies across eight chapters. Play through Chapter 5’s second checkpoint for free.`,`《${ariNameZh}》是一款 Windows 单人像素街机冒险游戏。你要在车流中飞驰，爬上办公大楼，在街头与机器人交手，再驾机飞上天空，共八章。免费试玩可以玩到第五章的第二个检查点。`);
  const ariTrial = l('Chapters 1–4 and the first two checkpoints of Chapter 5, with no time limit.','第 1 至 4 章，以及第 5 章的前两个检查点，不限时。');
  const ariUnlock = l('Unlocks the rest of the story, chapter practice and all five challenges.','解锁后续剧情、各章练习和五项挑战。');
  const tryAri = action(ariStore,l('Try it free on Microsoft Store','去 Microsoft Store 免费试玩'));
  const duos = [
    ['A',l('Just wants to clock out on time.','只想准时下班。'),l('Heard a strange noise. Went to investigate.','哪儿有动静，就往哪儿跑。')],
    ['B',l('Says “Not my job” while fixing it.','嘴上说着“不归我管”，转头就给修好了。'),l('Has a plan. Forgot to tell Ari.','计划倒是有，就是忘了跟 Ari 说。')]
  ];
  const ariScreenshots = [
    ['rush',l('Morning Rush','早高峰'),l('Ari weaves through freeway traffic while Sam sends a message.','Ari 驾车穿过早高峰的车流，Sam 发来消息。')],
    ['coffee',l('Stair Sprint','楼梯冲刺'),l('Ari grabs a coffee on the stairs as the meeting timer ticks down.','全员大会倒计时，Ari 在楼梯上拿到一杯咖啡。')],
    ['chair',l('Just Another Day','平平无奇的工作日'),l('Ari leaps over a swivel chair robot in the office.','Ari 在办公室里跳过一台转椅机器人。')],
    ['approvals',l('The Conspiracy (comic interlude)','公司阴谋（过场漫画）'),l('Four comic panels show a proposal passing from the manager to the CEO.','四格漫画里，一份提案从经理手里一路传到 CEO 桌上。')],
    ['street',l('Unscheduled Maintenance','计划外检修'),l('Ari and Sam face off against robots in a downtown plaza.','Ari 和 Sam 在市中心广场迎战机器人。')],
    ['flight',l('Business Class','商务舱'),l('A small plane takes on the flying VIP lounge over the city.','一架小飞机在城市上空迎战飞行贵宾厅。')],
    ['perimeter',l('Access Denied','权限不足'),l('Ari fires at a robot outside the data center at night.','夜幕下，Ari 在数据中心外围向机器人开火。')],
    ['review',l('Final Review','终极绩效考核'),l('Ari and Sam face a towering computer terminal in the server room.','Ari 和 Sam 在机房里面对巨大的电脑终端。')]
  ];
  const ariHeadline = l(`${ariName} – Pixel Art Arcade Adventure`,`${ariNameZh} – 像素街机冒险游戏`);
  const ariFacts = facts(escape(ariTitle),ariIntro,[
    [l('Genre','类型'),l('Pixel-art arcade adventure','像素风街机冒险')],
    [l('Theme','主题'),l('Workplace comedy: corporate jargon, hostile office chairs and a runaway AI','职场喜剧：公司黑话、造反的转椅，还有失控的 AI')],
    [l('Platform','平台'),l('Windows PC (Microsoft Store)','Windows 电脑（Microsoft Store）')],
    [l('Players','玩家人数'),l('Single player','单人游戏')],
    [l('Controls','操作方式'),l('Keyboard or gamepad','键盘或手柄')],
    [l('Languages','语言'),l('English and Simplified Chinese','英文和简体中文')],
    [l('Free trial','免费试玩'),l('Through Chapter 5, checkpoint 2, with no time limit','可玩到第 5 章第 2 个检查点，不限时')],
    [l('Full game','完整版'),l(`US$${ariPrice}, one purchase. ${ariUnlock}`,`US$${ariPrice}，买一次即可。${ariUnlock}`)],
    [l('Save system','存档'),l('Local saves. Your progress carries over when you buy the full game.','本地存档。购买完整版后，原来的存档可以接着用。')]
  ]);
  shell('ari-sam',{
    title:ariHeadline,searchTitle:ariHeadline,description:ariDescription,
    keywords:l([ariName,'pixel art','arcade adventure','Windows PC game','office comedy'],[ariTitle,'像素游戏','街机冒险','PC游戏','职场喜剧']),
    card:'ari-sam/share.jpg',alt:l('Ari and Sam above the game title against the city skyline.','城市天际线前的 Ari 和 Sam，下方是游戏标题。'),
    schema:self => ({'@graph':[
      {'@type':'VideoGame',name:ariName,alternateName:ariNameZh,url:self,description:ariIntro,image:`${ORIGIN}media/ari-sam/share.jpg`,screenshot:ariScreenshots.map(([id]) => `${ORIGIN}media/ari-sam/${id}.webp`),genre:'Arcade adventure',gamePlatform:'PC',operatingSystem:'Windows',applicationCategory:'GameApplication',playMode:soloPlay,numberOfPlayers:{'@type':'QuantitativeValue',value:1},inLanguage:['en','zh-Hans'],offers:[
        {'@type':'Offer',name:l('Free trial','免费试玩'),price:'0',priceCurrency:'USD',url:ariStore,description:ariTrial},
        {'@type':'Offer',name:l('Full game','完整版'),price:ariPrice,priceCurrency:'USD',url:ariStore,description:ariUnlock}
      ],author:organization,sameAs:ariStore,trailer:{'@id':`${self}#trailer`}},
      video({id:`${self}#trailer`,name:l(`${ariName} gameplay trailer`,`《${ariNameZh}》实机预告片`),description:l('Watch Ari and Sam race through traffic, climb the office tower, fight machines in the streets and take to the skies.','看 Ari 和 Sam 在车流中飞驰，爬上办公大楼，在街头对战机器人，再飞上天空。'),poster:'media/ari-sam/poster.webp',uploaded:'2026-12-22T22:19:23-08:00',seconds:40,file:ariTrailer})
    ]})
  },`
<section class="shift-head" aria-labelledby="shift-title"><div class="wrap game-hero">
<a class="crumb" href="${url('home')}#show-ari-sam">← ${games}</a>
<div><p class="eyebrow">03 / ${l('Single player · Windows PC','单人游戏 · Windows 电脑')}</p>
<h1 id="shift-title"><img src="media/ari-sam/logo.webp" width="1500" height="330" alt="${escape(ariName)}" lang="en"><small lang="zh-CN">${escape(ariNameZh)}</small></h1>
<p class="lede">${tagline}</p>${tryAri}
<small class="play-note">${bilingual} · ${l('Switch languages in Options on the title screen.','在标题画面按 O（手柄按 Start），进入 Options 切换语言。')}</small></div>
<div id="trailer" class="hero-media"><figure class="player">${ariPlayer(false)}
<figcaption class="eyebrow"><span id="trailer-title">${l('Gameplay trailer','实机预告片')}</span>00:40</figcaption></figure>
<p class="trailer-error" hidden role="status">${ariTrailerError}</p></div></div></section>${ariFacts}
<section class="shift-story" aria-labelledby="story-title"><div class="wrap">
<div><p class="eyebrow">${l('09:00 / All-hands','09:00 / 全员大会')}</p>
<h2 id="story-title">${l('Running late.','要迟到了。')}</h2>
<p>${l('Ari’s got eight flights of stairs to climb before the meeting starts. Then an office chair picks a fight. Who signed off on letting an AI run the city?','眼看就要开会了，Ari 还得爬八层楼。好不容易进了办公室，转椅先动了手。到底是谁签的字，把整座城交给 AI 管了？')}</p></div>
<section class="shift-duos" aria-labelledby="duos-title"><h2 id="duos-title">${l('Select a duo of Ari &amp; Sam.','选一组 Ari 和 Sam')}</h2>
${duos.map(([id,ari,sam])=>`<section class="shift-duo"><h3 class="eyebrow">${l(`Duo ${id}`,`${id} 组`)}</h3>
${[['Ari',ari],['Sam',sam]].map(([name,bio])=>`<article><h4><img src="media/ari-sam/${name.toLowerCase()}-${id.toLowerCase()}.webp" width="96" height="96" alt="">${name}</h4><p>${bio}</p></article>`).join('')}
</section>`).join('')}</section>
</div></section>
<section class="wrap shift-play" aria-labelledby="play-title">
<div class="section-title"><h2 id="play-title">${l('Today’s agenda','今天的日程')}</h2><span class="eyebrow">${l('8 chapters','共 8 章')}</span></div>
<div class="plates">${ariScreenshots.map(([id,title,alt],i)=>`<figure class="plate"><a class="scene-link" href="media/ari-sam/${id}.webp" aria-label="${l(`Enlarge Chapter ${i+1} screenshot: ${title}`,`放大第 ${i+1} 章截图：${title}`)}"><img src="media/ari-sam/${id}.webp" width="1440" height="810" loading="lazy" alt="${alt}"><span aria-hidden="true">⤢</span></a><figcaption><span>0${i+1}</span> ${title}</figcaption></figure>`).join('')}</div></section>
<section class="wrap shift-challenges" aria-labelledby="challenge-title">
<div class="section-title"><h2 id="challenge-title">${l('Five challenges','五项挑战')}</h2><span class="eyebrow">${l('Full game','完整版')}</span></div>
<div class="edition-grid"><div><h3>${l('Overtime','加班模式')}</h3><ul>
<li><strong>${l('Morning Rush','早高峰')}</strong> ${l('Beat the clock at every checkpoint. The commute never ends.','赶在倒计时归零前到下一站。然后还有下一站。')}</li>
<li><strong>${l('Unscheduled Maintenance','计划外检修')}</strong> ${l('The street fight ends the first time you get knocked out.','街头混战，倒下一次就下班。')}</li>
<li><strong>${l('Business Class','商务舱')}</strong> ${l('How long can you stay airborne without checkpoints or extra lives?','没有检查点，也不补命。看你能飞多久。')}</li>
</ul></div><div><h3>${l('Quick Tasks','快速任务')}</h3><ul>
<li><strong>${l('Upper Management','向上管理')}</strong> ${l('How many different finishers can you land in 60 seconds?','60 秒内，你能打出几种不同的终结技？')}</li>
<li><strong>${l('Skip-Level Meeting','越级汇报')}</strong> ${l('Face the boss again. You’ll get up to 12 openings.','首领最多会露出 12 次破绽，看准了再出手。')}</li>
</ul></div></div></section>
<section class="wrap demo-info" aria-labelledby="trial-title"><div><h2 id="trial-title">${l('How far can I play for free?','免费能玩到哪儿？')}</h2>
<span class="play-note">${l('Windows PC · Keyboard or gamepad · Local saves','Windows 电脑 · 键盘或手柄 · 本地存档')}</span></div>
<div><p>${l(`Play through the second checkpoint in Chapter 5 with no time limit. A single US$${ariPrice} purchase unlocks the rest of the story, chapter practice and all five challenges. You keep your save.`,`可以玩到第五章的第二个检查点，不限时。完整版只需买一次（US$${ariPrice}），原来的存档能接着用，还能单独练习各章、参加五项挑战。`)}</p>${tryAri}</div></section>
${viewer}`);

  const note = l('Full game: Story, Compete, 2P Versus and Practice Dojo','完整版实机演示：故事模式、争霸赛、双人对战和练习道场');
  const sportDescription = l(`Swing a folding chair in this comedy pickleball game for Windows. Play solo or share one keyboard for 2-player matches. Free demo; full game US$${fullPrice}.`,`《公平对决：匹克球锦标赛》里，折叠椅也能当球拍。可以跟电脑过招，也能和朋友共用一个键盘对打。Windows 版支持中文和英文，可免费试玩，完整版 US$${fullPrice}。`);
  const sportIntro = l(`Fair & Square Pickleball Tournament is a comedy pickleball game for Windows PC. Swing a folding chair against the computer in Story and Compete modes, or share one keyboard for a 2-player match with a friend. Try the free demo, or get the full game for US$${fullPrice}.`,`《公平对决：匹克球锦标赛》是一款 Windows 电脑上的喜剧匹克球游戏。可以在故事模式和争霸赛里挑战电脑，也能和朋友共用一个键盘，在同一台电脑上双人对打。可以免费试玩，完整版 US$${fullPrice}。`);
  const sportFacts = facts(pName,sportIntro,[
    [l('Genre','类型'),l('Comedy sports game (pickleball)','喜剧运动游戏（匹克球）')],
    [l('Platform','平台'),l('Windows PC (Windows x64, Microsoft Store)','Windows 电脑（Windows x64，Microsoft Store）')],
    [l('Players','玩家人数'),l('1 player, or 2 players on one PC (local 2P Versus, not online)','单人，或两人共用一台电脑（本地双人对战，不支持联网）')],
    [l('Controls','操作方式'),l('Keyboard. In 2P Versus each player gets their own set of keys.','键盘。双人对战时，两人各用一套按键。')],
    [l('Languages','语言'),l('English and Chinese','英文和中文')],
    [l('Free demo','免费试玩版'),l('The first Story match for Chairman Growl and Sir Ribbit, the Practice Dojo and 2P Versus','熊主席和青蛙骑士各自的第一场故事赛、练习道场和双人对战')],
    [l('Full game','完整版'),l(`US$${fullPrice}. All four stories, guest fighters, secret stories and Compete Mode`,`US$${fullPrice}。四位主角的故事、客串选手、隐藏故事和争霸赛`)],
    [l('Save system','存档'),l('Progress and records stay on your PC','进度和记录保存在你的电脑上')]
  ]);
  const sportFeatures = [
    ['Win the rally, not the brawl','撞倒对手不算得分','Lob it, drive it or smash it. If the ball bounces twice on their side, you score. Keep an eye out for rocks and dodgeballs from the monkeys.','高吊、平抽、扣杀都行，球在对面弹两下才算你得分。接球时还得留神，场边的猴子会扔石头和躲避球。'],
    ['Four roads to the Golden Cup','四位主角，四个结局','Each hero has eight Story matches and a different ending. Finish all four stories to unlock four guest fighters. Win in Compete with all eight fighters to uncover the secret stories of June and Grandmaster Chonk.','每位主角都有八场故事赛。打完四条故事线，就能解锁四位客串选手。再用这八位选手各赢一场争霸赛，就能看到 June 和宗师 Chonk 的隐藏故事。'],
    ['Compete: know your rival','争霸赛：对手各有路数','The bear hits hard, the frog lures you to the net, and the penguin never lets up. Pick Easy, Standard or Hard and play a best-of-three match.','熊主席上来就猛攻，青蛙骑士喜欢把你引到网前，企鹅追着你打。比赛三局两胜，难度有简单、标准和困难三档。'],
    ['Two players, one keyboard','两人共用一个键盘','Pick your fighters and face a friend in 2P Versus. Each player has a separate set of keys on the same keyboard. Matches are local only, not online.','和朋友坐在同一台电脑前，各选一名选手，一人一套按键。双人对战只支持本地同屏，不能联网。'],
    ['Practice Dojo','练习道场','Seven lessons take you from moving and scoring to signature shots, supers and calling in the monkeys. Switch to free practice to work on your timing.','道场有七堂课，从跑位、击球和得分教起，再练招牌技、放绝招，连怎么叫猴子来帮忙都教。想多练几拍，就去自由练习。'],
    ['Make the front page','赛后看报','Read about your match in the Pickle Press and save the front page as an image. Your badges, combos and longest rallies stay on your PC.','打完一场，翻翻《Pickle Press》，还能把头版存成图片。徽章、连招和最长回合的记录都保存在你的电脑上。']
  ];
  const sportFighters = [
    ['growl','Chairman Growl','熊主席','Demo & full game','试玩版与完整版','Chonk stole his lucky cushion. He brought a folding chair to get it back.','Chonk 偷了他的幸运坐垫。他抄起折叠椅，一路打进龙宫讨要。','Topspin','Force a high return, then jump into a mega-smash.','逼对手把球挑高，再跳起来狠狠扣下去。','Bear Hug Brigade'],
    ['ribbit','Sir Ribbit','青蛙骑士','Demo & full game','试玩版与完整版','The Monkey Mafia wants rent. The Golden Cup prize money might cover it.','猴子帮又来催房租了。金杯赛的奖金说不定刚好够。','Backspin','Draw your rival to the net. When they scoop the ball up, drive it past them.','用下旋球把对手引到网前。等对方把球挑起来，再一拍抽到对方身后。','Lily Pad Leapfrog'],
    ['cluck','Cluck Fortissimo','帕瓦罗鸡','Full game','完整版','The Imperial Opera said he was too loud. Now the court is his stage and a morning star is his paddle.','皇家歌剧院嫌他嗓门太大。他索性把球场当舞台，拿流星锤当球拍。','Knuckle','Let the wobbly return bounce, then fire the Encore Cannon.','等飘忽不定的回球弹起来，再使出 Encore Cannon。','Chorus Line'],
    ['honkenstein','Honkenstein','铁锅鹅','Full game','完整版','No golden invitation? He crashes the Cup with a sizzling skillet.','没收到金色请柬？他端着还在滋滋冒油的铁锅，直接闯进了金杯赛。','Honk Feint','Drive your rival to the baseline, then drop a Deadpan Dink just over the net.','把对手逼到底线，再用 Deadpan Dink 轻轻吊个网前球。','Right of Honk'],
    ['rita','Rita Raccoon','浣熊丽塔','Full game · Story unlock','完整版 · 通关解锁','Her paddle is a trash can lid. Finish Chairman Growl’s story to unlock her.','她拿垃圾桶盖打球。打完熊主席的故事就能选她。','Trash Talk','Bait your rival into an Angry Drive. Guard and swing to send it back with Bin It Back.','激怒对手，逼对方打出 Angry Drive，再一边防守一边挥拍，用 Bin It Back 打回去。','Trash Panda Parade'],
    ['puck','Puck Penguin','企鹅帕克','Full game · Story unlock','完整版 · 通关解锁','He plays with a cafeteria tray and never lets up. Finish Honkenstein’s story to unlock him.','抄起食堂的餐盘就能上场，一打起来就不让人喘气。打完铁锅鹅的故事就能选他。','Lunch Rush','Slide in with Lunch Rush. When the ball pops up, use it again for a Tray Slam.','用 Lunch Rush 滑过去接球。等球弹高，再用一次招牌技，打出 Tray Slam。','Belly Slide Blitz']
  ];
  shell('pickleball',{
    title:l('Fair & Square Pickleball Tournament - Comedy PC game','公平对决：匹克球锦标赛 - 运动喜剧游戏'),
    description:sportDescription,
    keywords:l(['Fair & Square Pickleball Tournament','pickleball game','sports comedy game','Windows PC game'],['公平对决','匹克球锦标赛','匹克球游戏','运动喜剧游戏','PC游戏']),
    card:'share-pickleball.jpg',
    alt:l('Fair & Square key art: Chairman Growl swings a folding chair at Sir Ribbit','《公平对决》主视觉：熊主席抡起折叠椅，对面是青蛙骑士'),
    schema:self => ({'@graph':[
      {'@type':'VideoGame',name:'Fair & Square Pickleball Tournament',alternateName:'公平对决：匹克球锦标赛',url:self,description:sportIntro,image:`${ORIGIN}media/share-pickleball.jpg`,genre:['Sports','Comedy'],gamePlatform:'PC',operatingSystem:'Windows',applicationCategory:'GameApplication',playMode:[soloPlay,'https://schema.org/MultiPlayer'],numberOfPlayers:{'@type':'QuantitativeValue',minValue:1,maxValue:2},inLanguage:['en','zh'],offers:[
        {'@type':'Offer',name:l('Free demo','免费试玩版'),price:'0',priceCurrency:'USD',url:demoStore},
        {'@type':'Offer',name:l('Full game','完整版'),price:fullPrice,priceCurrency:'USD',url:fullStore}
      ],author:organization,trailer:{'@id':`${self}#reel`}},
      video({id:`${self}#reel`,name:reelTitle,description:l('Watch Cluck’s Story opener, Puck’s Tray Slam in Compete and their 2P Versus match on one keyboard.','帕瓦罗鸡抡起流星锤，企鹅帕克用餐盘接招。喊上朋友，挤一把键盘就能开打。'),poster:reel.poster,uploaded:'2026-12-22T22:10:38-08:00',seconds:reel.seconds,file:reel.src})
    ]})
  },`
<section class="sport-head"><div class="wrap game-hero"><a class="crumb" href="${url('home')}#games">← ${games}</a>
<div><p class="eyebrow">01 / ${l('Sports comedy','运动喜剧')}</p><h1><img class="title-mark" src="media/fair-square-logo.webp" width="1100" height="624" alt="Fair &amp; Square Pickleball Tournament" lang="en"><small lang="zh-CN">公平对决：匹克球锦标赛</small></h1>
<p class="lede">${l('Chairman Growl brought a folding chair. Sir Ribbit brought a nasty backspin. Who invited the monkeys?','熊主席抡起折叠椅，青蛙骑士回敬一记下旋球。等等，谁把猴子放进来的？')}</p>
<div class="store-actions">${demo}${purchase}</div><small class="play-note">Microsoft Store · Windows x64 · ${bilingual}</small></div>
<div class="hero-media rivals" aria-hidden="true"><img class="rival-growl" src="media/growl.webp" width="695" height="394" alt=""><img class="rival-ribbit" src="media/ribbit.webp" width="426" height="460" alt=""></div></div></section>${sportFacts}
<section class="wrap sport-section" aria-labelledby="features-title"><div class="section-title"><h2 id="features-title">${l('A court with character.','球场上，个个都有戏。')}</h2><span class="eyebrow">${l('Full-game features','完整版玩法')}</span></div>
<div class="sport-features">${sportFeatures.map(([title,cnTitle,copy,cnCopy]) => `<article><h3>${l(title,cnTitle)}</h3><p>${l(copy,cnCopy)}</p></article>`).join('')}</div></section>
<section class="wrap theater" aria-labelledby="reel-title"><div class="section-title"><h2 id="reel-title">${l('Courtside','场边放映室')}</h2><span class="eyebrow">${time(reel.seconds)} / 720p60</span></div>
<figure class="player">${reelPlayer(false)}
<figcaption class="commentary"><span class="eyebrow">${l('Commentary','场边解说')}</span><span id="comment" data-idle="${note}">${note}</span><button class="expand" hidden type="button" aria-pressed="false" data-open="${l('Fullscreen','全屏')}" data-close="${l('Exit fullscreen','退出全屏')}">${l('Fullscreen','全屏')}</button></figcaption></figure>
<div class="chapter-grid">${chapters.map(([sec,mode,cnMode,hero,cnHero,img,text,cnText])=>`<article><a class="chapter" href="${reel.src}#t=${sec}" data-seconds="${sec}" aria-label="${l('Play','播放')}: ${l(mode,cnMode)}"><img src="media/${img}.webp" width="1280" height="720" loading="lazy" alt=""><span>▶ ${time(sec)}</span></a>
<p class="eyebrow">${l(mode,cnMode)}</p><h3>${l(hero,cnHero)}</h3><p>${l(text,cnText)}</p></article>`).join('')}</div>
<details class="transcript"><summary>${l('Read the commentary','查看解说词')}</summary><ol>${await transcript(l('en','zh'))}</ol></details>
<section class="sport-section" aria-labelledby="fighters-title"><div class="section-title"><h2 id="fighters-title">${l('Meet the troublemakers.','谁来上场？')}</h2><span class="eyebrow">${l('Fighters & power moves','选手与绝招')}</span></div>
<p class="fighter-intro">${l('Use a signature shot to set up a combo without spending Power. Fill the Power bar and you can call your whole squad onto the court.','用招牌技起手打连招，不消耗能量。等能量条（Power）满了，就能放绝招，叫上整队帮手冲进球场。')}</p>
<div class="sport-fighters">${sportFighters.map(([id,name,cnName,availability,cnAvailability,bio,cnBio,signature,effect,cnEffect,superName]) => `<article class="sport-fighter"><img src="media/pickleball-characters/${id}.webp" width="320" height="320" loading="lazy" alt="${l(name,cnName)}"><div><p class="eyebrow">${l(availability,cnAvailability)}</p><h3>${l(name,cnName)}</h3><p>${l(bio,cnBio)}</p><dl><dt>${l('Signature','招牌技')} · <span lang="en">${signature}</span></dt><dd>${l(effect,cnEffect)}</dd><dt>${l('Super','绝招')}</dt><dd lang="en">${superName}</dd></dl></div></article>`).join('')}</div>
<p class="fighter-more">${l('The full game also features Maestro Sloth, Dolly Alpaca, June and Grandmaster Chonk.','完整版里还有树懒大师、羊驼多莉、June 和宗师 Chonk。')}</p></section>
<div class="demo-info"><div><p class="eyebrow">${l('Windows PC · Microsoft Store','Windows PC · Microsoft Store')}</p><h2>${l('Your serve.','轮到你发球。')}</h2></div><div class="edition-grid">
<article><h3>${l('Free demo','免费试玩版')}</h3><p>${l('Play the first Story match for both Chairman Growl and Sir Ribbit. Try the Practice Dojo or share a keyboard with a friend in 2P Versus.','可以玩熊主席和青蛙骑士各自的第一场故事赛，去道场练球，或是和朋友共用一个键盘对打。')}</p>${demo}</article>
<article><h3>${l('Full game','完整版')}</h3><p>${l('Play all four stories, unlock guest fighters and secret stories, and take on Compete Mode. The Dojo and local 2P Versus are included too.','四位主角的故事都能玩，还能解锁客串选手和隐藏故事。除了道场和本地双人对战，完整版还能打争霸赛。')}</p>${purchase}</article></div></div>
<p class="credit">${l('Trailer music: “Espelhar - LOUD Melodic EDM” by Fupi (CC0).','预告片配乐：《Espelhar - LOUD Melodic EDM》，Fupi 作曲（CC0）。')}</p></section>`);

  const scrollDescription = l('Reopen a tavern inside a Chinese ink-wash painting and follow the trail of six travelers. Play this free browser RPG in English or Chinese.','你误入一幅水墨画，接手了歇业的听潮酒馆。来喝酒的人里，有谁知道六位前客的下落？《卷中客》是款免费的网页 RPG，不用注册，打开浏览器就能玩。');
  const scrollIntro = l('Guest of the Scroll (卷中客) is a free single-player RPG you play in your web browser, set inside a Chinese ink-wash painting. Reopen Tidewatch Tavern, brew wine for passing travelers, fight turn-based battles alongside your companions and learn what happened to the six guests who came before you. No account or download is needed.','《卷中客》是一款在浏览器里就能玩的免费单人 RPG，故事发生在一幅中国水墨画里。你要重开听潮酒馆，酿酒招待路过的旅人，带着伙伴打回合制战斗，一路打听六位前客的下落。不用注册，也不用下载。');
  const scrollFacts = facts(l('Guest of the Scroll','卷中客'),scrollIntro,[
    [l('Genre','类型'),l('RPG with tavern management and turn-based combat','酒馆经营 + 回合制战斗的 RPG')],
    [l('Art style','美术风格'),l('Chinese ink-wash painting (水墨)','中国水墨画')],
    [l('Platform','平台'),l('Web browser, on a computer, phone or tablet','网页浏览器，电脑、手机和平板都能玩')],
    [l('Players','玩家人数'),l('Single player','单人游戏')],
    [l('Controls','操作方式'),l('Keyboard, or touch controls on a phone or tablet','键盘；手机和平板用触屏按键')],
    [l('Languages','语言'),l('English, Simplified Chinese and Traditional Chinese','英文、简体中文和繁体中文')],
    [l('Price','价格'),l('Free, with no account','免费，不用注册')],
    [l('Save system','存档'),l('Automatic, in your browser. Saves don’t sync across browsers or devices.','自动存在浏览器里，不会跨浏览器或设备同步。')],
    [l('Offline','离线'),`${l('Optional, after you download the game files.','下载游戏资源后即可离线玩。')} <a href="${href(offline,zh)}">${l('How to play offline','离线游玩指南')}</a>`]
  ]);
  const gameLanguages = [['en','English'],['zh-CN','简体中文'],['zh-TW','繁體中文']];
  const trailer = 'media/juanzhongke-trailer.mp4';
  const openTrailer = `<a href="${trailer}">${l('Open the video file','打开视频文件')}</a>`;
  const galleryScenes = scenes.filter(([id]) => ['street','ferry','snow'].includes(id));
  const companions = [
    ['wenzhou','闻舟','Wen Zhou','近身反击','Melee counter','过路钱，他一文也不肯交。嘴上说各走各的，真有人拦路，他倒先站了出来。','He refuses to pay the toll. For someone who insists on going his own way, he’s awfully quick to step in when someone blocks yours.','破势','Break Stance','重击一名敌人，无视防御和防御姿态。','Hits one enemy hard, ignoring both defense and defensive stance.'],
    ['aling','阿绫','A Ling','远程治疗','Ranged healer','一心想去春水镇办场演出，偏偏把自己的路费借给了别人。','She wants to play a concert in Springwater Town. There’s just one problem: she lent someone her fare.','回音','Echo','为一名同伴或护送对象恢复生命。','Restores health to an ally or an escort target.'],
    ['jianggao','江篙','Jiang Gao','近身控速','Melee support','旧渡口的船家，替一位前客保管着一只不会响的铃铛。他还在等她捎句话回来：「到了。」','A traveler left a silent bell with him at the ferry. He’s still waiting to hear that she arrived safely.','点篙','Pole Push','推进另一名同伴的行动条，让同伴更早出手。','Moves another ally’s turn bar forward so they can act sooner.'],
    ['shique','石阙','Shi Que','山寨馆主 · 近身破阵','Mountain Stronghold · Melee breaker','寨里的人还指望着他守门。光是这一点，就让他舍不得走。','What he’d miss most about guarding the gate is knowing someone needs him there.','开山','Mountain Cleave','横扫敌方前排。前排没人了，就打后排。','Hits the entire front row, or the back row if no one’s left in front.'],
    ['lingshuo','凌朔','Ling Shuo','雪关馆主 · 前排护卫','Snow Pass · Frontline guardian','「再守一班就好。」她的车票已经不知道改签了多少次。','“Just one more watch.” She’s lost count of how many times she’s changed her train ticket.','护行','Safe Passage','给一名同伴加上护盾。','Shields one ally.'],
    ['baizhu','白术','Bai Zhu','济生堂馆主 · 远程医者','Jisheng Clinic · Ranged medic','济生堂的灯亮了两年。白术还在等人来接她的夜班。','The lamp at Jisheng Clinic has been burning for two years. She’s still waiting for someone to take over the night shift.','清创','Cleanse Wound','为一名同伴恢复生命，解除中毒和昏睡。','Heals one ally and cures poison and sleep.']
  ];
  shell('juan-zhong-ke',{
    title:l(`${jName} - Free ink-wash browser RPG`,'卷中客 - 免费水墨冒险网页游戏'),
    description:scrollDescription,
    searchTitle:l(`${jName} - Free ink-wash browser RPG`,'卷中客 - 在水墨画里开酒馆的免费网页 RPG'),
    searchDescription:l(scrollDescription,'在《卷中客》里接手听潮酒馆，酿酒招待客人，打听六位前客的下落。遇到谈得来的客人，还能邀他们一起上路。不用注册，打开浏览器就能免费玩。'),
    keywords:l(['Guest of the Scroll','卷中客','ink-wash RPG','free browser game','tavern management','turn-based combat'],['卷中客','水墨冒险','免费网页游戏','群英会','群英谱','酒馆经营','回合制战斗']),
    card:'share-juan.jpg',
    alt:l('Guest of the Scroll: a young traveler before an ink-wash mountain landscape','《卷中客》：年轻旅人站在水墨山水前'),
    schema:self => ({'@graph':[
      {'@type':'VideoGame',name:l('Guest of the Scroll','卷中客'),alternateName:[l('卷中客','Guest of the Scroll'),'Juan Zhong Ke'],url:self,description:scrollIntro,image:`${ORIGIN}media/share-juan.jpg`,genre:['Role-playing','Adventure'],gamePlatform:'Web browser',applicationCategory:'GameApplication',playMode:soloPlay,numberOfPlayers:{'@type':'QuantitativeValue',value:1},inLanguage:['en','zh-Hans','zh-Hant'],isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'USD',url:address(game)},screenshot:[...galleryScenes.map(([id]) => `${ORIGIN}media/scenes/${id}.webp`),`${ORIGIN}media/arena-lineup.webp`],author:organization,trailer:{'@id':`${self}#trailer`}},
      video({id:`${self}#trailer`,name:l('Guest of the Scroll gameplay trailer','《卷中客》实机预告片'),description:l('See how the wine is made at Tidewatch Tavern and what an ultimate looks like in battle.','先去听潮酒馆看看怎么酿酒，再看伙伴们上阵放大招。'),poster:'media/juanzhongke-trailer.webp',uploaded:'2026-12-19T12:59:47-08:00',seconds:55,file:trailer})
    ]})
  },`
<section class="scroll-head"><div class="wrap game-hero"><a class="crumb" href="${url('home')}#games">← ${games}</a>
<div><p class="eyebrow">02 / ${l('Ink-wash adventure','水墨冒险')}</p><h1>${l('Guest of the Scroll<small lang="zh-CN">卷中客</small>','<span class="brush-title" lang="zh-CN">卷中客</span><small lang="en">Guest of the Scroll</small>')}</h1>
<p class="lede">${l('You wake up on a riverbank inside a painting. The Earth God doesn’t seem surprised to see you. “Another one.”','你在画里的河岸上醒来。土地公见了你，倒是一点儿也不意外：「……又来了一个。」')}</p>
${action(game,play)}<small class="play-note">${l('No account needed · Download game files to play offline','不用注册 · 下载游戏资源后可离线玩')}</small>
<nav class="play-note" aria-label="${l('Play in a specific language','选择游戏语言')}">${gameLanguages.map(([code,name]) => `<a href="${game}?lang=${code}" lang="${code}">${name}</a>`).join(' · ')}</nav></div><img class="hero-media traveler" src="media/traveler-f-cut.webp" alt="" width="760" height="1140"></div></section>${scrollFacts}
<div class="wrap journal">
<nav class="scroll-contents" aria-label="${l('Explore the game','游戏介绍目录')}"><a href="#trailer">${l('Trailer','预告片')}</a><a href="#story">${l('Story','画中故事')}</a><a href="#tavern">${l('Tavern &amp; combat','酒馆与战斗')}</a><a href="#characters">${l('Characters &amp; skills','人物与本领')}</a><a href="#arena">${l('Tournament','群英会')}</a><a href="#gallery-title">${l('Screenshots','游戏截图')}</a></nav>
<section class="scroll-chapter scroll-trailer" id="trailer" aria-labelledby="trailer-title"><div>
<p class="eyebrow">${l('55 seconds','55 秒')}</p><h2 id="trailer-title">${l('Gameplay trailer','实机预告片')}</h2>
<p>${l('See how the wine is made at Tidewatch Tavern and what an ultimate looks like in battle.','先去听潮酒馆看看怎么酿酒，再看伙伴们上阵放大招。')}</p></div>
<div><figure class="player"><video controls playsinline preload="none" poster="media/juanzhongke-trailer.webp" src="${trailer}" aria-labelledby="trailer-title">${openTrailer}</video></figure>
<p class="trailer-error" hidden role="status">${l('The trailer didn’t load.','预告片加载失败。')} ${openTrailer}</p></div></section>
<section class="scroll-chapter" id="story" aria-labelledby="story-title"><p class="eyebrow">${l('Story','画中故事')}</p><h2 id="story-title">${l('Who came before you?','还有谁进过这幅画？')}</h2>
<div class="story-columns"><div><p>${l('Once you reopen Tidewatch Tavern, the guests start telling you about six people who stepped into the scroll before you: Shi Que, Ling Shuo, Bai Zhu, Wei Jiu, Xing Mu and the Registrar.','听潮酒馆重新开张后，你从客人口中听到了六个名字：石阙、凌朔、白术、卫九、醒木和誊录官。他们比你早一步入画，画里的人管他们叫「前客」。')}</p></div>
<div><p>${l('They left clues behind, like the marks on a stone in Reed Marsh and an old ledger page in Springwater Town. At the ferry, you might recognize the landing but not the year.','苇荡的石头上有几道刻痕，春水镇的亭子里有一页旧账。顺着线索找下去，渡口还是那个渡口，年份却不对了。')}</p></div></div></section>
<section class="scroll-chapter" id="tavern" aria-labelledby="tavern-title"><p class="eyebrow">${l('Tavern &amp; combat','酒馆与战斗')}</p><h2 id="tavern-title">${l('Running Tidewatch Tavern','在听潮酒馆当掌柜')}</h2>
<div class="story-columns"><div><h3>${l('Who’s coming in tonight?','今晚谁来喝酒？')}</h3><p>${l('Hunt in Reed Marsh for ingredients. What you brew determines who stops by. Some guests bring news or a request, and a few will join you on the road. Regulars can mind the tavern while you’re away. Pigeon post tells you when the wine is ready or a guest arrives.','去苇荡打猎，带回材料酿酒。架上摆什么酒，就会招来什么客人。有人捎来消息，有人托你办事，也有人愿意跟你一起上路。出门时可以请熟客看店。酒熟了、客人来了，都会有飞鸽传书。')}</p></div>
<div><h3>${l('On the road','出门打仗')}</h3><p>${l('Arrange up to four fighters in two rows. Watch the turn bars to time a counter or bring in a reserve. Fight alongside companions to learn their skills. Your traveler can equip up to three at once. To promote a companion, complete their request and offer them their favorite wine.','最多四人上阵，分前后两排。看准速度条，决定什么时候反击、什么时候换人。一起打过几场，主角就能跟伙伴学本领，一次最多装备三种。想给伙伴晋级，得先办好他们托付的事，再敬上一坛他们爱喝的酒。')}</p></div></div></section>
<section class="scroll-chapter" id="characters" aria-labelledby="characters-title"><p class="eyebrow">${l('Characters &amp; skills','人物与本领')}</p><h2 id="characters-title">${l('Meet your companions','路上的伙伴')}</h2>
<div class="character-list">${companions.map(([id,name,en,role,enRole,bio,enBio,skill,enSkill,effect,enEffect]) => `<article class="character-profile"><img src="media/characters/${id}.webp" width="240" height="320" loading="lazy" alt="${l(en,name)}"><div><p class="eyebrow">${l(enRole,role)}</p><h3>${zh ? name : `${en} <span lang="zh-CN">${name}</span>`}</h3><p>${l(enBio,bio)}</p><dl><dt>${l('Signature skill','代表本领')} · ${zh ? skill : `${enSkill} <span lang="zh-CN">${skill}</span>`}</dt><dd>${l(enEffect,effect)}</dd></dl></div></article>`).join('')}</div></section>
<section class="scroll-chapter arena-story" id="arena" aria-labelledby="arena-title"><p class="eyebrow">${l('Play against the computer','对战电脑')}</p><h2 id="arena-title">${l('The Tournament','群英会')}</h2>
<div class="story-columns"><div><h3>${l('How to enter','怎么上擂台？')}</h3><p>${l('Talk to guests, offer them wine or challenge them to a friendly duel to earn cards. Once you have 31 cards in your Character collection, the Tournament opens. Guests can compete even if they’ve never joined your party. The six former guests sit this one out.','找人聊天、请喝酒、切磋，都能收集人物卡。「群英谱」里攒够 31 张，就能参加群英会。哪怕没跟你一起出过门，酒馆的客人也能上场。六位前客暂时不参与抽签。')}</p>
<p>${l('Every card has fixed stats. Your traveler, story levels and inventory stay out of the Tournament. Play each turn yourself or turn on auto-battle for free.','上场看的是卡面数值，平时练的等级不算。主角不上场，也不能用行囊里的道具。可以自己下指令，也能开自动作战，不耗符。')}</p></div>
<div><h3>${l('Three teams, best of three','三队上场，三局两胜')}</h3><p>${l('Each side draws 12 fighters. Yours come from your collection. Split them into three teams of four, with two in front and two in back. You won’t see who you’re up against until each round starts.','双方各抽 12 人。你的人选从「群英谱」里抽，分成三队，每队前后排各两人。对面派谁上场，得等每局开打才知道。')}</p>
<p>${l('You can redraw before the match. If you lose, rearrange the same 12 fighters and try again. Win two rounds to advance. Clear all five tiers to become Tournament champion.','开打前可以重抽。输了也能用原来的 12 人换个排法再战。每擂赢下两局就能晋级，连过五擂就是「群英魁首」。')}</p></div></div>
<figure class="plate arena-capture"><a href="media/arena-lineup.webp" class="scene-link" aria-label="${l('Enlarge the Tournament lineup','放大群英会排阵图')}"><img src="media/arena-lineup.webp" width="1040" height="700" loading="lazy" alt="${l('Three teams of four face a hidden lineup. Question marks stand in for the opponents.','三队各有四人，对手的头像全是问号。')}"><span aria-hidden="true">⤢</span></a><figcaption>${l('Tournament lineup: swap fighters between teams and rows before the first round.','群英会排阵：开打前可以换队、调前后排。')}</figcaption></figure></section>
<section class="scroll-chapter" aria-labelledby="gallery-title"><div class="section-title"><h2 id="gallery-title">${l('Screenshots','游戏截图')}</h2><span class="eyebrow">${l('Select to enlarge','点图放大')}</span></div>
<div class="plates">${galleryScenes.map(([id,en,cn,alt,cnAlt],i)=>`<figure class="plate"><a href="media/scenes/${id}.webp" class="scene-link" aria-label="${l('Enlarge','放大')} · ${l(en,cn)}">
<img src="media/scenes/${id}-960.webp" srcset="media/scenes/${id}-960.webp 960w, media/scenes/${id}.webp 2560w" sizes="(max-width: 760px) 95vw, (min-width: 1440px) 430px, 30vw" width="2560" height="1440" loading="lazy" alt="${l(alt,cnAlt)}"><span aria-hidden="true">⤢</span></a><figcaption><span>0${i+1}</span> ${l(en,cn)}</figcaption></figure>`).join('')}</div></section>
<div class="demo-info"><div><p class="eyebrow">${l('Traveler’s notes','旅人手记')}</p><h2>${l('Getting started','新手指南')}</h2></div><div><p>${l('Use A/D or the arrow keys to walk. Press E to interact and J to open your journal.','用 A / D 或方向键走路，按 E 互动，按 J 打开任务簿。')}</p>
<p>${l('The game saves automatically in this browser. Saves don’t sync across browsers or devices. Clearing site data or closing a private window can erase your progress.','游戏会在这个浏览器里自动存档。换浏览器或换设备，存档不会同步。清除网站数据或关闭无痕窗口，可能会丢失进度。')}</p>
<nav class="scroll-contents" aria-label="${l('Player guides','卷中客攻略')}"><a href="${href(guide,zh)}">${l('Open the tavern, hunt and recruit the Earth God','开酒馆、打猎、请土地公同行')}</a><a href="${href(offline,zh)}">${l('Install and play offline','安装与离线游玩')}</a><a href="${href(aoyi,zh)}">${l('Unlock and use ultimates','奥义怎么解锁、怎么放')}</a></nav>${action(game,play)}</div></div></div>
<a class="action floating-play" href="${game}" hidden>${play} ${arrow}</a>
${viewer}`);
  {
    const gameLink = `/${game}`;
    const titles = zh ? {
      [guide]: '《卷中客》新手攻略：从河岸到听潮酒馆',
      [offline]: '《卷中客》怎么离线玩？',
      [aoyi]: '《卷中客》的奥义怎么解锁、怎么放？'
    } : {
      [guide]: 'Guest of the Scroll: a beginner’s guide',
      [offline]: 'How to play Guest of the Scroll offline',
      [aoyi]: 'How to unlock and use ultimates in Guest of the Scroll'
    };
    const article = (id, description, sections) => {
      const title = titles[id];
      const more = Object.keys(titles).filter(other => other !== id);
      shell(id,{
        title,description,card:'share-juan.jpg',alt:l('Guest of the Scroll: a young traveler before an ink-wash landscape','《卷中客》：年轻旅人站在水墨山水前'),
        schema:self => ({'@type':'Article',headline:title,description,inLanguage:l('en','zh-Hans'),mainEntityOfPage:self,image:`${ORIGIN}media/share-juan.jpg`,author:organization})
      },`
<section class="scroll-head"><div class="wrap article-head"><a class="crumb" href="/${url('juan-zhong-ke')}">← ${l('About Guest of the Scroll','卷中客游戏介绍')}</a>
<p class="eyebrow">${l('Guest of the Scroll / Traveler’s notes','卷中客 / 旅人手记')}</p><h1>${title}</h1><p class="lede">${description}</p>${action(gameLink,play)}</div></section>
<article class="wrap journal article-journal">
<nav class="scroll-contents" aria-label="${l('In this guide','本文目录')}">${sections.map(([key,heading])=>`<a href="#${key}">${heading}</a>`).join('')}</nav>
${sections.map(([key,heading,body])=>`<section class="scroll-chapter" id="${key}"><h2>${heading}</h2>${body}</section>`).join('\n')}
<nav class="scroll-contents" aria-label="${l('Keep reading','继续阅读')}">${more.map(other=>`<a href="${href(other,zh)}">${titles[other]}<span class="article-link-tail">&nbsp;→</span></a>`).join('')}</nav>
<a class="crumb" href="/${url('juan-zhong-ke')}">← ${l('Back to Guest of the Scroll','回到卷中客游戏介绍')}</a></article>
<a class="action floating-play" href="${gameLink}" hidden>${play} ${arrow}</a>`);
    };
    const shot = (name,caption,alt) => {
      const src = `/media/juanzhongke-guide/${name}.webp`;
      return `<figure class="plate article-shot"><a href="${src}" class="scene-link" target="_blank" rel="noopener noreferrer" aria-label="${l('Open full image in a new tab: ','新标签页查看原图：')}${caption}"><img src="${src}" width="1280" height="720" loading="lazy" alt="${alt}"><span aria-hidden="true">⤢</span></a><figcaption>${caption}</figcaption></figure>`;
    };
    // Short looping clips; people who ask for reduced motion get a still frame instead.
    const clip = (name,width,height,caption,alt) => {
      const base = `/media/juanzhongke-guide/${name}`;
      return `<figure class="plate article-shot article-clip"><picture><source media="(prefers-reduced-motion: reduce)" srcset="${base}.webp"><img id="${name}-animation" src="${base}.webp" data-still-src="${base}.webp" data-animation-src="${base}.gif" width="${width}" height="${height}" loading="lazy" alt="${alt}"></picture><button class="article-clip-toggle" type="button" aria-controls="${name}-animation" hidden>${l('Play animation','播放动画')}</button><figcaption>${caption}</figcaption></figure>`;
    };
    const roster = (caption,alt) => `<figure class="plate article-shot article-clip"><img src="/media/juanzhongke-guide/aoyi-roster.webp" width="880" height="307" loading="lazy" alt="${alt}"><figcaption>${caption}</figcaption></figure>`;
    const shotNote = '<p><em>The screenshots show the game in Chinese. The instructions use the English button names.</em></p>';
    if (zh) {
    article(guide, '醒来后先往右走，去桥边找闻舟。等听潮酒馆开了张，就能去苇荡打猎，还能想办法请土地公同行。', [
      ['start','01 / 落笔入卷',`<ol>
<li>打开<a href="${gameLink}">《卷中客》</a>，点「新的旅程」。选好旅人，起个名字，点「落笔，入卷」。开场影片可以跳过。已有存档就选「继续旅程」。${shot('start','选好旅人后，可以在下方改名字。','旅人选择画面上有男主、女主、姓名栏和「落笔，入卷」按钮。')}</li>
<li>在河岸醒来后往右走，听土地公说完话。<p class="article-controls"><strong>电脑：</strong>按 <kbd>A</kbd> / <kbd>D</kbd> 或方向键走路，按住 <kbd>Shift</kbd> 跑，按 <kbd>E</kbd> 互动。<br><strong>手机和平板：</strong>按住「向左」或「向右」走，看到互动提示就点一下。</p></li>
</ol>`],
      ['road','02 / 和闻舟拆路障',`<ol>
<li>沿河岸往东走（画面右边），跟「桥边的行客」说话。选「一起拆了路障」，闻舟就加入了。</li>
<li>继续往右，选「拆路障」，在布阵画面点「开战」。第一仗只能手动打。轮到你的人出手时，点「攻击」或「技能」，再选目标。先集中火力打倒一个。赢了以后，闻舟会送你一张自动作战符，下一仗就能用。${shot('road-battle','速度条满了，就轮到这个人出手。','拆路障时轮到闻舟行动，指令栏里可以选攻击、反击、技能或防御。')}</li>
<li>继续往右，选「向东过桥 · 听潮河街」。</li>
</ol>`],
      ['tavern','03 / 送回补给，让酒馆开张',`<ol>
<li>酒馆门上还挂着「歇业」。从门口往右走几步，找柳掌柜，选「接下委托：去苇荡护送补给」。${shot('commission','柳掌柜就在酒馆右边。','柳掌柜的对话选项里有「接下委托：去苇荡护送补给」。')}</li>
<li>在河街东口选「去苇荡」。往右走，选「护送补给」。打倒所有敌人，或者护住补给箱，撑到接应的船靠岸，都算赢。这一仗可以点「自动」，用掉闻舟送的符。</li>
<li>打完往左走，选「向西 · 回听潮河街交差」。跟柳掌柜交完差，酒馆就开张了，不用再找开店按钮。往左走几步，选「听潮酒馆 · 进门到柜台」就能进店。</li>
</ol>`],
      ['hunt','04 / 去苇荡打猎',`<p>酒馆一开就能打猎，不用等土地公入队。</p><ol>
<li>从河街东口进苇荡，往右走一小段，找到「晃动的苇草 · 打猎」。</li>
<li>选「亲自出猎」开打，或选「暂不出猎」离开。${shot('hunting','青竹蛇有毒，赤链蛇会反击。','苇荡猎场的三个选项：亲自出猎、用符扫荡、暂不出猎。')}</li>
<li>亲自出猎赢过三场、升到 3 级后，就能「用符扫荡」。每次消耗一张自动作战符，只拿猎物，不涨经验。</li>
</ol>`],
      ['earth-god','05 / 请土地公同行',`<p>有土地公带路，就能用「穿」回到去过的地方。请他同行之前，得先打赢商站的收路使。</p><ol>
<li>想带个会疗伤的伙伴，可以先去河街找「弹琴的姑娘」，请阿绫入队。不带她也能继续。</li>
<li>穿过苇荡，在东口选「沿河岸往东 · 去商站」。往右走，找到「商站 · 收路使」。只要还有手下在场，收路使受到的伤害就减半。先打守卫和弩手，后排的弩手用远程攻击对付。击败三人后，你会拿到纸路契。</li>
<li>不用坐船。原路往西，经过苇荡、听潮河街，回到开场的河岸。选「问土地公」，等他说完话再选「请他同行」。以后点右上角的「穿」或按 <kbd>T</kbd> 就能传送。</li>
</ol>`]
    ]);
    article(offline, '想断网玩，先在游戏里下载离线资源。安装只会多一个启动图标，不会替你下载资源。平时用浏览器玩的话，可以跳过安装。', [
      ['install','01 / 添加游戏图标（可选）',`<p>联网打开<a href="${gameLink}">《卷中客》</a>，在标题画面点「安装与离线游玩」。已经进了游戏，就先点右上角的「设」。</p>
<aside class="article-safety"><strong>Safari 存档提醒：</strong>从主屏幕或程序坞打开的游戏，和 Safari 网页版不共用存档。要接着原来的进度玩，请留在原来的 Safari 标签页，直接<a href="#download">下载离线资源</a>。第一次玩，可以先添加图标，再从图标打开游戏，下载离线资源。</aside>
<ul><li><strong>电脑 Chrome / Edge：</strong>面板里出现「安装《卷中客》」就点它，然后确认。地址栏的安装图标、浏览器菜单里的安装也都行。</li>
<li><strong>安卓 Chrome：</strong>用游戏里的安装按钮，或者 Chrome 菜单里的「安装应用」。有些版本把它放在「添加到主屏幕」下面。</li>
<li><strong>iPhone / iPad：</strong>用 Safari 打开游戏，点「分享」，选「添加到主屏幕」，再点「添加」。</li>
<li><strong>Mac Safari：</strong>「文件」菜单里有「添加到程序坞」的话，选它。</li></ul>
<p>没看到安装按钮？直接在浏览器里下载离线资源就行。</p>`],
      ['download','02 / 联网下载离线资源',`<ol>
<li>用平时玩游戏的浏览器或应用打开《卷中客》。别用无痕窗口，关掉后存档和下载的文件都可能丢失。</li>
<li>在标题画面或右上角的「设」里点「安装与离线游玩」。装好应用后，这一项可能叫「离线游玩」。</li>
<li>点「下载离线资源」。下载内容包括开场影片，建议连上 Wi-Fi。关掉下载面板可以接着玩。关掉游戏可能会暂停下载，下次打开时点「继续下载」。</li>
<li>如果看到「离线资源已下载」并提示重开，关掉所有《卷中客》窗口，再从原网址或图标打开。<strong>看到「可完整离线游玩」就可以断网了。</strong></li>
</ol>`],
      ['check','03 / 断网试一次',`<ol>
<li>关掉游戏，断开网络，用刚才的浏览器或图标重新打开游戏。有存档就点「继续旅程」，看看能不能接着玩。</li>
<li>如果提示「尚未下载完整」，重新联网，回到刚才的浏览器或应用里点「继续下载」。</li>
</ol><p><strong>存档和离线资源</strong></p><ul>
<li>存档和离线资源不会同步到其他浏览器或设备。清除浏览器的网站数据会把两者一起删掉。</li>
<li>游戏里的「清除离线资源」只删下载的内容，存档和设置都还在。</li>
<li>浏览器偶尔会自己回收离线资源。遇上了，联网重新下一次。</li>
</ul>`]
    ]);
    article(aoyi, '主角打赢第一仗就能学会「飞白」，伙伴要先晋级。每场战斗中，奥义要等到角色自己的第 3 回合才能用。', [
      ['what','01 / 谁会奥义？',`<p>奥义就是大招。主角有「飞白」和「点睛」两招，另外八位伙伴各有一招。</p>
<p>翻开随行名册，看人物左上角有没有「奥」字。红色表示已经解锁，灰色表示还没解锁。布阵和群英谱里也有这个标记。</p>
${roster('小满和闻舟已经解锁了奥义，阿绫还要先晋级。','随行名册里，小满和闻舟的「奥」字是红色的，阿绫的是灰色的。')}`],
      ['unlock','02 / 怎么解锁',`<p><strong>主角：</strong>打赢第一场仗就有「飞白」。升到 8 级再解锁「点睛」。</p>
<p><strong>伙伴：</strong>晋一阶就行，不用打二阶切磋。听潮酒馆开张后，在柜台点「翻名册」，再点伙伴的头像。「晋级」一栏会列出还缺什么。</p>
<h3>以闻舟的「借道」为例</h3>
<ol>
<li>带闻舟上阵，升到 3 级。用符扫荡不涨经验。</li>
<li>去<a href="${href(guide,zh)}#hunt">苇荡打猎</a>，赢一场能拿 2 份蛇皮。攒够 <strong>3 份蛇皮</strong>，在名册里选闻舟，点「交付委托」，完成「给河街挑夫缝三双草鞋」。</li>
<li>准备一瓶<strong>中级或更好的姜火烧</strong>。在柜台点「去酒窖酿酒」，选姜火烧，再点「手动控火」。如果只酿出普通的，下一缸选「自动酿酒」就能酿出中级。走完两段路，酒就会上架。点「留」把它留给闻舟，客人就不会喝掉了。</li>
</ol>
<p>都齐了就在名册里点「敬心头好晋级」。闻舟喝掉那瓶酒，晋为「游侠」，「借道」就到手了。</p>
<h3>其他伙伴要交什么、喝什么？</h3>
<p>也是先到 3 级，交了材料再晋级。下面的酒都要中级或更好。</p>
<ul>
<li><strong>阿绫（三叠）：</strong>上品蛇胆 ×1，桂花酿。</li>
<li><strong>石阙（劈山）：</strong>蛇皮 ×2，姜火烧。</li>
<li><strong>凌朔（越守）：</strong>苇露 ×2，米醇。</li>
<li><strong>白术（千金方）：</strong>苇露 ×2，回甘胆酒。</li>
<li><strong>卫九（翻盘）：</strong>蛇皮 ×2，米醇。</li>
<li><strong>醒木（第七回）：</strong>燕翎 ×2，桂花酿。</li>
<li><strong>誊录官（朱批）：</strong>旧铜扣 ×2，米醇。</li>
</ul>
<p>酒窖里找不到回甘胆酒？等程行商到店，在「行商」那页花 8 文买「胆酒方」。赢了赤袖的切磋也能拿到这个方子。</p>`],
      ['when','03 / 什么时候能放',`<p>每场战斗重新计数。比如闻舟第 3 次行动时用了「借道」，下一次就要等到他第 6 次行动。每次都马上用，最早能在自己的第 3、6、9 回合各放一次。</p>
<p>昏睡的回合也算，坐在替补席上还没上场时不算。奥义可以留着，但不能攒两次连着放。</p>
<p>看名字下方的倒计时。「奥 · 2 回合」表示还差两回合。能用时，这里会变成红色的「奥 · 可用」，角色头上也会显示「奥义可用」。每场第一次能用时，战报还会提醒你。</p>
${clip('aoyi-trigger',720,216,'名牌变成「奥 · 可用」，指令栏多出「奥义」，点它再选目标。','战斗中小满的名牌显示奥义可用，点下指令栏里的奥义，再选择一名敌人。')}`],
      ['how','04 / 怎么放',`<ol>
<li>轮到这个角色时，点指令栏里的「奥义」，或按 <kbd>6</kbd>。队里有替补时改按 <kbd>7</kbd>。</li>
<li>主角两招都学会后，先在列表里选一招，也可以按对应的数字键。</li>
<li>单体攻击要选目标。比如看到「飞白落在谁身上？」，就点想打的敌人。群攻和给全队用的奥义会直接施放。选错了可以按 <kbd>Esc</kbd> 返回。</li>
</ol>
<p>每场第一次放奥义有角色特写，约 4 秒。之后省去特写，约 2 秒。点一下画面或按任意键都能跳过。如果在系统设置里开启了「减少动态效果」，游戏只会显示最后一帧画面和招式名。</p>
<p>开了自动作战，奥义一好就会用。</p>
${clip('aoyi-feibai',480,270,'飞白：小满出场，一笔写出白虎。','飞白的奥义演出：小满的特写，飞白两个字，随后一只水墨白虎扑向敌人。')}`],
      ['list','05 / 十招一览',`<ul>
<li><strong>飞白（主角）：</strong>对一个敌人连砍三笔，分别是 0.9、0.9 和 1.2 倍攻击。无视防御，必中，也不会招来反击。</li>
<li><strong>点睛（主角，8 级）：</strong>对所有敌人造成 1.4 倍攻击的伤害，无视防御，必中。速度最快的敌人行动条后退 50%，其余敌人后退 30%。和「飞白」共用冷却时间。</li>
<li><strong>借道（闻舟）：</strong>连续穿过同一个敌人三次，每次 0.8 倍攻击，第三下无视防御。接下来第一个攻击闻舟的人，一定会被他反击。</li>
<li><strong>三叠（阿绫）：</strong>每位队友恢复自身最大生命的 25%（至少 10 点）和 1 点灵力，同时解毒。</li>
<li><strong>劈山（石阙）：</strong>劈敌方前排，1.5 倍攻击。前排没倒的话，余势扫到后排，0.5 倍。每打中一个人，石阙自己得 8 点护盾。</li>
<li><strong>越守（凌朔）：</strong>给全队加护盾，护盾值是每个人最大生命的 20%。</li>
<li><strong>千金方（白术）：</strong>全队各自恢复最大生命的 35%，解除中毒和昏睡。</li>
<li><strong>翻盘（卫九）：</strong>重击一个敌人。卫九自己血越少，打得越重，从 1.2 倍到 3 倍攻击。</li>
<li><strong>第七回（醒木）：</strong>重击一个敌人，造成 1.6 倍攻击的伤害，行动条后退 50%。不能打断对方的招牌招式。</li>
<li><strong>朱批（誊录官）：</strong>全队解除封技，每人得 8 点护盾。</li>
</ul>
${clip('aoyi-jiedao',480,270,'借道：闻舟化成鲲，卷着浪从敌阵里穿过去。','借道的奥义演出：闻舟的特写之后，一条水墨大鱼卷着浪花冲过敌人。')}
${clip('aoyi-sandie',480,270,'三叠：阿绫一曲，白鹤飞过全队。','三叠的奥义演出：阿绫抱琴的特写之后，几只白鹤飞过己方队伍。')}`],
      ['notes','06 / 奥义的限制',`<ul>
<li>遇到会用招牌招式的高手，一招奥义最多打掉对方 20% 的生命。</li>
<li>对方正在蓄力时，奥义不能打断招牌招式。</li>
<li>群英会里不能用奥义。</li>
</ul>`]
    ]);
    } else {
      article(guide, 'Start at the riverbank and head right to meet Wen Zhou. Once you’ve reopened Tidewatch Tavern, you can hunt in Reed Marsh and work on getting the Earth God to join you.', [
        ['start','01 / Enter the scroll',`${shotNote}<ol>
<li>Open <a href="${gameLink}">Guest of the Scroll</a>. The game uses your browser’s language by default. You can change it under “Language” on the title screen.</li>
<li>Choose “New journey”, pick a traveler, enter a name and select “Enter the scroll”. You can skip the opening film. If you have a save, choose “Continue” instead.${shot('start','You can change the name below the portraits.','The traveler selection screen shows two portraits, a name field and the Enter the scroll button.')}</li>
<li>When you wake up on the riverbank, walk right to meet the Earth God.<p class="article-controls"><strong>Keyboard:</strong> Walk with <kbd>A</kbd> / <kbd>D</kbd> or the arrow keys. Hold <kbd>Shift</kbd> to run and press <kbd>E</kbd> to interact.<br><strong>Phone or tablet:</strong> Hold Left or Right to walk. Tap the prompt to interact.</p></li>
</ol>`],
        ['road','02 / Clear the roadblock with Wen Zhou',`<ol>
<li>Head east (right) along the river. Talk to the “Traveler by the bridge” and choose “Clear the roadblock together”. Wen Zhou joins you.</li>
<li>Keep walking right. Select “Clear the roadblock”, then “Fight” on the formation screen. You’ll fight this first battle manually. When a turn bar fills, choose “Attack” or “Skills” and pick a target. Focus on one enemy at a time. After you win, Wen Zhou gives you an Auto-battle Talisman for the next fight.${shot('road-battle','A full turn bar means it’s your turn to act.','Wen Zhou can attack, counter, use a skill or defend during the roadblock battle.')}</li>
<li>Head right and select “Cross east · Tidewatch Street”.</li>
</ol>`],
        ['tavern','03 / Reopen Tidewatch Tavern',`<ol>
<li>The sign on the tavern door still says “Closed”. Walk a few steps to the right, talk to Innkeeper Liu and choose “Accept errand: Escort supplies through Reed Marsh”.${shot('commission','Innkeeper Liu has your first errand.','The first dialogue option is to escort supplies through Reed Marsh.')}</li>
<li>Select “To Reed Marsh” at the east end of the street. Walk right to “Escort supplies”. You can win by defeating all the enemies or protecting the crate until the boat arrives. To let your party fight on its own, select “Auto” and use Wen Zhou’s talisman.</li>
<li>Head left and choose “West · Report back on Tidewatch Street”. The tavern opens as soon as you report back to Innkeeper Liu. There’s no separate button to open it. Walk a few steps left and select “Tidewatch Tavern · Go in to the counter”.</li>
</ol>`],
        ['hunt','04 / Hunt in Reed Marsh',`<p>You can hunt as soon as the tavern opens. You don’t need the Earth God in your party.</p><ol>
<li>Enter Reed Marsh from the east end of Tidewatch Street. Walk a little way to the right until you see “Rustling reeds · Hunt”.</li>
<li>Choose “Hunt in person” to fight or “Skip the hunt” to leave.${shot('hunting','Bamboo Vipers can poison you. Red-banded Snakes counterattack.','The hunting menu offers Hunt in person, Talisman sweep and Skip the hunt.')}</li>
<li>“Talisman sweep” unlocks once you reach level 3 and win three hunts in person. Each sweep costs one Auto-battle Talisman. You get the loot but no XP.</li>
</ol>`],
        ['earth-god','05 / Invite the Earth God along',`<p>The Earth God unlocks Burrow travel, a shortcut to places you’ve already visited. First, you’ll need to beat the Toll Collector at the Trading Post.</p><ol>
<li>If you’d like a healer, talk to the “Girl with a zither” on Tidewatch Street and invite A Ling to join you. This step is optional.</li>
<li>Cross Reed Marsh and take the east exit, “East along the river · To the Trading Post”. Walk right to “Trading Post · Toll Collector”. He takes half damage while either of his allies is still standing. Deal with the guard and crossbowman first. Use ranged attacks to reach the crossbowman in the back row. Defeat all three to get the Paper-road Deed.</li>
<li>Skip the boat. Walk west through Reed Marsh and Tidewatch Street to the riverbank where you started. Choose “Talk to the Earth God”, then “Invite him along”. Press <kbd>T</kbd> or tap the new “T” button at the top right to travel.</li>
</ol>`]
      ]);
      article(offline, 'To play offline, download the game files while you’re online. Installing the game adds a launch icon, but doesn’t download those files. You can skip installation and play offline in your browser.', [
        ['install','01 / Add a launch icon (optional)',`<p>While online, open <a href="${gameLink}">Guest of the Scroll</a>. Choose “Install &amp; play offline” on the title screen. During a game, you’ll find it under ⚙ Settings at the top right.</p>
<aside class="article-safety"><strong>Safari saves:</strong> The game you open from the Home Screen or Dock has a separate save from the one in Safari. To keep your progress, stay in your usual Safari tab and <a href="#download">download the offline files there</a>. If you’re starting fresh, you can add the icon first, then open the game from it to download the files.</aside>
<ul><li><strong>Chrome / Edge on a computer:</strong> if the panel shows “Install Guest of the Scroll”, click it and confirm. The install icon in the address bar or the browser menu works too.</li>
<li><strong>Chrome on Android:</strong> use the game’s install button, or “Install app” in Chrome’s menu. Some versions hide it under “Add to Home screen”.</li>
<li><strong>iPhone / iPad:</strong> open the game in Safari, tap Share, pick “Add to Home Screen”, then “Add”.</li>
<li><strong>Safari on Mac:</strong> if the File menu has “Add to Dock”, use that.</li></ul>
<p>If there’s no install button, download the files in your browser instead.</p>`],
        ['download','02 / Download the offline files',`<ol>
<li>While online, open Guest of the Scroll in the browser or app you plan to play in. Avoid private windows. Closing one can erase both your saves and your downloads.</li>
<li>Choose “Install &amp; play offline” on the title screen or under ⚙ Settings. In the installed app, look for “Offline play”.</li>
<li>Choose “Download offline files”. The download includes the opening film, so use Wi-Fi if you can. You can close the panel and keep playing. Closing the game may pause the download. Choose “Resume download” next time to pick up where you left off.</li>
<li>If the game asks you to reopen it, close all Guest of the Scroll windows and open the same address or icon again. <strong>Wait for “Ready for offline play” before you disconnect.</strong></li>
</ol>`],
        ['check','03 / Try it offline',`<ol>
<li>Close the game, disconnect from the internet and reopen the game in the same browser or from the same icon. If you have a save, choose “Continue” to make sure it loads.</li>
<li>If the download is incomplete, reconnect and choose “Resume download” in the same browser or app.</li>
</ol><p><strong>Your saves and offline files</strong></p><ul>
<li>Neither syncs across browsers or devices. Clearing your browser’s site data deletes both.</li>
<li>To remove the download but keep your saves and settings, use “Clear offline files” in the game.</li>
<li>Browsers sometimes remove offline files to free up space. If that happens, reconnect and download them again.</li>
</ul>`]
      ]);
      article(aoyi, 'Your traveler learns Flying White after the first win. Companions need a promotion first. In each battle, an unlocked ultimate is ready on that character’s third turn.', [
        ['what','01 / Who has an ultimate?',`${shotNote}<p>An ultimate is a character’s most powerful move. The traveler learns two, Flying White and Dragon’s Eye. Eight companions have one each.</p>
<p>Open the Party roster and look for a “U” in the top left of each portrait (奥 in Chinese). Red means unlocked, gray means locked. You’ll see the same badge in Formation and the Character collection.</p>
${roster('Xiaoman and Wen Zhou have unlocked their ultimates. A Ling still needs her first promotion.','Xiaoman and Wen Zhou have red ultimate badges. A Ling’s is gray.')}`],
        ['unlock','02 / How to unlock them',`<p><strong>Traveler:</strong> Win your first battle to unlock Flying White. Reach level 8 to unlock Dragon’s Eye.</p>
<p><strong>Companions:</strong> Only the first promotion counts. You don’t need the tier 2 spar. Once Tidewatch Tavern opens, choose “View roster” at the counter and select a companion’s portrait. Under “Promotion”, look for “Still needed:” to see what you’re missing.</p>
<h3>Example: Wen Zhou’s Passing Through</h3>
<ol>
<li>Take Wen Zhou into battle until he reaches level 3. Talisman sweeps don’t earn XP.</li>
<li>Collect <strong>3 Snakeskin</strong>. Each successful <a href="${href(guide,zh)}#hunt">hunt in Reed Marsh</a> gives you 2. Select Wen Zhou in the roster and choose “Deliver request” to complete “Weave three pairs of straw sandals for the Tidewatch Street porters”.</li>
<li>Brew a bottle of <strong>Ginger Fire, Fine quality or better</strong>. At the counter, choose “Brew in cellar”, select Ginger Fire and use “Manual heat”. If you get Common, use “Auto-brew” on the next batch for Fine. The wine goes on the shelf after two legs of your journey. Select “Keep” to save it for Wen Zhou instead of serving it to guests.</li>
</ol>
<p>Back in the roster, select “Offer favorite to promote”. Wen Zhou drinks the wine, becomes a Wandering Knight and learns Passing Through.</p>
<h3>What do the other companions need?</h3>
<p>Each companion needs to reach level 3, hand in the listed materials and receive a favorite wine of Fine quality or better.</p>
<ul>
<li><strong>A Ling (Three Refrains):</strong> Fine Snake Gall ×1, Osmanthus Wine.</li>
<li><strong>Shi Que (Mountain Splitter):</strong> Snakeskin ×2, Ginger Fire.</li>
<li><strong>Ling Shuo (Hold the Pass):</strong> Reed Dew ×2, Mellow Rice Wine.</li>
<li><strong>Bai Zhu (Priceless Remedy):</strong> Reed Dew ×2, Bittersweet Gall Wine.</li>
<li><strong>Wei Jiu (Turn the Tables):</strong> Snakeskin ×2, Mellow Rice Wine.</li>
<li><strong>Xing Mu (Chapter Seven):</strong> Swallow Feather ×2, Osmanthus Wine.</li>
<li><strong>Registrar (Vermilion Decree):</strong> Old Brass Buckle ×2, Mellow Rice Wine.</li>
</ul>
<p>To brew Bittersweet Gall Wine, buy the “Gall wine recipe” for 8 coins on the “Merchant” tab when Merchant Cheng visits, or win a spar against Chi Xiu.</p>`],
        ['when','03 / When is it ready?',`<p>Count each character’s own turns, starting over every battle. If Wen Zhou uses Passing Through on his third turn, he can use it again on his sixth, then his ninth.</p>
<p>Turns spent asleep still count. Time in reserve before joining the fight doesn’t. You can hold an ultimate for later, but you can’t save up a second use.</p>
<p>Look below the character’s name. “Ult · 2” means two turns to go. When the countdown ends, you’ll see “Ult · Ready” in red and “Ult ready” above the character. The battle log also marks the first time it’s ready each fight.</p>
${clip('aoyi-trigger',720,216,'When you see “Ult · Ready”, choose “Ultimate” and pick a target.','Xiaoman’s ultimate is ready. The player selects the Ultimate command, then an enemy.')}`],
        ['how','04 / How to use one',`<ol>
<li>On the character’s turn, choose “Ultimate” in the command bar or press <kbd>6</kbd>. If you have someone in reserve, press <kbd>7</kbd> instead.</li>
<li>If the traveler knows both ultimates, choose one from the list or press its number key.</li>
<li>For a single-target attack, select an enemy when prompted. Attacks that hit all enemies and moves that help the whole party take effect immediately. Press <kbd>Esc</kbd> to go back while choosing a target.</li>
</ol>
<p>The first ultimate in each battle takes about 4 seconds, including a character close-up. Later ones skip the close-up and take about 2 seconds. Click or press any key to skip the animation. With reduced motion enabled on your device, you’ll see a still image and the move’s name instead.</p>
<p>Auto-battle uses an ultimate as soon as it’s ready.</p>
${clip('aoyi-feibai',480,270,'Flying White: Xiaoman steps up and paints a white tiger in one stroke.','Flying White’s ultimate scene: a close-up of Xiaoman, the move’s name, then an ink-wash white tiger leaping at the enemy.')}`],
        ['list','05 / All ten ultimates',`<ul>
<li><strong>Flying White (traveler):</strong> Slashes one enemy three times for 0.9×, 0.9× and 1.2× Attack. Ignores defense, never misses and can’t trigger a counter.</li>
<li><strong>Dragon’s Eye (traveler, level 8):</strong> Hits every enemy for 1.4× Attack. Ignores defense and never misses. Pushes enemy turn bars back 30%, or 50% for the fastest enemy. Shares a cooldown with Flying White.</li>
<li><strong>Passing Through (Wen Zhou):</strong> Hits one enemy three times for 0.8× Attack per hit. The third hit ignores defense. Wen Zhou is guaranteed to counter the next attacker.</li>
<li><strong>Three Refrains (A Ling):</strong> Heals the whole party for 25% of max HP (at least 10). Cures poison too, and everyone gets 1 Spirit back.</li>
<li><strong>Mountain Splitter (Shi Que):</strong> Smashes the enemy front row for 1.5× Attack. If anyone up front is still standing, the follow-through spills into the back row for 0.5×. Shi Que gets 8 shield for every enemy he hits.</li>
<li><strong>Hold the Pass (Ling Shuo):</strong> Shields the whole party. Each shield is worth 20% of that ally’s own max HP.</li>
<li><strong>Priceless Remedy (Bai Zhu):</strong> Heals the whole party for 35% of max HP and clears poison and sleep.</li>
<li><strong>Turn the Tables (Wei Jiu):</strong> Hits one enemy for 1.2× to 3× Attack. The lower Wei Jiu’s HP, the harder the hit.</li>
<li><strong>Chapter Seven (Xing Mu):</strong> Hits one enemy for 1.6× Attack and pushes their turn bar back 50%. It won’t interrupt a signature move.</li>
<li><strong>Vermilion Decree (Registrar):</strong> Clears skill seals off the whole party and gives everyone 8 shield.</li>
</ul>
${clip('aoyi-jiedao',480,270,'Passing Through: Wen Zhou turns into a giant fish and rides a wave through the enemy ranks.','After a close-up of Wen Zhou, a huge ink-wash fish crashes through the enemies in a spray of waves.')}
${clip('aoyi-sandie',480,270,'Three Refrains: A Ling plays, and white cranes sweep over the team.','Three Refrains’ ultimate scene: after a close-up of A Ling holding her zither, white cranes fly over the party.')}`],
        ['notes','06 / Limits on ultimates',`<ul>
<li>Bosses with signature moves lose at most 20% of their HP to a single ultimate.</li>
<li>If a boss is charging up a signature move, your ultimate won’t interrupt it.</li>
<li>You can’t use ultimates in the Tournament.</li>
</ul>`]
      ]);
    }
  }
  shell('about',{
    title:l('About angGoGo Studio (昂狗狗工作室) - Indie game studio','关于昂狗狗工作室 - 独立游戏工作室'),
    description:studioSummary,
    searchDescription:l(`angGoGo Studio (昂狗狗工作室) is an indie studio making Windows and web games, including Fair & Square Pickleball Tournament and ${ariName}.`,studioSummary),
    keywords:l(['angGoGo Studio','昂狗狗工作室','indie game studio'],['昂狗狗工作室','独立游戏工作室','angGoGo Studio']),
    schema:self => ({'@graph':[
      {'@type':'AboutPage',name:l('About angGoGo Studio','关于昂狗狗工作室'),url:self,mainEntity:{'@id':organization['@id']}},
      {...organization,description:studioSummary}
    ]})
  },`
<section class="about-head"><div class="wrap about-grid"><div><a class="crumb" href="${url('home')}">← ${games}</a>
<p class="eyebrow">${l('About the studio','关于工作室')}</p><h1>${l('angGoGo Studio','昂狗狗工作室')}<small lang="${zh ? 'en' : 'zh-CN'}">${l('昂狗狗工作室','angGoGo Studio')}</small></h1>
<p class="lede">${l('We’re the indie game studio that gave a goose a frying pan and let him play pickleball.','我们是一家独立游戏工作室。让一只鹅拿平底锅打匹克球，就是我们的主意。')}</p>
<p class="about-note">${escape(studioSummary)}</p>
<p class="about-note">${l('We hope you’re in a better mood when you close the game than when you opened it.','希望你关掉游戏时，心情比打开前好一点。')}</p>
<p class="about-next">${l('Our games:','我们的游戏：')} <a href="${url('pickleball')}">${l('Fair &amp; Square','公平对决')}</a> <span aria-hidden="true">·</span> <a href="${url('juan-zhong-ke')}">${l('Guest of the Scroll','卷中客')}</a> <span aria-hidden="true">·</span> <a href="${url('ari-sam')}">Ari &amp; Sam</a></p>
<p class="about-next">${l('Official profiles:','官方频道：')} <a href="${youtube}" rel="noreferrer">YouTube</a></p></div>
<div class="about-dog"><img src="media/bulldog-eyeless.webp" width="639" height="800" alt="${dogAlt}">${eyes}</div></div></section>
<section class="wrap contact-section" aria-labelledby="contact-title">
<div><p class="eyebrow">${l('Get in touch','联系我们')}</p><h2 id="contact-title">${l('Send us a note','给我们留言')}</h2>
<p class="about-note">${l('Found a bug, have an idea or just want to say hi? Pick a topic and write to us.','遇到问题、有建议，或者只是想聊两句？选个主题，给我们留言就行。')}</p></div>
<form class="contact-form" action="/api/contact" method="post">
<label for="contact-topic">${l('Topic','主题')}</label>
<select id="contact-topic" name="topic" required><option value="" selected disabled>${l('Choose a topic','请选择主题')}</option><option value="pickleball">${pName}</option><option value="juan-zhong-ke">${jName}</option><option value="ari-sam">${escape(ariTitle)}</option><option value="other">${l('Other','其他')}</option></select>
<label for="contact-name">${l('Name','称呼')}</label><input id="contact-name" name="name" autocomplete="name" maxlength="64" required>
<label for="contact-email">${l('Email','电子邮箱')}</label><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required>
<label for="contact-message">${l('Message','留言')}</label><textarea id="contact-message" name="message" rows="6" maxlength="4000" required></textarea>
<div class="contact-trap" aria-hidden="true"><label for="contact-website">Website</label><input id="contact-website" name="website" tabindex="-1" autocomplete="off"></div>
<p class="contact-privacy">${l('We use Brevo to send your name, email address, topic and message to our shared NearbyGame inbox so we can reply.','我们通过 Brevo 将你的称呼、邮箱、主题和留言发送到团队共用的 NearbyGame 邮箱，以便回复你。')}</p>
<button class="action" type="submit" disabled>${l('Send message','发送留言')}</button>
<p class="contact-status" role="status" aria-live="polite" data-sending="${l('Sending…','正在发送…')}" data-success="${l('Message sent. Thanks for writing!','留言已发送，谢谢你！')}" data-error="${l('We couldn’t send your message. Try again or email hello@nearbygame.com.','留言没发出去。请重试，或发邮件到 hello@nearbygame.com。')}" data-rate="${l('Please wait a minute before sending another message.','请等一分钟再发。')}"></p>
<noscript><p>${l('Turn on JavaScript to send this form, or email','请启用 JavaScript 后再留言，或发邮件到')} <a href="mailto:hello@nearbygame.com">hello@nearbygame.com</a>${l('.','。')}</p></noscript>
</form></section>`);
  if (!zh) shell('404',{title:'Page not found · 页面不存在',description:'This page doesn’t exist. 页面不存在。'},`
<section class="about-head"><div class="wrap about-grid"><div><p class="eyebrow">404 · <span lang="zh-CN">页面不存在</span></p>
<h1>Page not found<small lang="zh-CN">这一页走丢了</small></h1>
<p class="lede">The dog sniffed everywhere, but this page isn’t here. <span lang="zh-CN">狗狗到处闻了闻，还是没找到这一页。</span></p>
<p class="about-next"><a href="${href('home',false,'/')}">Studio home</a> <span aria-hidden="true">·</span> <a href="${href('pickleball',false,'/')}">Fair &amp; Square</a> <span aria-hidden="true">·</span> <a href="${href('juan-zhong-ke',false,'/')}">Guest of the Scroll</a> <span aria-hidden="true">·</span> <a href="${href('ari-sam',false,'/')}">Ari &amp; Sam</a></p>
<p class="about-next" lang="zh-CN"><a href="${href('home',true,'/')}">中文首页</a> <span aria-hidden="true">·</span> <a href="${href('pickleball',true,'/')}">公平对决</a> <span aria-hidden="true">·</span> <a href="${href('juan-zhong-ke',true,'/')}">卷中客</a> <span aria-hidden="true">·</span> <a href="${href('ari-sam',true,'/')}">Ari &amp; Sam 决战 AI 末日</a></p></div>
<div class="about-dog"><img src="/media/bulldog-eyeless.webp" width="639" height="800" alt="${dogAlt}">${eyes}</div></div></section>`);
}

// page-dates.json keeps each page's first publication and its last content change (title, description or body), in UTC.
const datesFile = new URL('page-dates.json',import.meta.url);
const dates = JSON.parse(await readFile(datesFile,'utf8').catch(() => '{}'));
delete dates['play/juan-zhong-ke/index.html'];
const now = new Date().toISOString().replace(/\.\d+Z$/,'Z');
for (const {file,hash} of pages) {
  const entry = dates[file] ??= {hash:'',published:now,updated:now};
  if (entry.hash !== hash) Object.assign(entry,{hash,updated:now});
}
const indexed = pages.filter(page => page.index);
const latest = indexed.map(({file}) => dates[file].updated).sort().at(-1);
for (const {file,render} of pages) {
  const output = new URL(file,site);
  if (file.includes('/')) await mkdir(new URL('.',output),{recursive:true});
  await writeFile(output,render({...dates[file],latest}));
}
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
