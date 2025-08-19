import { initUI, ui, showHUD, showMenu } from './ui.js';
import { createJoystick } from './input.js';
import { createGame } from './game.js';
import { save, load } from './storage.js';
import * as net from './online.js';

const canvas = document.getElementById('game');
const stick = createJoystick(document.getElementById('joystickArea'), document.getElementById('stick'));
let game = null;
let coins = load('coins', 0);

const API = {
  startSingleplayer(diff){
    // difficulty affects number of bots and their speed (in game code)
    showHUD(true);
    ui.show('game');
    game = createGame(canvas, {bots: diff==='easy'?5: diff==='hard'?12:8});
    loopInput();
  },
  startOnline({mode, room}){
    showHUD(true);
    ui.show('game');
    // For prototype we start a local game (no bots) and sync to server for other players view
    const url = (location.origin.startsWith('http')? location.origin.replace('http','ws') : 'ws://localhost:3000') + '/ws';
    net.connect(url, room).then(()=>{
      console.log('WS connected');
    }).catch(e=>{
      console.warn('WS failed, falling back to local only', e);
    });
    game = createGame(canvas, {bots: 0});
    loopInput();
  },
  activatePower(type){ game && game.activatePower(type); },
  getCoins(){ return coins; },
  setControl(mode){ save('settings', {...load('settings',{}), control: mode}); },
  getShopItems(){ return getShopItems(); },
  buyItem(id){
    const item = SHOP.find(s=>s.id===id);
    const owned = load('owned', []);
    const c = load('coins', 0);
    if(!item || owned.includes(id) || c<item.price) return false;
    const n = c - item.price;
    save('coins', n);
    const o2 = [...owned, id]; save('owned', o2);
    return true;
  },
  selectItem(id){
    const it = SHOP.find(s=>s.id===id);
    if(!it) return;
    // set equipped
    const eq = load('equipped', {ink:'#000', tent:'#00ffff', hat:null});
    if(it.type==='ink') eq.ink = it.value;
    if(it.type==='tent') eq.tent = it.value;
    if(it.type==='hat') eq.hat = it.value;
    save('equipped', eq);
  },
  getDailyChallenges(){ return getDailyChallenges(); },
};

const { setCoins } = initUI(API);

function loopInput(){
  function step(){
    const v = stick.getVec();
    if(game) game.setInput({x:v.x, y:v.y});
    requestAnimationFrame(step);
  }
  step();
}

// Game end/cash-out handler (very simple demo: cash out after leaving page)
window.addEventListener('beforeunload', ()=>{
  if(game){
    game.cashOut('You');
    coins = load('coins', 0);
    setCoins(coins);
  }
});

// Shop data
const SHOP = [
  {id:'ink_black', name:'Inkt Zwart', type:'ink', value:'#000', price:0, preview:'⚫'},
  {id:'ink_purple', name:'Inkt Paars', type:'ink', value:'#4b0082', price:60, preview:'🟣'},
  {id:'ink_green', name:'Inkt Groen', type:'ink', value:'#00ff8a', price:60, preview:'🟢'},
  {id:'ink_rainbow', name:'Inkt Rainbow', type:'ink', value:'#ff66ff', price:120, preview:'🌈'},

  {id:'tent_neon', name:'Tentakel Neon', type:'tent', value:'#00ffff', price:0, preview:'✨'},
  {id:'tent_robot', name:'Tentakel Robot', type:'tent', value:'#ff8800', price:100, preview:'🤖'},
  {id:'tent_glow', name:'Tentakel Glow', type:'tent', value:'#ffffff', price:120, preview:'💡'},
  {id:'tent_lava', name:'Tentakel Lava', type:'tent', value:'#ff4444', price:140, preview:'🌋'},

  {id:'hat_pirate', name:'Piratenhoed', type:'hat', value:'pirate', price:120, preview:'🏴‍☠️'},
  {id:'hat_crown', name:'Kroon', type:'hat', value:'crown', price:140, preview:'👑'},
  {id:'hat_samurai', name:'Samurai-helm', type:'hat', value:'samurai', price:160, preview:'🗡️'},
];

function getShopItems(){
  const owned = new Set(load('owned', []));
  const eq = load('equipped', {ink:'#000', tent:'#00ffff', hat:null});
  return SHOP.map(it=> ({
    ...it,
    owned: owned.has(it.id) || it.price===0,
    preview: it.preview + (it.type==='hat' && eq.hat===it.value? ' (actief)':''),
  }));
}

// Daily challenges
function getDailyChallenges(){
  const today = new Date().toISOString().slice(0,10);
  let d = load('daily', null);
  if(!d || d.date!==today){
    d = {
      date: today,
      list: [
        {id:'c1', text:'Verzamel 50 orbs zonder dood te gaan', reward: 100, done:false},
        {id:'c2', text:'Gebruik 3x Inktwolk', reward: 60, done:false},
        {id:'c3', text:'Overleef 5 minuten', reward: 120, done:false},
      ]
    };
    save('daily', d);
  }
  return d.list;
}

// Update HUD counters regularly
setInterval(()=>{
  const c = load('coins', 0);
  document.getElementById('hudCoins').textContent = c;
  // score is local to game; we might expose getter later
}, 1000);
