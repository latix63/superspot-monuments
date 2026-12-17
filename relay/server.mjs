import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
const rooms=new Map();
const server=http.createServer((req,res)=>{if(req.url==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true}));}else{res.writeHead(404);res.end();}});
const wss=new WebSocketServer({noServer:true,maxPayload:65536,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname!=='/duel'||req.headers.origin!=='https://latix63.github.io'){socket.destroy();return;}
 const code=u.searchParams.get('code'),role=u.searchParams.get('role'),id=u.searchParams.get('id');
 if(!/^[A-Z0-9]{5}$/.test(code||'')||!['host','guest'].includes(role)||!/^[a-z0-9]{1,32}$/.test(id||'')){socket.destroy();return;}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,{code,role,id}));
});
const send=(ws,m)=>{if(ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<262144)ws.send(JSON.stringify(m));};
wss.on('connection',(ws,{code,role,id})=>{
 let room=rooms.get(code);
 if(!room){if(rooms.size>=1000){ws.close(1013,'Capacity');return;}room={};rooms.set(code,room);}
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
  if(!m||typeof m!=='object'||!['st','found','hint','path','bye'].includes(m.t))return;
  send(other(),{...m,f:id,role});
 });
 ws.on('close',()=>{if(room[role]?.ws===ws)delete room[role];if(!room.host&&!room.guest)rooms.delete(code);});
});
const heartbeat=setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue;}ws.alive=false;ws.ping();}},25000);
heartbeat.unref();server.listen(Number(process.env.PORT)||10000,'0.0.0.0');
