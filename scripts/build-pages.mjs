import { readFile, writeFile } from 'node:fs/promises';

const site = new URL('../site/', import.meta.url);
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
const time = sec => `00:${String(sec).padStart(2,'0')}`;
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const attr = value => escape(JSON.stringify(value)).replaceAll('"','&quot;');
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

for (const zh of [false,true]) {
  const l = (en,cn) => zh ? cn : en;
  const lang = l('en','zh-CN');
  const url = id => filename(id,zh);
  const pName = l('Fair &amp; Square Pickleball Tournament','公平对决：匹克球锦标赛');
  const jName = l('Juan Zhong Ke','卷中客');
  const games = l('Our games','工作室游戏');
  const studio = l('angGoGo Studio','昂狗狗工作室');
  // Swap for an action() link to the Store listing once it is live.
  const soon = `<p class="soon">${l('Free Windows demo · Coming soon to Microsoft Store','免费 Windows 试玩版 · 即将登陆 Microsoft Store')}</p>`;
  const play = l('Play free in browser','免费在线玩');
  const action = (href,label,extra='') => `<a class="action" href="${href}" ${extra}>${label} ${arrow}</a>`;
  const dark = id => id === 'home' || id === 'about';
  function shell(id,title,description,content) {
    return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · ${studio}</title><meta name="description" content="${description}"><meta name="theme-color" content="${dark(id) ? '#1a0f14' : '#171622'}">
<link rel="icon" href="media/favicon.png"><link rel="alternate" hreflang="en" href="${filename(id,false)}"><link rel="alternate" hreflang="zh-Hans" href="${filename(id,true)}">
<link rel="preload" href="fonts/fredoka-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="studio.css">${id === 'home' ? '<link rel="stylesheet" href="showtime.css">' : ''}<script defer src="studio.js"></script></head><body class="page-${id}" id="top">
<a class="skip" href="#main">${l('Skip to content','跳到正文')}</a>
<header class="mast"><div class="wrap bar"><a class="brand" href="${url('home')}" aria-label="${studio}"><img src="media/favicon.png" width="36" height="36" alt=""><span>angGoGo<small>STUDIO</small></span></a>
${id === 'home' ? `<span class="house-sign">${l('Independent game studio','独立游戏工作室')}</span>` : ''}<nav aria-label="${l('Studio navigation','工作室导航')}"><a href="${url('home')}"${id === 'home' ? ' aria-current="page"' : ''}>${l('Games','游戏')}</a><a href="${url('about')}"${id === 'about' ? ' aria-current="page"' : ''}>${l('About','关于我们')}</a></nav>
<div class="language" role="group" aria-label="${l('Language','页面语言')}">${[false,true].map(c=>`<a href="${filename(id,c)}" lang="${c?'zh-CN':'en'}" hreflang="${c?'zh-Hans':'en'}"${c===zh?' aria-current="page"':''}>${c?'中文':'EN'}</a>`).join('')}</div>
</div></header><main id="main">${content}</main>
<footer><div class="wrap foot"><span><strong>angGoGo Studio</strong> <span lang="zh-CN">昂狗狗工作室</span></span>
<a href="${id === 'home' ? '#top' : url('home')+'#games'}">${id === 'home' ? l('Back to top ↑','回到顶部 ↑') : l('← Back to our games','← 返回工作室游戏')}</a></div></footer></body></html>`;
  }
  const back = `<button type="button" class="back-dog" data-home>← ${l('Back to the dog','回到狗狗身边')}</button>`;
  const dogAlt = l('The studio bulldog, head tilted and tongue out','歪着头、吐着舌头的工作室斗牛犬');
  // Pupils and lids for the eyeless artwork: studio.css places them, studio.js makes them follow the pointer.
  const eyes = '<span class="eyes" aria-hidden="true"><span class="eye eye-r"><i class="pupil"></i><b class="lid"></b></span><span class="eye eye-l"><i class="pupil"></i><b class="lid"></b></span></span>';
  const petMoves = Object.fromEntries(Object.entries(moves).map(([key,[en,cn,statusEn,statusCn]]) => [key,{say:zh ? cn : en,status:zh ? statusCn : statusEn}]));
  const home = shell('home',l('Studio spotlight','狗狗登场'),l('Meet the studio dog, preview real pickleball rallies, or step into the free painted adventure Juan Zhong Ke.','和工作室的狗狗打个招呼，看匹克球实机演示，或免费走进水墨冒险《卷中客》。'),`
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
  const sport = shell('pickleball',pName,l('Watch real rallies and learn the modes. A free Windows demo is coming soon to Microsoft Store.','看实机回合，了解三种玩法。免费 Windows 试玩版即将登陆 Microsoft Store。'),`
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

  const scroll = shell('juan-zhong-ke',jName,l('Enter an ink-painted adventure, explore the gallery, and play free with local saves.','走进水墨画卷，看看沿途风景。免费在线玩，进度留在本机。'),`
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
  const about = shell('about',l('About','关于我们'),l('About angGoGo Studio. This page is still being written.','关于昂狗狗工作室。这一页正在撰写中。'),`
<section class="about-head"><div class="wrap about-grid"><div><a class="crumb" href="${url('home')}">← ${games}</a>
<p class="eyebrow">${l('About the studio','关于工作室')}</p><h1>${l('angGoGo Studio','昂狗狗工作室')}<small lang="${zh ? 'en' : 'zh-CN'}">${l('昂狗狗工作室','angGoGo Studio')}</small></h1>
<p class="lede">${l('This page is still being written. Check back soon.','这一页还在撰写中，敬请期待。')}</p><p class="soon-tag">${l('Coming soon','即将上线')}</p>
<p class="about-next">${l('Meanwhile, the games are open:','先去玩玩看：')} <a href="${url('pickleball')}">${pName}</a> <span aria-hidden="true">·</span> <a href="${url('juan-zhong-ke')}">${jName}</a></p></div>
<div class="about-dog"><img src="media/bulldog-eyeless.webp" width="639" height="800" alt="${dogAlt}">${eyes}</div></div></section>`);
  for (const [id,html] of [['home',home],['pickleball',sport],['juan-zhong-ke',scroll],['about',about]]) await writeFile(new URL(url(id),site),html);
}
