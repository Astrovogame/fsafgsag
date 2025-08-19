import { SFX } from './audio.js';
import { save, load } from './storage.js';

function rand(a,b){ return Math.random()*(b-a)+a; }
function clamp(v,a,b){ return Math.max(a, Math.min(b,v)); }
function dist(a,b){ const dx=a.x-b.x, dy=a.y-b.y; return Math.hypot(dx,dy); }
function lerp(a,b,t){ return a+(b-a)*t; }

export function createGame(canvas, opt={}){
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(2, window.devicePixelRatio||1);
  let W = canvas.clientWidth, H = canvas.clientHeight;
  function resize(){
    W = canvas.clientWidth = window.innerWidth;
    H = canvas.clientHeight = window.innerHeight;
    canvas.width = Math.floor(W*DPR);
    canvas.height = Math.floor(H*DPR);
    ctx.setTransform(DPR,0,0,DPR,0,0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Arena
  const arena = { w: 2600, h: 1800, shrink:false, radius: 1200, center:{x:1300,y:900}, current:{x:0.1,y:0} };
  let theme = opt.theme || 'reef';

  // Entities
  const players = new Map(); // id -> player
  let myId = 'local';
  const orbs = [];
  const obstacles = [];
  let ticker = 0;
  let gameOver = false;
  let score = 0;
  let coins = 0;

  // Power-ups state
  const pState = { ink:0, turbo:0, magnet:0, grab:0, slowed:0 };

  function makePlayer(id, isBot=false, skin=null){
    const p = {
      id, isBot, x: rand(200, arena.w-200), y: rand(200, arena.h-200),
      dir: {x:0,y:0}, speed: 3.2, baseSpeed:3.2, len: 60, trail: [],
      headR: 16, alive:true, color: skin?.ink || '#6ff',
      tentColor: skin?.tent || '#9ff', hat: skin?.hat || null,
      name: isBot? ('Bot'+Math.floor(rand(100,999))) : (load('name','You')||'You'),
      cooldowns: {ink:0,turbo:0,magnet:0,grab:0},
    };
    for(let i=0;i<60;i++) p.trail.push({x:p.x,y:p.y});
    return p;
  }

  function addBots(n){
    for(let i=0;i<n;i++){
      const skin = randomSkin();
      const p = makePlayer('bot'+i, true, skin);
      p.speed = p.baseSpeed = rand(2.6,3.1);
      players.set(p.id, p);
    }
  }

  function randomSkin(){
    const inks = ['#000','#4b0082','#00ff8a','#ff66ff'];
    const tents = ['#00ffff','#ff8800','#ffffff','#ff4444'];
    const hats = [null,'pirate','crown','samurai'];
    return { ink: inks[Math.floor(rand(0,inks.length))], tent: tents[Math.floor(rand(0,tents.length))], hat: hats[Math.floor(rand(0,hats.length))] };
  }

  // Init local player
  const mySkin = load('equipped', {ink:'#000', tent:'#00ffff', hat:null});
  const me = makePlayer('local', false, mySkin);
  players.set(me.id, me);

  function spawnOrbs(n){
    for(let i=0;i<n;i++){
      orbs.push({x:rand(60,arena.w-60), y:rand(60,arena.h-60), r:7, v: {x:rand(-0.5,0.5), y:rand(-0.5,0.5)}});
    }
  }
  function spawnObstacles(){
    const rocks = 14;
    for(let i=0;i<rocks;i++){
      obstacles.push({x:rand(150,arena.w-150), y:rand(120,arena.h-120), r: rand(30,80)});
    }
  }

  spawnOrbs(200);
  spawnObstacles();
  addBots(opt.bots ?? 8);

  // Controls
  let input = {x:0,y:0};
  function setInput(v){ input = v; }
  function activatePower(type){
    if(!me.alive) return;
    if(me.cooldowns[type]>0) return;
    if(type==='ink'){ pState.ink = 300; me.cooldowns.ink = 900; SFX.ink(); }
    if(type==='turbo'){ pState.turbo = 60; me.cooldowns.turbo = 300; SFX.turbo(); }
    if(type==='magnet'){ pState.magnet = 240; me.cooldowns.magnet = 600; }
    if(type==='grab'){ pState.grab = 120; me.cooldowns.grab = 600; SFX.grab(); grabNearestEnemy(); }
  }

  function grabNearestEnemy(){
    let best=null, bd=9999;
    for(const [id,p] of players){
      if(id==='local'||!p.alive) continue;
      const d = dist(me,p);
      if(d<320 && d<bd){ bd=d; best=p; }
    }
    if(best){ best.slowed = 120; }
  }

  // AI Bots
  function updateBot(p){
    if(!p.alive) return;
    // seek nearest orb, avoid close tentacles (simplified)
    let target = null; let td = 9999;
    for(let i=0;i<orbs.length;i++){
      const o = orbs[i];
      const d = Math.hypot(o.x-p.x, o.y-p.y);
      if(d<td){ td=d; target=o; }
      if(td<220) break;
    }
    let vx=0, vy=0;
    if(target){ vx = target.x - p.x; vy = target.y - p.y; }
    const m = Math.hypot(vx,vy)||1;
    vx/=m; vy/=m;
    // small randomness
    vx+=rand(-0.15,0.15); vy+=rand(-0.15,0.15);
    const mm = Math.hypot(vx,vy)||1;
    p.dir.x=vx/mm; p.dir.y=vy/mm;
  }

  // Collisions helper
  function circleLineCollision(cx,cy,cr, ax,ay, bx,by){
    // distance from circle center to segment ab
    const abx = bx-ax, aby = by-ay;
    const t = clamp(((cx-ax)*abx+(cy-ay)*aby)/((abx*abx+aby*aby)||1), 0, 1);
    const px = ax + abx*t, py = ay + aby*t;
    const dx = cx-px, dy = cy-py;
    return (dx*dx+dy*dy) <= cr*cr;
  }

  function update(dt){
    ticker++;
    // Apply currents
    if(ticker%600===0){
      arena.current.x = rand(-0.25,0.25);
      arena.current.y = rand(-0.2,0.2);
    }

    // Player control
    me.dir.x = input.x || 0;
    me.dir.y = input.y || 0;
    const dm = Math.hypot(me.dir.x, me.dir.y) || 1;
    me.dir.x/=dm; me.dir.y/=dm;
    let spd = me.baseSpeed + (pState.turbo>0? 2.2 : 0);
    if(pState.slowed>0) spd*=0.6;
    me.x += (me.dir.x*spd + arena.current.x)*dt;
    me.y += (me.dir.y*spd + arena.current.y)*dt;

    // keep inside arena
    me.x = clamp(me.x, 50, arena.w-50);
    me.y = clamp(me.y, 50, arena.h-50);

    // Trail follow
    me.trail.unshift({x:me.x, y:me.y});
    while(me.trail.length>me.len) me.trail.pop();

    // Power timers
    for(const k in pState){ if(pState[k]>0) pState[k]--; }
    for(const [id,p] of players){
      for(const k in p.cooldowns){ if(p.cooldowns[k]>0) p.cooldowns[k]--; }
      if(p.slowed>0) p.slowed--;
    }

    // Orbs physics & pickup
    for(const o of orbs){
      o.x += o.v.x + arena.current.x*0.5;
      o.y += o.v.y + arena.current.y*0.5;
      if(pState.magnet>0){
        const d = dist(o, me);
        if(d<220){
          o.v.x += (me.x-o.x)*0.02;
          o.v.y += (me.y-o.y)*0.02;
        }
      }
      // bounds
      if(o.x<30||o.x>arena.w-30) o.v.x*=-1;
      if(o.y<30||o.y>arena.h-30) o.v.y*=-1;
    }

    // Pickup
    for(let i=orbs.length-1;i>=0;i--){
      const o = orbs[i];
      if(dist(o,me) < me.headR + o.r){
        orbs.splice(i,1);
        me.len = Math.min(300, me.len+2.2);
        score += 2;
        coins += 1;
        if(Math.random()<0.3) orbs.push({x:rand(60,arena.w-60),y:rand(60,arena.h-60),r:7,v:{x:rand(-0.5,0.5),y:rand(-0.5,0.5)}});
        SFX.orb();
      }
    }

    // Update bots
    for(const [id,p] of players){
      if(id==='local'||!p.alive) continue;
      updateBot(p);
      const sp = p.baseSpeed * (p.slowed>0?0.6:1);
      p.x += (p.dir.x*sp + arena.current.x)*dt;
      p.y += (p.dir.y*sp + arena.current.y)*dt;
      p.x = clamp(p.x, 50, arena.w-50);
      p.y = clamp(p.y, 50, arena.h-50);
      p.trail.unshift({x:p.x,y:p.y});
      while(p.trail.length>p.len) p.trail.pop();
    }

    // Collisions with tentacles
    // Head hits enemy tentacles -> die
    outer: for(const [id,p] of players){
      if(id==='local'||!p.alive) continue;
      // if our head is invisible (ink), head is ignored
      const activeHead = pState.ink<=0;
      if(activeHead){
        for(let j=1;j<p.trail.length;j+=2){
          const a=p.trail[j-1], b=p.trail[j];
          if(circleLineCollision(me.x,me.y, me.headR, a.x,a.y,b.x,b.y)){
            me.alive=false; gameOver=true; SFX.die(); break outer;
          }
        }
      }
    }
    // Enemy head hits our tentacles -> they die
    for(const [id,p] of players){
      if(id==='local'||!p.alive) continue;
      for(let j=1;j<me.trail.length;j+=2){
        const a=me.trail[j-1], b=me.trail[j];
        if(circleLineCollision(p.x,p.y, p.headR, a.x,a.y,b.x,b.y)){
          p.alive=false; score+=20; coins+=10;
        }
      }
    }

    // Obstacles collide like walls for heads
    for(const [id,p] of players){
      if(!p.alive) continue;
      for(const ob of obstacles){
        const d0 = Math.hypot(p.x-ob.x, p.y-ob.y);
        if(d0 < p.headR + ob.r){
          // push out
          const ang = Math.atan2(p.y-ob.y, p.x-ob.x);
          p.x = ob.x + Math.cos(ang)*(p.headR+ob.r+1);
          p.y = ob.y + Math.sin(ang)*(p.headR+ob.r+1);
        }
      }
    }

  }

  function draw(){
    // Camera follow
    const camX = clamp(me.x - W/2, 0, Math.max(0, arena.w-W));
    const camY = clamp(me.y - H/2, 0, Math.max(0, arena.h-H));

    // Background
    ctx.fillStyle = theme==='deep' ? '#00101a' : '#03121d';
    ctx.fillRect(0,0,W,H);

    // Parallax
    ctx.save();
    ctx.translate(-camX*0.2, -camY*0.2);
    ctx.globalAlpha = 0.2;
    for(let i=0;i<20;i++){
      ctx.fillStyle = i%2? '#0e3a54':'#0b2c40';
      ctx.beginPath();
      ctx.arc((i*200)% (arena.w+400)-200, (i*140)%(arena.h+300)-150, 40+(i%3)*15, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // Obstacles
    ctx.save(); ctx.translate(-camX, -camY);
    ctx.strokeStyle = '#0b3a50'; ctx.lineWidth=2; ctx.fillStyle='#072739';
    for(const ob of obstacles){
      ctx.beginPath(); ctx.arc(ob.x,ob.y,ob.r,0,Math.PI*2); ctx.fill(); ctx.stroke();
    }
    // Orbs
    for(const o of orbs){
      const g = ctx.createRadialGradient(o.x,o.y,0, o.x,o.y,o.r*2.5);
      g.addColorStop(0, '#9ff');
      g.addColorStop(1, '#024');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,Math.PI*2); ctx.fill();
      ctx.globalAlpha=0.5;
      ctx.beginPath(); ctx.arc(o.x,o.y,o.r*1.8,0,Math.PI*2); ctx.strokeStyle='#6ef'; ctx.lineWidth=1; ctx.stroke();
      ctx.globalAlpha=1;
    }

    // Players (tentacles then head)
    for(const [id,p] of players){
      if(!p.alive) continue;
      // tentacles
      ctx.strokeStyle = p.tentColor; ctx.lineWidth=8; ctx.lineCap='round';
      ctx.beginPath();
      for(let i=0;i<p.trail.length;i++){
        const t = p.trail[i];
        const x = t.x - camX, y = t.y - camY;
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    for(const [id,p] of players){
      if(!p.alive) continue;
      const x = p.x - camX, y = p.y - camY;
      // head
      ctx.fillStyle = (p.id==='local' && pState.ink>0) ? 'rgba(0,0,0,0.2)' : p.color;
      ctx.beginPath(); ctx.arc(x,y,p.headR,0,Math.PI*2); ctx.fill();
      // eye
      ctx.fillStyle='#000'; ctx.beginPath(); ctx.arc(x+4,y-2,3,0,Math.PI*2); ctx.fill();
      // hat (simple)
      if(p.hat==='pirate'){ ctx.fillStyle='#222'; ctx.fillRect(x-16,y-26,32,8); }
      if(p.hat==='crown'){ ctx.fillStyle='#ffcc00'; ctx.beginPath(); ctx.moveTo(x-14,y-26); ctx.lineTo(x-8,y-18); ctx.lineTo(x-2,y-26); ctx.lineTo(x+4,y-18); ctx.lineTo(x+10,y-26); ctx.lineTo(x+14,y-18); ctx.lineTo(x+14,y-26); ctx.closePath(); ctx.fill(); }
      if(p.hat==='samurai'){ ctx.fillStyle='#a11'; ctx.fillRect(x-12,y-26,24,6); ctx.fillRect(x-20,y-30,40,4); }
      // name
      ctx.fillStyle='#9ff'; ctx.font='12px system-ui'; ctx.textAlign='center';
      ctx.fillText(p.name, x, y-24);
    }
    ctx.restore();

    // UI overlay
    // handled by DOM (HUD)
  }

  let last = performance.now();
  function loop(t){
    const dt = Math.min(33, t-last); last = t;
    if(!gameOver){
      update(dt/16.666);
    }
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function getScore(){ return score; }
  function getCoins(){ return coins; }
  function cashOut(name='You'){
    const lst = load('scores', []);
    lst.push({name, score});
    save('scores', lst);
    const old = load('coins', 0);
    save('coins', old + coins);
  }

  return {
    setInput, activatePower, getScore, getCoins, cashOut,
  };
}
