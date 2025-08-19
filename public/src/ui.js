import { save, load } from './storage.js';
import { setAudioSettings, playMusic, SFX } from './audio.js';

export const ui = {
  screens: {},
  show(id){
    for(const k in this.screens){
      this.screens[k].classList.add('hidden');
    }
    this.screens[id]?.classList.remove('hidden');
  }
};

export function initUI(api){
  ui.screens.menu = document.getElementById('menu');
  ui.screens.difficulty = document.getElementById('difficulty');
  ui.screens.shop = document.getElementById('shop');
  ui.screens.highscores = document.getElementById('highscores');
  ui.screens.settings = document.getElementById('settings');
  ui.screens.daily = document.getElementById('daily');
  ui.screens.online = document.getElementById('online');
  ui.screens.game = document.getElementById('game');
  ui.screens.hud = document.getElementById('hud');

  // Coin display
  const coinEls = [document.getElementById('coinCount'), document.getElementById('hudCoins')];
  const setCoins = (n)=> coinEls.forEach(el=> el.textContent = n);

  // Load settings
  const settings = load('settings', {music:true, sfx:true, control:'joystick', gfx:'medium'});
  document.getElementById('musicToggle').checked = settings.music;
  document.getElementById('sfxToggle').checked = settings.sfx;
  document.getElementById('controlMode').value = settings.control;
  document.getElementById('graphics').value = settings.gfx;
  setAudioSettings({music:settings.music, sfx:settings.sfx});
  if(settings.music) playMusic();

  // Buttons
  document.getElementById('btnPlay').onclick=()=> ui.show('difficulty');
  document.getElementById('btnOnline').onclick=()=> ui.show('online');
  document.getElementById('btnBackFromDiff').onclick=()=> ui.show('menu');
  document.getElementById('btnBackFromShop').onclick=()=> ui.show('menu');
  document.getElementById('btnBackFromScores').onclick=()=> ui.show('menu');
  document.getElementById('btnBackFromSettings').onclick=()=> ui.show('menu');
  document.getElementById('btnBackFromDaily').onclick=()=> ui.show('menu');
  document.getElementById('btnBackFromOnline').onclick=()=> ui.show('menu');

  // Difficulty choices -> start singleplayer
  Array.from(document.querySelectorAll('#difficulty button[data-diff]')).forEach(btn=>{
    btn.onclick=()=> api.startSingleplayer(btn.dataset.diff);
  });

  // Shop
  document.getElementById('btnShop').onclick=()=>{
    renderShop(api);
    ui.show('shop');
  };

  // Highscores
  document.getElementById('btnHighscores').onclick=()=>{
    renderScores();
    ui.show('highscores');
  };
  document.getElementById('btnTabOnline').onclick=()=>{
    document.querySelector('.tabs button[data-tab="local"]').classList.remove('active');
    document.getElementById('btnTabOnline').classList.add('active');
    document.getElementById('scoresLocal').classList.add('hidden');
    document.getElementById('scoresOnline').classList.remove('hidden');
  };

  // Settings
  document.getElementById('btnSettings').onclick=()=> ui.show('settings');
  document.getElementById('musicToggle').onchange=(e)=>{
    settings.music = e.target.checked; save('settings', settings);
    setAudioSettings({music:settings.music, sfx:settings.sfx});
    if(settings.music) playMusic();
  };
  document.getElementById('sfxToggle').onchange=(e)=>{
    settings.sfx = e.target.checked; save('settings', settings);
    setAudioSettings({music:settings.music, sfx:settings.sfx});
  };
  document.getElementById('controlMode').onchange=(e)=>{
    settings.control = e.target.value; save('settings', settings); api.setControl(settings.control);
  };
  document.getElementById('graphics').onchange=(e)=>{
    settings.gfx = e.target.value; save('settings', settings);
  };

  // Daily
  document.getElementById('btnDaily').onclick=()=>{
    renderDaily(api);
    ui.show('daily');
  };

  // Online
  document.getElementById('btnFfa').onclick = ()=> api.startOnline({mode:'ffa'});
  document.getElementById('btnPrivate').onclick = ()=> {
    const room = document.getElementById('roomInput').value.trim() || null;
    api.startOnline({mode:'ffa', room});
  };

  // HUD power-ups
  document.getElementById('btnInk').onclick=()=> api.activatePower('ink');
  document.getElementById('btnTurbo').onclick=()=> api.activatePower('turbo');
  document.getElementById('btnMagnet').onclick=()=> api.activatePower('magnet');
  document.getElementById('btnGrab').onclick=()=> api.activatePower('grab');

  // Initial coins
  setCoins(api.getCoins());

  return { setCoins, settings };
}

function renderShop(api){
  const items = api.getShopItems();
  const el = document.getElementById('shopItems');
  el.innerHTML='';
  for(const it of items){
    const d = document.createElement('div');
    d.className='shop-item';
    d.innerHTML = \`
      <div class="name">\${it.name}</div>
      <div class="preview">\${it.preview}</div>
      <div>\${it.owned? 'Gekocht' : 'Prijs: '+it.price+' coins'}</div>
    \`;
    const btn = document.createElement('button');
    btn.textContent = it.owned? 'Geselecteerd' : 'Kopen';
    btn.disabled = it.owned? false : (api.getCoins()<it.price);
    btn.onclick=()=>{
      if(!it.owned){
        const ok = api.buyItem(it.id);
        if(ok){ SFX.buy(); renderShop(api); }
      }else{
        api.selectItem(it.id);
        renderShop(api);
      }
    };
    d.appendChild(btn);
    el.appendChild(d);
  }
}

function renderScores(){
  const local = load('scores', []).sort((a,b)=>b.score-a.score).slice(0,20);
  const list = local.map((s,i)=> \`#\${i+1} – \${s.name} — \${s.score}\`).join('<br/>');
  document.getElementById('scoresLocal').innerHTML = list || 'Nog geen scores.';
}

function renderDaily(api){
  const el = document.getElementById('dailyList');
  const challenges = api.getDailyChallenges();
  el.innerHTML = '';
  for(const c of challenges){
    const li = document.createElement('li');
    li.textContent = \`\${c.text} — Beloning: \${c.reward} coins \${c.done? '✅':''}\`;
    el.appendChild(li);
  }
}

export function showHUD(show){
  ui.screens.hud.classList.toggle('hidden', !show);
  ui.screens.game.classList.toggle('hidden', !show);
}
export function showMenu(){
  ui.show('menu');
}
