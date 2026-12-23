const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const between = (min,max) => min+Math.random()*(max-min);
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
const near = (a,b,gap = .05) => Math.abs(a-b) < gap;
const centre = box => ({x:box.left+box.width/2,y:box.top+box.height/2});
// Frame-rate independent smoothing; tau is the time constant in seconds.
const ease = (from,to,dt,tau) => from+(to-from)*(1-Math.exp(-dt/tau));
function shuffle(list) {
  for (let i = list.length-1; i > 0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [list[i],list[j]] = [list[j],list[i]];
  }
  return list;
}

// One requestAnimationFrame loop drives everything on the stage. A job returns false to leave it.
const jobs = new Set();
let frameId = 0, lastFrame = 0;
function frame(job) {
  jobs.add(job);
  if (!frameId) { lastFrame = performance.now(); frameId = requestAnimationFrame(tick); }
}
function tick(now) {
  const dt = clamp((now-lastFrame)/1000,0,.05);
  lastFrame = now;
  for (const job of [...jobs]) if (job(now,dt) === false) jobs.delete(job);
  frameId = jobs.size ? requestAnimationFrame(tick) : 0;
}

// Ambient motion runs only while the dog's scene is on screen, the tab is visible, and motion is welcome.
function watchStage(stage) {
  const listeners = [];
  const status = {
    scene:'studio', visible:true,
    live: () => !document.hidden && status.visible && status.scene === 'studio' && !reduced.matches,
    on: listener => listeners.push(listener)
  };
  const changed = () => { for (const listener of listeners) listener(); };
  new IntersectionObserver(([entry]) => { status.visible = entry.isIntersecting; changed(); }).observe(stage);
  stage.addEventListener('scene',event => { status.scene = event.detail; changed(); });
  document.addEventListener('visibilitychange',changed);
  reduced.addEventListener('change',changed);
  return status;
}

// Pupils that look at things. Each eye is a tilted window over the eyeless artwork; with no inline
// styles, the stylesheet's resting pupils recreate the artwork's own cross-eyed stare.
function makeEyes(root) {
  const eyes = [...root.querySelectorAll('.eye')].map((el,i) => ({el,pupil:el.querySelector('.pupil'),spin:i ? -1 : 1,x:0,y:0,free:true}));
  let geometry = null;
  function measure() {
    // A rotated root, like the About page's tilted dog, turns every eye's frame with it.
    const turn = parseFloat(getComputedStyle(root).rotate) || 0;
    geometry = eyes.map(eye => {
      const style = getComputedStyle(eye.el), size = parseFloat(getComputedStyle(eye.pupil).width);
      const tilt = (parseFloat(style.getPropertyValue('--tilt'))+turn)*Math.PI/180;
      const rest = {x:parseFloat(style.getPropertyValue('--rx'))*size,y:parseFloat(style.getPropertyValue('--ry'))*size};
      if (eye.free) { eye.x = rest.x; eye.y = rest.y; }
      return {cos:Math.cos(tilt),sin:Math.sin(tilt),w:parseFloat(style.width),h:parseFloat(style.height),r:size/2,rest};
    });
  }
  return {
    remeasure() { geometry = null; },
    // Eases the pupils toward a viewport point, spins them when dizzy, or returns them to rest; true once they arrive.
    step(now,dt,aim,dizzy) {
      if (!geometry) measure();
      let settled = true;
      eyes.forEach((eye,i) => {
        const g = geometry[i];
        let tx = g.rest.x, ty = g.rest.y, tau = .2;
        if (dizzy) {
          const radius = Math.min(g.w,g.h)/2-g.r*.9, angle = now/1000*8*eye.spin;
          tx = Math.cos(angle)*radius; ty = Math.sin(angle)*radius; tau = .03;
        } else if (aim) {
          const eyeAt = centre(eye.el.getBoundingClientRect());
          const dx = aim.x-eyeAt.x, dy = aim.y-eyeAt.y, d = Math.hypot(dx,dy);
          if (d > .5) {
            // Aim in the eye's own tilted frame and stop before the pupil leaves the white.
            const ux = (dx*g.cos+dy*g.sin)/d, uy = (dy*g.cos-dx*g.sin)/d;
            const a = g.w/2-g.r*.84, b = g.h/2-g.r*.84;
            const reach = a*b/Math.hypot(b*ux,a*uy)*Math.min(1,d/(d+60)*1.15);
            tx = ux*reach; ty = uy*reach;
          } else tx = ty = 0;
          tau = .06;
        }
        eye.x = ease(eye.x,tx,dt,tau); eye.y = ease(eye.y,ty,dt,tau);
        if (!near(eye.x,tx) || !near(eye.y,ty)) settled = false;
      });
      return settled;
    },
    write() {
      for (const eye of eyes) { eye.pupil.style.translate = `${eye.x.toFixed(2)}px ${eye.y.toFixed(2)}px`; eye.free = false; }
    },
    clear() {
      eyes.forEach((eye,i) => {
        eye.pupil.style.translate = ''; eye.free = true;
        if (geometry) { eye.x = geometry[i].rest.x; eye.y = geometry[i].rest.y; }
      });
    }
  };
}

// Blinks every few seconds, sometimes twice, while the dog is on show and calm.
function blinkLoop(lids,live,calm = () => true) {
  let timer = 0;
  const blink = () => {
    lids.classList.add('blink');
    setTimeout(() => lids.classList.remove('blink'),130);
  };
  return function blinks() {
    clearTimeout(timer);
    if (!live()) return;
    timer = setTimeout(() => {
      if (live() && calm()) {
        blink();
        if (Math.random() < .2) setTimeout(blink,300);
      }
      blinks();
    },between(2500,6500));
  };
}

// Where the pointer is, or null once it goes quiet. A still mouse holds the dog's attention for 5s;
// a lifted finger lets go after 1.2s.
function trackPointer(changed) {
  const pointer = {at:null};
  let timer = 0;
  function forget() {
    clearTimeout(timer);
    pointer.at = null;
    changed(false);
  }
  function follow(event) {
    pointer.at = {x:event.clientX,y:event.clientY};
    clearTimeout(timer);
    if (event.pointerType !== 'touch') timer = setTimeout(forget,5000);
    changed(true);
  }
  addEventListener('pointermove',follow,{passive:true});
  addEventListener('pointerdown',follow,{passive:true});
  for (const type of ['pointerup','pointercancel']) addEventListener(type,event => {
    if (event.pointerType === 'touch') { clearTimeout(timer); timer = setTimeout(forget,1200); }
  },{passive:true});
  document.addEventListener('pointerout',event => { if (!event.relatedTarget && event.pointerType === 'mouse') forget(); });
  return pointer;
}

function attachLife(stage,status) {
  const set = stage.querySelector('.dog-set'), dog = set.querySelector('.studio-dog');
  const pool = set.querySelector('.pool'), ball = set.querySelector('.ball'), lids = set.querySelector('.eyes');
  const arena = stage.querySelector('.arena');
  const landmarks = [...stage.querySelectorAll('.pick img,.scene-menu h1')];
  const gaze = makeEyes(set), blinks = blinkLoop(lids,status.live,() => !set.dataset.react);
  const state = {px:0,py:0};
  let running = false, glance = null, glanceTimer = 0;
  let mode = '', modeStart = 0, busyUntil = 0, poolX = 0, poolY = 0, lean = 0;
  const pointer = trackPointer(active => {
    if (active) { glance = null; clearTimeout(glanceTimer); }
    wake();
    if (!active) wander();
  });

  function write() {
    pool.style.translate = `${poolX.toFixed(2)}px ${poolY.toFixed(2)}px`;
    arena.style.setProperty('--px',`${state.px.toFixed(2)}px`);
    arena.style.setProperty('--py',`${state.py.toFixed(2)}px`);
    dog.style.rotate = `${lean.toFixed(3)}deg`;
    gaze.write();
  }
  // Hand everything back to the stylesheet.
  function clear() {
    pool.style.translate = dog.style.rotate = '';
    arena.style.removeProperty('--px'); arena.style.removeProperty('--py');
    poolX = poolY = lean = state.px = state.py = 0;
    gaze.clear();
  }
  function step(now,dt) {
    if (reduced.matches) { running = false; clear(); return false; }
    const live = status.live(), busy = live && mode && now < busyUntil;
    const body = dog.getBoundingClientRect(), area = stage.getBoundingClientRect();
    const cx = body.left+body.width/2, cy = body.top+body.height*.4;
    let aim = null, dizzy = false;
    if (busy && mode === 'bonk' && now < modeStart+600) aim = centre(ball.getBoundingClientRect());
    else if (busy) dizzy = true;
    else if (live) aim = pointer.at || glance;
    const toward = point => point ? [clamp((point.x-cx)/(area.width/2),-1,1),clamp((point.y-cy)/(area.height/2),-1,1)] : [0,0];
    // The light and the palace follow only a real pointer; the dog's lean also follows its idle glances.
    const [fx,fy] = toward(live && pointer.at), [ax] = toward(aim);
    poolX = ease(poolX,fx*16,dt,1.1); poolY = ease(poolY,fy*10,dt,1.1);
    state.px = ease(state.px,-fx*14,dt,1.6); state.py = ease(state.py,-fy*8,dt,1.6);
    lean = ease(lean,ax*2,dt,.6);
    let settled = near(poolX,fx*16) && near(poolY,fy*10) && near(state.px,-fx*14) && near(state.py,-fy*8) && near(lean,ax*2,.005);
    if (!gaze.step(now,dt,aim,dizzy)) settled = false;
    write();
    if (settled && !dizzy && now >= busyUntil) {
      if (!aim) clear();
      running = false;
      return false;
    }
  }
  function wake() {
    if (running || reduced.matches) return;
    running = true;
    frame(step);
  }

  function spot() {
    const body = dog.getBoundingClientRect();
    const spots = landmarks.map(el => el.getBoundingClientRect()).filter(box => box.width).map(centre);
    spots.push({x:body.left-body.width*1.4,y:body.top+body.height*.35},{x:body.right+body.width*1.4,y:body.top+body.height*.35},{x:body.left+body.width/2,y:body.top-body.height*.9});
    return spots[Math.floor(Math.random()*spots.length)];
  }
  function wander() {
    clearTimeout(glanceTimer);
    if (pointer.at || !status.live()) return;
    glanceTimer = setTimeout(() => {
      glance = Math.random() < .55 ? null : spot();
      wake(); wander();
    },between(1600,3400));
  }

  addEventListener('scroll',wake,{passive:true});
  new ResizeObserver(() => { gaze.remeasure(); wake(); }).observe(dog);
  status.on(() => {
    if (reduced.matches) { clear(); lids.classList.remove('blink'); }
    wander(); blinks(); wake();
  });
  wander(); blinks();
  return {state,react(move,ms) {
    mode = move === 'dizzy' || move === 'bonk' ? move : '';
    modeStart = performance.now(); busyUntil = modeStart+ms;
    lids.classList.remove('blink');
    wake();
  }};
}

// The About page dog only watches: its eyes follow the pointer, blink, and settle back into the
// artwork's stare when the pointer goes quiet or the dog scrolls away.
function attachGaze(dog) {
  const status = watchStage(dog), gaze = makeEyes(dog), lids = dog.querySelector('.eyes');
  const blinks = blinkLoop(lids,status.live);
  let running = false;
  const pointer = trackPointer(wake);
  function step(now,dt) {
    if (reduced.matches) { running = false; gaze.clear(); return false; }
    const aim = status.live() ? pointer.at : null;
    const settled = gaze.step(now,dt,aim,false);
    gaze.write();
    if (settled) {
      if (!aim) gaze.clear();
      running = false;
      return false;
    }
  }
  function wake() {
    if (running || reduced.matches) return;
    running = true;
    frame(step);
  }
  addEventListener('scroll',wake,{passive:true});
  new ResizeObserver(() => { gaze.remeasure(); wake(); }).observe(dog);
  status.on(() => {
    if (reduced.matches) { gaze.clear(); lids.classList.remove('blink'); }
    blinks(); wake();
  });
  blinks();
}

function attachDog(set,life) {
  const dog = set.querySelector('.studio-dog'), reply = dog.querySelector('.dog-reply');
  const announce = set.querySelector('#pet-status'), combo = set.querySelector('.pet-combo'), tally = combo.querySelector('b');
  const moves = JSON.parse(dog.dataset.moves);
  // Keep in step with the keyframe durations in showtime.css.
  const length = {flick:700,hop:760,shake:760,love:1400,wink:800,dizzy:1500,bonk:1350,zoom:1300};
  const regular = Object.keys(moves).filter(move => move !== 'zoom' && length[move]);
  const said = {};
  let deck = [], last = '', busy = false, queued = false, count = 0, lastPet = -Infinity;
  let endTimer = 0, starTimer = 0, comboTimer = 0, drag = null, swallow = false;

  function draw() {
    if (!deck.length) {
      deck = shuffle(regular.slice());
      if (deck.length > 1 && deck.at(-1) === last) [deck[0],deck[deck.length-1]] = [deck[deck.length-1],deck[0]];
    }
    return last = deck.pop();
  }
  function play(move) {
    clearTimeout(endTimer); clearTimeout(starTimer);
    delete set.dataset.react;
    set.classList.remove('stars');
    void set.offsetWidth; // Restart shared keyframes, such as the hearts in love and zoom.
    const {say,status} = moves[move], ms = length[move];
    const line = say[(said[move] = (said[move] ?? -1)+1)%say.length];
    reply.textContent = line;
    announce.textContent = `${line} ${status}`;
    set.style.setProperty('--t',`${ms}ms`);
    set.dataset.react = move;
    busy = true;
    life.react(move,ms);
    if (move === 'bonk') starTimer = setTimeout(() => set.classList.add('stars'),600);
    endTimer = setTimeout(() => {
      delete set.dataset.react;
      set.classList.remove('stars');
      busy = false;
      if (queued) { queued = false; play('zoom'); }
    },ms);
  }
  function pet() {
    const now = performance.now();
    count = now-lastPet < 1400 ? count+1 : 1;
    lastPet = now;
    set.classList.add('met');
    if (count > 1) {
      tally.textContent = `×${count}`;
      set.classList.add('combo');
      if (!reduced.matches) combo.animate?.([{scale:1.35},{scale:1}],{duration:260,easing:'cubic-bezier(.3,1.6,.5,1)'});
      clearTimeout(comboTimer);
      comboTimer = setTimeout(() => set.classList.remove('combo'),1400);
    }
    // Every fifth pet in a streak earns the zoomies; pets during a reaction still count toward it.
    if (count%5 === 0) { if (busy) queued = true; else play('zoom'); }
    else if (!busy) play(draw());
  }
  dog.disabled = false;
  dog.addEventListener('click',event => {
    // A scratch already petted the dog; skip the click its release produces.
    if (event.detail && swallow) { swallow = false; return; }
    pet();
  });
  dog.addEventListener('pointerdown',event => {
    swallow = false;
    if (event.isPrimary && event.button === 0) drag = {id:event.pointerId,x:event.clientX,y:event.clientY,need:8};
  });
  dog.addEventListener('pointermove',event => {
    if (drag?.id !== event.pointerId || !(event.buttons & 1)) return;
    const dx = Math.abs(event.clientX-drag.x);
    if (dx > drag.need && dx > Math.abs(event.clientY-drag.y)) {
      Object.assign(drag,{x:event.clientX,y:event.clientY,need:48});
      swallow = true;
      pet();
    }
  },{passive:true});
  for (const type of ['pointerup','pointercancel','pointerleave']) dog.addEventListener(type,() => { drag = null; });
}

// Lanterns drift up from the palace and embers rise past them; both sit behind the stage.
function attachSky(canvas,status,state) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const paint = (w,h,draw) => {
    const sprite = document.createElement('canvas');
    sprite.width = w; sprite.height = h;
    draw(sprite.getContext('2d'));
    return sprite;
  };
  const glow = paint(32,32,g => {
    const fill = g.createRadialGradient(16,16,0,16,16,16);
    fill.addColorStop(0,'#fff4d6'); fill.addColorStop(.2,'#ffd27ad0'); fill.addColorStop(.5,'#ff8a3a50'); fill.addColorStop(1,'#ff6a2000');
    g.fillStyle = fill; g.fillRect(0,0,32,32);
  });
  const lamp = paint(60,84,g => {
    const halo = g.createRadialGradient(30,40,4,30,40,30);
    halo.addColorStop(0,'#ffb45a80'); halo.addColorStop(1,'#ff7a3000');
    g.fillStyle = halo; g.fillRect(0,0,60,84);
    const body = g.createRadialGradient(27,35,2,30,40,17);
    body.addColorStop(0,'#ffd08a'); body.addColorStop(.45,'#ff6a33'); body.addColorStop(1,'#a8231b');
    g.fillStyle = body; g.beginPath(); g.ellipse(30,40,13,16,0,0,Math.PI*2); g.fill();
    g.strokeStyle = '#7a1a1466'; g.lineWidth = 1;
    for (const k of [.42,.82]) { g.beginPath(); g.ellipse(30,40,13*k,16,0,0,Math.PI*2); g.stroke(); }
    g.fillStyle = '#e8b84a'; g.fillRect(24,22,12,4); g.fillRect(24,54,12,4);
    g.strokeStyle = '#e8b84a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(30,58); g.lineTo(30,69); g.stroke();
    g.fillStyle = '#c8322a'; g.fillRect(28,68,4,10);
  });
  let width = 0, height = 0, embers = [], lanterns = [], running = false, clock = 0;

  const ember = anywhere => ({x:Math.random()*width,y:anywhere ? Math.random()*height : height+between(4,40),rise:between(14,42),size:between(5,13),sway:between(6,22),rate:between(.3,.9),phase:between(0,6.3),flicker:between(3,8)});
  const lantern = (z,anywhere) => ({z,x:width*(Math.random() < .5 ? between(.1,.4) : between(.6,.9)),y:height*(anywhere ? between(.08,.7) : between(.55,.7)),born:anywhere ? -9 : clock,size:10+z*16,rise:5+z*9,sway:between(4,10),rate:between(.25,.55),phase:between(0,6.3)});
  function seed() {
    embers = Array.from({length:Math.round(clamp(width/40,18,48))},() => ember(true));
    // Sorted far to near, so nearer lanterns paint over farther ones.
    lanterns = Array.from({length:7},(_,i) => lantern(.3+.7*(i+Math.random())/7,true));
  }
  function update(dt) {
    clock += dt;
    for (const p of embers) { p.y -= p.rise*dt; if (p.y < -20) Object.assign(p,ember(false)); }
    for (const l of lanterns) { l.y -= l.rise*dt; if (l.y < -l.size*3) Object.assign(l,lantern(l.z,false)); }
  }
  function draw() {
    ctx.clearRect(0,0,width,height);
    for (const l of lanterns) {
      const fade = Math.min(1,(clock-l.born)/3,l.y/(height*.25));
      if (fade <= 0) continue;
      const scale = l.size/32, swing = Math.sin(clock*l.rate+l.phase);
      ctx.globalAlpha = (.35+.55*l.z)*fade;
      ctx.save();
      ctx.translate(l.x+swing*l.sway+state.px*l.z*1.2,l.y+state.py*l.z*.6);
      ctx.rotate(swing*.06);
      ctx.drawImage(lamp,-30*scale,-40*scale,60*scale,84*scale);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of embers) {
      const fade = Math.min(1,p.y/(height*.35),(height-p.y)/(height*.1));
      if (fade <= 0) continue;
      ctx.globalAlpha = fade*(.55+.45*Math.sin(clock*p.flicker+p.phase))*.8;
      ctx.drawImage(glow,p.x+Math.sin(clock*p.rate+p.phase)*p.sway+state.px*.5-p.size/2,p.y-p.size/2,p.size,p.size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function step(now,dt) {
    if (!status.live()) { running = false; return false; }
    update(dt); draw();
  }
  function sync() {
    if (width && !running && status.live()) { running = true; frame(step); }
  }
  new ResizeObserver(([entry]) => {
    const dpr = Math.min(devicePixelRatio || 1,1.5);
    ({width,height} = entry.contentRect);
    canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    seed(); draw(); sync();
  }).observe(canvas);
  status.on(sync);
}

const FLIGHT = 1150;
function attachShowcase(stage) {
  const scenes = new Map([...stage.querySelectorAll('.scene')].map(scene => [scene.id,scene]));
  const controls = [...stage.querySelectorAll('[data-preview]')].map(link => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = link.className;
    button.dataset.preview = link.dataset.preview;
    button.setAttribute('aria-controls',link.dataset.preview);
    button.append(...link.childNodes);
    link.replaceWith(button);
    return button;
  });
  let active, flight, reelTimer = 0;

  // The thumbnail lifts, arcs over to the stage, uncrops to the full frame, then hands over to the real preview.
  function fly(pick,from,screen) {
    const image = pick.querySelector('img'), target = screen.getBoundingClientRect();
    if (!image.complete || !image.naturalWidth || !from.width || !target.width || !image.animate) return null;
    const aspect = image.naturalWidth/image.naturalHeight;
    const width = Math.min(target.width,target.height*aspect), height = width/aspect;
    const x = target.left+(target.width-width)/2, y = target.top+(target.height-height)/2;
    const scale = Math.max(from.width/width,from.height/height), lift = scale*1.06;
    const dx = from.left+(from.width-width*scale)/2-x, dy = from.top+(from.height-height*scale)/2-y;
    const cropX = Math.max(0,(1-from.width/(width*scale))*50), cropY = Math.max(0,(1-from.height/(height*scale))*50);
    const tile = image.cloneNode();
    tile.className = 'in-flight';
    tile.setAttribute('aria-hidden','true');
    Object.assign(tile.style,{left:`${x}px`,top:`${y}px`,width:`${width}px`,height:`${height}px`});
    document.body.append(tile);
    // Swap the small thumbnail for the full-size frame as soon as it's decoded.
    const sharp = screen.poster || screen.currentSrc || screen.src;
    if (sharp) {
      const loader = new Image();
      loader.src = sharp;
      loader.decode().then(() => { if (tile.isConnected) tile.src = sharp; },() => {});
    }
    const whole = 'inset(0% round 4px)';
    const motion = tile.animate([
      {offset:0,transform:`translate(${dx}px,${dy}px) scale(${scale})`,clipPath:`inset(${cropY}% ${cropX}% round ${4/scale}px)`,opacity:1,easing:'cubic-bezier(.2,.7,.3,1)'},
      {offset:.14,transform:`translate(${dx-width*scale*.03}px,${dy-height*scale*.03-8}px) scale(${lift})`,clipPath:`inset(${cropY}% ${cropX}% round ${4/lift}px)`,opacity:1,easing:'cubic-bezier(.6,0,.2,1)'},
      {offset:.8,transform:'none',clipPath:whole,opacity:1},
      {offset:.88,transform:'none',clipPath:whole,opacity:1},
      {offset:1,transform:'none',clipPath:whole,opacity:0}
    ],{duration:FLIGHT});
    const rise = -Math.min(60,Math.abs(dx)*.12);
    const arc = tile.animate([
      {offset:0,translate:'0 0'},
      {offset:.14,translate:'0 0',easing:'cubic-bezier(.3,.6,.5,1)'},
      {offset:.47,translate:`0 ${rise}px`,easing:'cubic-bezier(.5,0,.7,.4)'},
      {offset:.8,translate:'0 0'},
      {offset:1,translate:'0 0'}
    ],{duration:FLIGHT});
    pick.classList.add('launching');
    const handle = {cancel() { motion.cancel(); arc.cancel(); land(); }};
    function land() {
      if (!tile.isConnected) return;
      tile.remove();
      pick.classList.remove('launching');
      if (flight === handle) { flight = null; delete stage.dataset.flight; }
    }
    motion.onfinish = land;
    return handle;
  }
  function pauseReel() {
    clearTimeout(reelTimer);
    scenes.get(active)?.querySelector('video')?.pause();
  }
  function cueReel(reel,delay) {
    reelTimer = setTimeout(() => {
      if (document.hidden || reduced.matches || navigator.connection?.saveData || !reel.paused) return;
      reel.muted = true;
      reel.play().catch(error => {
        // Native controls remain usable if autoplay is blocked or another selection interrupted playback.
        if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') reel.closest('.screen').querySelector('.preview-error').hidden = false;
      });
    },delay);
  }
  function select(key,{gesture = false,focus = false} = {}) {
    const next = scenes.get(key);
    if (!next) return;
    const changing = key !== active;
    const pick = stage.querySelector(`.pick[data-preview="${key}"]`);
    const from = gesture && changing && !reduced.matches && pick?.querySelector('img').getBoundingClientRect();
    flight?.cancel();
    if (changing) pauseReel();
    if (from) stage.dataset.flight = '';
    for (const scene of scenes.values()) {
      scene.inert = scene !== next;
      scene.classList.toggle('on-air',scene === next);
    }
    active = key;
    stage.dataset.scene = key;
    for (const button of controls) button.setAttribute('aria-pressed',String(button.dataset.preview === key));
    stage.dispatchEvent(new CustomEvent('scene',{detail:key}));
    if (from) {
      flight = fly(pick,from,next.querySelector('.screen :is(video,img)'));
      if (!flight) delete stage.dataset.flight;
    }
    const reel = next.querySelector('video');
    if (reel && gesture && changing) cueReel(reel,flight ? FLIGHT : 600);
    if (gesture) history.replaceState(history.state,'',key === 'studio' ? location.pathname+location.search : `#show-${key}`);
    if (focus) (key === 'studio' ? stage.querySelector('.studio-dog') : next.querySelector('h2')).focus({preventScroll:true});
  }
  const readHash = () => {
    const key = location.hash.replace(/^#(?:show-)?/,'');
    select(scenes.has(key) ? key : 'studio');
  };
  for (const button of controls) button.addEventListener('click',() => select(button.dataset.preview,{gesture:true,focus:true}));
  for (const back of stage.querySelectorAll('[data-home]')) back.addEventListener('click',() => select('studio',{gesture:true,focus:true}));
  stage.addEventListener('keydown',event => {
    if (event.key === 'Escape' && active !== 'studio' && !document.fullscreenElement) select('studio',{gesture:true,focus:true});
  });
  for (const reel of stage.querySelectorAll('video')) {
    const errorNote = reel.closest('.screen').querySelector('.preview-error');
    reel.addEventListener('error',() => { errorNote.hidden = false; });
    reel.addEventListener('playing',() => { errorNote.hidden = true; });
    reel.addEventListener('play',() => clearTimeout(reelTimer));
  }
  document.addEventListener('visibilitychange',() => { if (document.hidden) pauseReel(); });
  addEventListener('pagehide',() => { pauseReel(); flight?.cancel(); });
  reduced.addEventListener('change',() => { flight?.cancel(); if (reduced.matches) pauseReel(); });
  addEventListener('hashchange',readHash);
  readHash();
}

function attachReel(video) {
  const output = document.querySelector('#comment');
  const player = video.closest('.player');
  const expand = player.querySelector('.expand');
  if (document.fullscreenEnabled && player.requestFullscreen) {
    expand.hidden = false;
    video.controlsList?.add('nofullscreen');
    expand.addEventListener('click',async()=>{
      try {
        if (document.fullscreenElement === player) await document.exitFullscreen();
        else await player.requestFullscreen();
      } catch {
        output.textContent = document.documentElement.lang === 'en'
          ? 'You can’t switch to fullscreen in this window.' : '这个窗口没法切换到全屏。';
      }
    });
    document.addEventListener('fullscreenchange',()=>{
      const active = document.fullscreenElement === player;
      expand.textContent = active ? expand.dataset.close : expand.dataset.open;
      expand.setAttribute('aria-pressed',String(active));
    });
  }
  const local = [...video.textTracks].find(track => track.language === document.documentElement.lang);
  // Hidden tracks keep time without painting text over the ball or the court.
  local.mode = 'hidden';
  const update = () => {
    const cue = local.activeCues?.[0];
    output.textContent = cue?.text || output.dataset.idle;
  };
  local.addEventListener('cuechange',update);
  video.addEventListener('seeked',update);
  video.addEventListener('ended',()=> { output.textContent = output.dataset.idle; });
  video.textTracks.addEventListener('change',()=>{
    if (local.mode === 'disabled') local.mode = 'hidden';
  });
  for (const link of document.querySelectorAll('.chapter')) {
    link.addEventListener('click', async event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      video.currentTime = Number(link.dataset.seconds);
      video.focus({preventScroll:true});
      video.scrollIntoView({block:'start'});
      try { await video.play(); }
      catch (error) {
        if (error.name !== 'AbortError') output.textContent = document.documentElement.lang === 'en'
          ? 'The video didn’t start. Press play to try again.' : '视频没能播放，点一下播放键再试试。';
      }
    });
  }
}

function attachGallery(dialog) {
  if (!dialog.showModal) return;
  const links = [...document.querySelectorAll('.scene-link')];
  const large = dialog.querySelector('.enlarged');
  let current = 0, trigger;
  function show(index) {
    current = (index+links.length)%links.length;
    const link = links[current];
    large.src = link.href;
    large.alt = link.querySelector('img').alt;
    dialog.querySelector('#viewer-label').textContent = link.nextElementSibling.textContent;
    dialog.querySelector('.original-file').href = link.href;
  }
  links.forEach((link,index)=>link.addEventListener('click',event=>{
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    trigger = link;
    show(index);
    dialog.showModal();
    dialog.querySelector('.close').focus();
  }));
  dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
  let pressedOutside = false;
  const outside = event => {
    const bounds = dialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
  };
  dialog.addEventListener('pointerdown',event=>{
    pressedOutside = event.target === dialog && outside(event);
  });
  dialog.addEventListener('click',event=>{
    if (pressedOutside && event.target === dialog && outside(event)) dialog.close();
    pressedOutside = false;
  });
  dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
  for (const button of dialog.querySelectorAll('[data-step]')) {
    button.addEventListener('click',()=>show(current+Number(button.dataset.step)));
  }
  dialog.addEventListener('keydown',event=>{
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current+(event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}
const stage = document.querySelector('.showcase');
if (stage) {
  // Order matters: the showcase announces its first scene as soon as it reads the URL hash.
  const status = watchStage(stage);
  const life = attachLife(stage,status);
  attachDog(stage.querySelector('.dog-set'),life);
  attachSky(stage.querySelector('.sky-fx'),status,life.state);
  attachShowcase(stage);
}
const aboutDog = document.querySelector('.about-dog');
if (aboutDog) attachGaze(aboutDog);
const contact = document.querySelector('.contact-form');
if (contact) {
  const button = contact.querySelector('button[type="submit"]');
  const status = contact.querySelector('.contact-status');
  button.disabled = false;
  contact.addEventListener('submit',async event => {
    event.preventDefault();
    if (button.disabled || !contact.reportValidity()) return;
    button.disabled = true;
    contact.setAttribute('aria-busy','true');
    status.textContent = status.dataset.sending;
    status.dataset.state = 'sending';
    try {
      const response = await fetch(contact.action,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(Object.fromEntries(new FormData(contact))),
        signal:AbortSignal.timeout(20000)
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        status.textContent = response.status === 429 ? status.dataset.rate : status.dataset.error;
        status.dataset.state = 'error';
      } else {
        contact.reset();
        status.textContent = status.dataset.success;
        status.dataset.state = 'success';
      }
    } catch (error) {
      console.error('Contact submission failed:',error);
      status.textContent = status.dataset.error;
      status.dataset.state = 'error';
    } finally {
      button.disabled = false;
      contact.removeAttribute('aria-busy');
    }
  });
}
const video = document.querySelector('.page-pickleball .player video');
if (video) attachReel(video);
const trailer = document.querySelector('#trailer');
const trailerVideo = trailer?.querySelector('video');
const trailerError = trailer?.querySelector('.trailer-error');
if (trailerVideo && trailerError) {
  trailerVideo.addEventListener('error',() => { trailerError.hidden = false; });
  trailerVideo.addEventListener('loadeddata',() => { trailerError.hidden = true; });
}
const viewer = document.querySelector('.viewer');
if (viewer) attachGallery(viewer);
for (const button of document.querySelectorAll('.article-clip-toggle')) {
  const image = document.getElementById(button.getAttribute('aria-controls'));
  if (!(image instanceof HTMLImageElement)) continue;
  const en = document.documentElement.lang === 'en';
  let isPlaying = false;
  const setPlaying = playing => {
    isPlaying = playing;
    image.src = playing ? image.dataset.animationSrc : image.dataset.stillSrc;
    button.textContent = playing ? (en ? 'Pause animation' : '暂停动画') : (en ? 'Play animation' : '播放动画');
  };
  button.addEventListener('click',() => setPlaying(!isPlaying));
  const updateMotion = () => {
    setPlaying(false);
    button.hidden = reduced.matches;
  };
  reduced.addEventListener('change',updateMotion);
  updateMotion();
}
const floatingPlay = document.querySelector('.floating-play');
const playBoundary = trailer ?? document.querySelector('.scroll-head .action');
if (floatingPlay && playBoundary) {
  floatingPlay.hidden = false;
  const updatePlay = () => {
    const visible = playBoundary.getBoundingClientRect().bottom <= 0;
    floatingPlay.classList.toggle('is-visible',visible);
    floatingPlay.inert = !visible;
  };
  updatePlay();
  window.addEventListener('scroll',updatePlay,{passive:true});
  window.addEventListener('resize',updatePlay);
}
for (const link of document.querySelectorAll('.language a')) {
  link.addEventListener('click',()=>{ link.hash = location.hash; });
}
