// =====================================================================
//  SUPERSPOT MONUMENTS — le jeu
//  On apparaît dans une ville, un monument est tiré au sort : histoire + indice,
//  puis il faut le photographier le plus vite possible (solo ou duel en direct).
//  Réutilise SuperSpot : clé Google Maps, pseudo, langue (i18n.js), principe du duel.
// =====================================================================
'use strict';
const $ = (s) => document.querySelector(s);
// Comme dans SuperSpot, la version affichée suit le paramètre de cache de game.js.
const GAME_VERSION = document.currentScript?.src.match(/[?&]v=(\d+)/)?.[1];
if (GAME_VERSION) $('#app-version').textContent = 'v' + GAME_VERSION;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tr = (s) => (window.t ? window.t(s) : s);
const KEY_STORAGE = 'superspot.apiKey';   // même clé que SuperSpot
const NAME_STORAGE = 'superspot.name';    // même pseudo que SuperSpot
const SOLO_KEY = 'superspot.mon.solo';
const DUEL_KEY = 'superspot.mon.duel';
const BEST_KEY = 'superspot.mon.best';
const RECENT_KEY = 'superspot.mon.recent';
const DUEL_TTL = 30 * 60 * 1000;
const SOLO_TTL = 6 * 60 * 60 * 1000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ZOOM_MIN = 0.6, ZOOM_MAX = 4;
const LNG = window.LANG === 'fr' ? 'fr' : 'en';
const byId = (id) => MONUMENTS.find((m) => m.id === id);
const RARITIES = ['Commune','Courante','Peu commune','Rare','Épique','Légendaire','Mythique'];
const RARITIES_EN = ['Common','Standard','Uncommon','Rare','Epic','Legendary','Mythic'];
const rarityIndex = m => Math.max(0,RARITIES.indexOf(m.rarity));
const rarityName = m => LNG==='fr'?RARITIES[rarityIndex(m)]:RARITIES_EN[rarityIndex(m)];
const officialPool = () => MONUMENTS.filter(m=>!m.pending);
const mText = (m, k) => MON.txt(m[k], LNG);

const S = {
  key: '', name: '',
  mode: null,        // 'solo' | 'duel'
  m: null,           // monument de la manche
  spawn: null,       // { pano, lat, lng, h }
  startAt: 0,        // début de la manche (horloge locale)
  asked: 0,          // indices demandés (en plus de ceux du chrono)
  found: null,       // { ms, shot, bought, penaltyMs }
  over: false,
  pano: null, sv: null, map: null, marker: null, zone: null,
  lastShot: 0, tick: 0,
  solo: null,        // { diff }
  duel: null,
};

// ---------------------------------------------------------------------
//  Utilitaires d'affichage
// ---------------------------------------------------------------------
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  document.body.dataset.screen = id;
}
function toast(msg, ms = 2400) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), ms);
}
function loading(on, text) {
  $('#loading').hidden = !on;
  if (text) $('#loading-text').textContent = text;
}
function homeError(msg) { show('scr-home'); loading(false); $('#home-error').textContent = msg || ''; }
const fmtDist = (m) => (m >= 1000
  ? `${(m / 1000).toLocaleString(window.LOC || 'fr-FR', { maximumFractionDigits: 1 })} km`
  : `${m < 1 ? '< 1' : m < 100 ? Math.round(m) : Math.round(m / 10) * 10} m`);
const flagUrl = (cc) => `https://flagcdn.com/w40/${cc}.png`;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage plein ou bloqué */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* rien */ } },
};

// ---------------------------------------------------------------------
//  Accueil
// ---------------------------------------------------------------------
function readIdentity() {
  S.key = localStorage.getItem(KEY_STORAGE) || '';
  S.name = $('#m-name').value.trim().slice(0, 16);
  if (S.name) localStorage.setItem(NAME_STORAGE, S.name);
  $('#m-key-state').textContent = S.key ? tr('✓ enregistrée') : tr('⚠ à renseigner');
  $('#m-key-box').open = !S.key;
}
function checkIdentity() {
  readIdentity();
  if (!S.name) { $('#home-error').textContent = 'Choisis d\'abord un pseudo (en haut à droite).'; $('#m-name').focus(); return false; }
  if (!S.key) { $('#home-error').textContent = 'Il faut une clé API Google Maps (même clé que SuperSpot) pour ouvrir Street View.'; $('#m-key-box').open = true; const settings=$('#settings'); if(!settings.open)settings.showModal(); $('#m-key').focus(); return false; }
  $('#home-error').textContent = '';
  return true;
}
// Monuments photographiés : regroupés par pays (drapeau), cachés et floutés tant qu'ils ne sont pas découverts
const countryName = (cc) => { try { return new Intl.DisplayNames([window.LANG || 'fr'], { type: 'region' }).of(cc.toUpperCase()); } catch (e) { return cc.toUpperCase(); } };
function dexCard(m, best) {
  const country = esc(countryName(m.cc));
  const flag = `<img data-cc="${esc(m.cc)}" src="${flagUrl(m.cc)}" alt="${country}" title="${country}" width="26" height="19">`;
  if (m.pending) {
    const checked = (store.get(LOT_TEST_KEY)||{})[m.lotId]?.visual;
    if (checked !== true && !best[m.id]) {
      // Lieu à tester pas encore découvert : seul le drapeau reste lisible.
      return `<button type="button" class="dex-item dex-pending dex-pending-hidden rarity-${rarityIndex(m)}" data-lot="${m.lotId}" aria-label="${esc(country)} · ${esc(dexLabel('À tester','To test'))}">${flag}<span class="dex-blur" aria-hidden="true"></span></button>`;
    }
    return `<button type="button" class="dex-item dex-pending rarity-${rarityIndex(m)}" data-lot="${m.lotId}">${flag}<span>${esc(mText(m,'name'))}<small>${esc(mText(m,'city'))} · ${checked===true?dexLabel('Test validé','Test passed'):dexLabel('À tester','To test')}</small></span><b>${esc(rarityName(m))}</b></button>`;
  }
  if (!best[m.id]) {
    return `<div class="dex-item hidden-mon rarity-${rarityIndex(m)}" title="${esc(rarityName(m))}">${flag}<span class="dex-blur" aria-hidden="true"></span></div>`;
  }
  return `<button type="button" class="dex-item got rarity-${rarityIndex(m)}" data-monument="${esc(m.id)}" aria-haspopup="dialog">${flag}<span>${esc(mText(m, 'name'))}${dexFavorites().has(m.id) ? '<i class="dex-favorite-star" aria-label="'+esc(dexLabel('Favori','Favorite'))+'"> ★</i>' : ''}<small>${esc(mText(m, 'city'))}</small></span><b>${MON.fmtClock(best[m.id])}</b></button>`;
}


const DEX_SHOTS_KEY = 'superspot.mon.shots';
const DEX_FAVORITES_KEY = 'superspot.mon.favorites';
function dexFavorites() {
  const values = store.get(DEX_FAVORITES_KEY);
  return new Set(Array.isArray(values) ? values : []);
}
function renderFavoriteButton(id) {
  const button = $('#favorite-monument-detail');
  const active = dexFavorites().has(id);
  button.setAttribute('aria-pressed', String(active));
  button.textContent = active ? dexLabel('★ Favori','★ Favorite') : dexLabel('☆ Favori','☆ Favorite');
  button.title = active ? dexLabel('Retirer des favoris','Remove from favorites') : dexLabel('Ajouter aux favoris','Add to favorites');
}
function toggleMonumentFavorite() {
  const dialog = $('#monument-detail');
  const id = dialog.dataset.monument;
  if (!dialog.open || !byId(id) || !(store.get(BEST_KEY) || {})[id]) return;
  const values = dexFavorites();
  if (values.has(id)) values.delete(id); else values.add(id);
  store.set(DEX_FAVORITES_KEY, [...values]);
  renderFavoriteButton(id);
  renderDex();
}
const dexLabel = (fr, en) => LNG === 'fr' ? fr : en;
const dexWikiCache = new Map();
// Wikipedia supplies image and history; fact sheets are stored in data.js.
async function monumentWiki(m) {
  if (!m.wiki) return null;
  const [baseLang, baseTitle] = m.wiki.startsWith('fr:') ? ['fr', m.wiki.slice(3)] : ['en', m.wiki];
  const api = (lang, params) => {
    const url = new URL('https://' + lang + '.wikipedia.org/w/api.php');
    url.search = new URLSearchParams({format:'json',origin:'*', ...params});
    return fetch(url, {signal: AbortSignal.timeout(9000)}).then(r => {if (!r.ok) throw Error('Wikipedia'); return r.json();});
  };
  let lang = baseLang, title = baseTitle;
  if (baseLang !== LNG) {
    try {
      const j = await api(baseLang, {action:'query',prop:'langlinks',lllang:LNG,titles:baseTitle,redirects:'1'});
      const link = Object.values(j.query?.pages || {})[0]?.langlinks?.[0]?.['*'];
      if (link) { lang = LNG; title = link; }
    } catch (_) {}
  }
  const j = await api(lang,{action:'query',prop:'extracts|info',exintro:'1',explaintext:'1',inprop:'url',redirects:'1',titles:title});
  const page = Object.values(j.query?.pages || {})[0];
  if (!page || page.missing !== undefined) throw Error('Wikipedia');
  const result = {lang, url:page.fullurl || ('https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g,'_'))), image:page.thumbnail?.source, intro:page.extract};
  return result;
}
// Une référence photographique unique, décodée avant affichage, partagée par les deux vues.
const collectionPhotoJobs = new Map(), collectionPhotoReady = new Map();
function collectionPhoto(m) {
  if(collectionPhotoJobs.has(m.id))return collectionPhotoJobs.get(m.id);
  const job=(async()=>{
    const wiki=await wikiPhoto(m);
    if(wiki){collectionPhotoReady.set(m.id,wiki);return wiki;}
    const shot=(store.get(DEX_SHOTS_KEY)||{})[m.id];
    if(S.key&&shot?.pano){
      const src=staticUrl(shot);
      try{
        await decodePhoto(src);
        collectionPhotoReady.set(m.id,src);
        return src;
      }catch(_){}
    }
    return null;
  })();
  collectionPhotoJobs.set(m.id,job);
  job.then(src=>{if(!src)collectionPhotoJobs.delete(m.id);});
  return job;
}
function openMonumentDetail(m) {
  const best = store.get(BEST_KEY) || {};
  if (!m || !best[m.id]) return;
  const dialog = $('#monument-detail');
  const title = mText(m, 'name');
  const body = $('#monument-detail-body');
  const wikiLang = m.wiki && m.wiki.startsWith('fr:') ? 'fr' : 'en';
  const wikiTitle = m.wiki ? m.wiki.replace(/^fr:/,'') : '';
  const fallbackWiki = wikiTitle ? 'https://' + wikiLang + '.wikipedia.org/wiki/' + encodeURIComponent(wikiTitle.replace(/ /g,'_')) : '';
  const row = (k,v) => '<div class="mon-spec"><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>';
  $('#monument-detail-title').textContent = title;
  $('#close-monument-detail').textContent = dexLabel('Fermer','Close');
  body.innerHTML = '<header class="mon-detail-head"><button type="button" class="mon-detail-thumb" id="mon-detail-zoom" disabled aria-label="' + esc(dexLabel('Agrandir la photo','Enlarge photo')) + '"><img id="mon-detail-image" alt="' + esc(title) + '" referrerpolicy="no-referrer" hidden><span id="mon-detail-image-status">' + esc(dexLabel('Photo en cours de chargement…','Loading photo…')) + '</span><span class="mon-zoom-icon" aria-hidden="true">&#x26F6;</span></button><div><div class="mon-detail-country"><img src="' + flagUrl(m.cc) + '" alt="" width="24" height="16"> ' + esc(countryName(m.cc)) + '</div><h2>' + esc(title) + '</h2><strong>' + esc(dexLabel('Monument photographié','Monument photographed')) + '</strong></div></header>' +
    '<dl class="mon-specs">' + row(dexLabel('Ville','City'),mText(m,'city')) + row(dexLabel('Pays','Country'),countryName(m.cc)) + row(dexLabel('Meilleur temps','Best time'),MON.fmtClock(best[m.id])) + row(dexLabel('Rareté','Rarity'),rarityName(m)) + '</dl>' +
    '<h3>' + dexLabel('Fiche technique','Fact sheet') + '</h3><dl class="mon-specs" id="mon-wiki-specs">' + (m.facts || []).map(f => row(...(f[LNG] || f.en))).join('') + '</dl>' +
    '<h3>' + dexLabel('Histoire','History') + '</h3><p id="mon-wiki-intro">' + esc(mText(m,'story')) + '</p>' +
    '<div id="mon-personal-photo"></div><p class="mon-detail-source">' + dexLabel('Sources : ','Sources: ') + '<a id="mon-wiki-link" target="_blank" rel="noopener noreferrer" href="' + esc(fallbackWiki) + '">Wikipédia</a> · <a target="_blank" rel="noopener noreferrer" href="' + esc(mapsLink(m)) + '">Google Maps</a></p>';
  const shot = (store.get(DEX_SHOTS_KEY) || {})[m.id];
  if (shot && shot.pano && S.key) {
    const el = $('#mon-personal-photo');
    el.innerHTML = '<h3>' + dexLabel('Ta photo','Your photo') + '</h3><img class="mon-personal-shot" alt="' + esc(title) + '" referrerpolicy="no-referrer" src="' + esc(staticUrl(shot)) + '">';
    el.querySelector('img').onerror = () => { el.hidden = true; };
  }
  dialog.dataset.monument = m.id;
  renderFavoriteButton(m.id);
  if (!dialog.open) dialog.showModal();
  body.scrollTop = 0;
  if (!dexWikiCache.has(m.id)) {
    const job = monumentWiki(m).catch(() => null);
    dexWikiCache.set(m.id, job);
    job.then(data => { if (!data) dexWikiCache.delete(m.id); });
  }
  const current = () => dialog.open && dialog.dataset.monument === m.id;
  const showImage = src => {
    if (!current()) return;
    const img = $('#mon-detail-image'), status = $('#mon-detail-image-status'), zoom = $('#mon-detail-zoom');
    if (!src) { if (img.hidden) status.textContent = dexLabel('Photo indisponible','Photo unavailable'); return; }
    img.onload = () => { if (current()) {img.hidden = false;status.hidden = true;zoom.disabled = false;} };
    img.onerror = () => { if (current()) {img.hidden = true;status.hidden = false;zoom.disabled = true;status.textContent = dexLabel('Photo indisponible','Photo unavailable');} };
    img.src = src;
    if(img.complete&&img.naturalWidth){img.hidden=false;status.hidden=true;zoom.disabled=false;}
  };
  const cached=collectionPhotoReady.get(m.id);
  if(cached)showImage(cached);
  else collectionPhoto(m).then(showImage);
  dexWikiCache.get(m.id).then(data => {
    if (!current()) return;
    if (data) {
      $('#mon-wiki-link').href = data.url;
      $('#mon-wiki-link').textContent = `Wikipédia (${data.lang})`;
      if (data.intro) {
        const intro = data.intro.trim();
        const cut = intro.length > 850 ? intro.lastIndexOf(' ',850) : -1;
        $('#mon-wiki-intro').textContent = cut > 0 ? intro.slice(0,cut) + '…' : intro;
      }
    }
  });
}


const PASS_KEY='superspot.mon.passport.v1';
let monTab='monuments', warmRunning=false;
const warmedMonuments=new Set();
function passRead(){const p=store.get(PASS_KEY);return p&&typeof p==='object'&&!Array.isArray(p)?p:{};}
function periodKeys(){const date=new Date(),day=date.toLocaleDateString('sv-SE');const monday=new Date(date);monday.setDate(date.getDate()-((date.getDay()+6)%7));return {day,week:monday.toLocaleDateString('sv-SE')};}
function passRecord(m,mode){if(!m||m.pending||S.solo?.testId&&mode==='solo')return;const p=passRead(),keys=periodKeys();for(const k of ['day','week']){if(p[k]?.key!==keys[k])p[k]={key:keys[k],ids:[],hunt:[],duel:[]};for(const field of ['ids',...(mode==='hunt'?['hunt']:mode==='duel'?['duel']:[])])p[k][field]=[...new Set([...(p[k][field]||[]),m.id])];}store.set(PASS_KEY,p);}
function passDuel(d,won){if(!d?.id||!d.startAt?.[1])return;const p=passRead();p.duels=p.duels||{};const key=d.code+'-'+d.startAt[1];p.duels[key]=!!won;store.set(PASS_KEY,p);}
function monFound(){const best=store.get(BEST_KEY)||{};return officialPool().filter(m=>Number(best[m.id])>0);}
function monGroups(){const pool=officialPool();const type=m=>(m.facts||[]).find(f=>f.fr?.[0]==='Type')?.fr?.[1]||'';const groups=[['France historique',m=>m.cc==='fr'],['Ponts du monde',m=>/pont/i.test(type(m))],['Tours et horloges',m=>/tour|horloge|clocher/i.test(type(m))],['Statues et sculptures',m=>/statue|sculpture/i.test(type(m))],['Architecture moderne',m=>/moderne|contemporain|gratte-ciel/i.test(type(m))||['dancing-house','cloud-gate','dubai-frame','hundertwasserhaus','flatiron'].includes(m.id)],['Patrimoine UNESCO',m=>(m.facts||[]).some(f=>f.fr?.[0]==='Patrimoine'&&/UNESCO/.test(f.fr?.[1]||''))]];return groups.map(([name,filter])=>({name,ids:pool.filter(filter).map(m=>m.id)})).filter(x=>x.ids.length);}
function passData(){const found=monFound(),ids=new Set(found.map(m=>m.id)),countries=new Set(found.map(m=>m.cc)),cities=new Set(found.map(m=>m.cc+':'+mText(m,'city'))),p=passRead(),duels=Object.values(p.duels||{}),wins=duels.filter(Boolean).length,groups=monGroups(),complete=groups.filter(g=>g.ids.every(id=>ids.has(id))).length;const xp=found.reduce((n,m)=>n+100+25*rarityIndex(m),0)+countries.size*50+complete*150+wins*100;const level=1+Math.floor(xp/500);const titles=['Touriste','Voyageur','Explorateur','Explorateur confirmé','Historien','Archéologue','Grand explorateur','Légende du patrimoine'];return {found,ids,countries,cities,p,duels,wins,groups,complete,xp,level,title:titles[Math.min(titles.length-1,Math.floor((level-1)/3))]};}
function passCell(label,value){return '<div><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>';}
function passRow(name,n,total,detail=''){return '<article class="pass-row"><div><b>'+esc(name)+'</b><small>'+esc(detail)+'</small></div><strong>'+n+'/'+total+'</strong><progress max="'+total+'" value="'+Math.min(n,total)+'"></progress></article>';}
function renderPassport(){const a=passData(),best=store.get(BEST_KEY)||{};$('#pass-level').textContent=a.level;$('#pass-title').textContent=a.title;$('#pass-xp').value=a.xp%500;$('#pass-xp-text').textContent=a.xp.toLocaleString('fr-FR')+' XP · '+(500-a.xp%500)+' XP avant le niveau suivant';const times=a.found.map(m=>best[m.id]);$('#pass-stats').innerHTML=passCell('Monuments',a.found.length+'/'+officialPool().length)+passCell('Pays',a.countries.size)+passCell('Villes',a.cities.size)+passCell('Victoires',a.wins+'/'+a.duels.length)+passCell('Meilleur temps',times.length?MON.fmtClock(Math.min(...times)):'—')+passCell('Collections',a.complete+'/'+a.groups.length);const keys=periodKeys(),daily=a.p.day?.key===keys.day?a.p.day:{},weekly=a.p.week?.key===keys.week?a.p.week:{};const done=(x,n)=>Number((x.ids||[]).length>=n)+Number((x.hunt||[]).length>= (n===2?1:3))+Number((x.duel||[]).length>=(n===2?1:3));$('#pass-mission-count').textContent='Jour '+done(daily,2)+'/3 · Sem. '+done(weekly,5)+'/3';$('#pass-trophy-count').textContent=[a.found.length>=1,a.found.length>=10,a.found.length>=25,a.countries.size>=5,a.countries.size>=10,a.wins>=1,a.wins>=5,a.complete>=1].filter(Boolean).length+'/8';if(monTab!=='monuments'&&$('#monudex').open)renderPassPane();}
function renderPassPane(){const a=passData(),pane=$('#mon-progress-pane'),keys=periodKeys();if(monTab==='collections')pane.innerHTML=a.groups.map(g=>passRow(g.name,g.ids.filter(id=>a.ids.has(id)).length,g.ids.length,'Monuments officiels photographiés')).join('');else if(monTab==='trophies'){const t=[['Premier pas',a.found.length,1],['Explorateur',a.found.length,10],['Collectionneur',a.found.length,25],['Globe-trotteur',a.countries.size,5],['Citoyen du monde',a.countries.size,10],['Première victoire',a.wins,1],['Champion',a.wins,5],['Collection complète',a.complete,1]];pane.innerHTML=t.map(([name,n,total])=>passRow(name,Math.min(n,total),total,n>=total?'Trophée obtenu':'À débloquer')).join('');}else if(monTab==='missions'){pane.innerHTML=['day','week'].map(k=>{const b=a.p[k]?.key===keys[k]?a.p[k]:{};return '<h3>'+(k==='day'?'Aujourd’hui':'Cette semaine')+'</h3>'+passRow('Photographier des monuments différents',(b.ids||[]).length,k==='day'?2:5)+passRow('Chasse aux indices',(b.hunt||[]).length,k==='day'?1:3)+passRow('Photographier en duel',(b.duel||[]).length,k==='day'?1:3);}).join('')+'<p class="pass-note">Missions locales, renouvelées chaque jour ou semaine. Les essais du lot ne comptent pas.</p>';}}
function setMonTab(tab){monTab=tab;for(const b of document.querySelectorAll('[data-mon-tab]'))b.setAttribute('aria-pressed',String(b.dataset.monTab===tab));const show=tab==='monuments';$('#dex-grid').hidden=!show;$('.dex-filters').hidden=!show;$('#dex-rarity-counts').hidden=!show;$('#mon-progress-pane').hidden=show;if(show)renderCollection();else renderPassPane();}
async function warmMonPhotos(){if(warmRunning||document.hidden||document.body.dataset.screen!=='scr-home'||navigator.connection?.saveData)return;const batch=monFound().filter(m=>!warmedMonuments.has(m.id)).slice(0,4);if(!batch.length)return;warmRunning=true;try{await Promise.allSettled(batch.map(m=>{warmedMonuments.add(m.id);return collectionPhoto(m);}));}finally{warmRunning=false;setTimeout(warmMonPhotos,800);}}

function renderCollection() {
  const best = store.get(BEST_KEY) || {};
  const status = $('#dex-status').value, country = $('#dex-country').value, rarity = $('#dex-rarity').value;
  const favorites = dexFavorites();
  const search=$('#dex-search').value.trim().toLocaleLowerCase();
  const items = MONUMENTS.filter(m => (!country || country === m.cc) && (!rarity || rarity === m.rarity) && (!search || (!!best[m.id] && (mText(m,'name')+' '+mText(m,'city')).toLocaleLowerCase().includes(search))) &&
    (status === 'all' || (status === 'pending' ? !!m.pending : status === 'favorites' ? !!best[m.id] && favorites.has(m.id) : !!best[m.id] === (status === 'found'))));
  const sort=$('#dex-sort').value;
  items.sort((a,b) => Number(!!best[b.id])-Number(!!best[a.id]) || (sort==='name'&&best[a.id]&&best[b.id]?mText(a,'name').localeCompare(mText(b,'name')):sort==='time'?(best[a.id]||Infinity)-(best[b.id]||Infinity):sort==='rarity'?rarityIndex(b)-rarityIndex(a):countryName(a.cc).localeCompare(countryName(b.cc),window.LOC||'fr')));
  $('#dex-grid').innerHTML = items.map(m => best[m.id]&&!m.pending?collectionGridCard(m,best):dexCard(m,best)).join('') ||
    `<p>${esc(tr('Aucun monument pour ces filtres.'))}</p>`;
  loadRecentPhotos($('#dex-grid'));
}

// Separate catalogue markup from the compact home discovery rows.
function collectionGridCard(m,best){
 const country=esc(countryName(m.cc));
 return `<button type="button" class="mon-collection-card rarity-${rarityIndex(m)}${ss98Latest===m.id?' ss98-new':''}" data-monument="${esc(m.id)}" aria-haspopup="dialog"><span class="recent-thumb" aria-hidden="true"><svg viewBox="0 0 32 32" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 13L16 5l12 8H4ZM7 15v10m6-10v10m6-10v10M4 27h24"/></svg><img class="recent-photo" alt="" hidden decoding="async" referrerpolicy="no-referrer"></span><div class="mon-card-caption"><img class="mon-card-flag" data-cc="${esc(m.cc)}" src="${flagUrl(m.cc)}" alt="${country}" title="${country}" width="26" height="19"><div class="mon-card-name" title="${esc(mText(m,'name'))}">${esc(mText(m,'name'))}${dexFavorites().has(m.id)?' ★':''}</div><small class="mon-card-city">${esc(mText(m,'city'))}</small><b class="mon-card-time">${MON.fmtClock(best[m.id])}</b></div></button>`;
}
function recentDiscoveryCard(m,best) {
  return dexCard(m,best).replace(/(aria-haspopup="dialog">)/,'$1<span class="recent-thumb" aria-hidden="true"><svg viewBox="0 0 32 32" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 13L16 5l12 8H4ZM7 15v10m6-10v10m6-10v10m6-10v10M4 27h24"/></svg><img class="recent-photo" alt="" hidden decoding="async" referrerpolicy="no-referrer"></span>');
}
function loadRecentPhotos(root=$('#discoveries')) {
  for(const card of root.querySelectorAll('button[data-monument]')){
    const m=byId(card.dataset.monument),img=card.querySelector('.recent-photo');
    if(!m||!img)continue;
    const show=src=>{
      if(!src||!card.isConnected)return;
      const ready=()=>{if(card.isConnected){img.hidden=false;img.parentElement.classList.add('loaded');}};
      img.onload=ready;
      img.onerror=()=>{img.hidden=true;img.parentElement.classList.remove('loaded');};
      img.src=src;
      if(img.complete&&img.naturalWidth)ready();
    };
    const cached=collectionPhotoReady.get(m.id);
    if(cached)show(cached);else collectionPhoto(m).then(show);
  }
}
function homeDiscoveriesLimit(){return matchMedia('(min-width:1051px)').matches?5:matchMedia('(min-width:721px)').matches?4:3;}
function renderHomeDiscoveries(found,best){
  best=best||store.get(BEST_KEY)||{};
  found=found||Object.keys(best).reverse().map(byId).filter(m=>m&&best[m.id]);
  $('#discoveries').innerHTML=found.slice(0,homeDiscoveriesLimit()).map(m=>recentDiscoveryCard(m,best)).join('')||
    `<p>${esc(tr('Photographie ton premier monument pour commencer ta collection.'))}</p>`;
  loadRecentPhotos();
}
for(const query of ['(min-width:1051px)','(min-width:721px)'])matchMedia(query).addEventListener('change',()=>renderHomeDiscoveries());
function renderDex() {
  const best = store.get(BEST_KEY) || {};
  // Les records sont insérés à la première découverte. Améliorer un temps ne change pas cet ordre.
  const found = Object.keys(best).reverse().map(byId).filter(m => m && best[m.id]);
  renderHomeDiscoveries(found,best);
  $('#dex-count').textContent = $('#dex-total').textContent = `${found.length}/${MONUMENTS.length}`;
  $('#dex-progress').max = MONUMENTS.length;
  $('#dex-progress').value = found.length;
  $('#dex-rarity-counts').innerHTML = RARITIES.map((r,i)=>{
    const entries=MONUMENTS.filter(m=>m.rarity===r);
    const count=entries.filter(m=>best[m.id]).length;
    return `<button type="button" class="rarity-chip rarity-${i}" data-rarity="${esc(r)}">${esc(LNG==='fr'?r:RARITIES_EN[i])} <b>${count}/${entries.length}</b></button>`;
  }).join('');
  $('#dex-catalog-progress').textContent=officialPool().length+' lieux officiels · '+MONUMENTS.filter(m=>m.pending).length+' en test · objectif 500';
  renderPassport(); if ($('#monudex').open&&monTab==='monuments') renderCollection();
  setTimeout(warmMonPhotos,1200);
}

let ss99PhotoTrigger=null;
function ss99OpenPhoto(img,title,trigger){
  const preview=$('#mon-photo-preview');
  if(preview.open||!img||img.hidden||!img.complete||!img.naturalWidth)return false;
  const src=img.currentSrc||img.src;
  if(!src)return false;
  const large=$('#mon-photo-large');
  large.alt=title; large.src=src;
  $('#mon-photo-title').textContent=title;
  ss99PhotoTrigger=trigger;
  preview.showModal();
  return true;
}
function initCollection() {
  const dialog = $('#monudex');
  for (const grid of [$('#discoveries'), $('#dex-grid')]) {
    grid.addEventListener('click', event => {
      const card = event.target.closest('button[data-monument]');
      if (card && grid.contains(card)) {
        const m=byId(card.dataset.monument);
        if(m&&event.target.closest('.recent-thumb')&&ss99OpenPhoto(card.querySelector('.recent-photo'),mText(m,'name'),card))return;
        openMonumentDetail(m);
        return;
      }
      const candidate=event.target.closest('button[data-lot]');
      if(candidate && grid.contains(candidate)){dialog.close();openLot().then(()=>{if($('#lot-dialog').open){$('#lot-select').value=candidate.dataset.lot;renderLot();}});}
    });
    grid.addEventListener('error', ({ target }) => {
      if (!target.matches('img[data-cc]')) return;
      const fallback = document.createElement('abbr');
      fallback.title = target.alt;
      fallback.textContent = target.dataset.cc.toUpperCase();
      target.replaceWith(fallback);
    }, true);
  }
  const countries = [...new Set(MONUMENTS.map(m => m.cc))];
  countries.sort((a,b) => countryName(a).localeCompare(countryName(b), window.LOC || 'fr'));
  for (const cc of countries) $('#dex-country').add(new Option(countryName(cc), cc));
  function refresh() {
    renderCollection();
    $('#dex-grid').scrollTop = 0;
  }
  for(const [i,r] of RARITIES.entries()) $('#dex-rarity').add(new Option(LNG==='fr'?r:RARITIES_EN[i],r));
  $('#dex-status').onchange = $('#dex-country').onchange = $('#dex-rarity').onchange = $('#dex-sort').onchange = refresh;
  $('#dex-search').oninput=refresh;
  for(const b of document.querySelectorAll('[data-mon-tab]'))b.onclick=()=>setMonTab(b.dataset.monTab);
  $('#passport-open').onclick=()=>{if(!dialog.open)dialog.showModal();setMonTab('collections');};
  $('#pass-missions').onclick=()=>{if(!dialog.open)dialog.showModal();setMonTab('missions');};
  $('#pass-trophies').onclick=()=>{if(!dialog.open)dialog.showModal();setMonTab('trophies');};
  $('#dex-rarity-counts').onclick = e=>{const b=e.target.closest('[data-rarity]');if(b){const s=$('#dex-rarity');s.value=s.value===b.dataset.rarity?'':b.dataset.rarity;refresh();}};
  $('#open-dex').onclick = $('#all-dex').onclick = () => {
    $('#dex-country').value = '';
    $('#dex-rarity').value = '';
    $('#dex-status').value = 'all';
    $('#dex-search').value='';
    dialog.showModal();
    setMonTab('monuments');
    refresh();
  };
  $('#close-dex').onclick = () => dialog.close();
  $('#close-monument-detail').onclick = () => $('#monument-detail').close();
  const preview = $('#mon-photo-preview');
  const large = $('#mon-photo-large');
  $('#monument-detail-body').addEventListener('click', event => {
    const trigger = event.target.closest('#mon-detail-zoom');
    if (!trigger || trigger.disabled || preview.open) return;
    const img = $('#mon-detail-image');
    if (!img || img.hidden || !img.naturalWidth) return;
    $('#mon-photo-title').textContent = img.alt;
    $('#mon-photo-close').setAttribute('aria-label', dexLabel('Fermer la photo','Close photo'));
    large.alt = img.alt;
    large.src = img.currentSrc || img.src;
    preview.showModal();
  });
  for(const root of [$('#res-photos'),$('#wait-photo'),$('.home-intro-art')]){
    if(!root)continue;
    root.addEventListener('click',event=>{
      const trigger=event.target.closest('button.ss99-photo-button');
      if(!trigger||!root.contains(trigger)&&root!==trigger)return;
      const img=trigger.querySelector('img');
      ss99OpenPhoto(img,img.alt||trigger.getAttribute('aria-label')||'',trigger);
    });
  }
  $('#mon-photo-close').onclick = () => preview.close();
  preview.addEventListener('click', event => { if (event.target === preview) preview.close(); });
  preview.addEventListener('close', () => { large.removeAttribute('src'); const trigger=ss99PhotoTrigger; ss99PhotoTrigger=null; if ($('#monument-detail').open) $('#mon-detail-zoom')?.focus({preventScroll:true}); else if(trigger?.isConnected)trigger.focus({preventScroll:true}); });
  $('#favorite-monument-detail').onclick = toggleMonumentFavorite;
  $('#dex-status').querySelector('[value="favorites"]').textContent = dexLabel('Mes favoris','My favorites');
}

function renderResume() {
  const d = loadDuel(), s = loadSolo();
  const box = $('#m-resume');
  box.hidden = !d && !s;
  if (d) $('#m-resume-info').textContent = `${tr('Duel en cours')} · ${tr('salle')} ${d.code}${d.oppName ? ` · ${d.oppName}` : ''}`;
  else if (s) $('#m-resume-info').textContent = `${tr('Partie solo en cours')} · ${mText(byId(s.m), 'name')}`;
}

const LOT_TEST_KEY = 'superspot.mon.lot01.tests';
const LOT_CC = {'Slovaquie':'sk','Tchéquie':'cz','Royaume-Uni':'gb','Allemagne':'de','Espagne':'es','Uruguay':'uy','France':'fr','Lettonie':'lv','États-Unis':'us','Pologne':'pl','Pays-Bas':'nl','Belgique':'be','Hongrie':'hu','Portugal':'pt','Brésil':'br','Argentine':'ar','Mexique':'mx','Canada':'ca','Australie':'au','Japon':'jp','Chine':'hk','Corée du Sud':'kr','Finlande':'fi','Danemark':'dk','Islande':'is'};
const LOT_SPECIAL = {6:'Maman sculpture Guggenheim Bilbao Spain',12:'Former Longaberger Basket Building Newark Ohio USA',35:'Vancouver Public Library Central Branch Vancouver Canada',42:'Glico Running Man sign Dotonbori Osaka Japan'};
let lotRows = [];
function lotLog(id, values) {
  const all = store.get(LOT_TEST_KEY) || {};
  all[id] = Object.assign({}, all[id], values);
  store.set(LOT_TEST_KEY, all);
  renderLot();
}
function renderLot() {
  const list = $('#lot-select'), previous = list.value;
  const logs = store.get(LOT_TEST_KEY) || {};
  list.replaceChildren(...lotRows.map(r => new Option(r.id + ' — ' + r.name + ' · ' + r.city + (logs[r.id]?.visual === true ? ' ✓' : logs[r.id]?.visual === false ? ' ✗' : ''), String(r.id))));
  if (lotRows.some(r => String(r.id) === previous)) list.value = previous;
  const r = lotRows.find(x => String(x.id) === list.value);
  const v = r && logs[r.id] || {};
  $('#lot-summary').textContent = Object.values(logs).filter(x=>x.visual===true).length + '/50 validés visuellement sur cet appareil';
  $('#lot-status').textContent = r ? r.rarity + ' · ' + ['easy','normal','hard'].map((d,i)=>['Facile','Normal','Difficile'][i]+': '+(v[d] || 'non testé')).join(' · ') + (v.visual===true?' · Visible confirmé':v.visual===false?' · À revoir':'') : '';
}
async function openLot() {
  try {
    if (!lotRows.length) {
      const res = await fetch('review/lot-01.json');
      if (!res.ok) throw Error('Catalogue inaccessible');
      lotRows = await res.json();
      if (!Array.isArray(lotRows) || lotRows.length !== 50) throw Error('Catalogue incomplet');
    }
    renderLot();
    if (!$('#lot-dialog').open) $('#lot-dialog').showModal();
  } catch(e) { homeError(e.message); }
}
async function resolveLot(r) {
  const [lang,title] = r.wiki.startsWith('fr:') ? ['fr',r.wiki.slice(3)] : ['en',r.wiki];
  const query = new URLSearchParams({action:'query',prop:'coordinates|extracts',exintro:'1',explaintext:'1',exsentences:'3',redirects:'1',format:'json',origin:'*',titles:title});
  let page = {};
  try {
    const response = await fetch('https://'+lang+'.wikipedia.org/w/api.php?'+query,{signal:AbortSignal.timeout(10000)});
    page = Object.values((await response.json()).query?.pages || {})[0] || {};
  } catch(e) {}
  let coord = page.coordinates?.[0], source = 'Wikipédia — coordonnées à confirmer';
  if (!coord || LOT_SPECIAL[r.id]) {
    const geo = new google.maps.Geocoder();
    const response = await geo.geocode({address:LOT_SPECIAL[r.id] || r.name+', '+r.city+', '+r.country});
    const result = response.results?.[0];
    if (!result || result.partial_match || !result.address_components?.some(x=>x.types.includes('country') && x.short_name.toLowerCase()===LOT_CC[r.country])) throw Error('Localisation exacte non résolue');
    if (!result.types.some(x=>['point_of_interest','establishment','premise','tourist_attraction','street_address'].includes(x))) throw Error('Localisation trop imprécise');
    coord = {lat:result.geometry.location.lat(),lon:result.geometry.location.lng()};
    source = 'Google Geocoding — '+result.formatted_address;
  }
  if (!Number.isFinite(coord.lat)||!Number.isFinite(coord.lon)) throw Error('Coordonnées indisponibles');
  const m = {id:'lot01-'+r.id,cc:LOT_CC[r.country],lat:coord.lat,lng:coord.lon,r:120,w:25,h:30,wiki:r.wiki,name:{fr:r.name,en:title},city:{fr:r.city,en:r.city},story:{fr:r.feature,en:page.extract||title},hints:{fr:[r.feature,r.city,'Cherche depuis la voie publique.'],en:[title,r.city,'Look from a public street.']}};
  return {m,source};
}
async function lotTarget(m) {
  const src = google.maps.StreetViewSource;
  if (!src.GOOGLE) throw Error('Filtre des panoramas Google indisponible');
  const result = await S.sv.getPanorama({location:{lat:m.lat,lng:m.lng},radius:m.r,sources:[src.GOOGLE,src.OUTDOOR],preference:google.maps.StreetViewPreference.NEAREST});
  const data=result.data, loc=data?.location;
  if (!loc?.pano || !data.links?.length) throw Error('Aucun panorama Google relié à proximité');
  const pos={lat:loc.latLng.lat(),lng:loc.latLng.lng()};
  if (MON.distance(pos,m)>m.r) throw Error('Panorama trop éloigné');
  return {pano:loc.pano,h:Math.round(MON.bearing(pos,m)),p:0,fov:90};
}
async function lotSpawn(m,diff) {
  const src=google.maps.StreetViewSource;
  const ranges={easy:[500,1100],normal:[1000,2200],hard:[2000,4000]};
  const [min,max]=ranges[diff];
  for(let i=0;i<12;i++){
    try {
      const result=await S.sv.getPanorama({location:MON.spawnCandidate(m,diff),radius:400,sources:[src.GOOGLE,src.OUTDOOR],preference:google.maps.StreetViewPreference.NEAREST});
      const data=result.data,loc=data?.location;
      if(!loc?.pano||!data.links?.length)continue;
      const pos={lat:loc.latLng.lat(),lng:loc.latLng.lng()}, distance=MON.distance(pos,m)-m.r;
      if(distance<min||distance>max)continue;
      return {pano:loc.pano,lat:pos.lat,lng:pos.lng,h:Math.round(Math.random()*360)};
    }catch(e){if(!String(e?.code||e?.status||e).includes('ZERO_RESULTS'))throw e;}
  }
  throw Error('Aucun départ Google relié trouvé dans cette plage (12 essais)');
}
async function startLot(checkAll=false) {
  if (!checkIdentity()) { $('#lot-dialog').close(); return; }
  const r=lotRows.find(x=>String(x.id)===$('#lot-select').value), diff=$('#lot-diff').value;
  if(!r)return;
  const buttons=[$('#lot-play'),$('#lot-check')]; buttons.forEach(b=>b.disabled=true);
  try{
    $('#lot-status').textContent='Recherche des coordonnées et panoramas…';
    await loadMaps(S.key);initPano();
    const {m,source}=await resolveLot(r);
    const pic=await lotTarget(m);
    lotLog(r.id,{coordinates:[m.lat,m.lng],source,target:'panorama relié trouvé'});
    let spawn;
    for(const d of checkAll?['easy','normal','hard']:[diff]){
      try{const p=await lotSpawn(m,d);lotLog(r.id,{[d]:'départ trouvé'});if(d===diff)spawn=p;}
      catch(e){lotLog(r.id,{[d]:'échec : '+e.message});if(!checkAll)throw e;}
    }
    if(checkAll)return;
    store.del(SOLO_KEY);store.del(DUEL_KEY);S.duel=null;S.mode='solo';S.solo={diff,testId:r.id,unlimited:$('#lot-time').value==='unlimited'};
    $('#lot-dialog').close();
    await openRound({m,spawn,pic,startAt:0,tag:'TEST LOT 01 — '+r.rarity});
  }catch(e){if($('#lot-dialog').open)$('#lot-status').textContent=e.message||String(e);else homeError(e.message||String(e));}
  finally{buttons.forEach(b=>b.disabled=false);}
}
// =====================================================================
//  Mode Enquête : six dossiers (cases.js). Le pays, la ville, le témoin dans la rue,
//  l'identité, puis la photo. Les documents sont des reconstitutions ludiques.
// =====================================================================
const CASES_KEY='superspot.mon.cases';
const PAGE_STAGE=[0,1,2,2];
const caseActive=()=>S.mode==='solo'?!!S.solo?.investigation:S.mode==='duel'&&!!S.duel?.cfg.investigation;
const curCase=()=>CASES.byCase(S.m?.id)||CASES.list[0];
const caseSolved=()=>store.get(CASES_KEY)||{};
function newCase(){return {seen:[],decoded:[],stage:0,wrong:0,lockedUntil:0,notes:'',witness:0,asked:[],photo:false,selected:0,struck:[[],[],[]],log:[]};}
function caseState(){if(!S.caseData)S.caseData=newCase();const p=S.caseData;p.asked=p.asked||[];p.struck=p.struck||[[],[],[]];p.log=p.log||[];return p;}
function caseProgress(){return caseActive()?{stage:caseState().stage,proofs:caseState().seen.length}:null;}
function caseChanged(){renderCase();saveAll();if(S.duel)sendState(true);}
function caseLog(text){const p=caseState();p.log.push({t:Math.round(elapsed()/1000),x:text});if(p.log.length>40)p.log.shift();}
const casePenalty=()=>{const p=caseState();return CASES.penaltyMs(p.wrong,p.decoded.length);};
function caseScene(){
 const active=caseActive(),p=active?caseState():null,stage=active?p.stage:3,c=curCase();
 $('#scr-game').dataset.casePhase=active?String(stage):'classic';
 $('#case-city-map').hidden=!active||stage!==1;
 if(active&&stage===1&&window.google){
  if(!S.caseCountryMap)S.caseCountryMap=new google.maps.Map($('#case-country-map'),{styles:MAP_STYLES,center:c.map,zoom:c.map.zoom,minZoom:2,maxZoom:8,disableDefaultUI:true,zoomControl:true,gestureHandling:'cooperative',clickableIcons:false});
  else if(S.caseCountryMap.__case!==c.id){S.caseCountryMap.setCenter(c.map);S.caseCountryMap.setZoom(c.map.zoom);}
  S.caseCountryMap.__case=c.id;
 }
 updateCaseEncounter();
 $('#case-close').hidden=active&&stage<2;
 $('#hud-flag').hidden=active&&stage<2;
 if(active&&stage<3){
  $('#hud-name').textContent='Dossier '+c.no;
  $('#hud-city').textContent=stage===2?c.city.answer+' · lieu inconnu':stage===1?c.country.label+' · ville inconnue':'Destination inconnue';
 }
 if(active&&stage>=2&&S.map&&window.google)requestAnimationFrame(()=>{google.maps.event.trigger(S.map,'resize');});
}
function renderCase(){
 const p=caseState(),c=curCase();
 $('#case-title').textContent='Dossier n°'+c.no;$('.case-page-kicker').textContent='CARNET D’ENQUÊTE · '+c.no;
 const cover=$('#case-book .cover-border small');if(cover)cover.textContent='DOSSIER '+c.no;
 $('#case-progress').textContent=p.stage+'/3 déductions · '+p.seen.length+'/4 pièces · '+p.decoded.length+' loupe(s)';
 const pen=casePenalty();
 $('#case-penalty').textContent=pen?'Pénalités : +'+MON.fmtClock(pen)+' ('+p.wrong+' fausse(s) piste(s), '+p.decoded.length+' loupe(s))':'Aucune pénalité pour l’instant.';
 $('#case-chapter').textContent=['CHAPITRE I — LE PAYS','CHAPITRE II — LA VILLE','CHAPITRE III — LE TÉMOIN','CHAPITRE IV — LA PREUVE'][p.stage];
 $('#case-page-number').textContent='Page '+(p.selected+1)+' / 4';
 $('#case-prev').disabled=p.selected<=0;$('#case-next').disabled=p.selected>=3||PAGE_STAGE[p.selected+1]>p.stage;
 $('#case-illustrations').dataset.page=String(p.selected);
 $('#case-steps').querySelectorAll('span').forEach((b,i)=>{b.classList.toggle('done',i<p.stage);b.classList.toggle('current',i===p.stage);});
 $('#case-files').querySelectorAll('[data-proof]').forEach((b,i)=>{b.disabled=PAGE_STAGE[i]>p.stage;b.setAttribute('aria-pressed',String(p.selected===i));b.textContent=(b.disabled?'🔒 ':'')+String(i+1).padStart(2,'0')+' · '+c.pages[i].title+(p.seen.includes(i)?' ✓':'');});
 $('#case-answer-label').textContent=['Dans quel pays chercher ?','Dans quelle ville ?','Quel est ce monument ?'][p.stage]||'Identité confirmée';
 $('#case-answer-help').textContent=p.stage===2&&!p.photo?'Il te manque le cliché du témoin : retourne dans la rue et interroge-le.':'';
 $('#case-form').hidden=p.stage>=3;
 renderCaseChoices();
 $('#case-done').hidden=p.stage<2;
 $('#case-done').textContent=p.stage===2?'Retourner dans la rue · trouver le témoin':'Identité confirmée · rapporter la photo';
 if(document.activeElement!==$('#case-notes'))$('#case-notes').value=p.notes;
 renderCaseLog();
 $('#case-board').hidden=!caseActive();
 $('#case-opp').hidden=!S.duel;
 if(S.duel)renderOpp();
 caseScene();
}
// Cartes de déduction : une bonne réponse, trois fausses pistes. Une erreur barre la carte et bloque 20 s.
function renderCaseChoices(){
 const p=caseState(),c=curCase(),box=$('#case-choices');
 if(p.stage>=3){box.innerHTML='';return;}
 const locked=Date.now()<p.lockedUntil,noPhoto=p.stage===2&&!p.photo,struck=p.struck[p.stage]||[];
 const key=p.stage+'|'+struck.join(',')+'|'+(locked||noPhoto);
 if(box.dataset.key===key)return;
 box.dataset.key=key;
 box.innerHTML=CASES.stageChoices(c,p.stage).map(o=>{
  const off=struck.includes(o.key);
  return `<button type="button" class="case-choice${off?' struck':''}" data-key="${esc(o.key)}" ${off||locked||noPhoto?'disabled':''}>${o.cc?`<img src="${flagUrl(o.cc)}" alt="" width="28" height="20">`:''}<span>${esc(o.label)}</span></button>`;
 }).join('');
}
function caseLockTick(){
 const p=caseState(),left=Math.ceil((p.lockedUntil-Date.now())/1000);
 $('#case-lock').textContent=left>0?'Fausse piste : prochaine hypothèse dans '+left+' s':'';
 renderCaseChoices();
}
function renderCaseLog(){
 const p=caseState();
 $('#case-log').innerHTML=p.log.slice().reverse().map(e=>`<li><time>${MON.fmtClock(e.t*1000)}</time> ${esc(e.x)}</li>`).join('')||'<li class="empty">Rien pour l’instant.</li>';
}
function caseStamp(ok,text){
 setTimeout(()=>sfx(ok?'stamp':'wrong'),260);const s=$('#case-stamp');s.textContent=text;s.className='case-stamp '+(ok?'ok':'ko');void s.offsetWidth;s.classList.add('show');s.onanimationend=()=>s.classList.remove('show');
}
const archiveCache=new Map();
function caseArchive(file){
 if(!file)return Promise.resolve(null);
 if(!archiveCache.has(file)){
  const q=new URLSearchParams({action:'query',titles:'File:'+file,prop:'imageinfo',iiprop:'url',iiurlwidth:'800',format:'json',origin:'*'});
  archiveCache.set(file,fetch('https://commons.wikimedia.org/w/api.php?'+q,{signal:AbortSignal.timeout(9000)}).then(r=>r.json()).then(j=>Object.values(j.query?.pages||{})[0]?.imageinfo?.[0]?.thumburl||null).catch(()=>null));
 }
 return archiveCache.get(file);
}
function renderArchive(i){
 const p=caseState(),item=(curCase().archives||[])[i],img=$('#case-archive-image'),frame=$('#case-archive-frame');
 frame.hidden=true;img.removeAttribute('src');$('#case-illustrations').classList.remove('has-archive');
 if(!item||i===3&&!p.photo)return;
 $('#case-archive-caption').textContent=item.caption;
 $('#case-archive-source').href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(item.file.replaceAll(' ','_'));
 caseArchive(item.file).then(src=>{
  if(!src||!caseActive()||caseState().selected!==i)return;
  img.onload=()=>{if(caseActive()&&caseState().selected===i){frame.hidden=false;$('#case-illustrations').classList.add('has-archive');}};
  img.onerror=()=>{frame.hidden=true;$('#case-illustrations').classList.remove('has-archive');};
  img.src=src;
 });
}
function turnCasePage(oldIndex,newIndex){
 if(oldIndex===newIndex||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const book=$('#case-book'),leaf=book.querySelector('.case-right');
 book.querySelector('.case-flipping-leaf')?.remove();
 const ghost=document.createElement('div');ghost.className='case-flipping-leaf '+(newIndex<oldIndex?'backward':'forward');ghost.setAttribute('aria-hidden','true');
 const title=document.createElement('h3'),text=document.createElement('p');title.textContent=$('#case-proof-title').textContent;text.textContent=$('#case-proof-text').textContent;ghost.append(title,text);
 ghost.style.height=leaf.offsetHeight+'px';book.append(ghost);
 ghost.addEventListener('animationend',()=>ghost.remove(),{once:true});setTimeout(()=>ghost.remove(),1000);
}
// Texte tapé à la machine la première fois qu'une pièce est lue (un clic l'affiche en entier)
let typeTimer=0;
function typeText(el,text,animate){
 clearInterval(typeTimer);el.onclick=null;
 if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=text;return;}
 let n=0;el.textContent='';el.classList.add('typing');
 const done=()=>{clearInterval(typeTimer);el.textContent=text;el.classList.remove('typing');el.onclick=null;};
 el.onclick=done;
 typeTimer=setInterval(()=>{n+=1;el.textContent=text.slice(0,n);if(n%3===0)sfx('key');if(n>=text.length)done();},34);
}
function casePhoto(){
 const p=caseState(),img=$('#case-photo');
 img.hidden=!p.photo||p.selected!==2;
 $('#case-photo-credit').hidden=img.hidden;
 if(img.hidden)return;
 const m=S.m;
 if(img.dataset.case!==m.id){
  img.dataset.case=m.id;img.removeAttribute('src');
  caseArchive(curCase().photoArchive).then(src=>src||wikiPhoto(m)).then(src=>{
   if(!caseActive()||S.m!==m||!caseState().photo)return;
   if(src){img.src=src;$('#case-photo-credit').textContent='Cliché du témoin · Wikipédia / Wikimedia Commons';}
   else if(S.pic){img.src=staticUrl(S.pic);$('#case-photo-credit').textContent='Photo : Google Street View';}
   else $('#case-photo-credit').textContent='Photographie indisponible.';
  });
 }
}
function selectCaseProof(i){
 const p=caseState(),c=curCase(),page=c.pages[i];if(!page||PAGE_STAGE[i]>p.stage)return;
 if(i!==p.selected)sfx('page');
 turnCasePage(p.selected,i);p.selected=i;setLens(false);renderScene(i);
 const first=!p.seen.includes(i);
 if(first){p.seen.push(i);caseLog('Pièce lue : '+page.title+'.');}
 const paper=$('#case-paper');paper.classList.remove('turn-page');void paper.offsetWidth;paper.classList.add('turn-page');
 $('#case-proof-title').textContent=page.type;
 let text=page.text;
 if(i===2){
  const w=c.witness;text+=' Le témoin : '+w.name+', '+w.role.toLowerCase()+'.';
  const said=[];if(p.asked.includes('job'))said.push('« '+w.job+' »');if(p.asked.includes('place'))said.push('« '+w.place+' » '+caseDirection());
  if(said.length)text+='\n\nDéposition : '+said.join(' ');
 }
 typeText($('#case-proof-text'),text,first);
 const decoded=p.decoded.includes(i);
 $('#case-decode').hidden=!page.loupe||!SECRET_POS[i]||decoded;
 $('#case-decode').textContent='🔍 Prendre la loupe';
 $('#case-decoded').textContent=decoded?'🔍 '+page.loupe:'';
 $('#case-witness').hidden=true;
 casePhoto();caseChanged();
}
// Direction du monument vue depuis le témoin, pour sa déposition
function caseDirection(){
 const w=S.spawn?.witness;if(!w||!S.m)return '';
 const d=MON.distance(w,S.m);
 return 'Il indique '+CASES.dirWord(MON.bearing(w,S.m))+', '+CASES.distWord(d)+'.';
}
function chooseCase(key){
 if(!caseActive()||!S.startAt||S.over)return;
 const p=caseState(),c=curCase();if(p.stage>=3||Date.now()<p.lockedUntil||(p.stage===2&&!p.photo))return;
 const label=CASES.stageChoices(c,p.stage).find(o=>o.key===key)?.label||key;
 if(key===CASES.stageAnswer(c,p.stage)){
  p.stage++;
  caseStamp(true,['','PAYS CONFIRMÉ','VILLE CONFIRMÉE','IDENTIFIÉ'][p.stage]);
  caseLog(['','Pays confirmé : ','Ville confirmée : ','Monument identifié : '][p.stage]+label+'.');
  $('#case-message').textContent=['','Pays identifié. La carte postale et la carte du pays sont accessibles.','Ville identifiée. Descends dans la rue : un témoin t’y attend.','Identité confirmée. Rapporte la preuve photographique !'][p.stage];
  if(p.stage===3){p.idAt=elapsed();S.shownHints=0;$('#hud-name').textContent=mText(S.m,'name');$('#hud-city').textContent=mText(S.m,'city');$('#hud-flag').hidden=false;$('#hints').hidden=false;renderHints();}
  chapterCard(p.stage);
  if(p.stage===1)selectCaseProof(1);
  if(p.stage===2){selectCaseProof(2);setTimeout(async()=>{if($('#case-dialog').open)$('#case-dialog').close();if(!caseState().called)await witnessCall();updateAmbient();updateCaseEncounter();toast('Le cercle doré de ton plan : le témoin est quelque part dedans.',5000);},4600);}
 }else{
  p.wrong++;p.lockedUntil=Date.now()+20000;(p.struck[p.stage]=p.struck[p.stage]||[]).push(key);
  caseStamp(false,'FAUSSE PISTE');caseLog('Fausse piste : '+label+' (+'+CASES.ERROR_MS/1000+' s).');
  $('#case-message').textContent='Fausse piste. Relis tes pièces : prochaine hypothèse dans 20 secondes.';
 }
 caseChanged();caseLockTick();
}
function openCaseBoard(){
 if(!caseActive()||!S.startAt||S.over)return;
 renderCase();
 if(!$('#case-dialog').open){$('#case-dialog').showModal();selectCaseProof(caseState().selected||0);$('#case-board').scrollTop=0;const book=$('#case-book');book.classList.remove('book-arrival');void book.offsetWidth;book.classList.add('book-arrival');if(!caseState().opened){caseState().opened=1;chapterCard(caseState().stage);}}
}
// Point de rencontre tiré à 1 à 1,6 km du départ (et à plus de 400 m du monument),
// accroché au panorama Street View le plus proche. Calculé par l'hôte et transmis.
async function prepareCaseWitness(spawn,m){
 if(spawn.witness)return spawn.witness;
 const src=google.maps.StreetViewSource;
 for(let i=0;i<14;i++){
  const target=MON.destination(spawn,Math.random()*360,1000+Math.random()*600);
  try{
   const {data}=await S.sv.getPanorama({location:target,radius:i<8?150:400,sources:[src.OUTDOOR||src.GOOGLE],preference:google.maps.StreetViewPreference.NEAREST});
   const loc=data?.location;if(!loc?.pano||!(data.links&&data.links.length))continue;
   const pos={pano:loc.pano,lat:+loc.latLng.lat().toFixed(6),lng:+loc.latLng.lng().toFixed(6)};
   const d=MON.distance(spawn,pos);if(d<850||d>2000||(m&&MON.distance(pos,m)<400))continue;
   spawn.witness=pos;return pos;
  }catch(e){if(!String((e&&(e.code||e.status))||e).includes('ZERO_RESULTS'))throw e;}
 }
 throw Error('Aucun témoin trouvé dans le quartier. Relance le dossier.');
}
function caseEncounterInfo(){
 if(!caseActive()||!S.startAt||S.over||caseState().stage!==2||caseState().photo||!caseState().called||!S.spawn?.witness||!S.pano)return null;
 const pos=panoPos(),target=S.spawn.witness;if(!pos)return null;
 const distance=MON.distance(pos,target),heading=S.pano.getPov().heading||0;
 const delta=distance<4?0:(MON.bearing(pos,target)-heading+540)%360-180;
 return {distance,delta,half:Math.max(10,Math.min(60,MON.zoomToFov(S.pano.getZoom())/2))};
}
function caseEncounterReady(){
 const info=caseEncounterInfo();return !!info&&info.distance<=25&&(info.distance<4||Math.abs(info.delta)<=info.half);
}
// Signal « chaud / froid » : ni distance exacte ni flèche tant qu'on n'est pas tout près
const WARMTH=[[60,'Brûlant','burning'],[200,'Chaud','hot'],[450,'Tiède','warm'],[900,'Froid','cold'],[Infinity,'Glacial','icy']];
function updateCaseEncounter(){
 const info=caseEncounterInfo(),signal=$('#case-street-signal'),marker=$('#case-encounter');
 signal.hidden=!info;marker.hidden=!info||info.distance>40||Math.abs(info.delta)>info.half;
 $('#scr-game').classList.toggle('case-noir',caseActive()&&caseState().stage===2&&!caseState().photo);
 updateWitnessZone();
 if(!info)return;
 const w=WARMTH.find(([max])=>info.distance<max),prev=S.lastWarm;
 let trend='';
 if(prev!=null&&Math.abs(info.distance-prev)>=25){trend=info.distance<prev?'▲ ça se réchauffe':'▼ ça se refroidit';S.lastWarm=info.distance;S.warmTrend=trend;}
 else if(prev==null)S.lastWarm=info.distance;
 signal.dataset.warm=w[2];
 $('#case-street-distance').textContent=curCase().witness.name+' · '+w[1]+(S.warmTrend?' · '+S.warmTrend:'');
 const arrow=$('#case-street-arrow');arrow.hidden=info.distance>60;
 arrow.style.transform='rotate('+info.delta+'deg)';
 if(!marker.hidden&&!S.bellRung){S.bellRung=1;sfx('bell');}
 if(marker.hidden)S.bellRung=0;
 marker.style.left=(50+Math.max(-42,Math.min(42,info.delta/info.half*42)))+'%';
 marker.disabled=!caseEncounterReady();
 marker.querySelector('span').textContent=marker.disabled?'Approche-toi':'Interroger';
}
// Interrogatoire : trois questions. La photo n'est donnée qu'après avoir écouté le témoin.
const WITNESS_Q=[
 ['job','Que faites-vous dans le quartier ?'],
 ['place','Où avez-vous pris votre photo ?'],
 ['photo','Puis-je voir votre photographie ?'],
];
function renderStreetWitness(speech){
 const p=caseState(),w=curCase().witness;
 $('#case-street-title').textContent=w.name;
 $('#case-street-role').textContent=w.role+' · personnage fictif';
 $('#case-street-speech').textContent='« '+(speech||(p.photo?w.give:w.hello))+' »';
 $('#case-street-choices').innerHTML=p.photo?'':WITNESS_Q.filter(([k])=>!p.asked.includes(k)).map(([k,q])=>`<button type="button" class="m-btn${k==='photo'?' primary':''}" data-q="${k}">${esc(q)}</button>`).join('');
 $('#case-street-book').hidden=!p.photo;$('#case-street-photo').hidden=!p.photo;
 if(p.photo){
  const m=S.m;
  caseArchive(curCase().photoArchive).then(src=>src||wikiPhoto(m)).then(src=>{
   if(S.m!==m||!caseActive()||!caseState().photo)return;
   const img=$('#case-street-photo');
   img.src=src||(S.pic?staticUrl(S.pic):'');if(!img.src)return;
   $('#case-street-credit').textContent='Cliché remis par le témoin · Wikipédia / Wikimedia Commons';
   img.classList.remove('photo-delivered');void img.offsetWidth;img.classList.add('photo-delivered');
  });
 }
}
function askWitness(k){
 if(!caseEncounterReady()||S.over)return;
 const p=caseState(),w=curCase().witness;
 if(p.asked.includes(k)||p.photo)return;
 if(k==='photo'&&!p.asked.length){renderStreetWitness('Pas si vite. Je ne vous connais pas : dites-moi d’abord ce que vous cherchez.');return;}
 p.asked.push(k);p.witness=p.asked.length;
 let say='';
 if(k==='job'){say=w.job;caseLog(w.name+' : « '+w.job+' »');}
 if(k==='place'){say=w.place;caseLog(w.name+' : « '+w.place+' » '+caseDirection());}
 if(k==='photo'){sfx('shutter');p.photo=true;if(!p.seen.includes(2))p.seen.push(2);p.selected=2;caseLog(w.name+' te remet sa photographie.');}
 renderStreetWitness(say||undefined);if(k==='place')$('#case-street-speech').textContent+=' '+caseDirection().replace('Il indique','Il pointe du doigt vers');caseChanged();
}
// Résultat : rapport d'enquête (temps, pénalités, grade) et dossiers résolus
function caseReport(found){
 const box=$('#res-case');
 if(!caseActive()){box.hidden=true;return null;}
 const p=caseState(),c=curCase(),pen=casePenalty();
 box.hidden=false;
 if(!found){box.innerHTML=`<div class="case-report"><span class="report-stamp ko">NON RÉSOLU</span><h3>Dossier ${esc(c.no)}</h3><p>${p.stage}/3 déductions · ${p.wrong} fausse(s) piste(s)</p></div>`;return null;}
 const total=found.ms+pen,g=CASES.grade(total);
 const all=caseSolved(),prev=all[c.id],entry={letter:g.letter,title:g.title,ms:total};
 all[c.id]=CASES.betterGrade(prev,entry);store.set(CASES_KEY,all);renderCaseHome();caseNewspaper(found,total,g);
 const n=Object.keys(all).filter(k=>CASES.byCase(k)).length;
 box.innerHTML=`<div class="case-report"><span class="report-stamp">AFFAIRE CLASSÉE</span><h3>Rapport · Dossier ${esc(c.no)}</h3>
  <dl><dt>Temps sur le terrain</dt><dd>${MON.fmtClock(found.ms)}</dd><dt>Fausses pistes</dt><dd>${p.wrong} × ${CASES.ERROR_MS/1000} s</dd><dt>Loupes utilisées</dt><dd>${p.decoded.length} × ${CASES.LOUPE_MS/1000} s</dd><dt>Temps retenu</dt><dd><b>${MON.fmtClock(total)}</b></dd></dl>
  <p class="report-grade"><span class="grade-letter g-${g.letter}">${g.letter}</span> ${esc(g.title)}</p>
  <small>${n}/${CASES.list.length} dossiers résolus${prev&&all[c.id]===prev?' · ton meilleur rapport reste '+esc(prev.letter):''}</small></div>`;
 return total;
}
function renderCaseHome(){
 const all=caseSolved(),n=CASES.list.filter(c=>all[c.id]).length;
 $('#case-solo-caption').textContent='Enquête solo · '+n+'/'+CASES.list.length+' dossiers';
}
// ---------- Carnet illustré : une mise en scène par pièce, et une loupe à promener ----------
const wikiThumbs=new Map();
function wikiThumb(title,size=640){
 if(!title)return Promise.resolve(null);
 const k=title+'|'+size;
 if(!wikiThumbs.has(k)){
  const url=`https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=${size}&redirects=1&format=json&origin=*&titles=${encodeURIComponent(title)}`;
  wikiThumbs.set(k,fetch(url,{signal:AbortSignal.timeout(7000)}).then(r=>r.json()).then(j=>Object.values(j.query?.pages||{})[0]?.thumbnail?.source||null).catch(()=>null));
 }
 return wikiThumbs.get(k);
}
// Le détail caché de chaque pièce : écrit en tout petit, lisible seulement à la loupe
const SECRET_POS=[{x:58,y:74,r:-4},{x:9,y:80,r:-2},null,{x:52,y:84,r:3}];
function caseImg(el,promise){
 el.classList.add('loading');
 promise.then(src=>{
  if(!src){el.classList.remove('loading');el.classList.add('noimg');return;}
  const img=new Image();img.alt='';img.referrerPolicy='no-referrer';img.decoding='async';
  img.onload=()=>{el.classList.remove('loading');el.prepend(img);requestAnimationFrame(()=>img.classList.add('in'));if(S.lensOn)cloneLens();};
  img.onerror=()=>{el.classList.remove('loading');el.classList.add('noimg');};
  img.src=src;
 });
}
const sceneEl=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;};
function postmark(text){
 return `<svg class="sc-postmark" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="60" cy="60" r="36" fill="none" stroke="currentColor" stroke-width="2"/><path id="pmk" d="M60 14a46 46 0 1 1-.1 0" fill="none"/><text font-size="13" font-weight="700" letter-spacing="2" fill="currentColor"><textPath href="#pmk">${esc(text)} ✦ ${esc(text)} ✦</textPath></text><text x="60" y="66" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">${new Date().getDate()}·${new Date().getMonth()+1}</text><path d="M118 40h80M118 52h80M118 64h80M118 76h80" stroke="currentColor" stroke-width="3"/></svg>`;
}
function renderScene(i){
 const c=curCase(),p=caseState(),page=c.pages[i],scene=$('#case-scene');
 scene.innerHTML='';scene.dataset.page=String(i);
 const arch=(c.archives||[])[i];
 const archSrc=arch?caseArchive(arch.file):null;
 if(i===0){
  const env=sceneEl('div','sc-envelope');
  const letter=sceneEl('div','sc-letter',`<p class="sc-hand">${esc(page.text.split('. ')[0])}…</p><p class="sc-hand faint">— ${esc(c.witness?'X.':'')}</p>`);
  const stamp=sceneEl('div','sc-stamp');caseImg(stamp,wikiThumb(c.stamp,240));
  const photo=arch?sceneEl('div','sc-clip-photo'):null;if(photo)caseImg(photo,archSrc);
  scene.append(env,letter,stamp,sceneEl('div','sc-mark',postmark('PAR AVION')));
  if(photo)scene.append(photo);
 }
 if(i===1){
  const card=sceneEl('button','sc-postcard'+(p.flipped?' flipped':''));card.type='button';card.setAttribute('aria-label','Retourner la carte postale');
  const front=sceneEl('div','pc-front'),img=sceneEl('div','pc-photo');caseImg(img,archSrc?archSrc.then(s=>s||wikiThumb(c.postcard,640)):wikiThumb(c.postcard,640));
  front.append(img,sceneEl('span','pc-caption','Bons baisers de…'));
  const back=sceneEl('div','pc-back',`<p class="sc-hand">${esc(page.text)}</p><div class="pc-lines"></div>`);
  const st=sceneEl('div','sc-stamp small');caseImg(st,wikiThumb(c.stamp,200));back.append(st,sceneEl('div','sc-mark small',postmark('POSTE')));
  card.append(sceneEl('div','pc-inner'));card.firstChild.append(front,back);
  card.onclick=()=>{if(S.lensOn)return;sfx('flip');p.flipped=!card.classList.contains('flipped');card.classList.toggle('flipped',p.flipped);if(p.flipped&&!p.log.some(e=>e.x.startsWith('Carte postale retournée')))caseLog('Carte postale retournée : un message au dos.');saveAll();renderCaseLog();};
  scene.append(card,sceneEl('span','sc-hint',p.flipped?'':'Clique pour retourner la carte'));
 }
 if(i===2){
  const w=c.witness,fiche=sceneEl('div','sc-fiche',`<small>FICHE TÉMOIN</small><strong>${esc(w.name)}</strong><span>${esc(w.role)}</span><span class="sc-status">${p.photo?'Cliché remis ✓':p.asked.length?'Interrogé · '+p.asked.length+'/3':'À retrouver dans la rue'}</span>`);
  const portrait=$('.street-witness svg')?.cloneNode(true);if(portrait){portrait.removeAttribute('role');portrait.setAttribute('aria-hidden','true');fiche.prepend(portrait);}
  scene.append(fiche,sceneEl('div','sc-clip'));
  if(p.photo){const pol=sceneEl('div','sc-polaroid');const ph=sceneEl('div','pol-photo');caseImg(ph,caseArchive(c.photoArchive).then(s=>s||wikiPhoto(S.m)));pol.append(ph,sceneEl('span','',esc(w.name)));scene.append(pol);}
 }
 if(i===3){
  const torn=sceneEl('div','sc-torn');caseImg(torn,archSrc?archSrc.then(s=>s||wikiPhoto(S.m)):wikiPhoto(S.m));
  scene.append(sceneEl('div','sc-plan'),torn,sceneEl('span','sc-label','ARCHIVES · '+esc(c.year||'')),sceneEl('div','sc-tape'));
 }
 const pos=SECRET_POS[i];
 if(pos&&page.loupe){
  const sec=sceneEl('span','case-secret'+(p.decoded.includes(i)?' found':''),esc(page.loupe));
  sec.style.left=pos.x+'%';sec.style.top=pos.y+'%';sec.style.setProperty('--r',pos.r+'deg');
  scene.append(sec);
 }
 if(S.lensOn)cloneLens();
}
// Loupe : on la promène sur la pièce ; rester une demi-seconde sur le détail caché le révèle (+30 s)
let lensHold=0;
function cloneLens(){
 const scene=$('#case-scene'),lens=$('#case-lens'),r=scene.getBoundingClientRect();
 const inner=lens.firstElementChild;inner.innerHTML=scene.innerHTML;inner.dataset.page=scene.dataset.page;
 inner.style.width=r.width+'px';inner.style.height=r.height+'px';
}
function setLens(on){
 const i=caseState().selected,page=curCase().pages[i];
 S.lensOn=!!on&&!!page?.loupe&&!!SECRET_POS[i];
 $('#case-scene-wrap').classList.toggle('lens-on',S.lensOn);
 $('#case-decode').textContent=S.lensOn?'Ranger la loupe':'🔍 Prendre la loupe';
 $('#case-decode').setAttribute('aria-pressed',String(S.lensOn));
 if(S.lensOn){cloneLens();$('#case-loupe-tip').textContent='Promène la loupe sur la pièce. Trouver le détail caché coûte '+CASES.LOUPE_MS/1000+' s.';}
 else{$('#case-lens').hidden=true;$('#case-loupe-tip').textContent='';clearTimeout(lensHold);lensHold=0;}
}
function moveLens(e){
 if(!S.lensOn)return;
 const wrap=$('#case-scene-wrap'),scene=$('#case-scene'),lens=$('#case-lens'),r=scene.getBoundingClientRect();
 const x=e.clientX-r.left,y=e.clientY-r.top;
 if(x<0||y<0||x>r.width||y>r.height){lens.hidden=true;return;}
 const Z=2.6,R=lens.offsetWidth/2||70;
 lens.hidden=false;lens.style.transform=`translate(${x-R}px,${y-R}px)`;
 lens.firstElementChild.style.transform=`translate(${R-x*Z}px,${R-y*Z}px) scale(${Z})`;
 const sec=scene.querySelector('.case-secret:not(.found)');
 if(!sec){clearTimeout(lensHold);lensHold=0;return;}
 const s=sec.getBoundingClientRect(),hit=e.clientX>s.left-14&&e.clientX<s.right+14&&e.clientY>s.top-14&&e.clientY<s.bottom+14;
 if(hit&&!lensHold)lensHold=setTimeout(revealSecret,450);
 if(!hit&&lensHold){clearTimeout(lensHold);lensHold=0;}
 wrap.classList.toggle('lens-hot',hit);
}
function revealSecret(){
 lensHold=0;
 const p=caseState(),i=p.selected,page=curCase().pages[i];
 if(!page?.loupe||p.decoded.includes(i)||p.stage>=3&&i!==3)return;
 sfx('found');p.decoded.push(i);caseLog('Détail trouvé à la loupe sur « '+page.title+' » (+'+CASES.LOUPE_MS/1000+' s).');
 $('#case-scene .case-secret')?.classList.add('found');
 $('#case-decoded').textContent='🔍 '+page.loupe;$('#case-decoded').classList.remove('pop');void $('#case-decoded').offsetWidth;$('#case-decoded').classList.add('pop');
 setLens(false);$('#case-decode').hidden=true;caseChanged();
}
// Carton de chapitre, façon générique de film
function chapterCard(stage){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const c=$('#case-chapter-card'),t=[['CHAPITRE I','Le pays'],['CHAPITRE II','La ville'],['CHAPITRE III','Le témoin'],['CHAPITRE IV','La preuve']][stage];
 if(!t)return;
 sfx('drone');c.innerHTML=`<small>DOSSIER ${esc(curCase().no)}</small><strong>${t[0]}</strong><em>${t[1]}</em>`;
 c.classList.remove('play');void c.offsetWidth;c.classList.add('play');
}
// Le carnet suit légèrement la souris
function tiltBook(e){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||matchMedia('(pointer: coarse)').matches)return;
 const b=$('#case-book'),r=b.getBoundingClientRect();
 const dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
 b.style.setProperty('--tx',(dy*-2.2).toFixed(2)+'deg');b.style.setProperty('--ty',(dx*3).toFixed(2)+'deg');
}
function initScene(){
 const wrap=$('#case-scene-wrap');
 wrap.addEventListener('pointermove',moveLens);
 wrap.addEventListener('pointerdown',e=>{if(S.lensOn){wrap.setPointerCapture?.(e.pointerId);moveLens(e);}});
 wrap.addEventListener('pointerleave',()=>{$('#case-lens').hidden=true;});
 $('#case-board').addEventListener('pointermove',tiltBook);
 $('#case-board').addEventListener('pointerleave',()=>{const b=$('#case-book');b.style.setProperty('--tx','0deg');b.style.setProperty('--ty','0deg');});
}
// ---------- Ambiance sonore de l'enquête : sons synthétisés (aucun fichier à charger) ----------
const SFX_KEY='superspot.mon.sound';
const SFX={ctx:null,on:localStorage.getItem(SFX_KEY)!=='0'};
function sfxCtx(){
 if(!SFX.on)return null;
 try{SFX.ctx=SFX.ctx||new (window.AudioContext||window.webkitAudioContext)();if(SFX.ctx.state==='suspended')SFX.ctx.resume();}catch(e){return null;}
 return SFX.ctx;
}
function sfxNoise(a,dur,{freq=2000,q=1,gain=.15,type='bandpass'}={}){
 const len=Math.max(1,Math.floor(a.sampleRate*dur)),buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**2;
 const src=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
 src.buffer=buf;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=gain;
 src.connect(f).connect(g).connect(a.destination);src.start();
}
function sfxTone(a,freq,dur,{gain=.12,type='sine',delay=0,slide=0}={}){
 const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.05);
}
function sfx(name){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches&&name==='key')return;
 const a=sfxCtx();if(!a)return;
 if(name==='key')sfxNoise(a,.025,{freq:2600+Math.random()*900,q:3,gain:.05});
 if(name==='page')sfxNoise(a,.32,{freq:1400,q:.6,gain:.12});
 if(name==='flip'){sfxNoise(a,.22,{freq:900,q:.8,gain:.1});sfxNoise(a,.12,{freq:3000,q:1,gain:.04});}
 if(name==='stamp'){sfxTone(a,90,.25,{gain:.35,slide:-40});sfxNoise(a,.08,{freq:500,q:1,gain:.25,type:'lowpass'});}
 if(name==='wrong'){sfxTone(a,110,.45,{gain:.12,type:'sawtooth',slide:-30});sfxTone(a,104,.45,{gain:.08,type:'square'});}
 if(name==='found'){[660,880,1320].forEach((f,i)=>sfxTone(a,f,.5,{gain:.08,delay:i*.09}));}
 if(name==='bell'){sfxTone(a,988,1.2,{gain:.07});sfxTone(a,1480,1,{gain:.04,delay:.02});}
 if(name==='drone'){sfxTone(a,55,2.2,{gain:.12,type:'triangle'});sfxTone(a,82.4,2,{gain:.06,delay:.3});}
 if(name==='shutter'){sfxNoise(a,.05,{freq:4000,q:.7,gain:.2});sfxNoise(a,.06,{freq:2500,q:.7,gain:.15});}
}
function renderSfxBtn(){const b=$('#case-sound');if(b){b.textContent=SFX.on?'🔊':'🔇';b.setAttribute('aria-pressed',String(SFX.on));b.title=SFX.on?'Couper le son':'Activer le son';}}
function toggleSfx(){SFX.on=!SFX.on;localStorage.setItem(SFX_KEY,SFX.on?'1':'0');renderSfxBtn();if(SFX.on)sfx('page');updateAmbient();}
// =====================================================================
//  Enquête v38 : ouverture cinéma, appel du témoin, ambiance sonore, une de journal
// =====================================================================
// ---------- ambiance continue : pluie au bureau, rumeur de la ville dans la rue ----------
const AMB={name:null,nodes:[],timer:0};
function ambLoop(a,{lp=6000,hp=200,gain=.04,brown=false}){
 const len=a.sampleRate*3,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);
 let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;if(brown){last=(last+.02*w)/1.02;d[i]=last*3.5;}else d[i]=w;}
 const src=a.createBufferSource(),h=a.createBiquadFilter(),l=a.createBiquadFilter(),g=a.createGain();
 src.buffer=buf;src.loop=true;h.type='highpass';h.frequency.value=hp;l.type='lowpass';l.frequency.value=lp;
 g.gain.setValueAtTime(0,a.currentTime);g.gain.linearRampToValueAtTime(gain,a.currentTime+2.5);
 src.connect(h).connect(l).connect(g).connect(a.destination);src.start();
 return {src,g};
}
function ambient(name){
 if(!SFX.on)name=null;
 if(AMB.name===name)return;
 const a=name?sfxCtx():SFX.ctx;
 AMB.nodes.forEach(n=>{try{n.g.gain.cancelScheduledValues(a.currentTime);n.g.gain.linearRampToValueAtTime(0,a.currentTime+1.5);n.src.stop(a.currentTime+1.6);}catch(e){}});
 AMB.nodes=[];clearInterval(AMB.timer);AMB.name=name;
 if(!name||!a)return;
 if(name==='rain'){
  AMB.nodes.push(ambLoop(a,{hp:900,lp:7000,gain:.035}),ambLoop(a,{hp:120,lp:600,gain:.03,brown:true}));
  AMB.timer=setInterval(()=>{if(Math.random()<.35){sfxNoise(a,2.8,{freq:140,q:.4,gain:.22,type:'lowpass'});}},9000);
 }
 if(name==='city'){
  AMB.nodes.push(ambLoop(a,{hp:40,lp:500,gain:.06,brown:true}),ambLoop(a,{hp:1500,lp:4000,gain:.006}));
  AMB.timer=setInterval(()=>{const r=Math.random();if(r<.18){sfxTone(a,415,.35,{gain:.025,type:'square'});sfxTone(a,330,.4,{gain:.02,type:'square',delay:.38});}else if(r<.3)sfx('bell');},7000);
 }
}
function updateAmbient(){
 if(!caseActive()||S.over||document.body.dataset.screen!=='scr-game'){ambient(null);return;}
 const p=caseState();
 if($('#case-cold')?.classList.contains('on')||$('#case-dialog').open||!S.startAt||p.stage<2)ambient('rain');
 else ambient('city');
}
// ---------- ouverture : nuit, pluie, lampe, enveloppe à décacheter ----------
function coldOpen(){
 return new Promise(resolve=>{
  const c=curCase(),el=$('#case-cold');
  const lines=['23 h 47.','Bureau des enquêtes, troisième étage.','Il pleut depuis trois jours.','Quelqu’un vient de glisser une enveloppe sous la porte.'];
  el.innerHTML=`<div class="cold-rain"></div><div class="cold-lamp"></div><div class="cold-lines">${lines.map((l,i)=>`<p style="--d:${1+i*2.4}s">${esc(l)}</p>`).join('')}</div>
   <div class="cold-env" style="--d:${lines.length*2.4+1.2}s"><div class="env-back"></div><div class="env-letter"><small>DOSSIER ${esc(c.no)}</small><b>CONFIDENTIEL</b></div><div class="env-front"></div><div class="env-flap"></div>
   <button type="button" class="env-seal" aria-label="Maintenir pour briser le sceau"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="seal-ring" cx="50" cy="50" r="46"/></svg><span>${esc(c.no)}</span></button></div>
   <p class="cold-cta" style="--d:${lines.length*2.4+2.6}s">Maintiens le sceau pour le briser</p>
   <button type="button" class="cold-skip">Passer ›</button>`;
  el.classList.add('on');el.hidden=false;updateAmbient();
  const seal=el.querySelector('.env-seal');let hold=0,raf=0,t0=0;
  const finish=()=>{if(el.dataset.done)return;el.dataset.done='1';cancelAnimationFrame(raf);
   el.classList.add('opened');
   setTimeout(()=>{el.classList.add('fade');},1900);
   setTimeout(()=>{el.classList.remove('on','opened','fade');el.hidden=true;el.innerHTML='';delete el.dataset.done;caseState().coldDone=1;saveAll();resolve();},3200);};
  const crack=()=>{const a=sfxCtx();if(a){sfxNoise(a,.18,{freq:1800,q:2,gain:.3});sfxNoise(a,.5,{freq:500,q:.7,gain:.15});}finish();};
  const step=()=>{hold=Math.min(1,(performance.now()-t0)/1300);seal.style.setProperty('--hold',hold);if(hold>=1)crack();else raf=requestAnimationFrame(step);};
  seal.addEventListener('pointerdown',e=>{e.preventDefault();sfxCtx();t0=performance.now();raf=requestAnimationFrame(step);seal.setPointerCapture?.(e.pointerId);});
  const stop=()=>{cancelAnimationFrame(raf);if(hold<1){hold=0;seal.style.setProperty('--hold',0);}};
  seal.addEventListener('pointerup',stop);seal.addEventListener('pointercancel',stop);
  seal.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')crack();});
  el.querySelector('.cold-skip').onclick=finish;
 });
}
// ---------- l'appel du témoin, avant de descendre dans la rue ----------
function witnessCall(){
 return new Promise(resolve=>{
  const c=curCase(),w=c.witness,el=$('#case-phone');
  const lines=[w.hello,'Je ne peux pas parler longtemps. J’ai une photo de l’endroit que vous cherchez.','Je suis quelque part dans le cercle que je viens de tracer sur votre plan. Loin d’ici, plus d’un kilomètre.','Cherchez quelqu’un avec un chapeau sombre et un appareil photo. Quand vous serez près de moi, vous le sentirez. Faites vite.'];
  el.innerHTML=`<div class="phone-wrap"><svg class="phone-svg" viewBox="0 0 200 170" aria-hidden="true"><path d="M30 60Q100 10 170 60L160 80Q100 50 40 80Z" fill="#1d1a17" stroke="#c9a35a" stroke-width="2"/><rect x="40" y="78" width="120" height="80" rx="14" fill="#2a2420" stroke="#c9a35a" stroke-width="2"/><circle cx="100" cy="118" r="30" fill="#151210" stroke="#c9a35a" stroke-width="2"/>${[0,1,2,3,4,5,6,7,8,9].map(i=>{const a=(i*30-120)*Math.PI/180;return `<circle cx="${100+21*Math.cos(a)}" cy="${118+21*Math.sin(a)}" r="4.5" fill="#3a322b" stroke="#c9a35a" stroke-width="1"/>`;}).join('')}<circle cx="100" cy="118" r="8" fill="#c9a35a"/></svg>
   <p class="phone-who">Appel entrant · numéro masqué</p><div class="phone-sub" aria-live="polite"></div>
   <div class="phone-actions"><button type="button" class="m-btn primary phone-pick">Décrocher</button><button type="button" class="m-btn phone-next" hidden>Suite</button><button type="button" class="m-btn primary phone-hang" hidden>Raccrocher et descendre dans la rue</button></div></div>`;
  el.hidden=false;el.classList.add('ringing');
  const a=sfxCtx();const ring=()=>{if(!a)return;for(let k=0;k<2;k++){sfxTone(a,440,.35,{gain:.07,type:'square',delay:k*.45});sfxTone(a,480,.35,{gain:.05,type:'square',delay:k*.45});}};
  ring();const rt=setInterval(ring,2600);
  let i=-1;const sub=el.querySelector('.phone-sub'),next=el.querySelector('.phone-next'),hang=el.querySelector('.phone-hang');
  const say=()=>{i++;sub.innerHTML=`<b>${esc(w.name)}</b><span></span>`;typeText(sub.querySelector('span'),'« '+lines[i]+' »',true);next.hidden=i>=lines.length-1;hang.hidden=!next.hidden;};
  el.querySelector('.phone-pick').onclick=e=>{clearInterval(rt);el.classList.remove('ringing');el.classList.add('talking');e.target.hidden=true;el.querySelector('.phone-who').textContent='En ligne · '+w.name;if(a)sfxNoise(a,.08,{freq:900,q:2,gain:.2});setTimeout(say,500);caseLog('Appel de '+w.name+' : il t’attend dans la zone entourée sur ton plan.');};
  next.onclick=say;
  hang.onclick=()=>{if(a){sfxNoise(a,.1,{freq:700,q:2,gain:.2});sfxTone(a,425,.6,{gain:.04,delay:.3});}el.classList.add('fade');setTimeout(()=>{el.hidden=true;el.className='case-phone';el.innerHTML='';caseState().called=1;saveAll();resolve();},900);};
 });
}
// ---------- zone du témoin sur la mini-carte ----------
function updateWitnessZone(){
 const p=caseActive()?caseState():null,on=!!p&&p.stage===2&&!p.photo&&!!S.spawn?.witness&&!!S.map&&!!window.google&&!!p.called;
 if(!on){if(S.witnessZone){S.witnessZone.setMap(null);S.witnessZone=null;}return;}
 if(S.witnessZone)return;
 const w=S.spawn.witness,rnd=seeded('w'+w.pano),center=MON.destination(w,rnd()*360,60+rnd()*160);
 S.witnessZone=new google.maps.Circle({map:S.map,center,radius:320,strokeColor:'#ffc43d',strokeOpacity:.9,strokeWeight:2,fillColor:'#ffc43d',fillOpacity:.1,clickable:false});
}
// ---------- la une du journal ----------
function caseNewspaper(found,total,g){
 if(S.newsShown===S.m.id+':'+(S.duel?S.duel.round:'s'))return;
 S.newsShown=S.m.id+':'+(S.duel?S.duel.round:'s');
 const c=curCase(),m=S.m,el=$('#case-news'),d=new Date();
 const date=d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 el.innerHTML=`<article class="news"><header><small>ÉDITION SPÉCIALE · ${esc(date)}</small><h1>LE PETIT ENQUÊTEUR</h1><small>Prix : 2 sous · Dossier n°${esc(c.no)}</small></header>
  <h2>AFFAIRE CLASSÉE À ${esc(mText(m,'city').toUpperCase())} : LE MYSTÈRE « ${esc(mText(m,'name').toUpperCase())} » EST RÉSOLU</h2>
  <p class="news-lead">L’inspecteur ${esc(S.name||'anonyme')} a résolu le dossier n°${esc(c.no)} en ${MON.fmtClock(total)}, pénalités comprises. Grade décerné : <b>${esc(g.title)}</b>.</p>
  <div class="news-cols"><figure><img src="${esc(staticUrl(found.shot))}" alt="" referrerpolicy="no-referrer"><figcaption>La preuve photographique, prise sur place par l’inspecteur.</figcaption></figure>
  <p>${esc(c.intro)}</p><p>Interrogé dans la rue, ${esc(c.witness.name)} (${esc(c.witness.role.toLowerCase())}) a fini par remettre un cliché décisif. ${esc(mText(m,'story'))}</p>
  <p class="news-quote">« ${esc(c.witness.give)} »</p></div>
  <span class="news-stamp">CLASSÉ</span><button type="button" class="m-btn primary news-close">Lire le rapport</button></article>`;
 el.hidden=false;el.classList.remove('out');void el.offsetWidth;el.classList.add('in');
 const a=sfxCtx();if(a){sfxNoise(a,1.6,{freq:300,q:.5,gain:.12,type:'lowpass'});setTimeout(()=>sfx('stamp'),2300);}
 const close=()=>{el.classList.add('out');setTimeout(()=>{el.hidden=true;el.classList.remove('in','out');el.innerHTML='';},700);};
 el.querySelector('.news-close').onclick=close;
}
// =====================================================================
//  Mode Chasse aux indices : la ville et un premier indice au départ, pas de photo,
//  aucun indice ne tombe avec le temps. Des missions photo (« Photographie une pharmacie »)
//  pointent vers de vrais lieux d'OpenStreetMap autour du départ (grand cercle doré).
//  Gemini juge la photo ; chaque mission réussie débloque la suite :
//  d'abord la photo du monument, puis les indices.
//  Codage dans S.huntFound : 100+j mission j réussie, 200+j mission j passée.
// =====================================================================
const duelMode=cfg=>cfg?.mode==='hunt'||cfg?.hunt===true?'hunt':cfg?.mode==='investigation'||cfg?.investigation===true?'investigation':'classic';
const huntActive=()=>S.mode==='solo'?!!S.solo?.hunt:S.mode==='duel'&&duelMode(S.duel?.roundMode?{mode:S.duel.roundMode}:S.duel?.cfg)==='hunt';
const MISSION_N=6,MISSION_PLACES=4,MISSION_R=400,MISSION_MODELS=['gemini-3.5-flash-lite','gemini-3.1-flash-lite'];
const MISSIONS=[
 {k:'boulangerie',level:2,name:'une boulangerie',osm:['shop','bakery|pastry'],what:'a bakery or pastry shop (boulangerie, pâtisserie, panadería, bakery…)'},
 {k:'pharmacie',level:2,name:'une pharmacie',osm:['amenity','pharmacy'],what:'a pharmacy or drugstore (green cross, farmacia, apotheke, drugstore…)'},
 {k:'cafe',level:2,name:'un café ou un bar',osm:['amenity','cafe|bar|pub'],what:'a café, coffee shop or bar with its sign or terrace'},
 {k:'restaurant',level:2,name:'un restaurant',osm:['amenity','restaurant|fast_food'],what:'a restaurant (sign, menu, terrace, noren curtains…)'},
 {k:'banque',level:3,name:'une banque ou un distributeur',osm:['amenity','bank|atm'],what:'a bank branch or an ATM / cash machine'},
 {k:'hotel',level:3,name:'un hôtel',osm:['tourism','hotel|hostel'],what:'a hotel entrance or hotel sign'},
 {k:'epicerie',level:2,name:'une épicerie ou un supermarché',osm:['shop','supermarket|convenience|greengrocer'],what:'a grocery, convenience store or supermarket'},
 {k:'bus',level:1,name:'un arrêt de bus',osm:['highway','bus_stop'],what:'a bus stop or tram stop (shelter, pole or sign)'},
 {k:'station',level:3,name:'une station-service',osm:['amenity','fuel'],what:'a gas / petrol station (pumps or fuel brand canopy)'},
 {k:'eglise',level:3,name:'une église ou un lieu de culte',osm:['amenity','place_of_worship'],what:'a church, temple, shrine, mosque or other place of worship (not the famous monument itself)'},
 // Missions voitures (clin d'œil à SuperSpot) : partout dans les rues, sans cercle
 {k:'rouge',level:2,car:1,name:'une voiture rouge',what:'a car whose body is clearly red'},
 {k:'allemande',level:3,car:1,name:'une voiture allemande (BMW, Audi…)',what:'a car of a German brand (BMW, Mercedes-Benz, Audi, Volkswagen, Porsche, Opel), recognisable by its logo or design'},
 {k:'moto',level:1,car:1,name:'une moto ou un scooter',what:'a motorbike or a scooter'},
 {k:'utilitaire',level:1,car:1,name:'une camionnette ou un camion',what:'a van, delivery van or truck'},
 {k:'taxi',level:2,car:1,name:'un taxi',what:'a taxi (roof sign or taxi livery)'},
{"k":"coiffeur","name":"un salon de coiffure","osm":["shop","hairdresser|barber"],"what":"a hair salon or barber shop storefront","level":2},
{"k":"fleuriste","name":"un fleuriste","osm":["shop","florist"],"what":"a florist storefront or flower shop","level":2},
{"k":"librairie","name":"une librairie","osm":["shop","books"],"what":"a bookshop storefront","level":3},
{"k":"poste","name":"un bureau de poste","osm":["amenity","post_office"],"what":"a post office entrance or official postal sign","level":3},
{"k":"velo-shop","name":"un magasin de vélos","osm":["shop","bicycle"],"what":"a bicycle shop storefront","level":3},
{"k":"cinema","name":"un cinéma","osm":["amenity","cinema"],"what":"a cinema entrance or cinema marquee","level":3},
{"k":"boucherie","name":"une boucherie","osm":["shop","butcher"],"what":"a butcher shop storefront","level":2},
{"k":"glacier","name":"un glacier","osm":["amenity","ice_cream"],"what":"an ice cream shop storefront","level":2},
{"k":"marche","name":"un marché","osm":["amenity","marketplace"],"what":"an outdoor market with stalls or a signed market entrance","level":3},
{"k":"bibliotheque","name":"une bibliothèque","osm":["amenity","library"],"what":"a public library entrance or sign","level":3},
{"k":"mairie","name":"une mairie","osm":["amenity","townhall"],"what":"a town hall or municipal administration building with identifying features","level":3},
{"k":"fontaine","name":"une fontaine","osm":["amenity","fountain"],"what":"a recognisable fountain with basin or water jets","level":3},
{"k":"pizzeria","name":"une pizzeria","osm":["cuisine","pizza"],"what":"a visibly identifiable pizza restaurant or pizzeria storefront","level":2,"countries":["IT"]},
{"k":"gelateria","name":"une gelateria","osm":["cuisine","ice_cream"],"what":"an Italian ice cream shop or gelateria storefront","level":3,"countries":["IT"]},
{"k":"sushi","name":"un restaurant de sushis","osm":["cuisine","sushi"],"what":"a recognisable sushi restaurant storefront","level":3,"countries":["JP"]},
{"k":"ramen","name":"un restaurant de ramen","osm":["cuisine","ramen"],"what":"a recognisable ramen restaurant storefront","level":3,"countries":["JP"]},
{"k":"tapas","name":"un bar à tapas","osm":["cuisine","tapas"],"what":"a visibly identifiable tapas bar","level":3,"countries":["ES"]},
{"k":"pub","name":"un pub","osm":["amenity","pub"],"what":"a pub with a recognisable exterior sign","level":2,"countries":["GB","IE"]},
{"k":"churrasco","name":"une churrascaria","osm":["cuisine","churrasco|barbecue"],"what":"a recognisable Brazilian churrascaria restaurant storefront","level":3,"countries":["BR"]},
{"k":"patisserie","name":"une pâtisserie","osm":["shop","pastry"],"what":"a recognisable pastry shop storefront","level":3,"countries":["FR","BE"]},
{"k":"kebab","name":"un restaurant de kebabs","osm":["cuisine","kebab"],"what":"a recognisable kebab restaurant storefront","level":2,"countries":["TR","DE"]},
{"k":"fishchips","name":"un fish and chips","osm":["cuisine","fish_and_chips"],"what":"a recognisable fish and chips shop storefront","level":3,"countries":["GB","IE"]},
{"k":"tram","name":"un tramway ou son arrêt","osm":["railway","tram_stop"],"what":"a tram or a clearly marked tram stop","level":3},
{"k":"ferry","name":"un embarcadère","osm":["amenity","ferry_terminal"],"what":"an outdoor ferry landing or clearly marked ferry terminal entrance","level":3},
{"k":"panneau","name":"un panneau de circulation","street":1,"what":"a clearly visible road traffic sign","level":1},
{"k":"passage","name":"un passage piéton","street":1,"what":"a pedestrian crossing marked on the road, including zebra stripes, two parallel rows of white rectangular dashed blocks delimiting a pedestrian crossing corridor, or other locally recognised pedestrian crossing markings. Look for a corridor connecting sidewalks, curb ramps or pedestrian signals. Do not confuse an isolated stop line, lane divider or bicycle-only crossing with a pedestrian crossing","level":1},
{"k":"lampadaire","name":"un lampadaire public","street":1,"what":"a street lamp on a public street","level":1},
{"k":"velo","name":"un vélo stationné","street":1,"what":"a clearly visible parked bicycle","level":1},
{"k":"banc","name":"un banc public","street":1,"what":"a public bench on a sidewalk or in a public area","level":1},
{"k":"feu","name":"un feu de circulation","street":1,"what":"a road traffic light","level":2},
{"k":"passage-protege","name":"un panneau de passage piéton","street":1,"what":"a pedestrian crossing traffic sign","level":2},
{"k":"borne","name":"une borne ou un potelet de trottoir","street":1,"what":"a clearly visible sidewalk bollard","level":1},
{"k":"plaque","name":"une plaque de nom de rue","street":1,"what":"a visible street name sign attached to a building or pole","level":2},
{"k":"parking","name":"un panneau de parking","street":1,"what":"a clearly visible parking sign","level":2},
{"k":"poubelle","name":"une poubelle publique","street":1,"what":"a clearly visible public street litter bin","level":1},
{"k":"passerelle","name":"un pont ou une passerelle","street":1,"what":"a bridge or pedestrian footbridge visible in the street scene","level":3},
{"k":"horloge","name":"une horloge extérieure","street":1,"what":"a visible public clock mounted outdoors, not the target monument","level":3},
{"k":"terrasse","name":"une terrasse de café","street":1,"what":"outdoor café or restaurant tables and chairs","level":2},
{"k":"enseigne","name":"une enseigne commerciale perpendiculaire à la façade","street":1,"what":"a shop sign projecting perpendicular from its building facade","level":3},
{"k":"boite","name":"une boîte aux lettres publique","street":1,"what":"a public postal collection box, not a private household mailbox","level":3},
{"k":"arret","name":"un abribus","street":1,"what":"a recognisable public bus shelter","level":2},
{"k":"escaliers","name":"un escalier extérieur public","street":1,"what":"a public outdoor staircase visible from the street, not the target monument","level":3}
];
// Ordre des indices de la chasse : les textes d'abord, les aides précises (distance, boussole, zone) à la fin
const HUNT_SEQ=[0,1,2,3,4,5];
const OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
function huntFound(){S.huntFound=S.huntFound||[];return S.huntFound;}
const huntMissions=()=>S.localHuntClues||[];
const missionsDone=()=>huntFound().filter(i=>i>=100&&i<200).map(i=>i-100);
const huntScore=()=>missionsDone().length;
// Récompenses : missions réussies + indices achetés. La 1re est la photo du monument.
const HUNT_COOLDOWN=60000;
const unlimitedTime=()=>S.duel?!!S.duel.cfg.unlimited:!!S.solo?.unlimited;
const purchases=()=>S.duel&&!huntActive()?0:S.req||0;
const livePoints=()=>MON.soloPoints((S.monumentCheck?.ms??elapsed())+(caseActive()?casePenalty():0),purchases());
const fmtPoints=n=>n.toLocaleString(window.LOC||'fr-FR')+' pts';
const huntRewards=()=>missionsDone().length?missionsDone().length+(S.asked||0):0;
// Seul un remplacement volontaire déclenche le délai, y compris après F5.
const huntMissionWait=()=>S.huntSkipAt==null?0:Math.max(0,HUNT_COOLDOWN-(elapsed()-S.huntSkipAt));
const canBuyHunt=()=>missionsDone().length>0&&!huntMissionWait()&&livePoints()>MON.HINT_COST&&hintCount()<MON.HINTS.length;
const classicSoloHints=()=>S.mode==='solo'&&!!S.solo&&!S.solo.hunt&&!S.solo.investigation&&!S.solo.testId;
// Six rewards: photo, two descriptive clues, direction, zone, distance.
const SOLO_HINT_AT=[60,120,240,360,480,600];
const SOLO_HINT_SEQ=[0,1,3,4,5];
function soloHintUnlocked(ms,asked){return Math.min(6,Math.max(SOLO_HINT_AT.filter(t=>ms>=t*1000).length,Number(asked)||0));}
function soloHintNext(ms,asked){const n=soloHintUnlocked(ms,asked);return n===6?null:Math.max(0,SOLO_HINT_AT[n]*1000-ms);}
// Duel chasse sur grand écran : la manche et l'adversaire passent au-dessus de « Quitter »,
// pour que points, indices et missions restent exactement à la place du solo.
function placeDuelCard(){
 const card=$('#hud-duel-card'),right=$('#hud-right');if(!card)return;
 const move=!!S.duel&&huntActive()&&matchMedia('(min-width:721px)').matches;
 const box=move?card:right;
 for(const el of [$('#hud-round'),$('#hud-opp')])if(el.parentElement!==box)box.append(el);
 card.hidden=!move;
}
addEventListener('resize',()=>{if(S.duel)placeDuelCard();});
function renderHuntControls(){
 const classic=classicSoloHints(),on=huntActive()||classic;
 $('#hint-next').hidden=classic;
 const scoreVisible=on||!!S.duel||caseActive();
 $('#hunt-points').hidden=!scoreVisible;$('#hunt-cooldown').hidden=!on;$('#hunt-score-panel').hidden=!scoreVisible;
 if(scoreVisible)$('#hunt-points').textContent=fmtPoints(livePoints());
 const slot=$(on?'#hunt-buy-slot':'#classic-hint-slot'),hintBtn=$('#btn-hint');if(hintBtn.parentElement!==slot)slot.append(hintBtn);
 $('#hud-right').hidden=!scoreVisible;
 $('#scr-game').classList.toggle('hunt-hud',on);
 placeDuelCard();
 if(!on){$('#btn-hint').disabled=!!S.monumentCheck||(!S.duel&&livePoints()<=MON.HINT_COST);return;}
 if(classic){
  const n=soloHintUnlocked(hintEl(),S.asked),next=soloHintNext(hintEl(),S.asked),span=(SOLO_HINT_AT[n]-(SOLO_HINT_AT[n-1]||0))*1000;
  $('#hunt-cooldown-text').textContent=next==null?'Tous les indices sont débloqués.':'⌛ '+MON.fmtClock(next+999)+' · indice gratuit';
  $('#hunt-cooldown-fill').style.width=(next==null?100:Math.max(0,Math.min(100,100*(1-next/span))))+'%';
  $('#btn-hint').disabled=!S.startAt||next==null||!!S.monumentCheck||livePoints()<=MON.HINT_COST;return;
 }
 const wait=huntMissionWait();
 $('#btn-hint').disabled=!!S.monumentCheck||!canBuyHunt();
 $('#hunt-mission-skip').disabled=!!S.monumentCheck||wait>0;
 $('#hunt-cooldown').hidden=!wait;
 $('#hunt-cooldown-text').textContent=wait?'⌛ '+MON.fmtClock(wait+999)+' · '+tr('changement de mission'):'';
 $('#hunt-cooldown-fill').style.width=100*(1-wait/HUNT_COOLDOWN)+'%';
}
const huntPhotoOn=()=>classicSoloHints()?!!S.startAt&&soloHintUnlocked(hintEl(),S.asked)>=1:!huntActive()||missionsDone().length>=1;
// Nombre d'indices visibles : le premier est donné au départ, puis une récompense = l'indice suivant
// Indices affichés (entrées de MON.HINTS), dans l'ordre où on les a gagnés
function shownHintList(){
 if(classicSoloHints())return SOLO_HINT_SEQ.slice(0,Math.max(0,hintCount()-1)).map(i=>MON.HINTS[i]);
 if(huntActive())return HUNT_SEQ.slice(0,hintCount()).map(i=>MON.HINTS[i]);
 return MON.HINTS.slice(0,hintCount());
}
function hintCount(){
 if(classicSoloHints())return S.startAt?soloHintUnlocked(hintEl(),S.asked):0;
 if(huntActive())return Math.min(MON.HINTS.length,Math.max(0,huntRewards()-1));
 return MON.hintsUnlocked(hintEl(),S.asked);
}
async function overpass(q){
 let last;
 for(const url of OVERPASS){
  try{
   const res=await fetch(url,{method:'POST',body:new URLSearchParams({data:q}),signal:AbortSignal.timeout?AbortSignal.timeout(20000):undefined});
   if(!res.ok)throw new Error('Overpass '+res.status);
   return await res.json();
  }catch(e){last=e;}
 }
 throw last||new Error('Overpass');
}
// Les missions sont locales à chaque joueur : le départ et le monument restent communs en duel.
async function prepareHuntClues(spawn,m){return [];}
function newHuntSlots(saved,legacy,cc){
 return Array.from({length:MISSION_N},(_,j)=>{
  const old=saved?.[j]||(missionsDone().includes(j)?legacy?.[j]:null);
  if(!old||!Number.isInteger(old.k)||!MISSIONS[old.k])return null;
  return missionsDone().includes(j)||missionFits(old.k,j,cc)?{...old}:null;
 });
}
function currentMission(){
 if(!huntActive())return null;
 const j=huntMissions().findIndex((_,i)=>!missionsDone().includes(i));
 if(j<0)return null;
 const c=huntMissions()[j];return c?{j,c,...MISSIONS[c.k]}:null;
}
function nextHuntIndex(){return huntMissions().findIndex((_,i)=>!missionsDone().includes(i));}
// Les identifiants historiques restent stables pour les parties sauvegardées.
const HUNT_REGIONAL={FR:['boulangerie','patisserie','boucherie','pharmacie'],IT:['pizzeria','gelateria','cafe'],ES:['tapas','boulangerie'],JP:['sushi','ramen','epicerie'],GB:['pub','fishchips'],IE:['pub','fishchips'],BR:['churrasco','cafe'],TR:['kebab','cafe'],DE:['kebab','boulangerie'],BE:['patisserie','cafe']};
function huntMissionAllowed(m,cc){return !m.countries||m.countries.includes(cc);}
const HUNT_HISTORY_KEY='superspot.mon.hunt.history.v1';
function huntHistory(){
 const raw=store.get(HUNT_HISTORY_KEY);
 return Array.isArray(raw)?raw.filter(x=>x&&typeof x.kind==='string'&&typeof x.monument==='string').slice(0,30):[];
}
function rememberHuntMission(k,monument){
 const kind=MISSIONS[k]?.k;if(!kind||!monument)return;
 store.set(HUNT_HISTORY_KEY,[{kind,monument},...huntHistory()].slice(0,30));
}
// Préférer une catégorie nouvelle, sans imposer un commerce non vérifié.
function huntHistoryPenalty(kind,history,monument){
 const other=history.filter(x=>x.monument!==monument);
 const i=other.findIndex(x=>x.kind===kind);
 return i<0?0:i<6?24:i<12?12:5;
}
function missionFits(k,j,cc){
 const m=MISSIONS[k];
 return !!m&&huntMissionAllowed(m,cc)&&m.level===MON.missionLevel(j);
}
const missionDifficulty=j=>tr(['','Simple','Moyenne','Difficile'][MON.missionLevel(j)]);
function huntMissionRank(m,cc,used){
 return (HUNT_REGIONAL[cc]||[]).includes(m.k)*3-(m.car?4:0)-(used.some(c=>MISSIONS[c.k]?.car)&&m.car?8:0);
}
let huntPlacesCache=null;
async function nearbyHuntPlaces(origin,signal){
 const cached=huntPlacesCache,round=S.huntRoundToken;
 if(cached&&cached.round===round&&Date.now()-cached.at<60000&&MON.distance(origin,cached.origin)<150)
  return cached.places.filter(p=>MON.distance(origin,p)<=850&&MON.distance(origin,p)>=25);
 const a='(around:850,'+origin.lat.toFixed(5)+','+origin.lng.toFixed(5)+')';
 const cc=String(S.m?.cc||'').toUpperCase();
 const relevant=MISSIONS.filter(x=>x.osm&&huntMissionAllowed(x,cc));
 const q='[out:json][timeout:8];('+relevant.map(x=>'nwr'+a+'["'+x.osm[0]+'"~"(^|;)('+x.osm[1]+')(;|$)"];').join('')+');out center 160;';
 const data=await fetch(OVERPASS[0],{method:'POST',body:new URLSearchParams({data:q}),signal:AbortSignal.any([signal,AbortSignal.timeout(4500)])}).then(r=>{if(!r.ok)throw Error('OSM');return r.json();});
 const places=(data.elements||[]).map(e=>{
  const t=e.tags||{},lat=e.lat??e.center?.lat,lng=e.lon??e.center?.lon;
  const matches=MISSIONS.map((x,k)=>({x,k})).filter(({x})=>x.osm&&huntMissionAllowed(x,cc)&&new RegExp('(^|;)('+x.osm[1]+')(;|$)').test(t[x.osm[0]]||''));
  const k=(matches.find(({x})=>x.countries)||matches[0])?.k??-1;
  if(t.indoor==='yes'||t.level||t.room||t.airport||t.aeroway||t.access==='private'||t.access==='no'||t.location==='underground'||/airport|aéroport|aeroporto|terminal|shopping mall/i.test([t.name,t['addr:place'],t['addr:street']].join(' ')))return null;
  return {lat,lng,k};
 }).filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&p.k>=0);
 if(round===S.huntRoundToken&&!signal.aborted)huntPlacesCache={round,at:Date.now(),origin,places};
 return places.filter(p=>MON.distance(origin,p)<=850&&MON.distance(origin,p)>=25);
}
async function verifyHuntPlace(p,signal){
 if(signal.aborted)return null;
 const src=google.maps.StreetViewSource;
 const {data}=await S.sv.getPanorama({location:{lat:p.lat,lng:p.lng},radius:35,sources:[src.GOOGLE,src.OUTDOOR].filter(Boolean),preference:google.maps.StreetViewPreference.NEAREST});
 const loc=data?.location;
 if(!loc?.pano||!(data.links||[]).length||!src.GOOGLE)return null;
 const ll={lat:loc.latLng.lat(),lng:loc.latLng.lng()};
 if(MON.distance(ll,p)>35)return null;
 const shot={pano:loc.pano,h:MON.bearing(ll,p),p:0,fov:90};
 if(signal.aborted)return null;
 const proof=await askGemini(await shotBase64(shot,signal),{...MISSIONS[p.k],what:MISSIONS[p.k].what+' directly visible from this outdoor street panorama; reject indoor, airport terminal, mall interiors or ambiguous distant signs'},signal);
 if(!proof.ok)return null;
 return {...ll,k:p.k,pano:loc.pano,z:1,verified:true};
}
function firstVerifiedHuntPlace(shortlist,ctl){
 return new Promise(resolve=>{
  let remaining=shortlist.length,settled=false;
  const finish=value=>{if(settled)return;settled=true;ctl.signal.removeEventListener('abort',cancel);resolve(value);};
  const cancel=()=>finish(null);
  if(ctl.signal.aborted||!remaining){finish(null);return;}
  ctl.signal.addEventListener('abort',cancel,{once:true});
  for(const p of shortlist)verifyHuntPlace(p,ctl.signal).then(result=>{
   if(result&&!settled&&!ctl.signal.aborted){finish(result);ctl.abort();return;}
   if(--remaining===0)finish(null);
  }).catch(()=>{if(--remaining===0)finish(null);});
 });
}
function ensureHuntMission(){
 if(!huntActive()||!S.startAt||S.over||document.body.dataset.screen!=='scr-game'||S.huntSearch||S.missionBusy)return;
 const j=nextHuntIndex();if(j<0||huntMissions()[j])return;
 const origin=livePanoPos();if(!origin)return;
 const slots=S.localHuntClues,round=S.huntRoundToken;
 const active=()=>S.huntRoundToken===round&&S.localHuntClues===slots&&!S.over&&huntActive()&&document.body.dataset.screen==='scr-game';
 const ctl=new AbortController(),job={ctl};S.huntSearch=job;renderMission();
 const deadline=setTimeout(()=>ctl.abort(),8500);
 (async()=>{
  let next=null;
  const used=slots.filter(Boolean),excluded=S.huntSkippedKinds?.get(j)||new Set(),cc=String(S.m?.cc||'').toUpperCase();
  const history=huntHistory(),monument=S.m.id;
  const rank=k=>huntMissionRank(MISSIONS[k],cc,used)-huntHistoryPenalty(MISSIONS[k].k,history,monument);
  const recent=k=>huntHistoryPenalty(MISSIONS[k].k,history,monument)>=24;
  try{
   const places=await nearbyHuntPlaces(origin,ctl.signal);
   const candidates=places.filter(p=>missionFits(p.k,j,cc)&&!excluded.has(p.k)&&MON.distance(p,S.m)>=90
     &&!used.some(c=>c.k===p.k||(c.z&&MON.distance(c,p)<70)))
     .sort((a,b)=>rank(b.k)-rank(a.k)||MON.distance(origin,a)-MON.distance(origin,b));
   const fresh=candidates.filter(p=>!recent(p.k));
   const pool=fresh.length?fresh:candidates;
   const shortlist=[];for(const p of pool){if(!shortlist.some(q=>q.k===p.k)){shortlist.push(p);if(shortlist.length===2)break;}}
   if(active()&&shortlist.length&&!ctl.signal.aborted)next=await firstVerifiedHuntPlace(shortlist,ctl);
  }catch(e){console.warn('Recherche de mission locale',e);}
  if(!active())return;
  if(!next){
   const allStreet=MISSIONS.map((m,k)=>({m,k})).filter(x=>(x.m.street||x.m.car)&&missionFits(x.k,j,cc));
   const street=allStreet.filter(x=>!used.some(c=>c.k===x.k));
   let choices=street.filter(x=>!excluded.has(x.k));
   if(!choices.length){
    excluded.clear();
    if(S.huntLastSkippedKind!=null)excluded.add(S.huntLastSkippedKind);
    choices=street.filter(x=>!excluded.has(x.k));
   }
   if(!choices.length)choices=allStreet.filter(x=>!excluded.has(x.k));
   const fresh=choices.filter(x=>!recent(x.k));
   if(fresh.length)choices=fresh;
   const ranked=choices.map(x=>({...x,rank:rank(x.k)+Math.random()*3})).sort((a,b)=>b.rank-a.rank);
   const k=ranked[0].k;
   next={lat:origin.lat,lng:origin.lng,k,z:0,pano:'',verified:false};
  }
  slots[j]=next;rememberHuntMission(next.k,monument);S.huntSearch=null;renderMission();updateHuntMap();saveAll();
 })().finally(()=>{clearTimeout(deadline);ctl.abort();if(S.huntSearch===job){S.huntSearch=null;if(active())renderMission();}});
}
function geminiKey(){return localStorage.getItem('superspot.geminiKey')||S.key;}
function renderMission(){
 const el=$('#hunt-mission');if(!el)return;
 const m=currentMission(),on=huntActive()&&!!S.startAt&&!S.over;
 el.hidden=!on;if(!on){$('#hunt-mission-skip').hidden=true;return;}
 const done=missionsDone().length,total=huntMissions().length;
 $('#hunt-panel-count').textContent=done+'/'+total;
 el.classList.toggle('busy',!!S.missionBusy);
 $('#hunt-mission-list').innerHTML=huntMissions().map((c,j)=>`<li class="${missionsDone().includes(j)?'done':m?.j===j?'active':''}">${missionsDone().includes(j)?'✓':m?.j===j?'●':'○'} ${esc(c?MISSIONS[c.k].name:'Mission à découvrir')}</li>`).join('');
 const missionKey=m?m.j+':'+m.c.k+':'+m.c.lat+':'+m.c.lng:'';
 if(S.huntPopupKey!==missionKey){S.huntPopupKey=missionKey;if(m){const pop=$('#hunt-active-popup');$('#hunt-popup-step').textContent='Mission '+(done+1)+'/'+total+' · '+missionDifficulty(m.j);$('#hunt-popup-object').textContent='Photographie '+m.name;$('#hunt-popup-guide').textContent=m.c.z?'Explore le cercle jaune sur ta carte.':'Observe les rues autour de toi.';pop.hidden=false;pop.classList.remove('mission-enter');void pop.offsetWidth;pop.classList.add('mission-enter');clearTimeout(S.huntActiveT);const showUntil=()=>{if(!$('#hunt-pop').hidden){S.huntActiveT=setTimeout(showUntil,500);return;}S.huntActiveT=setTimeout(()=>pop.hidden=true,7000);};showUntil();}}
 $('#hunt-mission-text').innerHTML=m?`📸 <b>Mission ${done+1}/${total} · ${esc(missionDifficulty(m.j))}</b> · photographie <b>${esc(m.name)}</b>.`+((m.car||m.street)?' Observe les rues autour de toi. Si cet objectif est introuvable, change de mission.':m.c.z?' Il y en a dans le <b>grand cercle doré</b> de ta carte.':' Cherche dans les rues autour de toi.')+(done+(S.asked||0)?'':' Réussis-la pour gagner la photo du monument.'):(done<total?'Recherche d’une mission accessible autour de toi…':`📸 Missions réussies : ${done}/${total}`);
 $('#hunt-mission-skip').hidden=!m||!!S.missionBusy||!!S.huntSearch;
}
function skipMission(){
 const m=currentMission();
 if(!m||!S.startAt||S.over||S.missionBusy||S.monumentCheck||S.huntSearch||huntMissionWait())return;
 S.huntSkipAt=elapsed();
 renderHuntControls();
 if(!S.huntSkippedKinds.has(m.j))S.huntSkippedKinds.set(m.j,new Set());
 S.huntSkippedKinds.get(m.j).add(m.c.k);
 S.huntLastSkippedKind=m.c.k;
 S.localHuntClues[m.j]=null;
 S.huntPopupKey='';
 renderMission();updateHuntMap();saveAll();ensureHuntMission();sfx('page');
}
function updateHunt(){ensureHuntMission();updateHuntMap();}
// Un seul grand cercle : celui de la mission en cours, décalé pour ne pas donner l'adresse exacte
function updateHuntMap(){
 const m=huntActive()&&!!S.map&&!S.over&&!!S.startAt?currentMission():null;
 const key=m&&m.c.z?m.j+':'+m.c.lat+':'+m.c.lng:'';
 if(S.huntCircleKey===key)return;
 S.huntCircleKey=key;
 if(S.huntCircle){S.huntCircle.setMap(null);S.huntCircle=null;}
 if(!key)return;
 const rnd=seeded('mz'+m.c.lat+m.c.lng),center=MON.destination(m.c,rnd()*360,rnd()*MISSION_R*.65);
 S.huntCircle=new google.maps.Circle({map:S.map,center,radius:MISSION_R,strokeColor:'#ffc43d',strokeWeight:2,strokeOpacity:.95,fillColor:'#ffc43d',fillOpacity:.12,clickable:false});
 S.fitZone?.(S.huntCircle);
}
function huntResultLine(){
 if(!huntActive())return '';
 return `<p class="hunt-res">📸 ${missionsDone().length} / ${huntMissions().length} missions photo réussies${S.req?` · ${S.req} indice(s) acheté(s)`:''}</p>`;
}
// Photo du monument (Wikipédia, sinon la vue Street View) : première récompense de la chasse
function huntPhotoSrc(){
 if(!S.m)return Promise.resolve('');
 const id=S.m.id;
 if(S.huntPhoto?.id===id)return S.huntPhoto.p;
 const p=wikiPhoto(S.m).then(src=>src||(S.pic?staticUrl(S.pic):'')).catch(()=>S.pic?staticUrl(S.pic):'');
 S.huntPhoto={id,p};return p;
}
function rewardText(){
 const r=huntRewards();
 if(r===1)return 'la photo du monument (indice n°1, en haut à gauche)';
 const h=shownHintList().at(-1);
 if(!h||r>MON.HINTS.length+1)return '';
 return h.type==='text'?'« '+mText(S.m,'hints')[h.i]+' »':h.type==='distance'?'la distance jusqu’au monument':h.type==='compass'?'la direction du monument sur la boussole':'la zone du monument sur ta carte';
}
async function shotBase64(shot,signal){
 const res=await fetch(staticUrl(shot),{referrerPolicy:'no-referrer-when-downgrade',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(5000)]):AbortSignal.timeout(8000)});
 if(!res.ok)throw new Error('image '+res.status);
 const b=await res.blob();
 return await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(b);});
}
let missionPreferredModel=MISSION_MODELS[0];
// Adaptation internationale : la fonction de l'objet prime sur les conventions visuelles françaises.
function missionLocalContext(m,location){
 const country=String(location?.cc||'').toUpperCase();
 const city=location?.city?.en||location?.city?.fr||'';
 const base=' Judge visual function using local conventions, not French or Western defaults. Accept local scripts, languages, symbols, colours, shapes, materials, road layouts, driving side, markings and architecture. Use geographic context only to interpret visible evidence, never as proof. Require the exact requested category; reject ambiguity and similar but different objects.';
 const groups=[
  [['panneau','passage','passage-protege','feu','parking','plaque','borne'], ' Accept locally valid road signs, signal layouts and markings, including non-zebra crossings. Distinguish pedestrian crossings from bicycle-only lanes and stop lines. Read local symbols or scripts where visible.'],
  [['taxi','bus','tram','arret','ferry'], ' Recognise local transit identifiers, route signs, liveries, vehicle shapes and stop infrastructure. A taxi need not be yellow or have a roof sign if other visible evidence identifies it. Do not equate any ordinary car with a taxi; a bus shelter must actually be a shelter.'],
  [['rouge','allemande','moto','utilitaire','velo'], ' Accept regional vehicle designs and brands, but retain the requested colour, brand, or vehicle category. Require visible identifying features.'],
  [['boulangerie','pharmacie','cafe','restaurant','banque','hotel','epicerie','station','coiffeur','fleuriste','librairie','velo-shop','cinema','boucherie','glacier','pizzeria','gelateria','sushi','ramen','tapas','pub','churrasco','patisserie','kebab','fishchips','terrasse','enseigne'], ' Recognise local-language signage, products, menus, displays, shop layouts and service symbols. Do not require familiar chains, a green pharmacy cross, Latin script, French signs or Western storefronts. Require visible evidence of the specific business or object requested, not just a generic shop.'],
  [['poste','bibliotheque','mairie','eglise','marche','fontaine','passerelle','horloge','escaliers','lampadaire','banc','poubelle','boite'], ' Recognise local public infrastructure, postal systems, religious architecture, street furniture and markets by visible function; colours and designs vary. Distinguish public from private where the mission requires it.']
 ];
 const rule=groups.find(([keys])=>keys.includes(m.k))?.[1]||'';
 return ' Location context: '+(country||'unknown')+(city?', '+city:'')+'.'+base+rule;
}
async function askGemini(img,m,signal){
 const started=performance.now();
 const key=geminiKey();let last;
 const localContext=missionLocalContext(m,S.m);
 const prompt=m.monument?`Inspect only the pixels of this Street View photograph. Is the actual monument ${m.what} clearly visible and recognisable in the photograph? Require distinctive visible architectural or sculptural features of this exact monument, not merely nearby streets, buildings, vehicles, signs, maps or its name. Reject if hidden, off-frame, too small to identify, or uncertain. Do not infer visibility from location. JSON only: {"ok":boolean,"confidence":number 0 to 1,"seen":"French, max 5 words"}.`:`Street View photo. Is ${m.what} clearly visible and recognisable?${localContext} Reject ambiguous evidence. JSON only: {"ok":boolean,"confidence":number 0 to 1,"seen":"French, max 5 words"}.`;
 for(const model of [missionPreferredModel,...MISSION_MODELS.filter(x=>x!==missionPreferredModel)]){
  if(signal?.aborted)throw Error('Scan cancelled');
  try{
   const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,{method:'POST',referrerPolicy:'no-referrer-when-downgrade',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{parts:[{text:prompt},{inline_data:{mime_type:'image/jpeg',data:img}}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:256,thinkingConfig:{thinkingLevel:'MINIMAL'},candidateCount:1}}),
    signal:signal?AbortSignal.any([signal,AbortSignal.timeout(5000)]):AbortSignal.timeout(10000)});
   const data=await res.json().catch(()=>({}));
   if(!res.ok||data.error){const e=new Error(data.error?.message||res.statusText);e.status=res.status;throw e;}
   const txt=(data.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');
   const j=JSON.parse((txt.match(/\{[\s\S]*\}/)||['{}'])[0]);
   if(typeof j.ok!=='boolean'||!Number.isFinite(j.confidence))throw Error('Invalid Gemini result');
   missionPreferredModel=model;
   return {ok:j.ok&&j.confidence>=(m.monument?.8:.5),seen:String(j.seen||'').slice(0,80),ms:Math.round(performance.now()-started)};
  }catch(e){last=e;if(e.status===403)break;}
 }
 throw last||new Error('Gemini');
}
// Photo qui ne montre pas le monument : on la soumet à la mission en cours
async function tryMission(shot,image=null){
 const m=currentMission();
 if(!m||S.missionBusy)return false;
 if(huntMissionWait()>0){toast('Prochain indice dans '+MON.fmtClock(huntMissionWait()+999)+' : attends avant de valider la mission.',2400);return true;}
 S.missionBusy=true;renderMission();
 toast('📸 Gemini regarde ta photo…',20000);
 const round=S.huntRoundToken;
 try{
  const captureStarted=performance.now();
  const ok=await askGemini(image||await shotBase64(shot),m);
  const analysisTime=((performance.now()-captureStarted)/1000).toFixed(1)+' s';
  if(S.over||S.huntRoundToken!==round||currentMission()?.j!==m.j)return true;
  $('#toast').classList.remove('on');
  if(ok.ok){
   if(huntMissionWait()>0){toast('Attends la fin du délai avant de valider la mission.');return true;}
   huntFound().push(100+m.j);sfx('found');
   const what=rewardText();
   $('#hunt-pop-title').textContent='Mission réussie : '+m.name+' !';
   $('#hunt-pop-text').textContent=(ok.seen?'Gemini a vu : '+ok.seen+'. ':'')+(what?'Tu gagnes '+what+'.':'Tous les indices sont déjà débloqués.');
   $('#hunt-pop-count').textContent=missionsDone().length+' / '+huntMissions().length+' missions photo · Analyse : '+analysisTime;
   const pop=$('#hunt-pop');pop.hidden=false;pop.classList.remove('show');void pop.offsetWidth;pop.classList.add('show');
   clearTimeout(S.huntPopT);S.huntPopT=setTimeout(()=>{pop.hidden=true;},6500);
   renderHints();updateHuntMap();saveAll();if(S.duel)sendState(true);
  }else toast('Pas validé'+(ok.seen?' : Gemini voit « '+ok.seen+' »':'')+'. Cadre bien '+m.name+'. ('+analysisTime+')',4200);
 }catch(e){
  console.warn('Mission photo',e);
  toast(e.status===400||e.status===403?'Gemini refuse la clé : enregistre ta clé Gemini dans SuperSpot (Paramètres).':e.status===429?'Quota Gemini atteint, réessaie plus tard.':'Gemini n’a pas pu juger la photo, réessaie.',4200);
 }finally{if(S.huntRoundToken===round){S.missionBusy=false;renderMission();ensureHuntMission();}}
 return true;
}
// Aligne les bas des panneaux sans recouvrir le nom ou la photo.
function bindHuntPanelAlignment(){
 const panel=$('#hunt-mission'),hints=$('#hints'),photo=$('#hint-photo-wrap'),name=$('#hud-mon');
 let frame=0;
 const schedule=()=>{if(frame)return;frame=requestAnimationFrame(()=>{
  frame=0;
  if(!matchMedia('(min-width:721px)').matches||panel.hidden||hints.hidden||!panel.getClientRects().length||!hints.getClientRects().length){panel.style.removeProperty('--hunt-align-gap');return;}
  const above=photo.hidden?name:photo;
  const gap=parseFloat(getComputedStyle(panel.parentElement).rowGap)||0;
  const desired=Math.max(20,Math.round(hints.getBoundingClientRect().bottom-above.getBoundingClientRect().bottom-panel.getBoundingClientRect().height-gap));
  const value=desired+'px';
  if(panel.style.getPropertyValue('--hunt-align-gap')!==value)panel.style.setProperty('--hunt-align-gap',value);
 });};
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(schedule);[panel,hints,photo,name].forEach(el=>observer.observe(el));}
 window.addEventListener('resize',schedule);
 schedule();
}
function initCase(){
 bindHuntPanelAlignment();
 renderCaseHome();
 $('#btn-case-solo').onclick=()=>{if(checkIdentity())startSolo($('#solo-diff').value,true);};
 $('#btn-hunt-solo').onclick=()=>{if(checkIdentity())startSolo($('#solo-diff').value,false,true);};
 $('#btn-hunt-duel').onclick=()=>{if(checkIdentity())createRoom(false,true);};
 $('#hunt-mission-skip').onclick=skipMission;
 $('#hunt-popup-dismiss').onclick=()=>{clearTimeout(S.huntActiveT);$('#hunt-active-popup').hidden=true;};
 $('#hunt-panel-toggle').onclick=()=>{const p=$('#hunt-mission'),open=p.classList.toggle('expanded');$('#hunt-panel-toggle').setAttribute('aria-expanded',String(open));};
 $('#btn-case-duel').onclick=()=>{if(checkIdentity())createRoom(true);};
 $('#case-files').onclick=e=>{const b=e.target.closest('[data-proof]');if(b&&!b.disabled)selectCaseProof(+b.dataset.proof);};
 $('#case-decode').onclick=()=>setLens(!S.lensOn);
 initScene();
 renderSfxBtn();$('#case-sound').onclick=toggleSfx;
 $('#case-choices').onclick=e=>{const b=e.target.closest('[data-key]');if(b&&!b.disabled)chooseCase(b.dataset.key);};
 $('#case-prev').onclick=()=>selectCaseProof(caseState().selected-1);
 $('#case-next').onclick=()=>selectCaseProof(caseState().selected+1);
 $('#case-encounter').onclick=()=>{if(!caseEncounterReady())return;renderStreetWitness();$('#case-street-dialog').showModal();};
 $('#case-street-close').onclick=()=>$('#case-street-dialog').close();
 $('#case-street-choices').onclick=e=>{const b=e.target.closest('[data-q]');if(b)askWitness(b.dataset.q);};
 $('#case-street-book').onclick=()=>{$('#case-street-dialog').close();openCaseBoard();selectCaseProof(2);};
 $('#case-notes').oninput=e=>{caseState().notes=e.target.value.slice(0,2000);saveAll();};
 $('#case-close').onclick=()=>{if(caseState().stage>=2)$('#case-dialog').close();};
 $('#case-done').onclick=()=>{if(caseState().stage>=2)$('#case-dialog').close();};
 $('#case-dialog').addEventListener('cancel',e=>{if(caseActive()&&caseState().stage<2)e.preventDefault();});
 $('#case-abandon').onclick=()=>{if(confirm('Abandonner cette enquête ?'))quitGame();};
}
function initHome() {
  $('#m-name').value = localStorage.getItem(NAME_STORAGE) || '';
  readIdentity();
  initCollection();
  initCase();
  $('#btn-lot-test').onclick = openLot;
  $('#lot-close').onclick = () => $('#lot-dialog').close();
  $('#lot-select').onchange = renderLot;
  $('#lot-play').onclick = () => startLot(false);
  $('#lot-check').onclick = () => startLot(true);
  $('#lot-yes').onclick = () => { if(S.solo?.testId) lotLog(S.solo.testId,{visual:true}); openLot(); };
  $('#lot-no').onclick = () => { if(S.solo?.testId) lotLog(S.solo.testId,{visual:false}); openLot(); };
  renderDex();
  renderResume();
  $('#m-name').addEventListener('change', readIdentity);
  $('#btn-key').addEventListener('click', () => {
    const v = $('#m-key').value.trim();
    if (!v) return;
    localStorage.setItem(KEY_STORAGE, v);
    $('#m-key').value = '';
    readIdentity();
    toast('Clé enregistrée.');
  });
  $('#btn-solo').addEventListener('click', () => { if (checkIdentity()) startSolo($('#solo-diff').value); });
  $('#btn-create').addEventListener('click', () => { if (checkIdentity()) createRoom(); });
  $('#btn-join').addEventListener('click', () => { if (checkIdentity()) joinRoom($('#room-code').value); });
  $('#room-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-join').click(); });
  $('#btn-resume').addEventListener('click', () => {
    readIdentity();
    const d = loadDuel(), s = loadSolo();
    if (d) rejoinDuel(d); else if (s) resumeSolo(s);
  });
  $('#btn-resume-drop').addEventListener('click', () => {
    const d = loadDuel();
    if (d) { const n = MonNet.open({ code: d.code, role: d.role, id: d.id }); n.send({ t: 'bye' }, true); setTimeout(() => n.close(), 1500); }
    store.del(DUEL_KEY); store.del(SOLO_KEY);
    renderResume();
  });
  // lobby
  $('#btn-copy').addEventListener('click', () => {
    const v = $('#lobby-link').value;
    (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('Lien copié !'), () => { $('#lobby-link').select(); });
  });
  $('#btn-go').addEventListener('click', hostStart);
  $('#btn-lobby-leave').addEventListener('click', () => leaveDuel(true));
  $('#btn-lobby-retry').addEventListener('click',()=>{const d=S.duel;if(!d||d.round)return;d.net?.close();connectDuel(d);renderLobby();});
  $('#duel-rounds').addEventListener('change', () => { if (S.duel) { S.duel.cfg.rounds = +$('#duel-rounds').value; sendState(true); if(!S.duel.round)saveDuel(); } });
  $('#duel-time').addEventListener('change',()=>{if(S.duel){S.duel.cfg.unlimited=$('#duel-time').value==='unlimited';sendState(true);}});
  $('#duel-diff').addEventListener('change', () => { if (S.duel) { S.duel.cfg.diff = $('#duel-diff').value; sendState(true); if(!S.duel.round)saveDuel(); } });
  // jeu
  $('#btn-shoot').addEventListener('click', shoot);
  $('#btn-zoom-in').addEventListener('click', () => zoomBy(0.5));
  $('#btn-zoom-out').addEventListener('click', () => zoomBy(-0.5));
  $('#btn-hint').addEventListener('click', askHint);
  $('#btn-story').addEventListener('click', () => showIntro(false));
  $('#btn-intro').addEventListener('click', onIntroClose);
  $('#btn-start-view').addEventListener('click', () => {
    if (!S.pano || !S.spawn || S.over) return;
    S.pano.setPano(S.spawn.pano);
    S.pano.setPov({ heading: S.spawn.h, pitch: 0 });
    S.pano.setZoom(1);
  });
  $('.hud-compass').addEventListener('click', () => {
    if (!S.pano || S.over) return;
    S.pano.setPov({ heading: 0, pitch: S.pano.getPov().pitch });
  });
  $('#btn-quit').addEventListener('click', quitGame);
  $('#btn-wait-quit').addEventListener('click', quitGame);
  $('#btn-intro-quit').addEventListener('click', quitGame);
  $('#hints h3').addEventListener('click', () => $('#hints').classList.toggle('collapsed'));
  $('#hint-photo-btn').addEventListener('click', () => {
    const img = $('#hint-photo');
    if (!img.getAttribute('src') || $('#mon-photo-preview').open) return;
    $('#mon-photo-title').textContent = img.alt; $('#mon-photo-large').alt = img.alt; $('#mon-photo-large').src = img.src;
    $('#mon-photo-preview').showModal();
  });
  if (matchMedia('(max-width: 720px)').matches) $('#hints').classList.add('collapsed');
  bindMinimap();
  $('#btn-next').addEventListener('click', onNext);
  $('#btn-home').addEventListener('click', () => { if (S.duel) leaveDuel(true); else { store.del(SOLO_KEY); goHome(); } });
  // Échap : fermer d'abord les dialogues natifs, sinon quitter la manche.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || document.body.dataset.screen !== 'scr-game' || S.over) return;
    if (document.querySelector('dialog[open]')) return;
    e.preventDefault(); e.stopPropagation();
    if (S.duel || confirm(tr('Quitter la partie en cours ?'))) quitGame();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (document.body.dataset.screen !== 'scr-game' || e.target.closest('input,select,textarea,dialog') || document.querySelector('dialog[open]')) return;
    if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); shoot(); }
    else if (e.key === '+' || e.key === '=') zoomBy(0.5);
    else if (e.key === '-') zoomBy(-0.5);
  });
  addEventListener('pagehide', saveAll);
  addEventListener('beforeunload', saveAll);
  setInterval(saveAll, 2000);
}
function goHome() {
  S.huntSearch?.ctl?.abort();
  $('#hunt-active-popup').hidden=true;clearTimeout(S.huntActiveT);$('#hunt-mission').hidden=true;
  S.huntRoundToken=null;S.huntSearch=null;
  $('#hint-photo-wrap').hidden=true; S.targetPreview=null;
  if($('#case-street-dialog').open)$('#case-street-dialog').close();
  if($('#case-dialog').open)$('#case-dialog').close();
  S.mode = null; $('#scr-game').dataset.casePhase='classic';
  clearInterval(S.tick);
  readIdentity();
  renderDex();
  renderResume();
  show('scr-home');
  setTimeout(warmMonPhotos,1000);
}

// ---------------------------------------------------------------------
//  Google Maps / Street View
// ---------------------------------------------------------------------
function loadMaps(key) {
  if (window.google && google.maps && google.maps.StreetViewPanorama) return Promise.resolve();
  return new Promise((resolve, reject) => {
    window.__monMapsReady = () => resolve();
    window.gm_authFailure = () => homeError('Google a refusé la clé API. Vérifie qu\'elle est correcte et que « Maps JavaScript API » est activée.');
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&language=${LNG}&callback=__monMapsReady`;
    s.async = true;
    s.onerror = () => reject(new Error(tr('Impossible de charger Google Maps (connexion internet ?).')));
    document.head.appendChild(s);
  });
}
function initPano() {
  if (S.pano) return;
  S.sv = new google.maps.StreetViewService();
  S.pano = new google.maps.StreetViewPanorama($('#pano'), {
    addressControl: false, showRoadLabels: false, fullscreenControl: false,
    motionTracking: false, motionTrackingControl: false, zoomControl: false,
    panControl: false, enableCloseButton: false, linksControl: true, clickToGo: true, visible: true,
  });
  S.pano.addListener('zoom_changed', () => {
    queueLiveView();
    const z = S.pano.getZoom();
    if (z < ZOOM_MIN || z > ZOOM_MAX) S.pano.setZoom(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z)));
  });
  S.pano.addListener('pov_changed', () => {
    queueLiveView();
    if (S.povFrame) return;
    S.povFrame = requestAnimationFrame(() => { S.povFrame = 0; updateCompass(); updateCaseEncounter(); updateHunt(); });
  });
  S.pano.addListener('position_changed', () => { updateMarker(); renderHints(); recordPath(); queueLiveView(); updateCaseEncounter(); updateHunt(); });
  initMinimap();
}

// ---------- Mini-carte : la même que dans SuperSpot ----------
// Coin en bas à droite, flèche rouge orientée comme la vue, + / − pour zoomer,
// survol (souris) pour l'agrandir, bouton pour l'épingler en grand.
function bindMinimap() {
  const box = $('#minimap'), button = $('#btn-minimap-size');
  let pinned = false, hoverTimer, fitTimer; S.zoneFitActive=false;
  function size(big) {
    clearTimeout(hoverTimer); if(!big){S.zoneFitActive=false;clearTimeout(fitTimer);}
    box.classList.toggle('big', big);
    button.setAttribute('aria-pressed', String(pinned));
    button.title = tr(pinned ? 'Réduire la mini-carte' : big ? 'Épingler la carte' : 'Agrandir la mini-carte');
    button.setAttribute('aria-label', button.title);
    button.querySelector('span').textContent = pinned ? '⤡' : big ? '⚑' : '⤢';
  }
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !pinned) hoverTimer = setTimeout(() => size(true), 120); });
  box.addEventListener('pointerleave', () => { if (!pinned) size(false); });
  button.addEventListener('click', () => { pinned = !pinned; size(pinned); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.repeat && document.body.dataset.screen === 'scr-game' && !document.querySelector('dialog[open]') && box.classList.contains('big') && $('#intro').hidden) { e.preventDefault(); e.stopImmediatePropagation(); pinned = false; size(false); }
  }, true);
  box.addEventListener('transitionend', (e) => {
    if (e.target === box && e.propertyName === 'width' && !S.zoneFitActive && S.map && S.pano && S.pano.getPosition()) S.map.setCenter(S.pano.getPosition());
  });
  for (const [id, d] of [['#btn-minimap-in', 1], ['#btn-minimap-out', -1]]) {
    $(id).addEventListener('click', (e) => { e.stopPropagation(); if (S.map) S.map.setZoom(Math.max(1, Math.min(21, Math.round(S.map.getZoom()) + d))); });
  }
  S.fitZone = circle => { if(!circle||!S.map)return; pinned=true;size(true);S.zoneFitActive=true;clearTimeout(fitTimer);fitTimer=setTimeout(()=>{if(!S.zoneFitActive||S.over||document.body.dataset.screen!=='scr-game')return;const b=circle.getBounds();if(b){const p=panoPos();if(p)b.extend(p);google.maps.event.trigger(S.map,'resize');S.map.fitBounds(b,25);}},350); };
  S.resetMinimap = () => { pinned = false; size(false); };
}
// Les indices citent des rues. Seuls leurs noms et ceux des villes sont visibles.
const MAP_STYLES = [
  { elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  { featureType: 'road', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
];
function initMinimap() {
  S.map = new google.maps.Map($('#minimap-map'), {
    zoom: 16, minZoom: 1, maxZoom: 21, disableDefaultUI: true, clickableIcons: false, keyboardShortcuts: false,
    gestureHandling: 'greedy', backgroundColor: '#f2f3f5',
    styles: MAP_STYLES,
  });
  S.marker = new google.maps.Marker({
    map: S.map, clickable: false,
    icon: { path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW, scale: 5, fillColor: '#e10600', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2, rotation: 0 },
  });
  // la flèche est redessinée au plus ~10 fois par seconde (pov_changed arrive à chaque image)
  let lastRot = 0, rotTimer = null;
  const rotate = () => {
    rotTimer = null;
    lastRot = performance.now();
    const icon = S.marker.getIcon();
    S.marker.setIcon({ ...icon, rotation: Math.round(S.pano.getPov().heading) });
  };
  S.pano.addListener('pov_changed', () => {
    if (rotTimer) return;
    rotTimer = setTimeout(rotate, Math.max(0, 100 - (performance.now() - lastRot)));
  });
}
function livePanoPos() {
  const p=S.pano?.getPosition();
  if(!p)return null;
  const lat=p.lat(),lng=p.lng();return Number.isFinite(lat)&&Number.isFinite(lng)?{lat,lng}:null;
}
function panoPos() {
  return livePanoPos() || (S.spawn ? { lat: S.spawn.lat, lng: S.spawn.lng } : null);
}
function updateMarker() {
  const p = panoPos();
  if (!p || !S.marker) return;
  S.marker.setPosition(p);
  if(!S.zoneFitActive)S.map.panTo(p);
}
// Trajet de la manche (pour la carte de fin) : un point à chaque déplacement, une fois le chrono lancé
function recordPath() {
  if (!S.startAt || S.over || !S.path) return;
  const p = panoPos();
  if (!p) return;
  const pt = [Math.round(p.lat * 1e5) / 1e5, Math.round(p.lng * 1e5) / 1e5];
  const last = S.path[S.path.length - 1];
  if (last && last[0] === pt[0] && last[1] === pt[1]) return;
  // position aberrante (vue pas encore chargée) : on ne la trace pas
  if (MON.distance(p, S.m) > 30000) return;
  S.path.push(pt);
  if (S.path.length > 3000) S.path = MON.simplifyPath(S.path, 2000);
  if (S.duel) S.duel.path[S.duel.round] = S.path;
}
function zoomBy(d) { if (S.pano) S.pano.setZoom(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, S.pano.getZoom() + d))); }

// Point de départ : une vue Google Street View avec au moins une rue, assez loin du monument
async function findSpawn(m, diff) {
  const src = google.maps.StreetViewSource;
  for (let i = 0; i < 12; i++) {
    const p = MON.spawnCandidate(m, diff);
    try {
      const { data } = await S.sv.getPanorama({ location: p, radius: i < 8 ? 400 : 1500, sources: [src.GOOGLE || src.OUTDOOR], preference: google.maps.StreetViewPreference.NEAREST });
      const loc = data && data.location;
      if (!loc || !loc.pano || !(data.links && data.links.length)) continue;
      const ll = { lat: loc.latLng.lat(), lng: loc.latLng.lng() };
      if (!MON.spawnOk(ll, m)) continue;
      return { pano: loc.pano, lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6), h: Math.round(Math.random() * 360) };
    } catch (e) {
      if (!String((e && (e.code || e.status)) || e).includes('ZERO_RESULTS')) throw e;
    }
  }
  throw new Error(tr('Pas de point de départ Street View trouvé autour de ce monument. Réessaie.'));
}

// Photo du monument pour la fiche du début : d'abord la photo principale de son article Wikipédia
// (bien cadrée), sinon une vue Street View proche (voir findMonumentView)
async function decodePhoto(src) {
  const picture = new Image();
  picture.referrerPolicy = 'no-referrer';
  picture.src = src;
  let timer;
  try {
    await Promise.race([picture.decode(), new Promise((_, reject) => {
      timer = setTimeout(reject, 6500);
    })]);
  } finally { clearTimeout(timer); }
}
const wikiPhotos = new Map();
function wikiPhoto(m) {
  if (!m.wiki) return Promise.resolve(null);
  if (wikiPhotos.has(m.id)) return wikiPhotos.get(m.id);
  const [lang, title] = m.wiki.startsWith('fr:') ? ['fr', m.wiki.slice(3)] : ['en', m.wiki];
  // Pour ces deux fiches l'API ne renvoie pas de miniature par défaut. Conserver
  // le filtre habituel ailleurs (sinon Galata et Dubai Frame renvoient un logo).
  const localPhotos = {
    'fremont-troll': 'https://upload.wikimedia.org/wikipedia/en/d/d3/FremontTroll.jpg',
    'cloud-gate': 'https://upload.wikimedia.org/wikipedia/en/c/c1/Cloud_Gate_%28The_Bean%29_from_east%27.jpg',
  };
  const titleForImage = m.id === 'merlion' ? 'Merlion Park' : title;
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=900&redirects=1&format=json&origin=*&titles=${encodeURIComponent(titleForImage)}`;
  const job = (async () => {
    let src = localPhotos[m.id];
    if (!src) {
      const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
      const json = await response.json();
      src = Object.values(json.query?.pages || {})[0]?.thumbnail?.source;
    }
    if (!src) return null;
    // Une URL peut désigner une image absente ou illisible. Toutes les vues
    // peuvent alors utiliser leur photo de secours, même après un incident réseau.
    await decodePhoto(src);
    return src;
  })().catch(() => null);
  wikiPhotos.set(m.id, job);
  job.then(src => { if (!src) wikiPhotos.delete(m.id); });
  return job;
}
// Photo de secours : une vue Street View proche, tournée vers lui
async function findMonumentView(m) {
  const src = google.maps.StreetViewSource;
  for (const radius of [Math.min(80, m.r), Math.min(250, m.r), m.r * 0.8]) {
    try {
      const { data } = await S.sv.getPanorama({ location: { lat: m.lat, lng: m.lng }, radius, sources: [src.GOOGLE || src.OUTDOOR], preference: google.maps.StreetViewPreference.NEAREST });
      const loc = data && data.location;
      if (!loc || !loc.pano) continue;
      const pos = { lat: loc.latLng.lat(), lng: loc.latLng.lng() };
      const dist = Math.max(MON.distance(pos, m), 15);
      const deg = (x) => (x * 180) / Math.PI;
      const fov = Math.max(35, Math.min(100, 2 * deg(Math.atan((Math.max(m.w, m.h) * 0.65) / dist))));
      const pitch = Math.max(0, Math.min(20, deg(Math.atan((m.h * 0.3) / dist))));
      return { pano: loc.pano, h: Math.round(MON.bearing(pos, m)), p: Math.round(pitch), fov: Math.round(fov) };
    } catch (e) {
      if (!String((e && (e.code || e.status)) || e).includes('ZERO_RESULTS')) return null;
    }
  }
  return null;
}

// ---------------------------------------------------------------------
//  Manche (commune au solo et au duel)
// ---------------------------------------------------------------------
async function openRound({ m, spawn, pic = null, path = null, startAt, asked = 0, req = 0, found = null, view = null, tag = '', caseData=null, huntFound=null, huntSkipAt=null, localHuntClues=null }) {
  S.huntSearch?.ctl?.abort();
  $('#intro-photo').hidden=true;$('#intro-photo').onerror=null;$('#intro-photo').removeAttribute('src');$('#intro-credit').hidden=true;$('#hint-photo-wrap').hidden=true;
  S.huntSkipAt=Number.isFinite(huntSkipAt)?huntSkipAt:null; S.huntPopupKey=''; $('#hunt-mission').classList.remove('expanded');$('#hunt-panel-toggle').setAttribute('aria-expanded','false'); $('#hunt-active-popup').hidden=true; clearTimeout(S.huntActiveT);
  S.huntFound=Array.isArray(huntFound)?huntFound.filter(i=>Number.isInteger(i)&&i>=100&&i<200):[]; S.huntRoundToken={};S.monumentCheck=null;S.huntSkippedKinds=new Map();S.huntLastSkippedKind=null;S.huntSearch=null;S.missionBusy=false;S.localHuntClues=newHuntSlots(localHuntClues,spawn.clues,m.cc.toUpperCase()); if(S.huntCircle){S.huntCircle.setMap(null);S.huntCircle=null;} S.huntCircleKey='';
  S.caseData=Object.assign(newCase(),caseData||{}); $('#case-photo').removeAttribute('src'); delete $('#case-photo').dataset.case; $('#case-message').textContent=''; $('#case-choices').dataset.key='';$('#case-stamp').className='case-stamp'; $('#case-proof-title').textContent='Sélectionne une preuve'; $('#case-proof-text').textContent=''; $('#case-decoded').textContent=''; $('#case-decode').hidden=true;
  $('#lot-feedback').hidden = true;
  $('#hint-photo-wrap').hidden=true; const previewImage=$('#hint-photo'); previewImage.onload=null; previewImage.onerror=null; previewImage.removeAttribute('src'); S.targetPreview={monument:m};
  S.m = m; S.spawn = spawn; S.pic = pic; S.path = path || [[spawn.lat, spawn.lng]]; S.startAt = startAt; S.asked = asked; S.req = req; S.found = found; S.over = false;
  if (S.duel && playerDone(S.duel)) {
    // Reprise du joueur déjà arrivé, sans relancer les missions ni le chrono.
    loading(false);
    await loadMaps(S.key);
    return;
  }
  show('scr-game');
  loading(true, tr('Arrivée sur place…'));
  await loadMaps(S.key);
  initPano();
  if(caseActive()&&!spawn.witness&&!caseState().photo)await prepareCaseWitness(spawn,m);
  S.pano.setPano(view && view.p ? view.p : spawn.pano);
  S.pano.setPov({ heading: view ? view.h : spawn.h, pitch: view ? view.t || 0 : 0 });
  S.pano.setZoom(view && view.z ? view.z : 1);
  S.pano.setVisible(true);
  S.map.setZoom(16);
  S.map.setCenter({ lat: spawn.lat, lng: spawn.lng });
  updateMarker();
  if (S.zone) { S.zone.setMap(null); S.zone = null; }
  if (S.resetMinimap) S.resetMinimap();
  $('#hud-round').textContent = '';
  $('#hud-opp').hidden = !S.duel;
  const secret=caseActive()&&caseState().stage<3;
  $('#hud-name').textContent = secret?'Dossier '+curCase().no:mText(m,'name');
  $('#hud-city').textContent = secret?'Identité inconnue':mText(m,'city');
  $('#hud-flag').src = flagUrl(m.cc); $('#hud-flag').hidden=secret;
  $('#hints').hidden=secret;
  $('#btn-story').textContent=caseActive()?'Dossier':'Histoire';
  caseScene();
  $('#intro-tag').textContent = tag;
  loading(false);
  if (!startAt) showIntro(true); // le chrono ne part qu'à la fermeture de l'intro
  else if(caseActive()&&caseState().stage<2)openCaseBoard();
  else if(caseActive()&&caseState().stage===2&&!caseState().called&&!caseState().photo)witnessCall().then(()=>{updateAmbient();updateCaseEncounter();});
  clearInterval(S.tick);
  S.tick = setInterval(tickRound, 500);
  tickRound();
  renderHints();
  updateCompass();
}
function showIntro(first) {
  if(caseActive()){
    if(S.startAt){openCaseBoard();return;}
    $('#intro-name').textContent='Dossier '+curCase().no;
    $('#intro-city').textContent='Bureau des enquêtes';
    $('#intro-story').textContent=curCase().intro;
    document.querySelector('.intro-hint b').textContent=tr('Indice :');$('#intro-hint').textContent='Déduis le pays, puis la ville, interroge le témoin et identifie le monument. Chaque fausse piste coûte 45 s, chaque coup de loupe 30 s.';
    $('#intro-photo').hidden=true;$('#intro-credit').hidden=true;
    $('#intro-tag').textContent='ENQUÊTE · '+(S.duel?'DUEL':'SOLO');
    if(!caseState().coldDone){coldOpen().then(()=>showIntro(first));return;}
    $('#intro').classList.add('cinema');$('#intro').hidden=false;renderIntroWait();typeText($('#intro-story'),curCase().intro,true);return;
  }
  $('#intro').classList.remove('cinema');
  const m = S.m;
  $('#intro-name').textContent = mText(m, 'name');
  $('#intro-city').textContent = mText(m, 'city');
  $('#intro-story').textContent = mText(m, 'story');
  document.querySelector('.intro-hint b').textContent = huntActive() ? 'Chasse :' : tr('Indice :');
  $('#intro-hint').textContent = huntActive() ? 'Aucun indice pour l’instant, juste la ville. Réussis des missions photo (une pharmacie dans le grand cercle doré de ta carte, une voiture rouge…) : Gemini vérifie ta photo. La première mission réussie te donne la photo du monument, les suivantes les indices, du plus vague au plus précis.' : classicSoloHints()?'La photo du monument est le premier indice. Les six indices se débloquent progressivement ou peuvent être achetés.':mText(m, 'hints')[0];
  const img = $('#intro-photo'), credit = $('#intro-credit');
  img.hidden = true;
  credit.hidden = true;
  img.alt = mText(m, 'name');
  const shownFor = m.id, introRound=S.huntRoundToken;
  if (!huntPhotoOn()) { $('#intro').hidden = false; renderIntroWait(); return; }
  wikiPhoto(m).then((src) => {
    if (!S.m || S.m.id !== shownFor || S.huntRoundToken!==introRound || caseActive() || !huntPhotoOn()) return;
    const fallback=S.pic?staticUrl(S.pic):'';
    img.onerror=()=>{
      if(S.huntRoundToken!==introRound)return;
      credit.hidden=true;
      if(fallback&&img.getAttribute('src')!==fallback)img.src=fallback;
      else img.hidden=true;
    };
    if (src || fallback) { img.src = src || fallback; img.hidden = false; credit.hidden = !src; }
  });
  $('#intro').hidden = false;
  renderIntroWait();
}
// Bouton de l'intro : « C'est parti ! » lance le chrono (solo) ou dit « prêt » (duel)
function renderIntroWait() {
  const btn = $('#btn-intro'), wait = $('#intro-wait');
  const d = S.duel, r = d && d.round;
  wait.textContent = '';
  btn.disabled = false;
  if (S.startAt) { btn.textContent = tr('Reprendre'); return; }
  btn.textContent = tr('C\'est parti !');
  if (!d) return;
  const opp = d.opp.name || tr('Ton adversaire');
  if (d.ready[r]) {
    btn.disabled = true;
    btn.textContent = tr('Prêt !');
    wait.textContent = `${tr('En attente de')} ${opp}…`;
  } else if (d.opp.ready[r]) wait.textContent = `${opp} ${tr('est prêt.')}`;
}
function onIntroClose() {
  if (S.startAt) { $('#intro').hidden = true; return; }
  if (!S.duel) { S.startAt = Date.now(); $('#intro').hidden = true; tickRound(); renderHints(); saveAll(); if(caseActive())openCaseBoard(); return; }
  const d = S.duel, r = d.round;
  d.ready[r] = 1;
  sendState(true);
  maybeStartDuel();
  renderIntroWait();
  saveDuel();
}
const elapsed = () => (S.startAt ? Math.max(0, Date.now() - S.startAt) : 0);
// Enquête : les indices comptent à partir de l'identification du monument, 40 % plus espacés
const CASE_HINT_SCALE = 1.4;
function hintEl() {
  const el = elapsed();
  if (!caseActive()) return el;
  return Math.max(0, el - (caseState().idAt ?? el)) / CASE_HINT_SCALE;
}
const hintScale = () => (caseActive() ? CASE_HINT_SCALE : 1);
function tickRound() {
  if (document.body.dataset.screen !== 'scr-game' || S.over) return;
  if (S.duel) renderOpp();
  updateCaseEncounter();updateAmbient();
  if(caseActive()&&$('#case-dialog').open){caseLockTick();}
  const el = elapsed();
  $('#hud-clock').textContent = MON.fmtClock(S.monumentCheck?.ms??el)+(unlimitedTime()?' ∞':'');
  const remaining=unlimitedTime()?Infinity:MON.ROUND_MS-el;
  $('#hud-clock').classList.toggle('ss98-warn',remaining<=60000&&remaining>15000);
  $('#hud-clock').classList.toggle('ss98-critical',remaining<=15000);
  renderHuntControls();
  $('#clock-arc').setAttribute('stroke-dashoffset', unlimitedTime()?0:Math.min(100, 100 * el / MON.ROUND_MS));
  if (!S.startAt) { $('#btn-hint').hidden = true; $('#hint-next').textContent = ''; return; }
  if(caseActive()&&caseState().stage<3){if(!unlimitedTime()&&el>=MON.ROUND_MS)roundTimeout();return;}
  const hel = hintEl();
  const n = hintCount();
  if (n !== S.shownHints) { if (S.shownHints && n > S.shownHints && !huntActive()) toast('Nouvel indice !'); renderHints(); }
  if (huntActive()) {
    updateHunt();
    const left = MON.HINTS.length - n, total = huntMissions().length;
    $('#hint-next').textContent = left <= 0 ? tr('Tous les indices sont débloqués.') : `📸 ${missionsDone().length}/${total} missions réussies · une mission réussie = un indice${huntMissionWait()>0?' · attente '+MON.fmtClock(huntMissionWait()+999):''}`;
    $('#btn-hint').hidden = left <= 0;
    if (!unlimitedTime()&&el >= MON.ROUND_MS) roundTimeout();
    return;
  }
  const next = classicSoloHints()?soloHintNext(hel,S.asked):MON.nextHintIn(hel, S.asked);
  $('#hint-next').textContent = classicSoloHints() ? '' : next == null ? tr('Tous les indices sont débloqués.') : `${tr('Prochain indice dans')} ${MON.fmtClock(next * hintScale() + 999)}`;
  $('#btn-hint').hidden = next == null;
  if (!unlimitedTime()&&el >= MON.ROUND_MS) roundTimeout();
}
// Une seule recherche d'image par manche, aucune révélation avant déblocage.
function renderTargetPreview() {
  const wrap=$('#hint-photo-wrap'), img=$('#hint-photo');
  const allowed=!!S.m&&!S.over&&document.body.dataset.screen==='scr-game'&&(!caseActive()||caseState().stage>=3)&&huntPhotoOn();
  if(!allowed){wrap.hidden=true;return;}
  const state=S.targetPreview;
  if(!state||state.monument!==S.m)return;
  if(state.ready){wrap.hidden=false;return;}
  if(state.loading||state.failed)return;
  state.loading=true;
  const m=S.m, fallback=S.pic?staticUrl(S.pic):'';
  const current=()=>S.targetPreview===state&&S.m===m&&!S.over&&document.body.dataset.screen==='scr-game'&&(!caseActive()||caseState().stage>=3)&&huntPhotoOn();
  img.alt=mText(m,'name');
  img.onload=()=>{if(current()){state.ready=true;state.loading=false;wrap.hidden=false;}};
  img.onerror=()=>{if(!current())return;if(fallback&&img.getAttribute('src')!==fallback){img.src=fallback;return;}state.failed=true;state.loading=false;wrap.hidden=true;};
  wikiPhoto(m).then(src=>{if(!current())return;if(src||fallback)img.src=src||fallback;else{state.failed=true;state.loading=false;}});
}
function renderHints() {
  if (!S.m) return;
  renderTargetPreview();
  if(caseActive()&&caseState().stage<3){$('#hint-list').replaceChildren();$('#compass-target').hidden=true;return;}
  const n = hintCount();
  const previousHints=S.shownHints;
  $('#hint-list').start=(huntActive()||classicSoloHints())?2:1;
  renderMission(); S.shownHints = n;
  const pos = livePanoPos();
  const shown = shownHintList();
  const items = shown.map((h) => {
    if (h.type === 'text') return `<li>${esc(mText(S.m, 'hints')[h.i])}</li>`;
    if (h.type === 'distance') return `<li class="live">${esc(tr('Distance à vol d\'oiseau :'))} <b>${pos ? esc(fmtDist(MON.distance(pos, S.m))) : 'Position en cours…'}</b></li>`;
    if (h.type === 'compass') return `<li class="live">${esc(tr('La flèche rouge de la boussole montre la direction du monument.'))}</li>`;
    return `<li class="live">${esc(tr('Le monument est dans le cercle rouge de la carte.'))}</li>`;
  });
  $('#hint-list').innerHTML = items.join('') +((huntActive()||classicSoloHints())?Array.from({length:classicSoloHints()?5-shown.length:MON.HINTS.length-n}).map(()=>`<li class="locked-hint" aria-label="Indice verrouillé"><span aria-hidden="true">Indice mystérieux à découvrir</span> 🔒</li>`).join(''):'');
  if(Number.isFinite(previousHints)&&n>previousHints){const revealed=[...$('#hint-list').querySelectorAll('li:not(.locked-hint)')];revealed.slice(-Math.min(n-previousHints,revealed.length||1)).forEach(li=>li.classList.add('ss98-unlock'));}
  $('#hunt-photo-index').hidden=!(huntActive()||classicSoloHints());$('#hunt-photo-lock').hidden=huntPhotoOn();$('#hunt-photo-unlocked').hidden=!huntPhotoOn();
  renderHuntControls();
  const compass = shown.some((h) => h.type === 'compass');
  $('#compass-target').hidden = !compass;
  const zoneOn = shown.some((h) => h.type === 'zone');
  if (zoneOn && !S.zone && S.map) {
    const z = MON.zoneCircle(S.m, seeded(S.m.id + S.spawn.pano));
    S.zone = new google.maps.Circle({ map: S.map, center: z.center, radius: z.radius, strokeColor: '#ff3b3b', strokeWeight: 2, fillColor: '#ff3b3b', fillOpacity: 0.12, clickable: false });
    S.map.setZoom(15); S.fitZone?.(S.zone);
  }
  $('#btn-hint').textContent = (huntActive()||classicSoloHints()) ? 'Acheter un indice (−250 pts)' : tr(S.duel ? 'Indice maintenant (pour vous deux)' : 'Indice maintenant (−250 pts)');
  updateCompass();
}
// Même cercle chez les deux joueurs : hasard tiré du monument et de l'heure de départ
function seeded(str) {
  let h = 2166136261;
  for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
// Même échelle que SuperSpot. Les graduations se répètent de part et d’autre du nord.
const COMPASS_PX = 2.2;
function buildCompass(tape) {
  const names = LNG === 'fr' ? ['N','NE','E','SE','S','SO','O','NO'] : ['N','NE','E','SE','S','SW','W','NW'];
  for (let d = -90; d <= 450; d += 15) {
    const angle = (d + 360) % 360;
    const mark = document.createElement('span');
    mark.className = angle % 45 ? 'c-tick' : 'c-label';
    mark.textContent = names[angle / 45] || '';
    mark.style.left = (d * COMPASS_PX) + 'px';
    tape.appendChild(mark);
  }
}
function updateCompass() {
  if (!S.pano || !S.m) return;
  const heading = ((S.pano.getPov().heading || 0) % 360 + 360) % 360;
  const tape = $('#compass-tape');
  if (!tape.childElementCount) buildCompass(tape);
  tape.style.transform = `translateX(${-heading * COMPASS_PX}px)`;

  // Après déblocage, la flèche reste visible même quand la cible sort du bandeau.
  const target = $('#compass-target');
  if (target.hidden) return;
  const pos = livePanoPos();
  if (!pos){target.style.opacity='0';return;}
  const distance=MON.distance(pos,S.m);
  if(distance<3){target.style.opacity='0';return;}
  target.style.opacity='';
  const delta = (MON.bearing(pos, S.m) - heading + 540) % 360 - 180;
  const shift = delta * COMPASS_PX;
  const edge = tape.parentElement.clientWidth / 2 - 12;
  target.style.left = `calc(50% + ${Math.max(-edge, Math.min(edge, shift))}px)`;
  target.style.rotate = Math.abs(shift) > edge ? (shift > 0 ? '-90deg' : '90deg') : '0deg';
}
function askHint() {
  if (!S.startAt || S.over || S.monumentCheck || ((!S.duel || huntActive()) && livePoints() <= MON.HINT_COST)) return;
  const el = hintEl();
  if (huntActive()) { if (!canBuyHunt()) return; S.asked = (S.asked || 0) + 1; }
  else if(classicSoloHints()){
    const n=soloHintUnlocked(el,S.asked);if(n>=6)return;S.asked=n+1;
  } else {
    if (MON.nextHintIn(el, S.asked) == null) return;
    S.asked = MON.hintsUnlocked(el, S.asked); // le prochain indice tout de suite
  }
  S.req = (S.req || 0) + 1;                   // en solo : 250 points de moins par indice demandé
  if (S.duel) { S.duel.asked[S.duel.round] = S.asked; if(!huntActive())S.duel.net.send({ t: 'hint', r: S.duel.round, n: S.asked }, true); else sendState(true); }
  renderHints();
  saveAll();
}

// ---------------------------------------------------------------------
//  Photo
// ---------------------------------------------------------------------
function staticUrl(shot) {
  const p = new URLSearchParams({ size: '640x400', pano: shot.pano, heading: (+shot.h).toFixed(1), pitch: (+shot.p).toFixed(1), fov: (+shot.fov).toFixed(1), return_error_code: 'true', key: S.key });
  return `https://maps.googleapis.com/maps/api/streetview?${p}`;
}
async function shoot() {
  if(caseActive()&&caseState().stage<3){toast('Identifie d’abord le monument dans ton dossier.');return;}
  if (!S.pano || S.over || !S.startAt || document.body.dataset.screen !== 'scr-game') return;
  if (S.monumentCheck||S.missionBusy||Date.now() - S.lastShot < 1500) return;
  const captureMs=elapsed();
  if (!unlimitedTime() && captureMs >= MON.ROUND_MS) { roundTimeout(); return; }
  S.lastShot = Date.now();
  const f = $('#flash');
  f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  const pos = livePanoPos(), pov = S.pano.getPov();
  if(!pos){toast('Position Street View en cours de chargement. Réessaie.');return;}
  const fov = MON.zoomToFov(S.pano.getZoom());
  const res = MON.checkPhoto({ ...pos, heading: pov.heading, pitch: pov.pitch, fov }, S.m);
  if (!res.ok) {
    if (huntActive() && currentMission()) { tryMission({ pano: S.pano.getPano(), h: Math.round(pov.heading * 10) / 10, p: Math.round(pov.pitch * 10) / 10, fov: Math.round(fov * 10) / 10 }); return; }
    toast(res.reason === 'far' ? 'Raté : trop loin pour une belle photo, rapproche-toi.'
      : res.reason === 'aim' ? 'Raté : le monument n\'est pas dans le cadre.'
        : 'Raté : vise le monument, pas le ciel ni le sol.', 2600);
    return;
  }
  const shot = { pano: S.pano.getPano(), h: Math.round(pov.heading * 10) / 10, p: Math.round(pov.pitch * 10) / 10, fov: Math.round(fov * 10) / 10 };
  const monument=S.m, round=S.huntRoundToken, check={ms:captureMs,bought:purchases(),penaltyMs:caseActive()?casePenalty():0};
  S.monumentCheck=check;
  const current=()=>S.monumentCheck===check&&S.huntRoundToken===round&&S.m===monument&&!S.over&&document.body.dataset.screen==='scr-game';
  toast('📸 Vérification du monument…',20000);
  try{
    const image=await shotBase64(shot);
    if(!current())return;
    const result=await askGemini(image,{monument:true,what:mText(monument,'name')+' ('+mText(monument,'city')+'), '+mText(monument,'story')});
    if(!current())return;
    $('#toast').classList.remove('on');
    if(result.ok){
      const found={...check,shot};
      if(S.duel)duelFound(found);else soloFound(found);
    }else if(huntActive()&&currentMission()&&(unlimitedTime()||elapsed()<MON.ROUND_MS)){
      await tryMission(shot,image);
    }else toast('Monument non reconnu sur la photo. Cadre-le clairement et réessaie.',3500);
  }catch(e){
    if(current())toast('Vérification visuelle indisponible : réessaie. Aucun monument validé.',4200);
  }finally{if(S.monumentCheck===check)S.monumentCheck=null;}
}
function roundTimeout() {
  // Une photo prise à temps reste recevable pendant sa vérification.
  if (S.over || S.monumentCheck) return;
  if (S.duel) { S.duel.timeout[S.duel.round] = true; endDuelRound(); } else soloEnd(null);
}
function stopRound() {
  clearTimeout(S.duelAlertTimer);
  $('#duel-alert').hidden=true;
  if($('#mon-photo-preview').open)$('#mon-photo-preview').close();
  $('#toast').classList.remove('on');
  S.huntSearch?.ctl?.abort(); S.huntRoundToken=null;S.huntSearch=null; $('#hunt-active-popup').hidden=true;clearTimeout(S.huntActiveT); $('#hint-photo-wrap').hidden=true; S.targetPreview=null; $('#hunt-mission').hidden=true;$('#hunt-pop').hidden=true; ambient(null); if(S.witnessZone){S.witnessZone.setMap(null);S.witnessZone=null;} if($('#case-street-dialog').open)$('#case-street-dialog').close(); if($('#case-dialog').open)$('#case-dialog').close(); S.over = true; clearInterval(S.tick); $('#intro').hidden = true; }
function quitGame() {
  if (S.duel) {
    // Adversaire parti ou injoignable : on sort tout de suite, sans question.
    const d = S.duel, gone = d.opp.left || !d.opp.name || Date.now() - (d.opp.seen || 0) > 20000;
    if (gone || d.forfeit || confirm(tr('Quitter le duel ? Ton adversaire gagnera les manches restantes.'))) leaveDuel(true);
    return;
  }
  stopRound();
  store.del(SOLO_KEY);
  goHome();
}
function photoHtml(found, label) {
  if (!found) return '';
  return `<figure><button type="button" class="ss99-photo-button ss99-result-photo" aria-label="${esc(dexLabel('Agrandir la photo','Enlarge photo'))}"><img src="${esc(staticUrl(found.shot))}" alt="${esc(label)}" width="640" height="400"></button><figcaption>${esc(label)} · <b>${MON.fmtClock(found.ms)}</b></figcaption></figure>`;
}
function mapsLink(m) { return `https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`; }
function renderWhere(m) {
  $('#res-where').innerHTML = `<a class="m-btn" href="${mapsLink(m)}" target="_blank" rel="noopener">📍 ${esc(tr('Voir où c\'est sur Google Maps'))}</a>`;
}
// Carte de fin : départ, monument et trajet de chaque joueur
let resMap = null, resLayers = [];
function renderResultMap(m, spawn, lines) {
  const box = $('#res-map');
  if (!window.google || !google.maps || !spawn) { box.hidden = true; return; }
  box.hidden = false;
  if (!resMap) resMap = new google.maps.Map(box, { styles: MAP_STYLES, disableDefaultUI: true, zoomControl: true, clickableIcons: false, gestureHandling: 'greedy' });
  resLayers.forEach((l) => l.setMap(null));
  resLayers = [];
  const bounds = new google.maps.LatLngBounds();
  const start = { lat: spawn.lat, lng: spawn.lng }, goal = { lat: m.lat, lng: m.lng };
  bounds.extend(start); bounds.extend(goal);
  for (const { path, color } of lines) {
    if (!path || path.length < 1) continue;
    const pts = path.map(([lat, lng]) => ({ lat, lng }));
    pts.forEach((p) => bounds.extend(p));
    resLayers.push(new google.maps.Polyline({ map: resMap, path: [start, ...pts], strokeColor: color, strokeOpacity: 0.9, strokeWeight: 4, clickable: false }));
  }
  const dot = (pos, color, label, title) => new google.maps.Marker({
    map: resMap, position: pos, title, clickable: false,
    label: { text: label, color: '#111', fontWeight: '700' },
    icon: { path: google.maps.SymbolPath.CIRCLE, scale: 11, fillColor: color, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 },
  });
  resLayers.push(dot(start, '#3ecf6e', 'D', tr('Départ')));
  resLayers.push(dot(goal, '#ffc43d', '★', mText(m, 'name')));
  resMap.fitBounds(bounds, 40);
  $('#res-legend').innerHTML = [`<span><i style="background:#3ecf6e"></i>${esc(tr('Départ'))}</span>`, `<span><i style="background:#ffc43d"></i>${esc(mText(m, 'name'))}</span>`]
    .concat(lines.filter((l) => l.path && l.path.length).map((l) => `<span><i style="background:${l.color}"></i>${esc(l.name)} · ${fmtDist(MON.pathLength(l.path))}</span>`)).join('');
}
var ss98Latest = null, ss98NoticeTimer;
function ss98Discovery(m,xp){
  ss98Latest=m.id;
  const box=document.getElementById('ss98-discovery');
  if(!box)return;
  box.querySelector('small').textContent=dexLabel('Nouveau monument découvert','New landmark discovered');
  box.querySelector('strong').textContent=mText(m,'name');
  box.querySelector('p').textContent=mText(m,'city')+' · '+countryName(m.cc)+' · +'+xp+' XP';
  box.hidden=false;
  clearTimeout(ss98NoticeTimer);
  ss98NoticeTimer=setTimeout(()=>{box.hidden=true;},4500);
  sfx('found');
}
function saveBest(m, ms, shot) {
  if (S.mode === 'solo' && S.solo?.testId) return false;
  const best = store.get(BEST_KEY) || {};
  const first = !best[m.id] && !m.pending;
  const oldXp = first ? passData().xp : 0;
  const isBest = !best[m.id] || ms < best[m.id];
  if (shot && shot.pano) {
    const shots = store.get(DEX_SHOTS_KEY) || {};
    if (isBest || !shots[m.id]) { shots[m.id] = shot; store.set(DEX_SHOTS_KEY, shots); }
  }
  if (isBest) {
    best[m.id] = ms;
    store.set(BEST_KEY, best);
    window.dispatchEvent(new Event('monuments-record'));
    if(first)ss98Discovery(m,passData().xp-oldXp);
  }
  return isBest;
}

// ---------------------------------------------------------------------
//  Solo
// ---------------------------------------------------------------------
// Tirage par progression globale : jamais de doublon dans un même duel.
function chooseFreshMonuments(pool,n,mine,other=[],recent=[],rnd=Math.random){
 const own=new Set(mine),opp=new Set(other),last=new Set(recent);
 const groups=[[],[],[]];
 for(const m of pool)groups[Number(own.has(m.id))+Number(opp.has(m.id))].push(m);
 const result=[];
 for(const group of groups){
  for(const tier of [group.filter(m=>!last.has(m.id)),group.filter(m=>last.has(m.id))]){
   while(tier.length&&result.length<n)result.push(tier.splice(Math.floor(rnd()*tier.length),1)[0].id);
  }
 }
 return result;
}
function discoveredIds(investigation=false){
 const best=store.get(BEST_KEY)||{},solved=investigation?caseSolved():{};
 return officialPool().filter(m=>best[m.id]||solved[m.id]).map(m=>m.id);
}
function chooseRoundOrder(n,investigation=false,other=[],recent=[]){
 const pool=investigation?officialPool().filter(m=>CASES.byCase(m.id)):officialPool();
 return chooseFreshMonuments(pool,n,discoveredIds(investigation),other,recent);
}

async function startSolo(diff, investigation=false, hunt=false, unlimited=$('#solo-time').value==='unlimited') {
  store.del(DUEL_KEY);
  S.duel = null; S.mode = 'solo'; S.solo = { diff, investigation, hunt, unlimited }; S.caseData=newCase(); S.huntFound=[];
  try {
    loading(true, tr('Tirage du monument…'));
    await loadMaps(S.key);
    initPano();
    const recent = store.get(RECENT_KEY) || [];
    const id = chooseRoundOrder(1,investigation,[],recent)[0];
    if(!id)throw Error('Aucun monument disponible pour ce mode.');
    store.set(RECENT_KEY, [id, ...recent].slice(0, Math.floor(officialPool().length / 2)));
    const m = byId(id);
    const [spawn, pic] = await Promise.all([findSpawn(m, diff), findMonumentView(m)]);
    if(investigation)await prepareCaseWitness(spawn,m);
    if(hunt)spawn.clues=[];
    await openRound({ m, spawn, pic, startAt: 0, tag: tr('Solo') });
    saveAll();
  } catch (e) { homeError(e.message || String(e)); }
}
function soloFound(found) {
  stopRound();
  S.found = found;
  soloEnd(found);
}
function soloEnd(found) {
  stopRound();
  store.del(SOLO_KEY);
  const m = S.m;
  $('#res-tag').textContent = S.solo?.investigation?'ENQUÊTE · SOLO':S.solo?.hunt?'CHASSE AUX INDICES · SOLO':S.solo?.testId ? 'TEST LOT 01' : tr('Solo');
  $('#lot-feedback').hidden = !S.solo?.testId;
  $('#res-photos').innerHTML = found ? photoHtml(found, S.name) : '';
  caseReport(found);
  if (huntActive()) { const b = $('#res-case'); b.hidden = false; b.innerHTML = huntResultLine(); }
  if (found) {
    const pts = MON.roundPoints(found);
    const best = saveBest(m, found.ms, found.shot);
    if(!S.solo?.testId)passRecord(m,S.solo?.hunt?'hunt':'solo');
    $('#res-title').textContent = `${mText(m, 'name')} — ${tr('photographié !')}`;
    $('#res-sub').textContent = `${tr('Temps')} ${MON.fmtClock(found.ms)}${best ? ` · ${tr('nouveau record !')}` : ''}`;
    $('#res-score').innerHTML = `<b>${pts.toLocaleString(window.LOC || 'fr-FR')}</b> ${esc(tr('points'))}${S.req ? ` <small>(${esc(tr('indices demandés :'))} ${S.req})</small>` : ''}`;
  } else {
    $('#res-title').textContent = tr('Temps écoulé !');
    $('#res-sub').innerHTML = `${esc(tr('Le monument était ici :'))} <a href="${mapsLink(m)}" target="_blank" rel="noopener">${esc(mText(m, 'name'))}</a>`;
    $('#res-score').innerHTML = '';
  }
  $('#res-story').textContent = mText(m, 'story');
  renderWhere(m);
  renderResultMap(m, S.spawn, [{ path: S.path, color: '#e10600', name: S.name }]);
  $('#btn-next').textContent = S.solo?.investigation?'Retour à l’accueil':S.solo?.testId ? 'Retour aux 50 tests' : tr('Monument suivant');
  $('#btn-next').hidden = false;
  $('#btn-next').disabled = false;
  $('#res-status').textContent = '';
  show('scr-result');
}
function onNext() {
  if (!S.duel && S.solo?.investigation) { goHome(); return; }
  if (!S.duel && S.solo?.testId) { goHome(); openLot(); return; }
  if (S.duel) { hostNextRound(); return; }
  startSolo(S.solo ? S.solo.diff : 'normal', false, !!S.solo?.hunt, !!S.solo?.unlimited);
}
function loadSolo() {
  const s = store.get(SOLO_KEY);
  return s && s.m && byId(s.m) && Date.now() - s.t < SOLO_TTL ? s : null;
}
async function resumeSolo(s) {
  if (!checkIdentity()) return;
  S.duel = null; S.mode = 'solo'; S.solo = { diff: s.diff, investigation:!!s.investigation, hunt:!!s.hunt, unlimited:!!s.unlimited }; S.huntFound = Array.isArray(s.huntFound) ? s.huntFound : [];
  try {
    await openRound({ m: byId(s.m), spawn: s.spawn, pic: s.pic || null, path: s.path || null, startAt: s.startAt || 0, asked: s.asked, req: s.req, view: s.view, tag: tr('Solo'), caseData:s.caseData, huntFound:s.huntFound, huntSkipAt:s.huntSkipAt, localHuntClues:s.localHuntClues });
    toast('Partie reprise là où tu l\'avais laissée.');
  } catch (e) { homeError(e.message || String(e)); }
}
function viewNow() {
  if (!S.pano || !S.pano.getPano()) return null;
  const pov = S.pano.getPov();
  return { p: S.pano.getPano(), h: Math.round(pov.heading), t: Math.round(pov.pitch), z: Math.round(S.pano.getZoom() * 10) / 10 };
}
function saveAll() {
  if (S.mode === 'solo' && !S.solo?.testId && !S.over && S.m && document.body.dataset.screen === 'scr-game') {
    store.set(SOLO_KEY, { m: S.m.id, diff: S.solo.diff, investigation:!!S.solo.investigation, hunt:!!S.solo.hunt, unlimited:!!S.solo.unlimited, huntSkipAt:S.huntSkipAt??null, huntFound: S.huntFound || [], localHuntClues:S.localHuntClues, caseData:caseActive()?S.caseData:null, spawn: S.spawn, pic: S.pic, path: MON.simplifyPath(S.path, 1500), startAt: S.startAt || 0, asked: S.asked, req: S.req, view: S.startAt ? viewNow() : null, t: Date.now() });
  } else if (S.duel) saveDuel();
}

// ---------------------------------------------------------------------
//  Duel en direct
//  Chaque joueur envoie régulièrement son état (« st ») ; l'hôte y ajoute la
//  config et les manches (monument + point de départ). Les messages « found »
//  et « hint » partent tout de suite. Un état complet suffit à se resynchroniser
//  après F5 ou une coupure.
// =====================================================================
const randomCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const inviteLink = (code) => `${location.href.split('#')[0]}#salle=${code}`;

function newDuel(role, code, id) {
  return {
    role, code, id: id || MonNet.randomId(), net: null,
    cfg: { rounds: 3, diff: 'normal', mode: 'classic' },
    cfgReceived: role==='host', roundMode: null,
    rounds: [],              // [{ m, spawn }] choisis par l'hôte
    round: 0,                // manche en cours (1…), 0 = salle d'attente
    startAt: {},             // r → début local de la manche
    synced: {},              // r → horloge calée sur celle de l'hôte
    found: {}, asked: {}, timeout: {}, ready: {}, path: {},
    opp: { name: '', found: {}, timeout: {}, asked: {}, ready: {}, path: {}, seen: 0, left: false },
    confirmed:false, token:MonNet.randomId(), started:Date.now(), lastRelay:0,
    viewSeq: 0, viewTimer: null,
    hb: 0, launching: false, waiting: false, finished: false, forfeit: false,
  };
}
function connectDuel(d) {
  d.started=Date.now();d.lastRelay=0;d.confirmed=false;d.opp.seen=0;d.opp.left=false;d.token=MonNet.randomId();
  d.net = MonNet.open({ code: d.code, role: d.role, id: d.id, onMsg: m=>{if(S.duel===d)onDuelMsg(m);}, onLink: kind=>{if(S.duel!==d)return;if(kind==='p2p'||kind==='relay'||kind==='ready')sendState(true);if(!d.round)renderLobby();else renderOpp();} });
  clearInterval(d.hb);
  d.hb = setInterval(() => {if(S.duel!==d)return;sendState();if(!d.round)renderLobby();else if(d.waiting)settleDuel();}, 2500);
  sendState(true);
}
function createRoom(investigation=false, hunt=false) {
  leaveDuel(false);
  S.duel = newDuel('host', randomCode());
  S.mode = 'duel';
  S.duel.cfg.investigation=investigation; S.duel.cfg.hunt=hunt; S.duel.cfg.mode=hunt?'hunt':investigation?'investigation':'classic'; S.duel.cfg.rounds=investigation?1:3;
  $('#duel-rounds').value = investigation?'1':'3'; $('#duel-rounds').disabled=investigation;
  $('#duel-diff').value = 'normal'; $('#duel-time').value=$('#solo-time').value; S.duel.cfg.unlimited=$('#duel-time').value==='unlimited';
  connectDuel(S.duel);
  showLobby();
}
function joinRoom(code) {
  code = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) { $('#home-error').textContent = 'Le code de la salle fait 5 caractères.'; return; }
  const saved = loadDuel();
  if (saved && saved.code === code && saved.role === 'guest') { rejoinDuel(saved); return; }
  leaveDuel(false);
  S.duel = newDuel('guest', code);
  S.mode = 'duel';
  connectDuel(S.duel);
  showLobby();
  // Ne pas expulser l’invité : reconnexion automatique et bouton Réessayer.
}
function showLobby() {
  const d = S.duel;
  show('scr-lobby');
  $('#lobby-code').textContent = d.code;
  $('#lobby-link').value = inviteLink(d.code);
  renderLobby();saveDuel();
}
// Les deux joueurs doivent avoir la même version : sinon l'ancien jeu ne connaît pas le mode choisi
const sameGameVersion=d=>!GAME_VERSION||!d.opp.name||(d.opp.gv||0)===+GAME_VERSION;
const versionWarning=d=>`⚠ ${d.opp.name||'Ton adversaire'} n’a pas la même version du jeu (toi v${GAME_VERSION}, ${d.opp.name||'lui'} ${d.opp.gv?'v'+d.opp.gv:'une ancienne version'}). Faites tous les deux Ctrl+F5, puis revenez dans la salle.`;
function renderLobby() {
  const d = S.duel;
  if (!d || d.round) return;
  const host = d.role === 'host';
  const meRow = `<div class="m-player">${host ? '👑 ' : ''}${esc(S.name)} <small>(${esc(tr('toi'))})</small></div>`;
  const online=!!d.opp.name&&!d.opp.left&&Date.now()-d.opp.seen<20000;
  const sameVersion=sameGameVersion(d);
  const ready=online&&sameVersion&&d.cfgReceived&&Array.isArray(d.opp.discovered)&&(d.confirmed||!d.opp.protocol);
  const oppRow = online
    ? `<div class="m-player">${host ? '' : '👑 '}${esc(d.opp.name)} <small>✓ ${esc(tr('connecté'))}</small></div>`
    : `<div class="m-player waiting">${esc(tr(host ? 'En attente d\'un adversaire…' : 'Connexion à la salle…'))}</div>`;
  $('#lobby-players').innerHTML = host ? meRow + oppRow : oppRow + meRow;
  $('#lobby-host').hidden = !host;
  $('#btn-go').disabled = !ready || d.launching;
  const net=d.net;const status=$('#lobby-network');
  status.textContent=ready?'✓ Connexion établie · '+(net?.relayState==='open'?'serveur WebSocket':net?.p2p?'directe':'relais')+' · Synchronisation terminée':online?'Synchronisation de la salle…':Date.now()-d.started>=60000?'Connexion difficile · vérifie le code et la page de ton adversaire.':'Connexion en cours · '+(net?.p2p?'directe':net?.relayState==='open'?'serveur disponible':'connexion au serveur');
  if(!ready&&net?.relayError)status.textContent+=' · Relais : '+net.relayError;
  status.dataset.ready=String(ready);
  window.renderLobbyInvite?.();
  status.hidden=ready||(online&&!sameVersion);
  $('#btn-lobby-retry').hidden=ready;
  $('#case-lobby-label').hidden=!d.cfgReceived;
  $('#case-lobby-label').textContent=!d.cfg.hunt&&!d.cfg.investigation?'Duel classique · photo et indices qui arrivent avec le temps':d.cfg.hunt?'Chasse aux indices · 6 missions photo par manche · −250 pts par indice acheté.':'Enquête · Dossier · Une manche';
  $('#lobby-status').textContent = online&&!sameVersion ? versionWarning(d) : host
    ? tr(online ? (ready?'Tout le monde est là : lance la partie !':'Synchronisation du MonuDex adverse… (même version requise)') : 'Envoie le lien (ou le code) à ton adversaire et garde cette page ouverte.')
    : ready?`${tr('En attente que l\'hôte lance la partie…')} (${tr('manches')} : ${d.cfg.rounds})`:'En attente de la confirmation de l’hôte…';
}

function packState() {
  const d = S.duel, r = d.round;
  const o = { t: 'st', name: S.name, r, found: d.found, timeout: d.timeout, asked: d.asked, ready: d.ready, investigationProgress:caseProgress(), hunt: huntActive() ? huntScore() : undefined, discovered:discoveredIds(!!d.cfg.investigation), discoveryVersion:1, protocol:2, gv:+GAME_VERSION||0, hello:d.token, ack:d.opp.token||null };
  if (d.role === 'host') {
    o.cfg = {...d.cfg, mode:duelMode(d.cfg)};
    o.rounds = d.rounds.map((x) => ({ m: x.m, mode: x.mode||duelMode(d.cfg), s: [x.spawn.pano, x.spawn.lat, x.spawn.lng, x.spawn.h, x.spawn.witness||null, x.spawn.clues||null], v: x.pic ? [x.pic.pano, x.pic.h, x.pic.p, x.pic.fov] : null }));
    if (r && d.startAt[r]) o.el = Date.now() - d.startAt[r];
  }
  return o;
}
function sendState(imp) {
  const d = S.duel;
  if (!d || !d.net) return;
  // Connexion interrompue, ralentir les tentatives de synchronisation.
  if (!imp && !d.net.p2p && d.net.relayState!=='open' && Date.now() - (d.lastRelay || 0) < (d.round?9000:5000)) return;
  if (!d.net.p2p) d.lastRelay = Date.now();
  d.net.send(packState(), imp);
  // Même à l'arrêt, réexpédier une vue complète pour les reprises et les pertes réseau.
  sendLiveView(d, true);
}

// Seul le joueur encore en jeu partage sa vue, après la réussite de l'autre.
// Le relais accepte déjà les messages de trajet. Les vues en direct sont
// éphémères et ne remplacent jamais le trajet définitif du récapitulatif.
function canShareView(d) {
  return d && d === S.duel && d.net && d.opp.found[d.round] && !playerDone(d)
    && !d.openingRound && !d.forfeit && !d.opp.left && Date.now() - d.opp.seen <= 20000
    && S.startAt && !S.over && document.body.dataset.screen === 'scr-game';
}
function queueLiveView() {
  const d = S.duel;
  if (!canShareView(d) || d.viewTimer) return;
  // Regrouper les événements de la caméra en six envois par seconde au plus.
  d.viewTimer = setTimeout(() => sendLiveView(d, false), 170);
}
function sendLiveView(d, full) {
  clearTimeout(d.viewTimer);
  d.viewTimer = null;
  if (!canShareView(d)) return;
  const pos = livePanoPos(), view = viewNow();
  if (!pos || !view || MON.distance(pos, S.m) > 30000) return;
  const live = { ...view, ...pos, token: d.token, seq: ++d.viewSeq };
  const msg = { t: 'path', r: d.round, live };
  // Un changement de direction seul n'a pas besoin de renvoyer toute la ligne.
  if (full || d.lastViewPoint !== S.path.at(-1)) {
    msg.p = MON.simplifyPath(S.path, 120);
    d.lastViewPoint = S.path.at(-1);
  }
  d.net.send(msg);
}
function receiveLiveView(d, m) {
  const v = m.live;
  if (!d.waiting || m.r !== d.round || !d.found[d.round] || duelResolved(d)
      || document.body.dataset.screen !== 'scr-wait' || !d.opp.token || v.token !== d.opp.token) return;
  if (!Number.isSafeInteger(v.seq) || v.seq < 1 || (v.token === d.lastViewToken && v.seq <= d.lastViewSeq)
      || typeof v.p !== 'string' || !v.p || v.p.length > 256
      || ![v.lat,v.lng,v.h,v.t,v.z].every(Number.isFinite)
      || Math.abs(v.lat) > 90 || Math.abs(v.lng) > 180 || MON.distance(v, S.m) > 30000) return;
  const path = Array.isArray(m.p) ? m.p.slice(0,120).filter(pt => Array.isArray(pt) && pt.length === 2
    && pt.every(Number.isFinite) && Math.abs(pt[0]) <= 90 && Math.abs(pt[1]) <= 180) : null;
  d.lastViewToken = v.token;
  d.lastViewSeq = v.seq;
  d.opp.seen = Date.now();
  spectator.update({
    pos: {lat:v.lat, lng:v.lng}, pano:v.p, heading:((v.h % 360) + 360) % 360,
    pitch:Math.max(-90, Math.min(90, v.t)), zoom:Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, v.z))
  }, path);
}

function onDuelMsg(m) {
  const d = S.duel;
  if (!d) return;
  if (m.t === 'path' && m.live) { receiveLiveView(d, m); return; }
  if (m.t === 'bye') {
    d.opp.left = true;
    if (d.finished) return;
    if (!d.round) renderLobby();
    else {
      d.forfeit = !m.finished;
      if (d.waiting) settleDuel();
      else if (document.body.dataset.screen === 'scr-result') renderDuelResult();
      else renderOpp();
    }
    toast(`${d.opp.name || tr('Ton adversaire')} ${tr('a quitté le duel.')}`, 4000);
    return;
  }
  const first = !d.opp.seen||d.opp.left;
  const changed=m.t==='st'&&m.hello&&m.hello!==d.opp.token;
  if(changed){d.opp.token=m.hello;d.confirmed=false;}
  if(m.t==='st')d.opp.gv=Number.isFinite(+m.gv)?+m.gv:0;
  if(m.t==='st'&&m.protocol===2){d.opp.protocol=2;if(m.ack===d.token)d.confirmed=true;}
  d.opp.seen = Date.now();
  d.opp.left = false;
  if (m.name) d.opp.name = String(m.name).slice(0, 16);
  if (m.t === 'found' && m.r && m.found) mergeFound(m.r, m.found);
  if (m.t === 'hint' && m.r) mergeAsked(m.r, m.n);
  if (m.t === 'path' && m.r && Array.isArray(m.p)) {
    d.opp.path[m.r] = m.p.filter((x) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)).slice(0, 200);
    if (m.r === d.round && document.body.dataset.screen === 'scr-result') {renderDuelMap(d);saveDuel();}
  }
  if (m.t === 'st') {
    // Le mode de l’hôte doit être connu avant tout traitement de la manche ou des indices.
    if(d.role==='guest'&&m.cfg)syncDuelConfig(d,m.cfg);
    if(m.discoveryVersion===1&&Array.isArray(m.discovered)){const valid=new Set(officialPool().map(x=>x.id));d.opp.discovered=[...new Set(m.discovered.filter(id=>typeof id==='string'&&valid.has(id)))];}
    if(Number.isFinite(m.hunt)&&m.r===d.round)d.opp.hunt=Math.max(0,Math.min(6,m.hunt|0));
    if(m.investigationProgress&&m.r===d.round)d.opp.investigationProgress={stage:Math.max(0,Math.min(3,+m.investigationProgress.stage||0)),proofs:Math.max(0,Math.min(4,+m.investigationProgress.proofs||0))};
    for (const [r, f] of Object.entries(m.found || {})) mergeFound(+r, f);
    for (const [r, flag] of Object.entries(m.timeout || {})) {
      if (flag === true && +r > 0 && +r <= d.cfg.rounds && !d.cfg.unlimited) d.opp.timeout[r] = true;
    }
    for (const [r, n] of Object.entries(m.asked || {})) mergeAsked(+r, n);
    for (const r of Object.keys(m.ready || {})) if (!d.opp.ready[r]) { d.opp.ready[r] = 1; if (+r === d.round) { renderIntroWait(); maybeStartDuel(); } }
    if (d.role === 'guest') guestSync(m);
  }
  if (d.waiting) settleDuel();
  if (first||changed) sendState(true);
  if (!d.round) {renderLobby();saveDuel();}
  else renderOpp();
}
function cleanFound(f) {
  if (!f || !f.shot || !Number.isFinite(f.ms) || f.ms < 0) return null;
  const s = f.shot;
  const bought = S.duel.cfg.hunt ? Math.min(MON.HINTS.length, Math.max(0, f.bought | 0)) : 0;
  const penaltyMs = S.duel.cfg.investigation ? Math.max(0, f.penaltyMs | 0) : 0;
  return { ms: f.ms, bought, penaltyMs, shot: { pano: String(s.pano || '').slice(0, 80), h: +s.h || 0, p: +s.p || 0, fov: +s.fov || 90 } };
}
function mergeFound(r, f) {
  const d = S.duel;
  f = cleanFound(f);
  if (!f || !Number.isInteger(r) || r < 1 || r > d.cfg.rounds || d.opp.found[r]) return;
  if (!d.cfg.unlimited && f.ms >= MON.ROUND_MS) return;
  d.opp.found[r] = f;
  if (r !== d.round || d.openingRound) return;
  if (!playerDone(d)) {
    const notice = $('#duel-alert');
    notice.textContent = `${d.opp.name || tr('Ton adversaire')} ${tr('a photographié le monument !')} ${tr('Continue pour gagner un maximum de points !')}`;
    notice.hidden = false;
    clearTimeout(S.duelAlertTimer);
    S.duelAlertTimer = setTimeout(() => { notice.hidden = true; }, 6000);
    saveDuel();
    sendLiveView(d, true);
  } else if (document.body.dataset.screen === 'scr-result') renderDuelResult();
}
function mergeAsked(r, n) {
  const d = S.duel; if(d.cfg.hunt)return;
  n = Math.min(MON.HINTS.length, Math.max(0, n | 0));
  if (n <= (d.opp.asked[r] || 0)) return;
  d.opp.asked[r] = n;
  if (r === d.round && !playerDone(d) && n > S.asked) {
    S.asked = n;
    d.asked[r] = Math.max(d.asked[r] || 0, n);
    toast(`${d.opp.name || tr('Ton adversaire')} ${tr('a demandé un indice : vous l\'avez tous les deux.')}`, 3200);
    renderHints();
  }
}
// Invité : l'hôte décide de la config, des manches et de l'horloge
function syncDuelConfig(d,cfg) {
  const mode=duelMode(cfg);
  if(d.round&&d.roundMode&&mode!==d.roundMode)return;
  d.cfg={mode,investigation:mode==='investigation',hunt:mode==='hunt',unlimited:!!cfg.unlimited,rounds:[1,3,5].includes(+cfg.rounds)?+cfg.rounds:3,diff:cfg.diff in {easy:1,normal:1,hard:1}?cfg.diff:'normal'};
  d.cfgReceived=true;
}
function guestSync(m) {
  const d = S.duel;
  if (m.cfg) syncDuelConfig(d,m.cfg);
  if(!d.cfgReceived)return;
  if (Array.isArray(m.rounds)) {
    const rounds = m.rounds.map((x) => (x && byId(x.m) && Array.isArray(x.s) ? { m: x.m, mode: ['hunt','investigation','classic'].includes(x.mode)?x.mode:duelMode(d.cfg), spawn: { pano: String(x.s[0]), lat: +x.s[1], lng: +x.s[2], h: +x.s[3] || 0, witness:x.s[4]&&Number.isFinite(x.s[4].lat)&&Number.isFinite(x.s[4].lng)?x.s[4]:null, clues:Array.isArray(x.s[5])?x.s[5].filter(c=>c&&Number.isFinite(c.lat)&&Number.isFinite(c.lng)).slice(0,6).map(c=>({pano:String(c.pano||''),lat:+c.lat,lng:+c.lng,k:+c.k||0,z:c.z?1:0})):null }, pic: Array.isArray(x.v) ? { pano: String(x.v[0]), h: +x.v[1] || 0, p: +x.v[2] || 0, fov: +x.v[3] || 60 } : null } : null));
    if (rounds.every(Boolean) && rounds.length >= d.rounds.length) d.rounds = rounds;
  }
  const r = m.r | 0;
  if (r && r >= d.round && d.rounds[r - 1]) {
    if (r > d.round) playDuelRound(r);
    if (Number.isFinite(m.el) && !d.synced[r]) { d.startAt[r] = Date.now() - m.el; d.synced[r] = true; applyStart(r); }
  }
}

// ---------- Hôte : lancer une manche ----------
async function hostStart() {
  const d = S.duel;
  if (!d || d.role !== 'host' || d.launching) return;
  if(d.opp.name&&!sameGameVersion(d)){toast(versionWarning(d),6000);renderLobby();return;}
  if(!d.opp.name||d.opp.left||Date.now()-d.opp.seen>=20000||(d.opp.protocol&&!d.confirmed)||!Array.isArray(d.opp.discovered)){toast('Attente de la progression adverse. Vérifiez que vous utilisez tous les deux la dernière version.');return;}
  d.cfg = { mode:duelMode(d.cfg), investigation:!!d.cfg.investigation, hunt:!!d.cfg.hunt, unlimited:$('#duel-time').value==='unlimited', rounds: d.cfg.investigation?1:+$('#duel-rounds').value, diff: $('#duel-diff').value };
  await hostPrepareRound(1);
}
async function hostPrepareRound(r) {
  const d = S.duel;
  d.launching = true;
  renderLobby();
  $('#btn-next').disabled = true;
  try {
    loading(true, tr('Tirage du monument…'));
    await loadMaps(S.key);
    initPano();
    if (!d.rounds.length) {
      const recent = store.get(RECENT_KEY) || [];
      d.order = chooseRoundOrder(d.cfg.rounds,!!d.cfg.investigation,d.opp.discovered||[],recent);
      if(d.order.length!==d.cfg.rounds)throw Error('Pas assez de monuments disponibles pour cette salle.');
      store.set(RECENT_KEY, [...d.order, ...recent].slice(0, Math.floor(officialPool().length / 2)));
    }
    const m = byId(d.order[r - 1]);
    const [spawn, pic] = await Promise.all([findSpawn(m, d.cfg.diff), findMonumentView(m)]);
    if(d.cfg.investigation)await prepareCaseWitness(spawn,m);
    if(d.cfg.hunt)spawn.clues=[];
    d.rounds[r - 1] = { m: m.id, mode:duelMode(d.cfg), spawn, pic };
    d.launching = false;
    await playDuelRound(r);
    sendState(true);
  } catch (e) {
    d.launching = false;
    loading(false);
    $('#btn-next').disabled = false;
    toast(e.message || String(e), 4000);
    renderLobby();
  }
}
function hostNextRound() {
  const d = S.duel;
  if (!d || d.launching || !duelResolved(d) || document.body.dataset.screen !== 'scr-result') return;
  if (d.finished) { leaveDuel(true); return; } // fin de partie : retour à l'accueil
  if (d.role !== 'host') return;
  hostPrepareRound(d.round + 1);
}
async function playDuelRound(r) {
  const d = S.duel;
  const x = d.rounds[r - 1];
  if (!x) return;
  clearTimeout(d.viewTimer);
  d.viewTimer = d.lastViewPoint = null;
  spectator.stop();
  d.roundMode = x.mode||duelMode(d.cfg);
  d.cfg.mode=d.roundMode;d.cfg.hunt=d.roundMode==='hunt';d.cfg.investigation=d.roundMode==='investigation';
  d.round = r;
  S.mode = 'duel';
  d.waiting = false;
  d.opp.hunt = 0;
  d.opp.investigationProgress = null;
  if (!d.found[r] && !d.cfg.unlimited && d.startAt[r] && Date.now() - d.startAt[r] >= MON.ROUND_MS) d.timeout[r] = true;
  const view = d.view && d.view.r === r ? d.view : null;
  d.openingRound=r;
  try {
    await openRound({ m: byId(x.m), spawn: x.spawn, pic: x.pic || null, path: d.path[r] || null, startAt: d.startAt[r] || 0, asked: d.cfg.hunt?(d.asked[r]||0):Math.max(d.asked[r] || 0, d.opp.asked[r] || 0), req:d.cfg.hunt?(d.asked[r]||0):0, found: d.found[r] || null, view, caseData:d.caseData||null, huntFound:d.huntSave&&d.huntSave.r===r?d.huntSave.f:null, huntSkipAt:d.huntSave?.r===r?d.huntSave.skipAt:null, localHuntClues:d.huntSave?.r===r?d.huntSave.clues:null, tag: `${d.cfg.hunt?'CHASSE AUX INDICES · DUEL':tr('Duel')} · ${tr('manche')} ${r}/${d.cfg.rounds}` });
  } catch (e) { toast(e.message || String(e), 4000); }
  finally { if(d.openingRound===r)d.openingRound=null; }
  if(S.duel!==d||d.round!==r)return;
  if (playerDone(d)) { if(!S.over) endDuelRound(); return; }
  if(d.startAt[r])applyStart(r);
  $('#hud-round').textContent = `${tr('Manche')} ${r}/${d.cfg.rounds}`;
  $('#hud-opp').hidden = false;
  renderOpp();
  saveDuel();
}
// Hôte : la manche démarre quand les deux joueurs ont fermé l'intro
function maybeStartDuel() {
  const d = S.duel;
  if (!d || d.role !== 'host') return;
  const r = d.round;
  if (!r || d.startAt[r] || !d.ready[r] || !d.opp.ready[r]) return;
  d.startAt[r] = Date.now();
  applyStart(r);
  sendState(true);
}
function applyStart(r) {
  const d = S.duel;
  if (!d || d.round !== r || !d.startAt[r] || S.startAt === d.startAt[r] || S.over || d.openingRound===r) return;
  S.startAt = d.startAt[r];
  if (!$('#intro').hidden) { $('#intro').hidden = true; toast('C\'est parti !'); }
  tickRound();
  renderHints();
  saveDuel();
  if(caseActive()&&caseState().stage<3)openCaseBoard();
}
// Chaque joueur termine indépendamment. Les deux états sont rejoués par
// le message de synchronisation en cas de perte du premier envoi ou de F5.
const playerDone = d => !!(d.found[d.round] || d.timeout[d.round]);
const duelResolved = d => playerDone(d) && !!(d.opp.found[d.round] || d.opp.timeout[d.round] || d.forfeit);
function duelFound(found) {
  const d = S.duel, r = d.round;
  if (playerDone(d)) return;
  d.found[r] = found;
  d.net.send({ t: 'found', r, found }, true);
  endDuelRound();
}
function endDuelRound() {
  const d = S.duel, r = d.round, mine = d.found[r];
  stopRound();
  d.path[r] = S.path;
  if (mine) {
    saveBest(S.m, mine.ms, mine.shot);
    passRecord(S.m, 'duel');
  }
  clearTimeout(d.viewTimer);
  d.waiting = true;
  sendState(true);
  saveDuel();
  settleDuel();
}
function settleDuel() {
  const d = S.duel, r = d.round, mine = d.found[r];
  if (!d.waiting) return;
  // En cas de coupure, laisser le temps à la dernière photo d'être vérifiée.
  const away = Date.now() - (d.opp.seen || d.started) > 20000;
  if (!d.cfg.unlimited && elapsed() > MON.ROUND_MS + 35000 && away && !d.opp.found[r]) d.opp.timeout[r] = true;
  if (!duelResolved(d)) {
    if (document.body.dataset.screen !== 'scr-wait') {
      $('#wait-round').textContent = `${tr('Manche')} ${r}/${d.cfg.rounds}`;
      $('#wait-title').textContent = mine ? tr('Photo validée !') : tr('Temps écoulé !');
      $('#wait-score').textContent = (mine ? MON.fmtClock(mine.ms)+' · ' : '') + fmtPoints(MON.roundPoints(mine));
      $('#wait-photo').innerHTML = mine ? photoHtml(mine, S.name) : '';
      show('scr-wait');
      if (mine) spectator.start();
    }
    if (mine) spectator.signal(away);
    const name = d.opp.name || tr('Ton adversaire');
    const status = name+' '+(away ? tr('déconnecté…') : tr('cherche…'))+' '+tr('Ton score est enregistré.');
    if ($('#wait-status').textContent !== status) $('#wait-status').textContent = status;
    return;
  }
  d.waiting = false;
  spectator.stop();
  d.net.send({ t: 'path', r, p: MON.simplifyPath(S.path, 120) }, true);
  saveDuel();
  show('scr-result');
  renderDuelResult();
}
function duelScores() {
  const d = S.duel;
  const list = [];
  for (let r = 1; r <= d.round; r++) {
    const mine = d.found[r] || null, theirs = d.opp.found[r] || null;
    const host = d.role === 'host' ? mine : theirs, guest = d.role === 'host' ? theirs : mine;
    list.push({ host, guest });
  }
  const me = MON.scores(list);
  const my = d.role === 'host' ? me.host : me.guest, opp = d.role === 'host' ? me.guest : me.host;
  return { my, opp };
}
function renderDuelResult() {
  const d = S.duel, r = d.round, m = S.m;
  const mine = d.found[r] || null, theirs = d.opp.found[r] || null;
  const host = d.role === 'host' ? mine : theirs, guest = d.role === 'host' ? theirs : mine;
  const w = MON.roundWinner(host, guest);
  const iWon = w && w === d.role;
  const oppName = d.opp.name || tr('Ton adversaire');
  $('#res-tag').textContent = d.cfg.investigation?'ENQUÊTE · DUEL':d.cfg.hunt?`CHASSE AUX INDICES · ${tr('manche')} ${r}/${d.cfg.rounds}`:`${tr('Duel')} · ${tr('manche')} ${r}/${d.cfg.rounds}`;
  $('#res-title').textContent = !mine && !theirs ? tr('Personne ne l\'a trouvé !')
    : !w ? tr('Égalité parfaite !') : iWon ? tr('Manche gagnée !') : `${oppName} ${tr('gagne la manche')}`;
  $('#res-sub').textContent = `${mText(m,'name')} · ${S.name} ${fmtPoints(MON.roundPoints(mine))} – ${oppName} ${fmtPoints(MON.roundPoints(theirs))}`;
  $('#res-photos').innerHTML = photoHtml(mine, S.name) + photoHtml(theirs, oppName);
  caseReport(mine);
  if (huntActive()) { const b = $('#res-case'); b.hidden = false; b.innerHTML = huntResultLine(); }
  const sc = duelScores();
  const last = r >= d.cfg.rounds || d.forfeit;
  let final = '';
  if (last) final = `<p class="res-final">${esc(tr(d.forfeit || sc.my > sc.opp ? 'Tu remportes le duel !' : sc.my < sc.opp ? 'Ton adversaire remporte le duel.' : 'Égalité parfaite !'))}</p>`;
  $('#res-score').innerHTML = `${final}<small>${esc(tr('Total du duel'))}</small><br><span>${esc(S.name)}</span> <b>${sc.my} – ${sc.opp}</b> <span>${esc(oppName)}</span>`;
  $('#res-story').textContent = mText(m, 'story');
  renderWhere(m);
  renderDuelMap(d);
  const host1 = d.role === 'host';
  $('#btn-next').hidden = !last && !host1;
  $('#btn-next').disabled = !!d.launching;
  $('#btn-next').textContent = tr(last ? 'Terminer' : 'Manche suivante');
  $('#res-status').textContent = last ? '' : host1 ? '' : `${tr('En attente que')} ${oppName} ${tr('lance la manche suivante…')}`;
  if (last) {d.finished=true;passDuel(d,d.forfeit||sc.my>sc.opp);store.del(DUEL_KEY);}
}
function renderDuelMap(d) {
  renderResultMap(S.m, S.spawn, [
    { path: d.path[d.round] || S.path, color: '#e10600', name: S.name },
    { path: d.opp.path[d.round], color: '#2f7dff', name: d.opp.name || tr('Ton adversaire') },
  ]);
}
function renderOpp() {
  const d = S.duel;
  if (!d || !d.round) return;
  const r = d.round;
  const away = d.opp.left || Date.now() - d.opp.seen > 20000;
  const st = d.opp.found[r] ? tr('a trouvé !')+' · '+fmtPoints(MON.roundPoints(d.opp.found[r]))
    : d.forfeit ? tr('a quitté le duel.') : d.opp.timeout[r] ? tr('Temps écoulé !') : away ? tr('déconnecté…')
    : d.cfg.investigation ? ((d.opp.investigationProgress?.stage||0)+'/3 déductions · '+(d.opp.investigationProgress?.proofs||0)+'/4 preuves')
    : d.cfg.hunt ? ('📸 '+(d.opp.hunt||0)+'/'+MISSION_N+' missions') : tr('cherche…');
  const label = (d.opp.name || tr('Adversaire'))+' '+st;
  if (caseActive() && $('#case-opp').textContent !== label) $('#case-opp').textContent = label;
  $('#hud-opp').innerHTML = `<i class="dot${away ? ' off' : ''}"></i>${esc(d.opp.name || tr('Adversaire'))} <small>${esc(st)}</small>`;
}

// ---------- Sauvegarde / reprise après F5 ----------
function saveDuel() {
  const d = S.duel;
  if (!d || d.finished) return;
  if(!d.round){store.set(DUEL_KEY,{code:d.code,role:d.role,id:d.id,cfg:d.cfg,round:0,t:Date.now()});return;}
  const v = !S.over && document.body.dataset.screen === 'scr-game' ? viewNow() : null;
  if (v) d.view = { ...v, r: d.round };
  store.set(DUEL_KEY, {
    code: d.code, role: d.role, id: d.id, oppName: d.opp.name, cfg: d.cfg, rounds: d.rounds, order: d.order, round: d.round,
    startAt: d.startAt, synced: d.synced, found: d.found, asked: d.asked, timeout: d.timeout, ready: d.ready, path: Object.fromEntries(Object.entries(d.path).map(([k, v]) => [k, MON.simplifyPath(v, 800)])), oppDiscovered:d.opp.discovered, oppPath: d.opp.path, oppFound: d.opp.found, oppTimeout:d.opp.timeout, forfeit:d.forfeit, oppAsked: d.opp.asked, oppReady: d.opp.ready,
    view: d.view, caseData:d.cfg.investigation?S.caseData:null, huntFound:d.cfg.hunt?{ r: d.round, f: S.huntFound || [], skipAt:S.huntSkipAt??null, clues:S.localHuntClues }:null, t: Date.now(),
  });
}
function loadDuel() {
  const s = store.get(DUEL_KEY);
  return s && s.code && Number.isInteger(s.round) && Date.now() - s.t < DUEL_TTL ? s : null;
}
async function rejoinDuel(s) {
  if (!checkIdentity()) return;
  leaveDuel(false);
  const d = newDuel(s.role, s.code, s.id);
  Object.assign(d, { huntSave:s.huntFound, forfeit:!!s.forfeit, caseData:s.caseData, cfg: s.cfg, cfgReceived:true, rounds: s.rounds || [], order: s.order, startAt: s.startAt || {}, synced: s.synced || {}, found: s.found || {}, asked: s.asked || {}, timeout: s.timeout || {}, ready: s.ready || {}, path: s.path || {}, view: s.view });
  Object.assign(d.opp, { discovered:s.oppDiscovered, name: s.oppName || '', found: s.oppFound || {}, timeout:s.oppTimeout||{}, asked: s.oppAsked || {}, ready: s.oppReady || {}, path: s.oppPath || {}, seen: Date.now() });
  S.duel = d;
  S.mode = 'duel';
  if(!s.round){if(d.role==='host'){$('#duel-rounds').value=String(d.cfg.rounds);$('#duel-rounds').disabled=!!d.cfg.investigation;$('#duel-diff').value=d.cfg.diff;$('#duel-time').value=d.cfg.unlimited?'unlimited':'timed';}connectDuel(d);showLobby();return;}
  connectDuel(d);
  await playDuelRound(s.round);
  toast('Retour dans le duel.');
}
function leaveDuel(bye) {
  const d = S.duel;
  if (!d) { if (bye) goHome(); return; }
  if (d.net) { if (bye) d.net.send({ t: 'bye', finished: !!d.finished }, true); const n = d.net; setTimeout(() => n.close(), bye ? 1200 : 0); }
  clearInterval(d.hb);
  clearTimeout(d.viewTimer);
  spectator.stop();
  S.duel = null;
  if (bye) { store.del(DUEL_KEY); stopRound(); goHome(); }
}

// ---------------------------------------------------------------------
//  Démarrage
// ---------------------------------------------------------------------
initHome();
(function autoStart() {
  const m = location.hash.match(/^#salle=([A-Za-z0-9]{5})$/);
  if (m) {
    history.replaceState(null, '', location.pathname + location.search);
    $('#room-code').value = m[1].toUpperCase();
    if (checkIdentity()) joinRoom(m[1]);
    else $('#home-error').textContent += ` ${tr('Puis clique sur « Rejoindre ».')}`;
    return;
  }
  // F5 en pleine partie : on reprend
  const d = loadDuel();
  if (d && localStorage.getItem(KEY_STORAGE) && localStorage.getItem(NAME_STORAGE)) { readIdentity(); rejoinDuel(d); return; }
  const s = loadSolo();
  if (s && localStorage.getItem(KEY_STORAGE) && localStorage.getItem(NAME_STORAGE)) { readIdentity(); resumeSolo(s); }
})();

// v98: visual-only interactions; existing scoring and input handlers remain authoritative.
document.addEventListener('click',e=>{
 const favorite=e.target.closest('#favorite-monument-detail');
 if(favorite){favorite.classList.remove('ss98-pop');void favorite.offsetWidth;favorite.classList.add('ss98-pop');}
 if(e.target.closest('[data-mon-tab],#dex-rarity-counts button'))ss98FilterMotion();
 if(e.target.closest('#ss98-dismiss')){document.getElementById('ss98-discovery').hidden=true;}
});
function ss98FilterMotion(){
 for(const id of ['dex-grid','mon-progress-pane']){const el=document.getElementById(id);if(!el||el.hidden)continue;el.classList.remove('ss98-filter');void el.offsetWidth;el.classList.add('ss98-filter');}
}
for(const type of ['change','input'])document.addEventListener(type,e=>{if(e.target.matches('#dex-status,#dex-country,#dex-rarity,#dex-sort,#dex-search'))ss98FilterMotion();});
