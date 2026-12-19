// node --test tests/game.test.js — règles en jeu, sans clés Google ou Gemini.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function game() {
  const elements = new Map(), storage = new Map();
  const ui = selector => {
    if (!elements.has(selector)) elements.set(selector, {
      hidden: true, style: {}, setAttribute() {}, classList: { add() {}, remove() {}, toggle() {} },
    });
    return elements.get(selector);
  };
  let now = 100000;
  const context = vm.createContext({
    MON: require('../core.js'), MONUMENTS: require('../data.js'),
    MonNet: { randomId: () => 'test' }, AbortController, URLSearchParams, console,
    window: { LANG: 'fr' }, Date: { now: () => now }, performance,
    matchMedia: () => ({ addEventListener() {} }), addEventListener() {},
    document: { querySelector: ui, body: { dataset: {screen: 'scr-game'} } },
    localStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) },
    setTimeout() {}, clearTimeout() {}, clearInterval() {},
  });
  const run = script => vm.runInContext(script, context);
  run(fs.readFileSync(path.join(__dirname, '..', 'spectator.js'), 'utf8'));
  const source = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
  run(source.split('\ninitHome();')[0]);
  run(`
    S.m=byId('fremont-troll'); S.spawn={lat:47.64,lng:-122.35}; S.startAt=Date.now();
    S.mode='solo'; S.solo={hunt:true}; S.huntFound=[]; S.path=[]; S.req=0;
    S.huntRoundToken={}; S.huntSkippedKinds=new Map(); S.localHuntClues=newHuntSlots();
    livePanoPos=()=>S.spawn;
    renderMission=renderHuntControls=renderHints=updateHuntMap=sfx=()=>{};
    askGemini=async()=>({ok:true});
    nearbyHuntPlaces=async()=>[];
    show=id=>document.body.dataset.screen=id;
    saveBest=passRecord=()=>{};
  `);
  return {run, ui, advance: ms => { now += ms; }};
}

test('Validation et achat immédiats, délai de 60 s uniquement après remplacement', async () => {
  const {run, advance} = game();
  await run('ensureHuntMission()');
  await run('tryMission({}, "image")');
  assert.equal(run('huntMissionWait()'), 0);
  run('askHint();askHint()');
  assert.equal(run('S.req'), 2);
  assert.equal(run('huntMissionWait()'), 0);
  await run('tryMission({}, "image")');
  assert.equal(run('huntScore()'), 2);
  const old = run('currentMission().k');
  await run('skipMission()');
  assert.notEqual(run('currentMission().k'), old);
  assert.equal(run('loadSolo().huntSkipAt'), 0, 'un changement au départ est sauvegardé');
  advance(59999);
  run('askHint();skipMission()');
  await run('tryMission({}, "image")');
  assert.equal(run('S.req'), 2);
  assert.equal(run('huntScore()'), 2);
  assert.equal(run('huntMissionWait()'), 1);
  advance(1);
  await run('tryMission({}, "image")');
  assert.equal(run('huntScore()'), 3);
  assert.equal(run('huntMissionWait()'), 0);
});

test('Les lieux, les missions de secours et les remplacements respectent le niveau', async () => {
  for (const local of [false,true]) {
    const { run, advance } = game();
    if (local) run(`
      nearbyHuntPlaces=async()=>MISSIONS.map((m,k)=>({...S.spawn,k})).filter(c=>MISSIONS[c.k].osm);
      firstVerifiedHuntPlace=async list=>({...list[0],verified:true,z:1});
    `);
    run('ensureHuntMission()');
    for (const level of [1,1,1,2,2,3]) {
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(run('currentMission().level'),level);
      if (local && run('huntScore()')===0) assert.equal(run('currentMission().k'),'bus');
      for (let i=0;i<12;i++) {
        const old = run('currentMission().k');
        run('skipMission()');
        await new Promise(resolve => setImmediate(resolve));
        assert.notEqual(run('currentMission().k'),old);
        assert.equal(run('currentMission().level'),level);
        advance(60000);
      }
      await run('tryMission({}, "image")');
    }
    assert.equal(run('huntScore()'),6);
    assert.equal(run('currentMission()'),null);
  }
});

test('Un ancien tirage de niveau incorrect est écarté à la reprise', () => {
  const {run} = game();
  assert.equal(run("newHuntSlots([{k:0}],null,'US')[0]"),null);
  assert.equal(run("newHuntSlots([{k:7}],null,'US')[0].k"),7);
});

function duel() {
  const g=game();
  g.run(`
    S.mode='duel'; const d=S.duel=newDuel('host','ABCDE');
    d.round=1; d.net={send(){}}; d.opp.name='Lou'; d.opp.seen=Date.now();
    d.startAt[1]=S.startAt; d.rounds=[{m:S.m.id,spawn:S.spawn}];
    const shot={pano:'test',h:0,p:0,fov:90};
    const screen=()=>document.body.dataset.screen;
    renderDuelResult=()=>{}; renderOpp=()=>{};
  `);
  return g;
}

test('Le premier attend, le second continue, les doublons ne changent pas le score', () => {
  const {run, ui}=duel();
  run("onDuelMsg({t:'found',r:1,found:{ms:120000,shot}})");
  assert.equal(run('screen()'),'scr-game');
  assert.equal(run('S.over'),false);
  assert.equal(ui('#duel-alert').hidden,false);
  assert.equal(run('loadDuel().oppFound[1].ms'),120000);
  run("onDuelMsg({t:'st',r:1,found:{1:{ms:120000,shot}}})");
  run('duelFound({ms:300000,shot})');
  assert.equal(run('screen()'),'scr-result');
  assert.equal(run('duelScores().my'),3333);
  assert.equal(run('duelScores().opp'),4167);
});

test('Le joueur en attente ne peut pas forcer la suite, même en illimité', () => {
  const {run, advance}=duel();
  run("d.cfg.unlimited=true; duelFound({ms:60000,shot});hostNextRound()");
  assert.equal(run('screen()'),'scr-wait');
  assert.equal(run('loadDuel().found[1].ms'),60000);
  advance(1800000);
  run('settleDuel()');
  assert.equal(run('screen()'),'scr-wait');
  run("onDuelMsg({t:'st',r:1,found:{1:{ms:1800000,shot}}})");
  assert.equal(run('screen()'),'scr-result');
  assert.equal(run('duelScores().opp'),1250);
});

test('Le temps écoulé est synchronisé et une photo prise avant la limite reste recevable', () => {
  const {run}=duel();
  run('S.monumentCheck={ms:899000};roundTimeout()');
  assert.equal(run('screen()'),'scr-game');
  run("onDuelMsg({t:'st',r:1,timeout:{1:true}})");
  run('duelFound({ms:899000,shot})');
  assert.equal(run('screen()'),'scr-result');
  assert.equal(run('duelScores().my'),2001);
  assert.equal(run('duelScores().opp'),0);
});

test('Seuls les libellés de rues et de villes sont réactivés', () => {
  const {run}=game();
  assert.equal(run("MAP_STYLES.filter(s=>s.stylers[0].visibility==='on').map(s=>s.featureType+'/'+s.elementType).join(',')"),
    'administrative.locality/labels.text,road/labels.text');
});

test('Photos du Troll et de Cloud Gate sans miniature API, nouvel essai après échec', async () => {
  const {run} = game();
  run('decodePhoto=async()=>{throw Error("image indisponible")}');
  assert.equal(await run('wikiPhoto(S.m)'),null);
  run('decodePhoto=async()=>{}');
  assert.match(await run('wikiPhoto(S.m)'),/FremontTroll\.jpg$/);
  assert.match(await run("wikiPhoto(byId('cloud-gate'))"),/Cloud_Gate/);
  assert.equal(run("byId('la-rochelle-towers').wiki"),'fr:Tour Saint-Nicolas');
  assert.equal(run("byId('selaron-steps').wiki"),'Escadaria Selarón');
});

test('Le partage commence à la réussite adverse et cesse à la fin de la manche', () => {
  const {run, advance}=duel();
  run(`
    const sent=[];
    d.net.send=m=>{ if(m.live) sent.push(m); };
    viewNow=()=>({p:'rue',h:23,t:4,z:1.6});
    recordPath();
    sendLiveView(d,true);
  `);
  assert.equal(run('sent.length'),0);
  run("onDuelMsg({t:'found',r:1,found:{ms:5000,shot}})");
  assert.equal(run('sent.length'),1);
  assert.equal(run('sent[0].live.token'),run('d.token'));
  assert.equal(run('sent[0].p.length'),1);
  run('sendLiveView(d,false)');
  assert.equal(run('sent[1].p'),undefined,'on ne renvoie pas le trajet à chaque rotation');
  run('S.path.push([47.65,-122.35]);sendLiveView(d,false)');
  assert.equal(run('sent[2].p.length'),2);
  assert.equal(run('sent[2].live.seq'),3);
  advance(21000);
  run('sendLiveView(d,true)');
  assert.equal(run('sent.length'),3,'plus de partage si le spectateur est déconnecté');
  run('d.opp.seen=Date.now();duelFound({ms:30000,shot});sendLiveView(d,true)');
  assert.equal(run('sent.length'),3);
});

test('Seules les vues récentes de la manche et de la connexion en cours sont affichées', () => {
  const {run}=duel();
  run(`
    d.opp.token='source';
    const frames=[];
    spectator.update=(v,path)=>frames.push({v,path});
    const deliver=(seq,r=1,extra={})=>onDuelMsg({t:'path',r,
      live:{token:'source',seq,p:'rue',h:-10,t:7,z:2,...S.spawn,...extra},
      p:[[47.64,-122.35],[NaN,0],[12,300],'invalide']});
    deliver(1);
  `);
  assert.equal(run('frames.length'),0);
  run(`
    duelFound({ms:10000,shot});
    deliver(2);deliver(1);deliver(2);deliver(3,2);
    deliver(4,1,{z:NaN});deliver(5,1,{lat:0});
    deliver(6,1,{token:'inconnu'});
  `);
  assert.equal(run('frames.length'),1);
  assert.equal(run('frames[0].path.length'),1);
  assert.equal(run('frames[0].v.heading'),350);
  assert.equal(run('d.opp.path[1]'),undefined);
  run(`
    onDuelMsg({t:'st',r:1,hello:'reprise'});
    deliver(7);deliver(1,1,{token:'reprise'});
  `);
  assert.equal(run('frames.length'),2);
  run("onDuelMsg({t:'found',r:1,found:{ms:20000,shot}});deliver(2,1,{token:'reprise'})");
  assert.equal(run('frames.length'),2);
  assert.equal(run('screen()'),'scr-result');
  assert.equal(run('d.found[1].ms'),10000);
});

test('Street View sélectionné avant la première position, coupure, reprise et fin du suivi', () => {
  const {run,ui,advance}=duel();
  run(`
    let camera;
    const google={maps:{
      event:{trigger(){}},
      StreetViewPanorama:class {
        constructor(){ camera=this; this.loads=0; }
        addListener(){}
        setVisible(on){this.visible=on;}
        setPano(p){this.id=p;this.loads++;}
        setPov(p){this.pov=p;}
        setZoom(z){this.zoom=z;}
      }
    }};
    const view={pano:'rue',pos:S.spawn,heading:15,pitch:-5,zoom:2.2};
    duelFound({ms:10000,shot});
  `);
  ui('#watch-pano-btn').onclick();
  assert.equal(run('camera'),undefined);
  run('spectator.update(view)');
  assert.equal(run('camera.visible'),true);
  assert.equal(run('camera.pov.pitch'),-5);
  assert.equal(run('camera.zoom'),2.2);
  advance(9000);
  run('settleDuel()');
  assert.equal(ui('#watch-signal').textContent,'Signal interrompu');
  run('spectator.update({...view,heading:90})');
  assert.equal(run('camera.loads'),1);
  assert.equal(run('camera.pov.heading'),90);
  assert.equal(ui('#watch-signal').textContent,'En direct');
  ui('#watch-photo-btn').onclick();
  assert.equal(ui('#wait-photo').hidden,false);
  assert.equal(run('camera.visible'),false);
  ui('#watch-pano-btn').onclick();
  run("onDuelMsg({t:'st',r:1,timeout:{1:true}})");
  assert.equal(run('camera.visible'),false);
  assert.equal(ui('#watch-controls').hidden,true);
  assert.equal(run('screen()'),'scr-result');
});
