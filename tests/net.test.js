// Connexion directe « zombie » : ouverte des deux côtés mais rien ne passe.
const vm = require('vm'), fs = require('fs');
// Simuler le relais WebSocket actuel (l'ancien test utilisait EventSource).
const sockets = new Set();
class WebSocket {
  constructor() {
    sockets.add(this);
    this.readyState = 1;
    setTimeout(() => this.onmessage({ data: JSON.stringify({ type: 'relay-ready' }) }), 5);
  }
  send(data) {
    for (const other of sockets) if (other !== this) setTimeout(() => other.onmessage({ data }), 20);
  }
  close() { sockets.delete(this); }
}
function mkConn() { const h = {}; return { h, open: true, on(k, f) { h[k] = f; }, send() {}, close() {} }; }
let hostPeer;
class Peer { constructor(id) { this.h = {}; this.open = true; if (id) hostPeer = this; setTimeout(() => this.h.open && this.h.open(), 10); }
  on(k, f) { this.h[k] = f; } connect() { const a = mkConn(), b = mkConn(); setTimeout(() => { hostPeer.h.connection(b); a.h.open(); b.h.open(); }, 30); return a; } destroy() {} }
const ctx = { window: null, location: { search: '' }, Peer, setTimeout, setInterval, clearInterval, Date, Math, JSON, Set, Object, Promise,
  URLSearchParams, WebSocket, clearTimeout, document: { head: { appendChild() {} } } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname, '..', 'net.js'), 'utf8'), ctx);
const got = { host: [], guest: [] };
const H = ctx.MonNet.open({ code: 'AAAAA', role: 'host', onMsg: m => got.host.push(m.t) });
const G = ctx.MonNet.open({ code: 'AAAAA', role: 'guest', onMsg: m => got.guest.push(m.t) });
setTimeout(() => { H.send({ t: 'st' }); G.send({ t: 'st' }); }, 200);
setTimeout(() => { H.send({ t: 'st' }); }, 400);
setTimeout(() => {
  const ok = got.guest.includes('st') && got.host.includes('st');
  console.log(ok ? 'ok - connexion directe zombie : les messages passent par le relais' : 'ÉCHEC', got);
  process.exit(ok ? 0 : 1);
}, 700);
