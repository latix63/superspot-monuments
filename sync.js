// Même projet public que SuperSpot, session Monuments indépendante.
(() => {
  'use strict';
  const FB_VER = '13.5.0';
  const FB_CONFIG = {
    apiKey: 'AIzaSyAXcJ2_w9yZ0KAmM3SHOL6GwDECbidsvKo',
    authDomain: 'superspot-a47e3.firebaseapp.com',
    projectId: 'superspot-a47e3',
    appId: '1:539975498435:web:61ae4c0f96c2fc0156c076',
  };
  const DOC_URL = (uid) => `https://firestore.googleapis.com/v1/projects/${FB_CONFIG.projectId}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
  const ids = new Set(MONUMENTS.map(m => m.id));
  const ownerKey = 'superspot.mon.cloudOwner';
  const dialog = $('#settings');
  const code = $('#transfer');
  let sdk, auth, user, busy = false, pending = false;
  const message = (id, text, error = false) => {
    $(id).textContent = text;
    $(id).classList.toggle('error', error);
  };
  const status = (text, error) => message('#cloud-state', text, error);

  // Seuls les identifiants de monuments et les chronos en ms sont transférés.
  function records(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('format');
    const result = {};
    for (const [id, ms] of Object.entries(value)) {
      if (!/^[a-z0-9-]+$/.test(id) || !Number.isFinite(ms) || ms <= 0) throw Error('format');
      if (ids.has(id)) result[id] = ms;
    }
    return result;
  }
  function local() {
    return records(JSON.parse(localStorage.getItem(BEST_KEY) || '{}'));
  }
  function merge(other) {
    const best = local();
    for (const [id, ms] of Object.entries(other)) {
      if (!best[id] || ms < best[id]) best[id] = ms;
    }
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
    renderDex();
    return best;
  }
  $('#copy-progress').onclick = async () => {
    try {
      const best = local();
      if (!Object.keys(best).length) return message('#transfer-state', 'Aucun monument à transférer pour le moment.');
      code.value = 'SSM1.' + btoa(JSON.stringify(best));
    } catch { return message('#transfer-state', 'Lecture de la progression impossible.', true); }
    try {
      await navigator.clipboard.writeText(code.value);
      message('#transfer-state', 'Code copié. Colle-le sur ton autre appareil.');
    } catch {
      code.focus(); code.select();
      message('#transfer-state', 'Copie le texte sélectionné puis colle-le sur ton autre appareil.');
    }
  };
  $('#merge-progress').onclick = () => {
    let incoming;
    try {
      const text = code.value.trim();
      if (!text.startsWith('SSM1.')) throw Error('format');
      incoming = records(JSON.parse(atob(text.slice(5))));
      if (!Object.keys(incoming).length) throw Error('empty');
    } catch { return message('#transfer-state', 'Code Monuments invalide ou vide.', true); }
    try {
      merge(incoming);
      code.value = '';
      message('#transfer-state', 'Fusion terminée. Tes meilleurs temps sont conservés.');
      sync();
    } catch { message('#transfer-state', 'Impossible d’enregistrer la progression sur cet appareil.', true); }
  };

  function render() {
    $('#connect').hidden = !!user;
    $('#account-name').hidden = $('#sync-now').hidden = $('#disconnect').hidden = !user;
    $('#account-name').textContent = user ? user.email || user.displayName || 'Compte connecté' : '';
    $('#sync-now').disabled = busy;
  }

  async function request(account, method, query, body) {
    const token = await account.getIdToken();
    if (account !== user) throw Error('account');
    const res = await fetch(DOC_URL(account.uid) + '?' + query, {
      method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body)
    });
    if (account !== user) throw Error('account');
    if (method === 'GET' && res.status === 404) return null;
    if (!res.ok) throw Error(String(res.status));
    return res.json();
  }

  // Lecture ciblée et écriture conditionnelle : ne jamais remplacer le CarDex.
  async function sync() {
    if (!user) return;
    if (busy) { pending = true; return; }
    const account = user;
    busy = true;
    render();
    status('Synchronisation…');
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const doc = await request(account, 'GET', 'mask.fieldPaths=monuments');
        if (account !== user) return;
        const raw = JSON.parse(doc?.fields?.monuments?.stringValue ?? '{}');
        const remote = records(raw);
        const best = merge(remote);
        if (Object.keys(best).some(id => best[id] !== remote[id])) {
          const condition = doc ? 'updateTime=' + encodeURIComponent(doc.updateTime) : 'exists=false';
          try {
            await request(account, 'PATCH', 'updateMask.fieldPaths=monuments&mask.fieldPaths=monuments&currentDocument.' + condition,
              { fields: { monuments: { stringValue: JSON.stringify({ ...raw, ...best }) } } });
          } catch (e) {
            if (attempt < 2 && ['400','409','412'].includes(e.message)) continue;
            throw e;
          }
        }
        if (account === user) status('À jour · ' + new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }));
        break;
      }
    } catch (e) {
      if (account === user) status(e.message === '403' ? 'Synchronisation refusée. Utilise le code ci-dessous.' : 'Synchronisation impossible. Réessaie ou utilise un code.', true);
    } finally {
      busy = false;
      render();
      if (pending) { pending = false; sync(); }
    }
  }

  let loading;
  async function load() {
    if (!loading) loading = (async () => {
      const [app, au] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-auth.js`)
      ]);
      sdk = au;
      auth = au.getAuth(app.initializeApp(FB_CONFIG, 'monuments'));
      auth.languageCode = window.LANG || 'fr';
      await au.getRedirectResult(auth);
      au.onAuthStateChanged(auth, account => {
        user = null;
        if (account) {
          const previous = localStorage.getItem(ownerKey);
          if (previous && previous !== account.uid &&
              !confirm('Changer de compte et fusionner les records de cet appareil avec ce nouveau compte Google ?')) {
            au.signOut(auth);
            return;
          }
          localStorage.setItem(ownerKey, account.uid);
          user = account;
        }
        render();
        if (user) sync(); else status('');
      });
    })().catch(e => { loading = null; throw e; });
    return loading;
  }
  const offline = () => status('Connexion indisponible. Réessaie ou utilise un code.', true);
  $('#connect').onclick = async () => {
    $('#connect').disabled = true;
    status('Connexion…');
    try {
      await load();
      if (auth.currentUser) return;
      const provider = new sdk.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try { await sdk.signInWithPopup(auth, provider); }
      catch (e) {
        if (/popup-blocked|operation-not-supported/.test(e.code)) {
          sessionStorage.setItem('monuments.redirect', '1');
          await sdk.signInWithRedirect(auth, provider);
        } else if (e.code === 'auth/popup-closed-by-user') status('');
        else throw e;
      }
    } catch { offline(); }
    finally { $('#connect').disabled = false; }
  };
  $('#disconnect').onclick = async () => {
    try { await sdk.signOut(auth); status('Déconnecté. Tes records restent sur cet appareil.'); }
    catch { status('Déconnexion impossible. Réessaie.', true); }
  };
  $('#sync-now').onclick = sync;
  $('#btn-settings').onclick = () => {
    dialog.showModal();
    dialog.querySelector('.settings-body').scrollTop = 0;
    load().catch(() => {}); // Préchargement facultatif avant le clic Google.
  };
  $('#close-settings').onclick = () => dialog.close();
  dialog.addEventListener('close', () => { code.value = ''; message('#transfer-state', ''); });
  addEventListener('monuments-record', sync);
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('storage', e => { if (e.key === BEST_KEY) renderDex(); });
  if (localStorage.getItem(ownerKey) || sessionStorage.getItem('monuments.redirect')) {
    sessionStorage.removeItem('monuments.redirect');
    load().catch(offline);
  }
})();
