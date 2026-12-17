import http from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
const chatClients=new Map();
import { WebSocketServer, WebSocket } from 'ws';
const rooms=new Map();
const server=http.createServer((req,res)=>{if(req.url==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true}));}else{res.writeHead(404);res.end();}});
const wss=new WebSocketServer({noServer:true,maxPayload:65536,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{
 const u=new URL(req.url,'http://localhost');
 if(req.headers.origin!=='https://latix63.github.io'){socket.destroy();return;}
 if(u.pathname==='/chat'||u.pathname==='/cars-chat'){const game=u.pathname==='/cars-chat'?'cars':'mon';wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,{chat:true,game}));return;}
 if(!['/duel','/cars-duel'].includes(u.pathname)){socket.destroy();return;}
 const game=u.pathname==='/cars-duel'?'cars':'mon';
 const code=u.searchParams.get('code'),role=u.searchParams.get('role'),id=u.searchParams.get('id');
 if(!/^[A-Z0-9]{5}$/.test(code||'')||!['host','guest'].includes(role)||!/^[a-z0-9]{1,32}$/.test(id||'')){socket.destroy();return;}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,{code,role,id,game}));
});
const send=(ws,m)=>{if(ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<262144)ws.send(JSON.stringify(m));};
wss.on('connection',(ws,{code,role,id,chat,game='mon'})=>{
 if(chat){chatConnect(ws,game);return;}
 const roomKey=game+':'+code;
 let room=rooms.get(roomKey);
 if(!room){if(rooms.size>=1000){ws.close(1013,'Capacity');return;}room={};rooms.set(roomKey,room);}
 const old=room[role];if(old&&old.id!==id&&old.ws.readyState===WebSocket.OPEN){ws.close(1008,'Room slot occupied');return;}
 room[role]={ws,id};if(old&&old.ws!==ws)old.ws.close(4000,'Reconnected');
 const other=()=>room[role==='host'?'guest':'host']?.ws;
 ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
 send(ws,{type:'relay-ready'});send(other(),{type:'relay-peer'});
 let count=0,windowAt=Date.now();
 ws.on('message',raw=>{
  if(Date.now()-windowAt>1000){windowAt=Date.now();count=0;}if(++count>30)return;
  if(room[role]?.ws!==ws)return;
  let m;try{m=JSON.parse(raw.toString());}catch{return;}
  if(!m||typeof m!=='object'||!(game==='cars'?['hello','full','bye','status','ack','sync','ready','done','notes','start']:['st','found','hint','path','bye']).includes(m.t))return;
  send(other(),{...m,f:id,role});
 });
 ws.on('close',()=>{if(room[role]?.ws===ws)delete room[role];if(!room.host&&!room.guest)rooms.delete(roomKey);});
});
function chatConnect(ws,game){
 ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
 let me=null,name='',count=0,windowAt=Date.now();
 const authTimeout=setTimeout(()=>{if(!me)ws.close(1008,'Identification requise');},10000);
 ws.on('message',raw=>{
  if(Date.now()-windowAt>1000){windowAt=Date.now();count=0;}if(++count>8)return;
  let m;try{m=JSON.parse(raw.toString());}catch{return;}if(!m||typeof m!=='object')return;
  if(!me){
   if(m.type!=='identify'||!(/^[a-f0-9]{64}$/).test(m.token||'')||typeof m.name!=='string'||!m.name.trim())return;
   me=createHash('sha256').update(m.token).digest('hex').slice(0,16).toUpperCase();
   name=m.name.trim().slice(0,16);const old=chatClients.get(game+':'+me);
   if(!old&&chatClients.size>=1000){ws.close(1013,'Capacity');return;}
   chatClients.set(game+':'+me,ws);if(old&&old!==ws)old.close(4000,'Autre onglet');
   clearTimeout(authTimeout);send(ws,{type:'chat-ready',code:me});return;
  }
  if(chatClients.get(game+':'+me)!==ws)return;
  if(m.type==='name'&&typeof m.name==='string'&&m.name.trim()){name=m.name.trim().slice(0,16);return;}
  if(m.type!=='send'||typeof m.id!=='string'||!(/^[a-f0-9-]{36}$/).test(m.id)||!(/^[A-F0-9]{16}$/).test(m.to||'')||m.to===me)return;
  const target=chatClients.get(game+':'+m.to);
  const text=typeof m.text==='string'?m.text.trim().slice(0,500):'';
  const room=typeof m.room==='string'&&/^[A-Z0-9]{5}$/.test(m.room)?m.room:null;
  if(!text&&!room)return;
  if(room&&(!rooms.get(game+':'+room)?.host||rooms.get(game+':'+room).host.id!==m.hostId)){send(ws,{type:'chat-error',id:m.id,message:'Salle non disponible sur le serveur.'});return;}
  if(!target||target.readyState!==WebSocket.OPEN||target.bufferedAmount>=262144){send(ws,{type:'chat-error',id:m.id,message:'Ce contact est hors ligne.'});return;}
  const item={type:'chat-message',id:m.id,from:me,to:m.to,name,text,room,time:Date.now()};
  send(target,item);send(ws,{...item,type:'chat-sent'});
 });
 ws.on('close',()=>{clearTimeout(authTimeout);if(me&&chatClients.get(game+':'+me)===ws)chatClients.delete(game+':'+me);});
}
const heartbeat=setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue;}ws.alive=false;ws.ping();}},25000);
heartbeat.unref();server.listen(Number(process.env.PORT)||10000,'0.0.0.0');
