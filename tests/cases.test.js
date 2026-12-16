// Dossiers du mode Enquête : cohérence des données et fonctions pures de cases.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const ctx = { console, Math, Date, Object, Array, String, Number, JSON, Infinity };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js', 'cases.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx);
const { CASES, MONUMENTS } = ctx;
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(CASES.list.length >= 6, 'au moins six dossiers');
const nos = new Set();
for (const c of CASES.list) {
  ok(MONUMENTS.some((m) => m.id === c.id), `${c.id} existe dans data.js`);
  ok(!nos.has(c.no), `${c.id} : numéro unique`); nos.add(c.no);
  ok(c.pages.length === 4, `${c.id} : 4 pièces`);
  ok(c.pages.every((p, i) => p.title && p.type && p.text && (i === 2 || p.loupe)), `${c.id} : pièces complètes avec loupe`);
  for (let s = 0; s < 3; s++) {
    const ch = CASES.stageChoices(c, s);
    ok(ch.length === 4 && new Set(ch.map((o) => o.key)).size === 4, `${c.id} étape ${s} : 4 choix distincts`);
    ok(ch.some((o) => o.key === CASES.stageAnswer(c, s)), `${c.id} étape ${s} : la bonne réponse est proposée`);
    ok(JSON.stringify(ch) === JSON.stringify(CASES.stageChoices(c, s)), `${c.id} étape ${s} : ordre stable`);
  }
  const m = MONUMENTS.find((x) => x.id === c.id);
  ok(m.cc === c.country.answer, `${c.id} : pays cohérent avec data.js`);
  ok(['hello', 'job', 'place', 'give'].every((k) => c.witness[k]), `${c.id} : témoin complet`);
}
ok(CASES.pickCase({}, () => 0).id === CASES.list[0].id, 'tirage');
const solvedAllButLast = Object.fromEntries(CASES.list.slice(0, -1).map((c) => [c.id, 1]));
ok(CASES.pickCase(solvedAllButLast, () => 0.99).id === CASES.list.at(-1).id, 'priorité aux dossiers non résolus');
ok(CASES.penaltyMs(2, 1) === 120000, 'pénalités');
ok(CASES.grade(4 * 60000).letter === 'S' && CASES.grade(20 * 60000).letter === 'C', 'grades');
ok(CASES.betterGrade({ letter: 'B', ms: 1 }, { letter: 'A', ms: 9 }).letter === 'A', 'meilleur grade gardé');
ok(CASES.dirWord(0) === 'le nord' && CASES.dirWord(95) === 'l’est' && CASES.dirWord(-45) === 'le nord-ouest', 'directions');
ok(CASES.distWord(80) === 'tout près d’ici' && CASES.distWord(420) === 'à environ 400 m d’ici', 'distances');
console.log(`ok - ${n} vérifications sur les dossiers d'enquête`);
