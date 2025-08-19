let ac;
let sfxEnabled = true;
let musicEnabled = true;
let musicNode = null;

export function setAudioSettings({sfx, music}){
  sfxEnabled = sfx;
  musicEnabled = music;
  if(!musicEnabled && musicNode){ musicNode.stop(); musicNode=null; }
}

function ensureAC(){
  if(!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
}

function beep({freq=440, duration=0.15, type='sine', gain=0.08}){
  if(!sfxEnabled) return;
  ensureAC();
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration);
}

export const SFX = {
  orb(){ beep({freq:700, duration:0.06, type:'triangle'}) },
  turbo(){ beep({freq:250, duration:0.18, type:'sawtooth', gain:0.12}) },
  ink(){ beep({freq:90, duration:0.2, type:'square', gain:0.1}) },
  grab(){ beep({freq:180, duration:0.12, type:'square', gain:0.1}) },
  die(){ beep({freq:60, duration:0.4, type:'sawtooth', gain:0.12}) },
  buy(){ beep({freq:520, duration:0.15, type:'triangle'}) },
};

export function playMusic(){
  if(!musicEnabled) return;
  ensureAC();
  if(musicNode) return;
  // Simple ambient loop: two detuned sines with slow filter LFO
  const mainGain = ac.createGain(); mainGain.gain.value = 0.04;
  const osc1 = ac.createOscillator(); osc1.type='sine'; osc1.frequency.value=140;
  const osc2 = ac.createOscillator(); osc2.type='sine'; osc2.frequency.value=141.5;
  const filter = ac.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=1200;
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ac.createGain(); lfoGain.gain.value = 500;
  lfo.connect(lfoGain).connect(filter.frequency);
  osc1.connect(filter); osc2.connect(filter);
  filter.connect(mainGain).connect(ac.destination);
  osc1.start(); osc2.start(); lfo.start();
  musicNode = { stop(){
    try{ osc1.stop(); osc2.stop(); lfo.stop(); }catch(e){}
    musicNode=null;
  }};
}
