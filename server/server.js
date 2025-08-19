// Simple Express + WebSocket server for Kraken.io
const express = require('express');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');
const url = require('url');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

const rooms = new Map(); // roomCode -> Set(ws)
let nextId = 1;

app.use(express.static(path.join(__dirname, '..', 'public')));

server.on('upgrade', (request, socket, head) => {
  const { pathname, query } = url.parse(request.url, true);
  if (pathname !== '/ws') { socket.destroy(); return; }
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request, query);
  });
});

wss.on('connection', (ws, request, query) => {
  const id = String(nextId++);
  const room = (query && query.room) || 'public';
  if(!rooms.has(room)) rooms.set(room, new Set());
  rooms.get(room).add(ws);
  ws.room = room;
  ws.send(JSON.stringify({type:'welcome', id}));

  ws.on('message', (data)=>{
    let msg;
    try { msg = JSON.parse(data); } catch(e){ return; }
    // Broadcast to others in room
    for(const client of rooms.get(room)){
      if(client!==ws && client.readyState===WebSocket.OPEN){
        client.send(JSON.stringify({from:id, ...msg}));
      }
    }
  });
  ws.on('close', ()=>{
    const set = rooms.get(room);
    if(set) set.delete(ws);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('Kraken.io server running on http://localhost:'+PORT));
