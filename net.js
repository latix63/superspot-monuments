// =====================================================================
//  SUPERSPOT MONUMENTS — réseau du duel
//  Même principe que le duel de SuperSpot : connexion directe PeerJS, et relais
//  ntfy.sh (gratuit, sans compte) quand la box internet bloque la connexion directe.
//  Les messages importants passent par les deux chemins ; les doublons sont ignorés.
//  ?localnet dans l'adresse : deux onglets du même navigateur jouent ensemble (tests).
// =====================================================================
(function (root) {
  const PEERJS_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  const PEER_PREFIX = 'superspot-mon-v1-';
  const RELAY = 'https://ntfy.sh/superspot-mon-';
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
    let es = null, peer = null, conn = null, bc = null, retry = 0;

    function receive(m, via) {
      if (n.closed || !m || typeof m !== 'object' || m.f === n.id) return;
      if (m.k) { if (seen.has(m.k)) return; seen.add(m.k); if (seen.size > 500) seen.delete(seen.values().next().value); }
      n.lastHeard = Date.now();
      if (opts.onMsg) opts.onMsg(m, via);
    }

    // ---- relais ntfy.sh (ou BroadcastChannel en local) ----
    if (local) {
      bc = new BroadcastChannel(RELAY + n.code);
      bc.onmessage = (e) => receive(e.data, 'relay');
    } else {
      try {
        es = new EventSource(`${RELAY}${n.code}/sse`);
        es.onmessage = (e) => { try { receive(JSON.parse(JSON.parse(e.data).message), 'relay'); } catch (err) { /* message illisible */ } };
      } catch (e) { es = null; }
    }
    function relay(m) {
      if (bc) { bc.postMessage(m); return; }
      fetch(RELAY + n.code, { method: 'POST', body: JSON.stringify(m), keepalive: true }).catch(() => {});
    }

    // ---- connexion directe ----
    // Une connexion directe peut s'ouvrir d'un seul côté (box, pare-feu) : l'hôte croit
    // alors parler à l'invité qui ne reçoit rien. On ne lui fait confiance que si l'on
    // a reçu quelque chose par elle il y a peu ; sinon on passe aussi par le relais.
    let heardP2P = 0;
    const P2P_FRESH = 12000;
    function useConn(c) {
      c.on('open', () => {
        if (n.closed) return;
        if (conn && conn !== c) { try { conn.close(); } catch (e) { /* rien */ } }
        conn = c;
        try { c.send({ t: 'ping', f: n.id }); } catch (e) { /* rien */ }
        if (opts.onLink) opts.onLink('p2p');
      });
      c.on('data', (m) => {
        if (c === conn || !conn) { conn = c; heardP2P = Date.now(); }
        if (m && m.t === 'ping') { if (m.f !== n.id) n.lastHeard = Date.now(); return; }
        receive(m, 'p2p');
      });
      c.on('close', () => { if (conn === c) { conn = null; heardP2P = 0; if (opts.onLink) opts.onLink('relay'); } });
      c.on('error', () => {});
    }
    Object.defineProperty(n, 'p2p', { get: () => !!conn && conn.open !== false && Date.now() - heardP2P < P2P_FRESH });
    function startPeer() {
      if (local || n.closed) return;
      loadPeerJs().then(() => {
        if (n.closed) return;
        if (n.role === 'host') {
          peer = new root.Peer(PEER_PREFIX + n.code);
          peer.on('connection', useConn);
          // Après F5, l'ancien identifiant peut rester réservé quelques secondes : on réessaie
          peer.on('error', (e) => { if (e && e.type === 'unavailable-id' && retry++ < 6) { try { peer.destroy(); } catch (x) { /* rien */ } setTimeout(startPeer, 5000); } });
        } else {
          peer = new root.Peer();
          peer.on('open', () => useConn(peer.connect(PEER_PREFIX + n.code, { reliable: true })));
          peer.on('error', () => {});
        }
      }).catch(() => {});
    }
    startPeer();
    // Invité : si la connexion directe tombe (l'hôte a rechargé la page), on la retente
    const again = setInterval(() => {
      if (n.closed || n.p2p || local || n.role !== 'guest' || !peer || peer.destroyed) return;
      if (peer.open) useConn(peer.connect(PEER_PREFIX + n.code, { reliable: true }));
    }, 10000);

    // imp : message important, envoyé aussi par le relais même si la connexion directe marche
    n.send = (msg, imp) => {
      if (n.closed) return;
      const m = { ...msg, f: n.id, k: randomId() };
      const direct = n.p2p;
      // On écrit toujours sur la connexion directe si elle existe (c'est elle qui prouve qu'elle marche)
      if (conn) { try { conn.send(m); } catch (e) { /* le relais prend le relais */ } }
      if (!direct || imp) relay(m);
    };
    n.close = () => {
      n.closed = true;
      clearInterval(again);
      if (es) es.close();
      if (bc) bc.close();
      if (conn) { try { conn.close(); } catch (e) { /* rien */ } }
      if (peer) { try { peer.destroy(); } catch (e) { /* rien */ } }
    };
    return n;
  }

  root.MonNet = { open, randomId };
})(window);
