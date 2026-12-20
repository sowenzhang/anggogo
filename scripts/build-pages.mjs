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
const fullPrice = '9.99';
const scenes = [
  ['street', 'The lights of Tīngcháo Tavern', '听潮酒馆，灯火初上', 'Outside the tiled tavern on River Street.', '河街上，旅人站在听潮酒馆门前。'],
  ['riverbank', '“Another one.”', '「……又来了一个。」', 'The earth god greets a newcomer on the riverbank.', '土地公在河岸迎来一位新旅人。'],
  ['cellar', 'Learn how to make wine', '柜台前的酒客', 'An illustrated guest and dialogue choices inside the tavern.', '酒馆里，酒客讲述往事，等待旅人回应。'],
  ['spring', 'Look for new direction at Springwater Town', '春水镇的一盏茶', 'A tea pavilion overlooking an open lake at sunset.', '落日下，湖畔亭边的一盏茶。'],
  ['ferry', 'The ferry in the rain', '雨中的旧渡口', 'The traveler visits the ferry landing from an earlier year.', '旅人来到旧年烟雨中的渡口。'],
  ['snow', 'Wind at the mountain pass', '风口驿站', 'A traveler at the snowy mountain pass.', '旅人沿着雪路来到风口驿站。']
];
const chapters = [
  [0, 'Story', '故事', 'Chairman Growl', '熊主席', 'courtside', 'Return the ball with a folding chair. Two bounces on the other side win the point.', '折叠椅也是球拍。让球在对方场地弹两次，才能拿下这一分。'],
  [11, 'Compete', '竞技', 'Sir Ribbit', '青蛙骑士', 'rally-compete', 'Mix backspin with a sideline monkey. Win two rounds to take the match.', '招牌下旋球搭配场边的猴子，先赢两局就能拿下比赛。'],
  [21, 'Dojo exhibition', '道场表演赛', 'Honkenstein', '铁锅鹅', 'rally-dojo', 'Spend a full Power bar to call the flock. A knockdown alone doesn’t score.', '蓄满能量，召来鹅群助阵。只撞倒对手可不算得分。']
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
  const jName = l('Guest of the Scroll · 卷中客','卷中客');
  const games = l('Our games','工作室游戏');
  const studio = l('angGoGo Studio','昂狗狗工作室');
  const play = l('Play free in browser','免费在线玩');
  const action = (href,label,extra='') => `<a class="action" href="${href}" ${extra}>${label} ${arrow}</a>`;
  const demo = action(demoStore,l('Free Demo','免费试玩版'));
  const purchase = action(fullStore,l(`Buy full game · US$${fullPrice}`,`购买完整版 · US$${fullPrice}`));
  const dark = id => id === 'home' || id === 'about' || id === '404';
  const studioCard = l('The angGoGo Studio bulldog, head tilted and tongue out','昂狗狗工作室的斗牛犬，歪着头吐着舌头');
  function shell(id,{title,description,searchTitle,searchDescription = description,keywords = [],card = 'share-studio.jpg',alt = studioCard,schema},content) {
    const file = filename(id,zh);
    const article = isJuanArticle(id);
    const root = id === '404' || article ? '/' : '';
    const go = target => href(target,zh,root);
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
<header class="mast"><div class="wrap bar"><a class="brand" href="${go('home')}" aria-label="${studio}"><img src="${root}media/brand-${dark(id) ? 'house' : 'night'}.jpg" width="200" height="250" alt=""><span>angGoGo<small>STUDIO</small></span></a>
${id === 'home' ? `<span class="house-sign">${l('Independent game studio','独立游戏工作室')}</span>` : ''}<nav aria-label="${l('Studio navigation','工作室导航')}"><a href="${go('home')}"${id === 'home' ? ' aria-current="page"' : ''}>${l('Games','游戏')}</a><a href="${go('about')}"${id === 'about' ? ' aria-current="page"' : ''}>${l('About','关于我们')}</a></nav>
<div class="language" role="group" aria-label="${l('Language','页面语言')}">${[false,true].map(c=>`<a href="${href(id === '404' ? 'home' : id,c,root)}" lang="${c?'zh-CN':'en'}" hreflang="${c?'zh-Hans':'en'}"${id !== '404' && c===zh?' aria-current="page"':''}>${c?'中文':'EN'}</a>`).join('')}</div>
</div></header><main id="main">${content}</main>
<footer><div class="wrap foot"><span><strong>angGoGo Studio</strong> <span lang="zh-CN">昂狗狗工作室</span></span>
<nav class="footer-links" aria-label="${l('Footer links','页脚链接')}"><a href="https://minibreaks.io/" rel="noreferrer">minibreaks.io</a><a href="https://nearbygame.com/" rel="noreferrer">nearbygame.com</a>
<a href="${id === 'home' ? '#top' : go('home')+'#games'}">${id === 'home' ? l('Back to top ↑','回到顶部 ↑') : l('← Back to our games','← 返回工作室游戏')}</a></nav></div></footer></body></html>`});
  }
  const back = `<button type="button" class="back-dog" data-home>← ${l('Back to the dog','回到狗狗身边')}</button>`;
  const dogAlt = l('The studio bulldog, head tilted and tongue out','歪着头、吐着舌头的工作室斗牛犬');
  // Pupils and lids for the eyeless artwork: studio.css places them, studio.js makes them follow the pointer.
  const eyes = '<span class="eyes" aria-hidden="true"><span class="eye eye-r"><i class="pupil"></i><b class="lid"></b></span><span class="eye eye-l"><i class="pupil"></i><b class="lid"></b></span></span>';
  const petMoves = Object.fromEntries(Object.entries(moves).map(([key,[en,cn,statusEn,statusCn]]) => [key,{say:zh ? cn : en,status:zh ? statusCn : statusEn}]));
  shell('home',{
    title:l('angGoGo Studio - Indie games: pickleball comedy & ink-wash RPG','昂狗狗工作室 - 独立游戏：匹克球喜剧与水墨冒险'),
    description:l('angGoGo Studio makes odd little games: Fair & Square, a pickleball comedy for Windows, and Guest of the Scroll, a free ink-wash browser RPG in English and Chinese.','昂狗狗工作室的独立游戏：匹克球运动喜剧《公平对决：匹克球锦标赛》，以及打开浏览器就能免费玩的水墨冒险《卷中客》。'),
    keywords:l(['angGoGo Studio','indie games','pickleball game','Guest of the Scroll','Juan Zhong Ke','browser game'],['昂狗狗工作室','独立游戏','匹克球游戏','卷中客','网页游戏']),
    schema:() => ({'@graph':[
      {'@type':'WebSite','@id':`${ORIGIN}#website`,url:ORIGIN,name:'angGoGo Studio',alternateName:['昂狗狗工作室','angGoGo'],publisher:{'@id':`${ORIGIN}#organization`}},
      {...organization,'@id':`${ORIGIN}#organization`,alternateName:'昂狗狗工作室',logo:`${ORIGIN}media/logo-512.png`,description:l('Independent game studio behind Fair & Square Pickleball Tournament and Guest of the Scroll.','独立游戏工作室，作品有《公平对决：匹克球锦标赛》和《卷中客》。')}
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
<div class="scene-copy"><p class="show-label"><i aria-hidden="true"></i>${l('Sports comedy · Free Windows demo','运动喜剧 · 免费 Windows 试玩版')} <b aria-hidden="true">/ 01</b></p>
<h2 id="court-head" tabindex="-1">${l('Fair &amp; Square','公平对决')}<small>${l('Pickleball Tournament','匹克球锦标赛')}</small></h2>
<p class="pitch">${l('Swing a folding chair. Call in the monkeys. Two bounces win the point.','抡起折叠椅，叫来猴子搅局。让球在对方场地弹两次，就得分。')}</p>
<div class="scene-actions"><a class="show-cta" href="${url('pickleball')}">${l('Game details','游戏详情')} →</a><a class="show-secondary" href="${demoStore}" target="_blank" rel="noopener noreferrer" aria-label="${l('Free Demo (opens in a new tab)','免费试玩版（在新标签页打开）')}">${l('Free Demo','免费试玩版')} ${arrow}</a>${back}</div></div>
<figure class="screen"><video muted playsinline controls preload="none" poster="media/courtside.webp" src="media/courtside.mp4" aria-label="${l('Fair & Square gameplay preview','公平对决实机演示')}"><track kind="captions" srclang="en" label="English" src="media/reel-en.vtt"><track kind="captions" srclang="zh-CN" label="中文" src="media/reel-zh.vtt"></video><figcaption><span>${l('Gameplay reel','实机演示')}</span><b>00:30</b></figcaption><p class="preview-error" hidden role="status">${l('The reel couldn’t load.','演示视频未能载入。')} <a href="media/courtside.mp4">${l('Open the video file','打开视频文件')}</a></p></figure></div></section>
<section id="juan" class="scene ink-scene" inert aria-labelledby="ink-head"><div class="stage-inner">
<div class="scene-copy"><p class="show-label"><i aria-hidden="true"></i>${l('Free browser RPG · English &amp; Chinese','免费网页 RPG · 支持中文和英文')} <b aria-hidden="true">/ 02</b></p>
<h2 id="ink-head" tabindex="-1">${l('Guest of the Scroll <small>· <span lang="zh-CN">卷中客</span></small>','<span lang="zh-CN">卷中客</span>')}</h2>
<p class="pitch">${l('Reopen a tavern in a painting. Trace six lost travelers. Your journey saves in this browser.','在画里重开听潮酒馆，追寻六位前客。旅程自动保存在本机浏览器。')}</p>
<div class="scene-actions"><a class="show-cta" href="${url('juan-zhong-ke')}">${l('About &amp; screenshots','介绍与实景')} ${arrow}</a><a class="play-direct" href="${game}">${l('Play free','免费开玩')} →</a>${back}</div></div>
<figure class="screen"><img src="media/scenes/street-960.webp" srcset="media/scenes/street-960.webp 960w, media/scenes/street.webp 2560w" sizes="(max-width:680px) 90vw, 48vw" width="2560" height="1440" alt="${l(scenes[0][3],scenes[0][4])}"><figcaption><span>${l('In-game scene','实机画面')}</span><b>${l('River Street','河街')}</b></figcaption></figure></div></section>
</div>
<div class="pick-rail"><div class="pick-inner"><div class="pick-label"><h2 class="show-label">${l('Game previews','游戏预览')} <b>/ 02</b></h2></div>
<div class="pick-list" role="group" aria-label="${l('Choose a game preview','选择要预览的游戏')}">
${[['pickleball','pickleball','court-thumb',pName,l('01 / Gameplay','01 / 实机演示')],['juan','juan-zhong-ke','river-thumb',jName,l('02 / Inside the scroll','02 / 走进画卷')]].map(([key,id,img,name,label])=>`<a class="pick" data-preview="${key}" href="${url(id)}"><img src="media/${img}.webp" width="432" height="243" alt=""><span><small>${label}</small><strong>${name}</strong></span><i aria-hidden="true">↗</i></a>`).join('')}
</div></div></div></div></section>`);

  const note = l('Full-game recording · Story, Compete & Dojo exhibition','完整版实机录制 · 故事、竞技与道场表演赛');
  const sportDescription = l(`Fair & Square is a Windows pickleball comedy with signature shots, rush supers, Story, Compete and local 2P. Try the free demo or get the full game for US$${fullPrice}.`,`《公平对决：匹克球锦标赛》Windows 运动喜剧：招牌连招、冲阵绝招、故事、竞技与本地双人对战。免费试玩，完整版 US$${fullPrice}。`);
  const sportFeatures = [
    ['Win the rally, not the brawl','得分靠球，不靠打架','Two bounces on the rival’s side win the point. Lob, drive, smash and counter; monkeys send stones and dodgeballs into the rally. A knockdown alone scores nothing.','让球在对方场地弹两次，才能得分。高吊、平抽、扣杀与反击，外加猴子扔来的石头和躲避球；只撞倒对手可不算得分。'],
    ['Stories & unlocks','故事与角色解锁','Four main heroes each have an eight-fight story and their own ending. Finish their routes to earn four guest fighters; Compete wins across the roster unlock June and Grandmaster Chonk’s secret stories.','四位主角各有八场故事赛与独立结局。通关解锁四位客串选手，再用八位选手赢下竞技赛，开启 June 与宗师 Chonk 的隐藏故事。'],
    ['Compete against distinct rivals','竞技与不同风格的对手','Best-of-three matches on Easy, Standard or Hard. An aggressive bear, calculating frog and relentless penguin demand different answers—not just faster swings.','三局两胜，可选简单、标准或困难。猛攻的熊、精于算计的青蛙、步步紧逼的企鹅，各有打法，不能只靠挥拍更快。'],
    ['Two players, one keyboard','一个键盘，两人对战','Pick fighters together and face a friend in local 2P Versus, with separate keyboard presets. No online multiplayer.','本地双人对战，同屏选人，双方使用独立按键方案。和朋友共用一个键盘，游戏不含在线多人模式。'],
    ['Learn in the Practice Dojo','练习道场','Seven guided lessons cover movement, shots, signatures, monkeys, supers and scoring. Stay in free practice to work on your timing.','七步教学涵盖移动、击球、招牌技、猴子、绝招与计分。进入自由练习，继续磨合击球和连招时机。'],
    ['Keep your own sports page','离线记录与赛后报纸','Earn badges, track combos and long rallies, and read the Pickle Press after a match. Records stay on your PC; save a front-page clipping as an image.','收集徽章，记录连招与长回合，赛后登上 Pickle Press 体育报。记录留在本机，还能把报纸头版保存成图片。']
  ];
  const sportFighters = [
    ['growl','Chairman Growl','熊主席','Demo & full game','试玩版与完整版','Chonk stole his lucky cushion. He brought a folding chair to get it back.','Chonk 偷走了他的幸运坐垫，他抄起折叠椅，要一路打进龙宫。','Topspin','Force a high return, then jump into a mega-smash.','逼出高回球，再跃起打出重扣。','Bear Hug Brigade'],
    ['ribbit','Sir Ribbit','青蛙骑士','Demo & full game','试玩版与完整版','The Monkey Mafia wants rent. The Golden Cup prize money might cover it.','猴子帮催交房租，他盯上了金杯赛的奖金。','Backspin','Pull the rival to the net, then drive behind them after the scoop.','用下旋把对手拉到网前，等对方挑球后平抽身后。','Lily Pad Leapfrog'],
    ['cluck','Cluck Fortissimo','Cluck Fortissimo','Full game','完整版','Too loud for the Imperial Opera. The court is his new stage; a morning star is his paddle.','因为嗓门太大被皇家歌剧院赶走，如今拿流星锤当球拍，把球场当舞台。','Knuckle','Let the wobbly return bounce, then hit the Encore Cannon.','让摇晃的回球落地，再击出 Encore Cannon。','Chorus Line'],
    ['honkenstein','Honkenstein','铁锅鹅','Full game','完整版','No golden invitation? He crashes the Cup with a sizzling skillet.','没有收到金色请柬？他端着热锅，直接闯进金杯赛。','Honk Feint','Chase the rival deep, then answer the flustered return with a short Deadpan Dink.','把对手赶到底线，再将慌乱的回球轻吊到网前。','Right of Honk'],
    ['rita','Rita Raccoon','Rita Raccoon','Full game · Story unlock','完整版 · 故事解锁','Trash-can lid in hand. Finish Chairman Growl’s story to recruit this scrappy guest.','垃圾桶盖就是她的球拍。通关熊主席的故事，解锁这位顽强的客串选手。','Trash Talk','Provoke an Angry Drive, then guard and hit to turn it into Bin It Back.','激怒对手打出 Angry Drive，再防守挥拍，转成 Bin It Back。','Trash Panda Parade'],
    ['puck','Puck Penguin','Puck Penguin','Full game · Story unlock','完整版 · 故事解锁','A cafeteria tray and relentless pace. Finish Honkenstein’s story to unlock him.','餐盘当球拍，攻势一刻不停。通关铁锅鹅的故事即可解锁。','Lunch Rush','Slide into the setup, then use your signature again on the pop-up for a Tray Slam.','滑入招牌技的起手，等高回球再用一次招牌技，打出 Tray Slam。','Belly Slide Blitz']
  ];
  shell('pickleball',{
    title:l('Fair & Square Pickleball Tournament - Comedy PC game','公平对决：匹克球锦标赛 - 运动喜剧游戏'),
    description:sportDescription,
    keywords:l(['Fair & Square Pickleball Tournament','pickleball game','sports comedy game','Windows PC game'],['公平对决','匹克球锦标赛','匹克球游戏','运动喜剧游戏','PC游戏']),
    card:'share-pickleball.jpg',
    alt:l('Fair & Square key art: Chairman Growl swings a folding chair at Sir Ribbit','《公平对决》主视觉：熊主席抡起折叠椅，对面是青蛙骑士'),
    schema:self => ({'@graph':[
      {'@type':'VideoGame',name:'Fair & Square Pickleball Tournament',alternateName:'公平对决：匹克球锦标赛',url:self,description:sportDescription,image:`${ORIGIN}media/share-pickleball.jpg`,genre:['Sports','Comedy'],gamePlatform:'PC',operatingSystem:'Windows',applicationCategory:'GameApplication',inLanguage:'en',offers:{'@type':'Offer',price:fullPrice,priceCurrency:'USD',url:fullStore},author:organization,trailer:{'@id':`${self}#reel`}},
      {'@type':'VideoObject','@id':`${self}#reel`,name:l('Fair & Square Pickleball Tournament gameplay reel','《公平对决：匹克球锦标赛》实机演示'),description:l('Thirty seconds of real rallies from Story, Compete and the Dojo exhibition, starring Chairman Growl, Sir Ribbit and Honkenstein.','30 秒实机回合，涵盖故事、竞技与道场表演赛，熊主席、青蛙骑士和铁锅鹅轮番登场。'),thumbnailUrl:`${ORIGIN}media/courtside.webp`,uploadDate:'2026-12-14T12:06:13-08:00',duration:'PT30S',contentUrl:`${ORIGIN}media/courtside.mp4`}
    ]})
  },`
<section class="sport-head"><div class="wrap sport-grid"><div><a class="crumb" href="${url('home')}#games">← ${games}</a>
<p class="eyebrow">01 / ${l('Sports comedy','喜剧运动')}</p><h1><img class="title-mark" src="media/fair-square-logo.webp" width="1100" height="624" alt="Fair &amp; Square Pickleball Tournament"${zh ? ' lang="en"' : ''}><small lang="zh-CN">公平对决：匹克球锦标赛</small></h1>
<p class="lede">${l('Pickleball, played with folding chairs, backspin, and the odd sideline monkey. Take Chairman Growl or Sir Ribbit onto the court; two bounces on the other side win the point.','折叠椅、下旋球，外加场边捣乱的猴子——这也是匹克球。带上熊主席或青蛙骑士上场，让球在对方场地弹两次，就能得分。')}</p>
<div class="store-actions">${demo}${purchase}</div><small class="play-note">${l('Microsoft Store · Windows x64 · English','Microsoft Store · Windows x64 · 英文游戏')}</small></div>
<div class="rivals" aria-hidden="true"><img class="rival-growl" src="media/growl.webp" width="695" height="394" alt=""><img class="rival-ribbit" src="media/ribbit.webp" width="426" height="460" alt=""></div></div></section>
<section class="wrap sport-section" aria-labelledby="features-title"><div class="section-title"><h2 id="features-title">${l('A court with character.','球场上，个个都有戏。')}</h2><span class="eyebrow">${l('Full-game features','完整版玩法')}</span></div>
<div class="sport-features">${sportFeatures.map(([title,cnTitle,copy,cnCopy]) => `<article><h3>${l(title,cnTitle)}</h3><p>${l(copy,cnCopy)}</p></article>`).join('')}</div></section>
<section class="wrap theater" aria-labelledby="reel-title"><div class="section-title"><h2 id="reel-title">${l('Courtside','场边放映室')}</h2><span class="eyebrow">00:30 / 720p</span></div>
<figure class="player"><video controls playsinline preload="metadata" poster="media/courtside.webp" aria-label="${l('Gameplay reel','实机演示')}" src="media/courtside.mp4">
<track kind="captions" srclang="en" label="English" src="media/reel-en.vtt"><track kind="captions" srclang="zh-CN" label="中文" src="media/reel-zh.vtt">
<a href="media/courtside.mp4">${l('Open the video','打开视频')}</a></video>
<figcaption class="commentary"><span class="eyebrow">${l('Commentary','场边解说')}</span><span id="comment" data-idle="${note}">${note}</span><button class="expand" hidden type="button" aria-pressed="false" data-open="${l('Fullscreen','全屏')}" data-close="${l('Exit fullscreen','退出全屏')}">${l('Fullscreen','全屏')}</button></figcaption></figure>
<div class="chapter-grid">${chapters.map(([sec,mode,cnMode,hero,cnHero,img,text,cnText])=>`<article><a class="chapter" href="media/courtside.mp4#t=${sec}" data-seconds="${sec}" aria-label="${l('Play','播放')}: ${l(mode,cnMode)}"><img src="media/${img}.webp" width="1280" height="720" loading="lazy" alt=""><span>▶ ${time(sec)}</span></a>
<p class="eyebrow">${l(mode,cnMode)}</p><h3>${l(hero,cnHero)}</h3><p>${l(text,cnText)}</p></article>`).join('')}</div>
<details class="transcript"><summary>${l('Read the full reel transcript','阅读完整解说词')}</summary><ol>${await transcript(l('en','zh'))}</ol></details>
<section class="sport-section" aria-labelledby="fighters-title"><div class="section-title"><h2 id="fighters-title">${l('Meet the troublemakers.','认识这些搅局高手。')}</h2><span class="eyebrow">${l('Fighters & power moves','选手与绝招')}</span></div>
<p class="fighter-intro">${l('Signature shots set up a follow-up without spending Power. Fill the Power bar to call your squad onto the court.','招牌技不耗能量，能制造连招机会；蓄满 Power 能量条，就能召来队伍冲阵。')}</p>
<div class="sport-fighters">${sportFighters.map(([id,name,cnName,availability,cnAvailability,bio,cnBio,signature,effect,cnEffect,superName]) => `<article class="sport-fighter"><img src="media/pickleball-characters/${id}.webp" width="320" height="320" loading="lazy" alt="${l(name,cnName)}"><div><p class="eyebrow">${l(availability,cnAvailability)}</p><h3>${l(name,cnName)}</h3><p>${l(bio,cnBio)}</p><dl><dt>${l('Signature','招牌技')} · <span lang="en">${signature}</span></dt><dd>${l(effect,cnEffect)}</dd><dt>${l('Super','绝招')}</dt><dd lang="en">${superName}</dd></dl></div></article>`).join('')}</div>
<p class="fighter-more">${l('Maestro Sloth, Dolly Alpaca, June and Grandmaster Chonk bring more tricks to discover in the full game.','完整版还有 Maestro Sloth、Dolly Alpaca、June 与宗师 Chonk，各有招式等你发现。')}</p></section>
<div class="demo-info"><div><p class="eyebrow">${l('Windows PC · Microsoft Store','Windows PC · Microsoft Store')}</p><h2>${l('Your serve.','轮到你发球。')}</h2></div><div class="edition-grid">
<article><h3>${l('Free demo','免费试玩版')}</h3><p>${l('Chairman Growl and Sir Ribbit, their first Story encounters, the Practice Dojo and local 2P Versus on one keyboard.','熊主席与青蛙骑士、各自的首场故事赛、练习道场，以及共用一个键盘的本地双人对战。')}</p>${demo}</article>
<article><h3>${l('Full game','完整版')}</h3><p>${l('Complete main-hero stories, unlockable guests and secret stories, Compete Mode, the Dojo and local 2P Versus.','完整主角故事、可解锁的客串选手与隐藏故事、竞技模式、道场与本地双人对战。')}</p>${purchase}</article></div></div>
<p class="credit">${l('Reel music: “Game Emulation” by iamoneabe (CC0).','演示配乐：《Game Emulation》，iamoneabe 作曲（CC0）。')}</p></section>`);

  const scrollDescription = l('Explore Guest of the Scroll, a free ink-wash browser RPG in English, Simplified Chinese and Traditional Chinese: reopen a tavern, follow six lost travelers and recruit companions.','《卷中客》免费水墨冒险网页 RPG：经营听潮酒馆、酿酒迎客，追寻六位前客，结识伙伴、学习本领，收集群英谱人物并在群英会挑战电脑。免注册，本机存档。');
  const gameLanguages = [['en','English'],['zh-CN','简体中文'],['zh-TW','繁體中文']];
  const trailer = 'media/juanzhongke-trailer.mp4';
  const openTrailer = `<a href="${trailer}">${l('Open the video file','打开视频文件')}</a>`;
  const galleryScenes = scenes.filter(([id]) => ['street','ferry','snow'].includes(id));
  const companions = [
    ['wenzhou','闻舟','Wen Zhou','近身反击','Close-range counterattacker','不肯交过路钱的行客。嘴上说各走各的，遇见堵路的人却总先停步。','A traveler who refuses to pay road tolls. He talks of going his own way, yet stops first when someone blocks the road.','破势','Po Shi','重击一名敌人，无视防御与防御姿态。','A heavy strike against one enemy that ignores defense and defensive stance.'],
    ['aling','阿绫','A Ling','远程治疗','Ranged healer','把路费借给别人的乐师，想去春水镇办一场自己的小演出。','A musician who lent her travel money to someone else and dreams of giving a small performance in Springwater Town.','回音','Hui Yin','为一名同伴或护送物恢复生命。','Restores health to a companion or an escort target.'],
    ['jianggao','江篙','Jiang Gao','近身控速','Close-range tempo support','旧渡口的船家，替一位过河的前客收着哑铃铛，等她报一声「到了」。','A ferryman keeping a silent bell for a former traveler, waiting for word that she has arrived.','点篙','Dian Gao','推进另一名同伴的行动条。','Advances another companion’s action bar.'],
    ['shique','石阙','Shi Que','山寨馆主 · 近身破阵','Mountain hall master · Frontline attacker','六位前客之一。守得住寨门，却舍不得被人需要；缺口酒碗藏着他的旧事。','One of the six former travelers. He holds the mountain gate but cannot let go of being needed; a chipped wine bowl hints at his past.','开山','Kai Shan','横劈敌方前排；前排倒尽后改打后排。','Sweeps the enemy front row, turning to the back row once the front is down.'],
    ['lingshuo','凌朔','Ling Shuo','雪关女馆主 · 前排护卫','Snow-pass hall master · Frontline guardian','六位前客之一。车票改签了一次又一次，她仍以「再守一班」拖延离开。','One of the six former travelers. Her ticket has been changed again and again, but “one more watch” still postpones her departure.','护行','Hu Xing','为一名同伴加护盾。','Shields a companion.'],
    ['baizhu','白术','Bai Zhu','济生堂馆主 · 远程医者','Jisheng Hall master · Ranged medic','六位前客之一。守了两年夜班的白褂郎中，仍在等一个接班的人。','One of the six former travelers. After two years on night duty, this doctor is still waiting for someone to take over.','清创','Qing Chuang','为一人恢复生命，并清除中毒与昏睡。','Heals one ally and removes poison and sleep.']
  ];
  shell('juan-zhong-ke',{
    title:l(`${jName} - Free ink-wash browser RPG`,'卷中客 - 免费水墨冒险网页游戏'),
    description:scrollDescription,
    searchTitle:l(`${jName} – Free Ink-Wash RPG & Tavern Adventure`,'卷中客｜免费国风水墨RPG，经营酒馆、结识江湖伙伴'),
    searchDescription:l(scrollDescription,'误入一幅水墨长卷，接手一家神秘酒馆。酿酒迎客、招募伙伴、探索江湖，揭开六位前客的秘密。免费中文单机网页游戏，无需下载，无需注册，打开浏览器即可游玩。'),
    keywords:l(['Guest of the Scroll','Juan Zhong Ke',' Find something immediately playable ','ink-wash RPG','martial arts games',' free browser game','Chinese RPG','Discover Chinese indie games','character collection',' Avoid installation'],['卷中客','水墨冒险','国风游戏','免费网页游戏','群英会','群英谱','角色收集','酒馆经营','免费单机网页游戏','免费武侠网页游戏','水墨风独立RPG']),
    card:'share-juan.jpg',
    alt:l('Guest of the Scroll: a young traveler before an ink-wash mountain landscape','《卷中客》：年轻旅人站在水墨山水前'),
    schema:self => ({'@type':'VideoGame',name:l('Guest of the Scroll','卷中客'),alternateName:[l('卷中客','Guest of the Scroll'),'Juan Zhong Ke'],url:self,description:scrollDescription,image:`${ORIGIN}media/share-juan.jpg`,genre:['Role-playing','Adventure'],gamePlatform:'Web browser',applicationCategory:'GameApplication',inLanguage:['en','zh-Hans','zh-Hant'],isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'USD',url:address(game)},screenshot:[...galleryScenes.map(([id]) => `${ORIGIN}media/scenes/${id}.webp`),`${ORIGIN}media/arena-lineup.webp`],author:organization})
  },`
<section class="scroll-head"><div class="wrap scroll-grid"><div><a class="crumb" href="${url('home')}#games">← ${games}</a>
<p class="eyebrow">02 / ${l('Ink-wash adventure','水墨轻冒险')}</p><h1>${l('Guest of the Scroll <small>· <span lang="zh-CN">卷中客</span></small>','<span class="brush-title" lang="zh-CN">卷中客</span><small lang="en">Guest of the Scroll</small>')}</h1>
<p class="lede">${l('“Another one.” Wake on the banks of a painted river, reopen a tavern, and follow the trail of six travelers who came before you.','「……又来了一个。」在水墨河岸醒来，重开听潮酒馆，沿着前客留下的线索，寻找六位旅人的去向。')}</p>
${action(game,play)}<small class="play-note">${l('Free to play · No account · Offline support','免费游玩 · 免注册 · 支持离线')}</small>
<nav class="play-note" aria-label="${l('Play in a specific language','选择游戏语言')}">${gameLanguages.map(([code,name]) => `<a href="${game}?lang=${code}" lang="${code}">${name}</a>`).join(' · ')}</nav></div><img class="traveler" src="media/traveler-f-cut.webp" alt="" width="760" height="1140"></div></section>
<div class="wrap journal">
<nav class="scroll-contents" aria-label="${l('Explore the game','游戏介绍目录')}"><a href="#trailer">${l('Trailer','预告片')}</a><a href="#story">${l('Story','画中故事')}</a><a href="#tavern">${l('Tavern &amp; combat','酒馆与战斗')}</a><a href="#characters">${l('Characters &amp; skills','人物与本领')}</a><a href="#arena">${l('群英会 arena','群英会')}</a><a href="#gallery-title">${l('Scenes','画卷实景')}</a></nav>
<section class="scroll-chapter scroll-trailer" id="trailer" aria-labelledby="trailer-title"><div>
<p class="eyebrow">${l('55 seconds','55 秒')}</p><h2 id="trailer-title">${l('Gameplay trailer','实机预告片')}</h2>
<p>${l('Brew wine at Tīngcháo Tavern, then see ink-wash special moves in battle.','从听潮酒馆试酿，到战斗里施展水墨奥义，看看《卷中客》是怎么玩的。')}</p></div>
<div><figure class="player"><video controls playsinline preload="none" poster="media/juanzhongke-trailer.webp" src="${trailer}" aria-labelledby="trailer-title">${openTrailer}</video></figure>
<p class="trailer-error" hidden role="status">${l('The trailer couldn’t load.','预告片未能载入。')} ${openTrailer}</p></div></section>
<section class="scroll-chapter" id="story" aria-labelledby="story-title"><p class="eyebrow">${l('A mystery across different years','同一片土地，不同的年月')}</p><h2 id="story-title">${l('Why “another one”?','为何是「又来了一个」？')}</h2>
<div class="story-columns"><div><p>${l('Beyond River Street, the reed marsh and Springwater Town, the paths cross the same land in different years. Stone marks, an old account sheet and a silent bell trace the travelers who entered before you. Their stories reach Tīngcháo Tavern through its guests.','河街、苇荡、春水镇，连着同一片土地的不同年月。苇石刻痕、亭中旧账纸、旧渡的哑铃铛，留下前客的踪迹；听潮酒馆的来客，把这些往事带到你面前。')}</p></div>
<div><p>${l('Shi Que, Ling Shuo, Bai Zhu, Wei Jiu, Xing Mu and the Registrar are the six former travelers. Their halls span a mountain courtyard, a snow pass, a clinic, a gambling house, a storytelling tower and a registry. Each holds an old object—and a reason its owner cannot leave the painting.','石阙、凌朔、白术、卫九、醒木、誊录官，是先你入卷的六位前客。山寨石院、寒关雪庭、济生堂、千金坊、听雨楼、誊录司，各藏着一件旧物，也藏着他们迟迟不肯离开画卷的心结。')}</p></div></div></section>
<section class="scroll-chapter" id="tavern" aria-labelledby="tavern-title"><p class="eyebrow">${l('A place to return to','走远了，也有一盏灯等你')}</p><h2 id="tavern-title">${l('Brew, welcome guests, take to the road.','酿一坛酒，迎一位客，再走一程路。')}</h2>
<div class="story-columns"><div><h3>${l('Tīngcháo Tavern','听潮酒馆经营')}</h3><p>${l('Hunt in the reeds, gather ingredients and brew wine. Different flavors attract different guests, bringing commissions, rumors and potential companions. Pigeon letters report visits and mature wine; familiar guests can stay to help run the tavern.','苇荡打猎、收集酿材、试酒方。不同风味招来不同客人，带来委托、传闻与结伴的机会。飞鸽传书报来客与熟酒，熟客还能驻店值守。')}</p></div>
<div><h3>${l('Companions, formations and inherited skills','伙伴布阵与传艺')}</h3><p>${l('Field up to four allies in two rows, with action bars, counters and reserve swaps. Fighting together lets companions pass skills to the hero, who can equip up to three. Personal commissions and favorite wines unlock companion promotions.','四人上阵，前后两排，速度条、反击与候补接阵。并肩作战可向伙伴学艺，主角最多装备三个已学本领；个人委托与心头好酒开启伙伴晋级。')}</p></div></div></section>
<section class="scroll-chapter" id="characters" aria-labelledby="characters-title"><p class="eyebrow">${l('Characters &amp; skills','人物与本领')}</p><h2 id="characters-title">${l('Every companion has a reason to stay.','各有所念，各有所长。')}</h2>
<div class="character-list">${companions.map(([id,name,en,role,enRole,bio,enBio,skill,enSkill,effect,enEffect]) => `<article class="character-profile"><img src="media/characters/${id}.webp" width="240" height="320" loading="lazy" alt="${l(`${name}, ${enRole}`,`${name}，${role}`)}"><div><p class="eyebrow">${l(enRole,role)}</p><h3>${zh ? name : `${en} <span lang="zh-CN">${name}</span>`}</h3><p>${l(enBio,bio)}</p><dl><dt>${l('Signature skill','代表本领')} · <span lang="zh-CN">${skill}</span>${zh ? '' : ` / ${enSkill}`}</dt><dd>${l(enEffect,effect)}</dd></dl></div></article>`).join('')}</div>
<p class="character-more">${l('More travelers, tavern guests and companions await in the scroll.','更多旅人、酒馆过客与伙伴，等你入卷结识。')}</p></section>
<section class="scroll-chapter arena-story" id="arena" aria-labelledby="arena-title"><p class="eyebrow">${l('Collect characters · Challenge the computer','收集人物 · 挑战电脑')}</p><h2 id="arena-title">${l('群英会: turn acquaintances into an arena roster.','群英会：把一面之缘，排成一场对局。')}</h2>
<div class="story-columns"><div><h3>${l('Fill the 群英谱 character gallery','从群英谱开始收集')}</h3><p>${l('Conversations, wine and friendly duels earn character cards for 群英谱. Collect 31 to unlock the arena against the computer. Tavern guests can compete without joining your story party; the six former travelers are currently excluded from arena draws.','谈话、请酒、切磋，收集「群英谱」人物卡。达到 31 张，开启群英会，挑战电脑。酒馆过客也能参赛，不必加入冒险队伍；六位前客目前不参加抽签。')}</p></div>
<div><h3>${l('Twelve characters, three teams, five tiers','十二人，三支队，五重擂台')}</h3><p>${l('Each side draws twelve characters into three teams of four. Your pool is your collection; opposing faces remain hidden until their round. Rearrange teams and rows before play, then win two rounds to climb five tiers toward 群英魁首.','双方各抽十二人，分三队，每队四人、前二后二。我方从已收集人物中抽取，对手逐局揭晓。开打前自由换位，三局两胜，逐擂挑战「群英魁首」。')}</p>
<p>${l('Play manually or use free automatic combat. Cards use fixed stats, without adventuring levels, the hero or inventory items. Rerolls are available before play; losing lets you rearrange the same roster and retry.','手动下令或免费自动作战。人物使用卡面数值，不带路上等级、主角与行囊。开打前可重抽，落败后可重排原阵再战。')}</p></div></div>
<figure class="plate arena-capture"><a href="media/arena-lineup.webp" class="scene-link" aria-label="${l('Enlarge · 群英会 team lineup','放大 · 群英会排阵')}"><img src="media/arena-lineup.webp" width="1040" height="700" loading="lazy" alt="${l('群英会 lineup: three teams of four collected characters face the computer’s hidden roster.','群英会排阵：十二位已收集人物分为三队，对面的电脑阵容尚未揭晓。')}"><span aria-hidden="true">⤢</span></a><figcaption>${l('群英会 · Arrange three teams before the first round','群英会 · 三队排阵，开局前自由换位')}</figcaption></figure></section>
<section class="scroll-chapter" aria-labelledby="gallery-title"><div class="section-title"><h2 id="gallery-title">${l('Inside the scroll','画卷实景')}</h2><span class="eyebrow">${l('Three scenes from the journey','三处行路风景')}</span></div>
<p class="gallery-help">${l('Open any scene for the full-resolution view.','点开任意画面，即可查看高清原图。')}</p>
<div class="plates">${galleryScenes.map(([id,en,cn,alt,cnAlt],i)=>`<figure class="plate"><a href="media/scenes/${id}.webp" class="scene-link" aria-label="${l('Enlarge','放大')} · ${l(en,cn)}">
<img src="media/scenes/${id}-960.webp" srcset="media/scenes/${id}-960.webp 960w, media/scenes/${id}.webp 2560w" sizes="(max-width: 760px) 95vw, (min-width: 1440px) 430px, 30vw" width="2560" height="1440" loading="lazy" alt="${l(alt,cnAlt)}"><span aria-hidden="true">⤢</span></a><figcaption><span>0${i+1}</span> ${l(en,cn)}</figcaption></figure>`).join('')}</div></section>
<div class="demo-info"><div><p class="eyebrow">${l('Traveler’s notes','旅人手记')}</p><h2>${l('Your first steps.','从这里入卷。')}</h2></div><div><p>${l('A/D or arrows to walk · E to interact · J for the journal.','A / D 或方向键行走 · E 互动 · J 任务簿。')}</p>
<p>${l('Autosaves stay in this browser on this device. Clearing site data or closing a private session can erase them; saves do not sync across browsers.','进度自动保存在本机浏览器，不跨浏览器同步。清除网站数据或关闭无痕窗口可能丢失存档。')}</p>
${zh ? '' : '<p><strong>Player guides</strong></p>'}<nav class="scroll-contents" aria-label="${l('Player guides','卷中客攻略')}"><a href="${href(guide,zh)}">${l('Beginner walkthrough: tavern, hunting and the Earth God','新手攻略：开店、打猎与土地公')}</a><a href="${href(offline,zh)}">${l('Install and play offline','如何安装并离线游玩')}</a><a href="${href(aoyi,zh)}">${l('Ultimates: unlocking and using them','奥义怎么解锁、怎么放')}</a></nav>${action(game,play)}</div></div></div>
<a class="action floating-play" href="${game}" hidden>${play} ${arrow}</a>
<dialog class="viewer" aria-labelledby="viewer-label"><header><strong id="viewer-label"></strong><button class="close" type="button">${l('Close','关闭')} ×</button></header><img class="enlarged" alt=""><div class="viewer-nav"><button type="button" data-step="-1">← ${l('Previous','上一幅')}</button><a class="original-file">${l('Open original','打开原图')} ↗</a><button type="button" data-step="1">${l('Next','下一幅')} →</button></div></dialog>`);
  {
    const gameLink = `/${game}`;
    const titles = zh ? {
      [guide]: '卷中客新手攻略：第一次进入画卷该做什么？',
      [offline]: '如何安装卷中客并离线游玩？',
      [aoyi]: '卷中客的奥义怎么解锁、怎么放？'
    } : {
      [guide]: 'Guest of the Scroll beginner guide: what to do when you first step into the scroll',
      [offline]: 'How to install Guest of the Scroll and play offline',
      [aoyi]: 'Guest of the Scroll ultimates: how to unlock and use them'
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
    const shotNote = '<p><em>Heads up: our screenshots are from the Chinese version of the game. The button names we quote are the English ones, so go by the text.</em></p>';
    if (zh) {
    article(guide, '一睁眼躺在河岸上，啥也不知道？别慌。照着实机截图把开局走一遍，一路走到听潮酒馆开张，顺手找到苇荡猎场，最后把土地公请来同行。', [
      ['start','01 / 落笔入卷',`<ol>
<li>打开<a href="${gameLink}">卷中客</a>。有存档就点「继续旅程」。第一次玩点「新的旅程」，选男主或女主，名字定好后点「落笔，入卷」。开场影片想跳就跳，我们不介意（真的）。${shot('start','选好旅人，起个名字，点「落笔，入卷」。','身份选择画面显示男主、女主、旅人姓名和落笔入卷按钮。')}</li>
<li>你会在河岸上醒来。往右走，土地公有几句开场白，听完就好。<p class="article-controls"><strong>操作：</strong>电脑上按 <kbd>A</kbd> / <kbd>D</kbd> 或方向键走路，按住 <kbd>Shift</kbd> 跑，<kbd>E</kbd> 互动。手机平板按住「向左」「向右」走，看到互动提示点一下。</p></li>
</ol>`],
      ['road','02 / 和闻舟拆路障',`<ol>
<li>沿河岸往东走，也就是画面右边。桥边站着一位「桥边的行客」，跟他说话，选「一起拆了路障」，闻舟就入队了。</li>
<li>再往右，互动「拆路障」，布阵画面点「开战」。第一战没有自动作战，得自己来。己方速度条满了，选普攻或者能用的本领，再点敌人。别分散火力，盯着一个先打倒。赢了以后听完对白，闻舟会送你一张自动作战符，先留着，下一仗就用得上。${shot('road-battle','第一战只能手动：选「普攻」或本领，再点敌人。','拆路障战斗中，旅人和闻舟在场，画面显示可选战斗指令。')}</li>
<li>接着往东，看到「向东过桥 · 听潮河街」，互动一下就进河街了。</li>
</ol>`],
      ['tavern','03 / 送回补给，让酒馆开张',`<ol>
<li>进了河街先往右走，酒馆门口会有段对白。门上还挂着「歇业」。再往右几步就是柳掌柜，选「接下委托：去苇荡护送补给」。${shot('commission','先找柳掌柜接委托。','柳掌柜的对话选项里有接下委托：去苇荡护送补给。')}</li>
<li>走到河街东口，互动「去苇荡」。进去继续往右，找到「护送补给」开打。把敌人打倒算赢，撑到接应船靠岸也算。懒得一直盯着？把上一战拿到的符用上，开「自动」。</li>
<li>打完往左走，从西口「回听潮河街交差」，再去找柳掌柜。交了差酒馆就开了。没有另外的开店按钮，不少人在这儿找了半天。想确认一下的话，往掌柜左边走几步，互动「听潮酒馆 · 进门到柜台」，进得去就对了。</li>
</ol>`],
      ['hunt','04 / 找到苇荡猎场',`<p>酒馆一开就能打猎。土地公请没请到，都不影响。</p><ol>
<li>从河街东口进苇荡，往右走一小段，有一丛「晃动的苇草 · 打猎」，互动它。</li>
<li>菜单里的「亲自出猎」这时已经能选了，用不着先打一场猎战。今天不想打，点「暂不出猎」。${shot('hunting','点「亲自出猎」就开始。扫荡另有条件。','苇荡猎场菜单提供亲自出猎、用符扫荡和暂不出猎。')}</li>
<li>「用符扫荡」要求高些：亲自出猎赢过三场，人到三级，每次还要花符。</li>
</ol>`],
      ['earth-god','后续 / 请土地公同行',`<p>快速传送「穿」要等土地公同行才有。请他之前，还得先在商站打赢收路使。</p><ol>
<li>开店交差以后，河街上有位「弹琴的姑娘」，可以去聊聊，请会疗伤的阿绫入队。这步可做可不做，跟请土地公没关系。</li>
<li>穿过苇荡，从东口「去商站」，一路往右找「商站 · 收路使」。他身边只要还有人，受的伤就减半，所以别急着打他，先收拾守卫和弩手。弩手站在后排，用远程攻击打。三个人都倒下才算赢，赢了会拿到纸路契。</li>
<li>船不用上。原路往西走回去：回苇荡，回听潮河街，再回河岸。走到开场遇见的那位老人身边，互动「问土地公」，对白完了选「请他同行」。右上角会多出一个「穿」，按 <kbd>T</kbd> 或点它，就能去已经到过的地方。从此不用来回跑断腿了。</li>
</ol>`]
    ]);
    article(offline, '安装只是多一个启动图标。想断网也能玩，得在游戏里把整卷资源下完。不安装，照样可以离线玩。', [
      ['install','01 / 可选：把游戏加到设备',`<p>先联网打开<a href="${gameLink}">卷中客游戏本身</a>，注意别停在工作室的介绍页。标题页上点「安装与离线游玩」。已经在游戏里了，就从右上角的「设」进去。</p>
<aside class="article-safety"><strong>Safari 存档提醒：</strong>从主屏幕或程序坞打开的 Safari 版本，存档和原来的网页是分开的。已经有进度的话，留在原来的 Safari 网页里，直接看「02 / 联网下载整卷」。新玩家想从图标玩，就照下面加好图标，再从图标打开去下载。</aside>
<ul><li><strong>电脑 Chrome / Edge：</strong>面板里出现「安装《卷中客》」就点它，然后确认。地址栏的安装图标、浏览器菜单里的安装也都行。</li>
<li><strong>安卓 Chrome：</strong>用游戏里的安装按钮，或者 Chrome 菜单里的「安装应用」。有些版本把它放在「添加到主屏幕」下面。</li>
<li><strong>iPhone / iPad：</strong>用 Safari 打开游戏，点「分享」，选「添加到主屏幕」，再点「添加」。</li>
<li><strong>Mac Safari：</strong>「文件」菜单里有「添加到程序坞」的话，选它。</li></ul>
<p>找不到安装按钮也没事。跳过这步，在原来的浏览器里接着下离线资源就行。</p>`],
      ['download','02 / 联网下载整卷',`<ol>
<li>联网打开卷中客。用你以后要玩的那个浏览器或应用。别开无痕窗口，一关就全没了。标题页点「安装与离线游玩」；已经进了游戏，就点右上角「设」，再点「安装与离线游玩」。安装版上它可能叫「离线游玩」。</li>
<li>点「下载离线资源」。整卷连开场影片一起下，最好连 Wi-Fi。下载时可以关掉面板接着玩。关掉游戏的话下载可能会停，下次打开点「继续下载」。</li>
<li>如果显示「离线资源已下载」并提示重开，把卷中客的窗口全关了，再用原网址或图标打开。<strong>看到「可完整离线游玩」才算准备好。</strong></li>
</ol>`],
      ['check','03 / 断网重开，确认能继续',`<ol>
<li>出门前先试一次。关掉游戏，断网，用同一个浏览器打开原网址，或者点安装图标。有存档就点「继续旅程」，进得去就没问题。</li>
<li>要是显示「尚未下载完整」，连上网，回到原来的浏览器或应用点「继续下载」。</li>
</ol><p><strong>本机数据说明：</strong></p><ul>
<li>存档和离线资源都存在这台设备上，换浏览器或换设备都不会同步。别清浏览器的网站数据。</li>
<li>游戏里的「清除离线资源」只删下载的内容，存档和设置都还在。</li>
<li>浏览器偶尔会自己回收离线资源。遇上了，联网重新下一次。</li>
</ul>`]
    ]);
    article(aoyi, '奥义就是大招，每三个回合能放一次。主角打赢第一仗就有，伙伴要先晋级。这里讲清楚怎么解锁、什么时候能放、怎么放，后面附十招的效果。', [
      ['what','01 / 奥义是什么',`<p>奥义是角色的大招。放的时候整个画面暗下来，冒出一只水墨画的灵兽，比普通本领猛得多。说实话，这是我们自己最爱看的一段。</p>
<p>主角有两招，飞白和点睛。伙伴里有八个人各有一招。在随行名册里，人物左上角带「奥」字的就是有奥义的。红色是已经能用，灰色是还没解锁。布阵和群英谱里也是这个标记。</p>
${roster('小满、闻舟的「奥」是红的，阿绫还没晋级，是灰的。','随行名册里，小满和闻舟左上角是红色的奥字，阿绫左上角是灰色的奥字。')}`],
      ['unlock','02 / 怎么解锁',`<p><strong>主角：</strong>打赢第一场仗就有「飞白」。升到 8 级再解锁「点睛」。</p>
<p>伙伴只要晋一阶，不用打二阶切磋。回开业后的听潮酒馆，在柜台点「翻名册」，再点伙伴的头像。往下看「晋级」那栏，缺什么就写在「还要」后面。</p>
<h3>拿闻舟的「借道」举个例子</h3>
<ol>
<li>先让闻舟到 3 级。差经验就带他上阵，光用符扫荡不涨经验。</li>
<li>备好 <strong>3 份蛇皮</strong>。缺的话去<a href="${href(guide,zh)}#hunt">苇荡打猎</a>，赢一场给 2 份。回名册选闻舟，点「交付委托」，交的是「给河街挑夫缝三双草鞋」。</li>
<li>酒架上要有一瓶<strong>中级或更好的姜火烧</strong>。在柜台点「去酒窖酿酒」，选姜火烧，点「手动控火」酿一缸。万一只出了普通的，下次点「自动酿酒」就能酿出中级。每缸要等两段路才上架。看到酒了可以点「留」，免得客人喝掉，晋级照样能用。</li>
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
      ['when','03 / 什么时候能放',`<p>每场战斗从头算。角色自己行动到第 3 个回合，奥义就能用了。放完再等自己的 3 个回合。一直顺利的话，就是第 3、6、9 回合各放一次。</p>
<p>有几点容易搞错：睡着的回合照样算；坐在替补席上、还没上场的时间不算；到了不放，也不会攒下来多放一次。</p>
<p>名牌底下有倒数，像「奥 · 2 回合」。到了会变成红字「奥 · 可用」，人物上方还飘出「奥义可用」。每场第一次能用的时候，战报里也会提醒一句。</p>
${clip('aoyi-trigger',720,216,'名牌变成「奥 · 可用」，指令栏多出「奥义」，点它再选目标。','战斗中小满的名牌显示奥义可用，点下指令栏里的奥义，再选择一名敌人。')}`],
      ['how','04 / 怎么放',`<ol>
<li>轮到这个角色时，指令栏里多了一项「奥义」。点它，或者按 <kbd>6</kbd>。队里有替补时是 <kbd>7</kbd>。</li>
<li>主角两招都有了的话，会先弹出一个小列表，按数字键选一招。</li>
<li>只打一个人的招，接下来会问「飞白落在谁身上？」这样的话，点一个敌人就行。打全体的、给自己人加的，选完直接放。点错了按 <kbd>Esc</kbd> 退回去。</li>
</ol>
<p>每场第一次放会有角色特写，大概 4 秒。同一场再放就没有特写了，动画也快一些，2 秒左右。嫌慢的话，点一下或按任意键就能跳过。系统设置里开了减少动态效果的，只看到最后一帧和招名。</p>
<p>开着自动作战也会放，能用就用。</p>
${clip('aoyi-feibai',480,270,'飞白：小满出场，一笔写出白虎。','飞白的奥义演出：小满的特写，飞白两个字，随后一只水墨白虎扑向敌人。')}`],
      ['list','05 / 十招一览',`<ul>
<li><strong>飞白（主角）：</strong>对一个敌人连砍三笔，分别是 0.9、0.9 和 1.2 倍攻击。无视防御，必中，也不会招来反击。</li>
<li><strong>点睛（主角，8 级）：</strong>敌方全体吃 1.4 倍攻击，无视防御，必中。敌人的行动条全部往回退三成，最快的那个退五成。和飞白共用一个冷却。</li>
<li><strong>借道（闻舟）：</strong>从一个敌人身上穿过三次，每次 0.8 倍攻击，第三下无视防御。之后谁来打他，他一定还手。</li>
<li><strong>三叠（阿绫）：</strong>全队回 25% 最大生命，最少回 10 点。顺带解毒，每人再回 1 点灵力。</li>
<li><strong>劈山（石阙）：</strong>劈敌方前排，1.5 倍攻击。前排没倒的话，余势扫到后排，0.5 倍。每打中一个人，石阙自己得 8 点护盾。</li>
<li><strong>越守（凌朔）：</strong>全队加护盾，每人加自己最大生命的 20%。</li>
<li><strong>千金方（白术）：</strong>全队回 35% 最大生命，解掉中毒和昏睡。</li>
<li><strong>翻盘（卫九）：</strong>重击一个敌人。卫九自己血越少，打得越重，从 1.2 倍到 3 倍攻击。</li>
<li><strong>第七回（醒木）：</strong>重击一个敌人，1.6 倍攻击，再把他的行动条拉回五成。打不断对方的招牌招式。</li>
<li><strong>朱批（誊录官）：</strong>全队解除封技，每人得 8 点护盾。</li>
</ul>
${clip('aoyi-jiedao',480,270,'借道：闻舟化成鲲，卷着浪从敌阵里穿过去。','借道的奥义演出：闻舟的特写之后，一条水墨大鱼卷着浪花冲过敌人。')}
${clip('aoyi-sandie',480,270,'三叠：阿绫一曲，白鹤飞过全队。','三叠的奥义演出：阿绫抱琴的特写之后，几只白鹤飞过己方队伍。')}`],
      ['notes','06 / 几点提醒',`<ul>
<li>对上会放招牌招式的高手，一招奥义最多削掉他 20% 的生命，别想一下秒掉。</li>
<li>高手蓄力准备招牌招式的时候，奥义打不断他。</li>
<li>群英会里不能用奥义。</li>
</ul>`]
    ]);
    } else {
      article(guide, 'You wake up on a riverbank with no clue what’s going on. Here’s the route from there to opening Tidewatch Tavern, with real screenshots. After that we’ll find the hunting spot in Reed Marsh and get the Earth God to tag along.', [
        ['start','01 / Enter the scroll',`${shotNote}<ol>
<li>Open <a href="${gameLink}">Guest of the Scroll</a>. It goes with your browser’s language, and if it guesses wrong you can switch under Language on the title screen. Got a save? Hit “Continue”. First time? Hit “New journey”, pick the male or female traveler, give them a name and hit “Enter the scroll”. You can skip the opening film. We won’t be offended. Much.${shot('start','Pick your traveler, name them, then “Enter the scroll”.','The traveler selection screen with the male and female travelers, a name field and the Enter the scroll button.')}</li>
<li>You come to on the riverbank. Walk right and the Earth God has a few words for you. Just listen, there’s nothing to do yet.<p class="article-controls"><strong>Controls:</strong> on a computer it’s <kbd>A</kbd> / <kbd>D</kbd> or the arrow keys to walk, hold <kbd>Shift</kbd> to run, <kbd>E</kbd> to interact. On a phone or tablet, hold Left or Right to walk and tap the prompt when it pops up.</p></li>
</ol>`],
        ['road','02 / Clear the roadblock with Wen Zhou',`<ol>
<li>Head east along the river (right side of your screen). There’s a “Traveler by the bridge”. Talk to him and pick “Clear the roadblock together”. That’s Wen Zhou, and he’s with you now.</li>
<li>Keep walking right to “Clear the roadblock”, interact, then hit “Fight” on the formation screen. No auto-battle for this one, it’s all you. When an ally’s turn bar fills up, pick “Attack” or a skill you can use, then click an enemy. Gang up on one of them until they drop, then move on. Win, sit through the chat afterward, and Wen Zhou hands you an Auto-battle Talisman. Hang on to it.${shot('road-battle','First fight is all you: pick “Attack” or a skill, then click an enemy.','The roadblock battle with the traveler and Wen Zhou, showing the available battle commands.')}</li>
<li>Keep going east to “Cross east · Tidewatch Street” and interact. Welcome to Tidewatch Street.</li>
</ol>`],
        ['tavern','03 / Bring back the supplies and open the tavern',`<ol>
<li>Walk right. You get a little scene at the tavern door, and yep, the sign still says “Closed”. A few steps past it is Innkeeper Liu. Pick “Accept errand: Escort supplies through Reed Marsh”.${shot('commission','Innkeeper Liu has your first errand.','Innkeeper Liu’s dialogue options include Accept errand: Escort supplies through Reed Marsh.')}</li>
<li>Go to the east end of the street and interact with “To Reed Marsh”. Keep walking right until you find “Escort supplies” and start the fight. You win if you knock everyone out, or if you just hang on until the relief boat shows up. Don’t feel like babysitting it? Burn that talisman from before and switch on “Auto”.</li>
<li>When it’s over, walk back left, leave through the west exit (“West · Report back on Tidewatch Street”) and talk to Innkeeper Liu again. That’s it, the tavern’s open. There’s no separate open-the-shop button, and plenty of people go hunting for one. Want to be sure? Walk a few steps left of Liu and interact with “Tidewatch Tavern · Go in to the counter”. If it lets you in, you’re good.</li>
</ol>`],
        ['hunt','04 / Find the Reed Marsh hunting grounds',`<p>Hunting opens up the moment the tavern does. You don’t need the Earth God for it.</p><ol>
<li>Go into Reed Marsh from the east end of Tidewatch Street and walk right a little. See the “Rustling reeds · Hunt”? Interact with it.</li>
<li>“Hunt in person” works straight away, no warm-up hunt needed. Not in the mood today? “Skip the hunt” is right there.${shot('hunting','“Hunt in person” starts the fight. Sweeps unlock later.','The Reed Marsh hunting menu offers Hunt in person, Talisman sweep and Skip the hunt.')}</li>
<li>“Talisman sweep” takes a bit more: three wins in person, level 3, and it eats a talisman every time.</li>
</ol>`],
        ['earth-god','Next / Invite the Earth God along',`<p>No burrow travel (the “T” button) until the Earth God is traveling with you. And he won’t come until you’ve beaten the Toll Collector at the Trading Post.</p><ol>
<li>Once the tavern’s open, there’s a “Girl with a zither” on Tidewatch Street. Go say hi and you can ask A Ling to join. She heals, which is lovely, but she’s optional and has nothing to do with the Earth God.</li>
<li>Cross Reed Marsh and take the east exit (“East along the river · To the Trading Post”). Keep going right to “Trading Post · Toll Collector”. Here’s the catch: as long as anyone’s still standing next to him, he only takes half damage. So take out the guard and the crossbowman first. The crossbowman hangs out in the back row, so you need ranged attacks to reach him. Drop all three and you get the Paper-road Deed.</li>
<li>Skip the boat. Walk back west the way you came: Reed Marsh, Tidewatch Street, then the riverbank. Find the old man from the very start, interact with “Talk to the Earth God”, and once he’s done talking pick “Invite him along”. A “T” button shows up at the top right. Press <kbd>T</kbd> or tap it and you can hop to anywhere you’ve already been. Your feet will thank you.</li>
</ol>`]
      ]);
      article(offline, 'Installing just gives you an icon to launch from. What actually lets you play offline is downloading the whole scroll inside the game, and you can do that without installing anything.', [
        ['install','01 / Optional: add the game to your device',`<p>Get online and open <a href="${gameLink}">the game itself</a>, not this studio page about it. On the title screen, tap “Install &amp; play offline”. Already mid-game? It’s under ⚙ Settings at the top right.</p>
<aside class="article-safety"><strong>Safari players, read this first:</strong> if you open the game from your Home Screen or Dock, Safari treats it as a separate place and your saves don’t come along. Already have progress? Stay in your normal Safari tab and jump to “02 / Download the whole scroll”. Starting fresh and want to play from an icon? Add the icon as below, open it, and download from there.</aside>
<ul><li><strong>Chrome / Edge on a computer:</strong> if the panel shows “Install Guest of the Scroll”, click it and confirm. The install icon in the address bar or the browser menu works too.</li>
<li><strong>Chrome on Android:</strong> use the game’s install button, or “Install app” in Chrome’s menu. Some versions hide it under “Add to Home screen”.</li>
<li><strong>iPhone / iPad:</strong> open the game in Safari, tap Share, pick “Add to Home Screen”, then “Add”.</li>
<li><strong>Safari on Mac:</strong> if the File menu has “Add to Dock”, use that.</li></ul>
<p>No install button anywhere? Don’t sweat it. Skip this step and download the offline files right in your browser.</p>`],
        ['download','02 / Download the whole scroll',`<ol>
<li>Get online and open Guest of the Scroll in the browser or app you’re actually going to play in. Not a private window, it forgets everything when you close it. On the title screen, tap “Install &amp; play offline”. Already in the game? Tap ⚙ at the top right, then “Install &amp; play offline”. In the installed app it might just say “Offline play”.</li>
<li>Tap “Download offline files”. It grabs the whole scroll, opening film and all, so use Wi-Fi if you can. You can close the panel and keep playing while it downloads. Close the game, though, and the download may stop. No big deal, just tap “Resume download” next time.</li>
<li>When it says the files are downloaded and asks you to reopen, close every Guest of the Scroll window, then open the same address or icon again. <strong>You’re only ready once it says “Ready for offline play”.</strong></li>
</ol>`],
        ['check','03 / Go offline and make sure it works',`<ol>
<li>Test it before you leave the house. Close the game, turn off your connection, then open the same address in the same browser (or tap the icon). Hit “Continue” if you have a save. Made it in? You’re set.</li>
<li>If it says the download is incomplete, get back online, go to that same browser or app and tap “Resume download”.</li>
</ol><p><strong>A few things about storage:</strong></p><ul>
<li>Your saves and offline files live on this device only. They don’t follow you to another browser or another device. And please don’t clear the browser’s site data, that wipes them.</li>
<li>“Clear offline files” in the game only deletes the download. Your saves and settings stay put.</li>
<li>Every now and then a browser clears out offline files on its own. If that happens, get online and download again.</li>
</ul>`]
      ]);
      article(aoyi, 'Ultimates are your big flashy moves, and you get one every three turns. The traveler unlocks one after the first win. Companions have to be promoted first. Below is how to unlock them, when they’re ready, how to fire them off, and what all ten actually do.', [
        ['what','01 / What is an ultimate?',`${shotNote}<p>An ultimate is a character’s big move. The screen goes dark, an ink-painted spirit beast shows up, and it hits way harder than any normal skill. Honestly, it’s our favorite part of a fight.</p>
<p>The traveler gets two: Flying White and Dragon’s Eye. Eight of the companions have one each. In the Party roster, look for a little “U” badge in a character’s top-left corner (in our Chinese screenshots it’s 奥). Red means unlocked. Gray means not yet. You’ll see the same badge in Formation and in the Character collection.</p>
${roster('Xiaoman and Wen Zhou are red. A Ling hasn’t been promoted yet, so she’s still gray.','In the party roster, Xiaoman and Wen Zhou have red ultimate badges at the top left and A Ling has a gray one.')}`],
        ['unlock','02 / How to unlock them',`<p><strong>The traveler:</strong> win your first battle and Flying White is yours. Hit level 8 for Dragon’s Eye.</p>
<p>Companions only need their first promotion. No tier 2 spar needed. Once the tavern’s open, go to the counter, tap “View roster” and pick a companion’s portrait. Scroll down to “Promotion”. Whatever you’re missing is listed after “Still needed:”.</p>
<h3>Let’s do Wen Zhou’s Passing Through</h3>
<ol>
<li>Get Wen Zhou to level 3. Short on XP? Take him into fights. Talisman sweeps give zero XP, so they won’t help here.</li>
<li>Grab <strong>3 Snakeskin</strong>. Not enough? <a href="${href(guide,zh)}#hunt">Hunt in Reed Marsh</a>, you get 2 per win. Back in the roster, pick Wen Zhou and tap “Deliver request”. The one you want is “Weave three pairs of straw sandals for the Tidewatch Street porters”.</li>
<li>You need a bottle of <strong>Ginger Fire, Fine quality or better</strong>, on the wine shelf. At the counter, go to “Brew in cellar”, pick Ginger Fire and brew a vat with “Manual heat”. Only got Common? Use “Auto-brew” next time and you’ll get Fine. Each vat needs two journey legs before it hits the shelf. Once it’s there, tap “Keep” so your guests don’t drink it. A kept bottle still counts for the promotion.</li>
</ol>
<p>Got everything? Tap “Offer favorite to promote” in the roster. Wen Zhou drinks his wine, becomes a Wandering Knight, and Passing Through is unlocked. Nice.</p>
<h3>What about everyone else?</h3>
<p>Same deal: level 3, hand in the materials, promote. These wines all need to be Fine or better too.</p>
<ul>
<li><strong>A Ling (Three Refrains):</strong> Fine Snake Gall ×1, Osmanthus Wine.</li>
<li><strong>Shi Que (Mountain Splitter):</strong> Snakeskin ×2, Ginger Fire.</li>
<li><strong>Ling Shuo (Hold the Pass):</strong> Reed Dew ×2, Mellow Rice Wine.</li>
<li><strong>Bai Zhu (Priceless Remedy):</strong> Reed Dew ×2, Bittersweet Gall Wine.</li>
<li><strong>Wei Jiu (Turn the Tables):</strong> Snakeskin ×2, Mellow Rice Wine.</li>
<li><strong>Xing Mu (Chapter Seven):</strong> Swallow Feather ×2, Osmanthus Wine.</li>
<li><strong>Registrar (Vermilion Decree):</strong> Old Brass Buckle ×2, Mellow Rice Wine.</li>
</ul>
<p>No Bittersweet Gall Wine in your cellar? Wait for Merchant Cheng to drop by and buy the “Gall wine recipe” on the “Merchant” tab for 8 coins. Beating Chi Xiu in a spar gets you the recipe too.</p>`],
        ['when','03 / When can you use one?',`<p>The count resets every battle. Once a character has taken 3 turns of their own, their ultimate is ready. Use it, and they need another 3 of their own turns before it’s back. So if nothing goes sideways, that’s turn 3, turn 6, turn 9.</p>
<p>Stuff that trips people up: turns spent asleep still count. Sitting in reserve before you’ve stepped in doesn’t. And holding it doesn’t bank you a second one for later.</p>
<p>Keep an eye on the nameplate. It counts down, like “Ult · 2”. When it’s ready it turns red and says “Ult · Ready”, and “Ult ready” pops up over the character’s head. The battle log gives you a shout too, the first time it’s ready each battle.</p>
${clip('aoyi-trigger',720,216,'“Ult · Ready” on the nameplate, “Ultimate” in the command bar. Tap it, pick a target.','In battle, Xiaoman’s nameplate shows the ultimate is ready; the Ultimate command is chosen, then an enemy is selected.')}`],
        ['how','04 / How to use one',`<ol>
<li>On that character’s turn there’s a new “Ultimate” option in the command bar. Tap it or press <kbd>6</kbd> (it’s <kbd>7</kbd> if you have someone in reserve).</li>
<li>If the traveler has both ultimates, you get a quick little list first. Press a number key to pick.</li>
<li>Single-target ones ask something like “Who will receive Flying White?”. Click an enemy. The ones that hit everybody or help your team just go. Clicked the wrong thing? <kbd>Esc</kbd> backs you out.</li>
</ol>
<p>Your first ultimate each battle gets a character close-up, about 4 seconds. After that, in the same battle, there’s no close-up and it plays in about 2 seconds. Impatient? Click or hit any key to skip. If you’ve turned on reduced motion in your system settings, you just get the last frame and the move’s name.</p>
<p>Auto-battle uses ultimates too. The second one’s ready, it fires.</p>
${clip('aoyi-feibai',480,270,'Flying White: Xiaoman steps up and paints a white tiger in one stroke.','Flying White’s ultimate scene: a close-up of Xiaoman, the move’s name, then an ink-wash white tiger leaping at the enemy.')}`],
        ['list','05 / All ten ultimates',`<ul>
<li><strong>Flying White (traveler):</strong> Three slashes on one enemy: 0.9×, 0.9×, then 1.2× Attack. Ignores defense, never misses, and nobody gets to counter it.</li>
<li><strong>Dragon’s Eye (traveler, level 8):</strong> Hits every enemy for 1.4× Attack, ignores defense, never misses. It also shoves every enemy’s turn bar back 30%, and the fastest one gets shoved back 50%. Shares a cooldown with Flying White, so it’s one or the other.</li>
<li><strong>Passing Through (Wen Zhou):</strong> Slices through one enemy three times at 0.8× Attack each, and the third hit ignores defense. After that, whoever hits him next is getting countered. Guaranteed.</li>
<li><strong>Three Refrains (A Ling):</strong> Heals the whole party for 25% of max HP (at least 10). Cures poison too, and everyone gets 1 Spirit back.</li>
<li><strong>Mountain Splitter (Shi Que):</strong> Smashes the enemy front row for 1.5× Attack. If anyone up front is still standing, the follow-through spills into the back row for 0.5×. Shi Que gets 8 shield for every enemy he hits.</li>
<li><strong>Hold the Pass (Ling Shuo):</strong> Shields the whole party. Each shield is worth 20% of that ally’s own max HP.</li>
<li><strong>Priceless Remedy (Bai Zhu):</strong> Heals the whole party for 35% of max HP and clears poison and sleep.</li>
<li><strong>Turn the Tables (Wei Jiu):</strong> One big hit on one enemy. The lower Wei Jiu’s own HP, the harder it lands, anywhere from 1.2× to 3× Attack. Living dangerously pays off.</li>
<li><strong>Chapter Seven (Xing Mu):</strong> A heavy 1.6× Attack hit on one enemy that also knocks their turn bar back 50%. It won’t interrupt a signature move, though.</li>
<li><strong>Vermilion Decree (Registrar):</strong> Clears skill seals off the whole party and gives everyone 8 shield.</li>
</ul>
${clip('aoyi-jiedao',480,270,'Passing Through: Wen Zhou turns into a giant fish and rides a wave straight through them.','Passing Through’s ultimate scene: after a close-up of Wen Zhou, a huge ink-wash fish crashes through the enemies in a spray of waves.')}
${clip('aoyi-sandie',480,270,'Three Refrains: A Ling plays, and white cranes sweep over the team.','Three Refrains’ ultimate scene: after a close-up of A Ling holding her zither, white cranes fly over the party.')}`],
        ['notes','06 / A few things to know',`<ul>
<li>Bosses with signature moves lose at most 20% of their HP to a single ultimate. No one-shotting them, sorry.</li>
<li>If a boss is charging up a signature move, your ultimate won’t interrupt it.</li>
<li>You can’t use ultimates in the Tournament.</li>
</ul>`]
      ]);
    }
  }
  shell('about',{
    title:l('About angGoGo Studio','关于我们'),
    description:l('The goal at angGoGo Studio is simple: make people happy and give them something fun to play.','昂狗狗工作室的愿望很简单：让大家开心，有好玩的游戏可以玩。'),
    keywords:l(['angGoGo Studio','昂狗狗工作室','indie game studio'],['昂狗狗工作室','独立游戏工作室','angGoGo Studio'])
  },`
<section class="about-head"><div class="wrap about-grid"><div><a class="crumb" href="${url('home')}">← ${games}</a>
<p class="eyebrow">${l('About the studio','关于工作室')}</p><h1>${l('angGoGo Studio','昂狗狗工作室')}<small lang="${zh ? 'en' : 'zh-CN'}">${l('昂狗狗工作室','angGoGo Studio')}</small></h1>
<p class="lede">${l('The goal is simple: make people happy and give them something fun to play.','愿望很简单：让大家开心，有好玩的游戏可以玩。')}</p>
<p class="about-note">${l('A laugh, a little adventure, or a welcome break. We hope you leave with a smile.','笑一笑，来一场小冒险，或者轻松歇一会儿。希望你玩过之后，能带着笑意离开。')}</p>
<p class="about-next">${l('Find something fun to play:','找个游戏，开心玩一会儿：')} <a href="${url('pickleball')}">${pName}</a> <span aria-hidden="true">·</span> <a href="${url('juan-zhong-ke')}">${jName}</a></p></div>
<div class="about-dog"><img src="media/bulldog-eyeless.webp" width="639" height="800" alt="${dogAlt}">${eyes}</div></div></section>
<section class="wrap contact-section" aria-labelledby="contact-title">
<div><p class="eyebrow">${l('Get in touch','联系我们')}</p><h2 id="contact-title">${l('Send us a note.','给我们留言。')}</h2>
<p class="about-note">${l('Questions, feedback or something else? Choose a topic and tell us what’s on your mind.','游戏问题、建议，或其他想说的话？请选择主题，给我们留言。')}</p></div>
<form class="contact-form" action="/api/contact" method="post">
<label for="contact-topic">${l('Topic','主题')}</label>
<select id="contact-topic" name="topic" required><option value="" selected disabled>${l('Choose a topic','请选择主题')}</option><option value="pickleball">${pName}</option><option value="juan-zhong-ke">${jName}</option><option value="other">${l('Other Topic','其他主题')}</option></select>
<label for="contact-name">${l('Name','称呼')}</label><input id="contact-name" name="name" autocomplete="name" maxlength="64" required>
<label for="contact-email">${l('Email','电子邮箱')}</label><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required>
<label for="contact-message">${l('Message','留言')}</label><textarea id="contact-message" name="message" rows="6" maxlength="4000" required></textarea>
<div class="contact-trap" aria-hidden="true"><label for="contact-website">Website</label><input id="contact-website" name="website" tabindex="-1" autocomplete="off"></div>
<p class="contact-privacy">${l('Your name, email and message are sent via Brevo to our shared NearbyGame inbox so we can reply.','你的称呼、邮箱和留言将通过 Brevo 发送至我们共用的 NearbyGame 邮箱，以便回复。')}</p>
<button class="action" type="submit" disabled>${l('Send message','发送留言')}</button>
<p class="contact-status" role="status" aria-live="polite" data-sending="${l('Sending…','发送中…')}" data-success="${l('Thanks! Your message has been sent.','谢谢！你的留言已发送。')}" data-error="${l('Your message could not be sent. Please try again.','留言未能发送，请重试。')}" data-rate="${l('Too many messages. Please wait a minute and try again.','发送过于频繁，请稍等一分钟后重试。')}"></p>
<noscript><p>${l('Please enable JavaScript to send a message, or email','请启用 JavaScript 后发送留言，或发邮件至')} <a href="mailto:hello@nearbygame.com">hello@nearbygame.com</a>.</p></noscript>
</form></section>`);
  if (!zh) shell('404',{title:'Page not found · 页面不存在',description:'This page doesn’t exist. 页面不存在。'},`
<section class="about-head"><div class="wrap about-grid"><div><p class="eyebrow">404 · <span lang="zh-CN">页面不存在</span></p>
<h1>Page not found<small lang="zh-CN">这一页走丢了</small></h1>
<p class="lede">The dog sniffed everywhere, but this page isn’t here. <span lang="zh-CN">狗狗到处闻了闻，还是没找到这一页。</span></p>
<p class="about-next">Try: <a href="${href('home',false,'/')}">Studio home</a> <span aria-hidden="true">·</span> <a href="${href('pickleball',false,'/')}">Fair &amp; Square</a> <span aria-hidden="true">·</span> <a href="${href('juan-zhong-ke',false,'/')}">Juan Zhong Ke</a></p>
<p class="about-next" lang="zh-CN">去看看：<a href="${href('home',true,'/')}">中文首页</a> <span aria-hidden="true">·</span> <a href="${href('pickleball',true,'/')}">公平对决</a> <span aria-hidden="true">·</span> <a href="${href('juan-zhong-ke',true,'/')}">卷中客</a></p></div>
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
