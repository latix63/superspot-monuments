// =====================================================================
//  SUPERSPOT MONUMENTS — réseau du duel
//  Relais WebSocket dédié (Render), PeerJS en secours, BroadcastChannel en test local.
//  Les messages importants passent par les deux chemins ; les doublons sont ignorés.
//  ?localnet dans l'adresse : deux onglets du même navigateur jouent ensemble (tests).
// =====================================================================
(function (root) {
  const PEERJS_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  const PEER_PREFIX = 'superspot-mon-v1-';
  const RELAY = 'wss://superspot-monuments-relay.onrender.com/duel';
  const randomId = () => Math.random().toString(36).slice(2, 10);

  function loadPeerJs() {
    if (root.Peer) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PEERJS_URL;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('peerjs'));
      document.head.appendChild(s);
    });
  }

  // opts : { code, role: 'host' | 'guest', id, onMsg(msg), onLink(kind) }
  function open(opts) {
    const local = /[?&]localnet\b/.test(location.search);
    const seen = new Set();
    const n = { code: opts.code, role: opts.role, id: opts.id || randomId(), closed: false, lastHeard: 0 };
    let ws = null, wsRetry = null, wsWatch = null, wsAttempts = 0, peer = null, conn = null, bc = null, retry = 0, pending = null, pendingAt = 0, peerRetry = null;
    n.relayState='connecting'; n.peerState=local?'local':'connecting'; n.relayError='';
    const link=kind=>{if(!n.closed)opts.onLink?.(kind);};

    function receive(m, via) {
      if (n.closed || !m || typeof m !== 'object' || m.f === n.id || (m.role && m.role===n.role)) return;
      if (m.k) { if (seen.has(m.k)) return; seen.add(m.k); if (seen.size > 500) seen.delete(seen.values().next().value); }
      n.lastHeard = Date.now();
      if (opts.onMsg) opts.onMsg(m, via);
    }

    function scheduleRelay(){
      if(n.closed||wsRetry||local)return;
      wsRetry=setTimeout(()=>{wsRetry=null;startRelay();},Math.min(8000,1000*2**Math.min(wsAttempts++,3)));
    }
    function startRelay(){
      if(n.closed||local)return;
      n.relayState='connecting';
      const params=new URLSearchParams({code:n.code,role:n.role,id:n.id});
      let current;
      try{current=ws=new WebSocket(RELAY+'?'+params);}catch{n.relayError='Connexion impossible';scheduleRelay();return;}
      wsWatch=setTimeout(()=>{if(ws===current&&n.relayState!=='open')current.close();},65000);
      current.onmessage=e=>{
        if(n.closed||ws!==current)return;
        let m;try{m=JSON.parse(e.data);}catch{return;}
        if(m.type==='relay-ready'){clearTimeout(wsWatch);wsAttempts=0;n.relayState='open';n.relayError='';link('relay');return;}
        if(m.type==='relay-peer'){link('relay');return;}
        receive(m,'relay');
      };
      current.onerror=()=>{if(ws!==current||n.closed)return;n.relayError='Connexion au serveur interrompue';link('error');};
      current.onclose=e=>{if(ws!==current||n.closed)return;clearTimeout(wsWatch);ws=null;n.relayState='retrying';n.relayError=e.code===1008?'Place déjà occupée dans cette salle':'Reconnexion au serveur';link('error');scheduleRelay();};
    }
    if(local){bc=new BroadcastChannel('superspot-mon-'+n.code);bc.onmessage=e=>receive(e.data,'relay');n.relayState='open';}
    else startRelay();
    function relay(m){
      if(bc){bc.postMessage(m);return;}
      if(ws?.readyState===1&&n.relayState==='open'){try{ws.send(JSON.stringify(m));}catch{n.relayError='Envoi interrompu';}}
    }

    // ---- connexion directe ----
    // Une connexion directe peut s'ouvrir d'un seul côté (box, pare-feu) : l'hôte croit
    // alors parler à l'invité qui ne reçoit rien. On ne lui fait confiance que si l'on
    // a reçu quelque chose par elle il y a peu ; sinon on passe aussi par le relais.
    let heardP2P = 0;
    const P2P_FRESH = 12000;
    function useConn(c) {
      c.on('open', () => {
        if (n.closed) {c.close();return;}
        if(pending===c)pending=null;
        n.peerState='open';
        if (conn && conn !== c) { try { conn.close(); } catch (e) { /* rien */ } }
        conn = c;
        try { c.send({ t: 'ping', f: n.id }); } catch (e) { /* rien */ }
        link('p2p');
      });
      c.on('data', (m) => {
        if (c === conn || !conn) { conn = c; heardP2P = Date.now(); }
        if (m && m.t === 'ping') { if (m.f !== n.id) {n.lastHeard = Date.now();try{c.send({t:'pong',f:n.id});}catch{} } return; }
        if(m?.t==='pong')return;
        receive(m, 'p2p');
      });
      c.on('close', () => { if(pending===c)pending=null;if (conn === c) { conn = null; heardP2P = 0; n.peerState='retrying';link('relay'); } });
      c.on('error', () => {if(pending===c)pending=null;n.peerState='retrying';link('error');});
    }
    Object.defineProperty(n, 'p2p', { get: () => !!conn && conn.open !== false && Date.now() - heardP2P < P2P_FRESH });
    function schedulePeer(){
      if(n.closed||local||peerRetry)return;
      peerRetry=setTimeout(()=>{peerRetry=null;startPeer();},Math.min(5000,1500+retry++*500));
    }
    function dial(){
      if(n.closed||!peer?.open||n.role!=='guest'||n.p2p)return;
      if(pending&&Date.now()-pendingAt<5000)return;
      if(pending){try{pending.close();}catch{}pending=null;}
      try{pending=peer.connect(PEER_PREFIX+n.code,{reliable:true});pendingAt=Date.now();useConn(pending);}catch{n.peerState='retrying';}
    }
    function startPeer(){
      if(local||n.closed)return;
      loadPeerJs().then(()=>{
        if(n.closed)return;
        if(peer){try{peer.destroy();}catch{}}
        const current=peer=n.role==='host'?new root.Peer(PEER_PREFIX+n.code):new root.Peer();
        current.on('open',()=>{if(peer!==current||n.closed)return;retry=0;n.peerState='ready';link('ready');dial();});
        if(n.role==='host')current.on('connection',useConn);
        current.on('error',e=>{if(peer!==current||n.closed)return;n.peerState='retrying';link('error');if(e?.type!=='peer-unavailable')schedulePeer();else pending=null;});
        current.on('disconnected',()=>{if(peer!==current||n.closed)return;n.peerState='retrying';try{current.reconnect();}catch{schedulePeer();}});
        current.on('close',()=>{if(peer===current&&!n.closed)schedulePeer();});
      }).catch(()=>{n.peerState='retrying';link('error');schedulePeer();});
    }
    startPeer();
    const again=setInterval(()=>{if(n.closed||local)return;if(n.role==='guest')dial();},2500);

    // imp : message important, envoyé aussi par le relais même si la connexion directe marche
    n.send = (msg, imp) => {
      if (n.closed) return;
      const m = { ...msg, f: n.id, role:n.role, k: randomId() };
      const direct = n.p2p;
      // On écrit toujours sur la connexion directe si elle existe (c'est elle qui prouve qu'elle marche)
      let sent=false;if (conn?.open) { try { conn.send(m);sent=true; } catch (e) { /* le relais prend le relais */ } }
      if (n.relayState==='open' || !direct || !sent || imp) relay(m);
    };
    n.close = () => {
      n.closed = true;
      clearInterval(again);clearTimeout(peerRetry);if(pending){try{pending.close();}catch{}}
      clearTimeout(wsRetry);clearTimeout(wsWatch);if(ws){try{ws.close();}catch{}}
      if (bc) bc.close();
      if (conn) { try { conn.close(); } catch (e) { /* rien */ } }
      if (peer) { try { peer.destroy(); } catch (e) { /* rien */ } }
    };
    return n;
  }

  root.MonNet = { open, randomId };
})(window);
