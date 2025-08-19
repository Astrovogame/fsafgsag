import { save, load } from './storage.js';

let ws = null;
let myId = null;
let roomCode = null;

export function connect(serverURL, room){
  return new Promise((resolve, reject)=>{
    roomCode = room || 'public';
    try{
      ws = new WebSocket(serverURL+`?room=${roomCode}`);
    }catch(e){
      reject(e); return;
    }
    ws.onopen = ()=> resolve();
    ws.onerror = (e)=> reject(e);
    ws.onmessage = (ev)=>{
      const msg = JSON.parse(ev.data);
      if(msg.type==='welcome'){ myId = msg.id; }
      if(onmessage) onmessage(msg);
    };
  });
}

export let onmessage = null;

export function send(type, data){
  if(ws && ws.readyState===1){
    ws.send(JSON.stringify({type, data}));
  }
}

export function getMyId(){ return myId; }
export function getRoom(){ return roomCode; }
