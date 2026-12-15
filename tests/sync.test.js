const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../sync.js'), 'utf8')
  .replace(/import\([^)]*firebase-app\.js[^)]*\)/, 'Promise.resolve(globalThis.app)')
  .replace(/import\([^)]*firebase-auth\.js[^)]*\)/, 'Promise.resolve(globalThis.au)');

async function device(best, fetch, connected = true) {
  const elements = {}, events = {};
  const $ = id => elements[id] ||= { classList: { toggle() {} }, addEventListener() {} };
  const storage = { best: JSON.stringify(best), 'superspot.apiKey': 'local-only' };
  if (connected) storage['superspot.mon.cloudOwner'] = 'uid';
  const user = { uid: 'uid', getIdToken: async () => 'token' };
  vm.runInNewContext(source, {
    $, window: {}, document: { addEventListener() {} },
    addEventListener: (key, fn) => { events[key] = fn; },
    localStorage: { getItem: k => storage[k], setItem: (k,v) => { storage[k] = v; } },
    sessionStorage: { getItem() {}, removeItem() {} },
    BEST_KEY: 'best', MONUMENTS: ['a','b','c'].map(id => ({ id })), renderDex() {},
    app: { initializeApp() {} },
    au: { getAuth: () => ({}), getRedirectResult() {}, onAuthStateChanged: (_,fn) => fn(user) },
    fetch
  });
  await new Promise(resolve => setImmediate(resolve));
  return { read: () => JSON.parse(storage.best), sync: $('#sync-now').onclick,
    status: () => $('#cloud-state').textContent, events };
}

test('PC et mobile gardent les records après une écriture concurrente', async () => {
  let version = 1, conflict = true;
  const fields = { data: { stringValue: 'CarDex' }, showcase: { stringValue: 'photos' } };
  const calls = [];
  async function server(url, options) {
    const params = new URL(url).searchParams;
    calls.push({ params, ...options });
    if (options.method === 'PATCH') {
      if (conflict) {
        conflict = false;
        fields.monuments = { stringValue: '{"c":500}' };
        version++;
        return { status: 409, ok: false };
      }
      Object.assign(fields, JSON.parse(options.body).fields);
      version++;
    }
    return { status: 200, ok: true, json: async () => ({ fields, updateTime: String(version) }) };
  }
  const pc = await device({a:100,b:300}, server);
  const mobile = await device({a:200,b:100}, server);
  await pc.sync();
  const expected = {a:100,b:100,c:500};
  assert.deepEqual(pc.read(), expected);
  assert.deepEqual(mobile.read(), expected);
  assert.deepEqual(JSON.parse(fields.monuments.stringValue), expected);
  const writes = calls.filter(c => c.method === 'PATCH');
  assert.deepEqual(writes.map(c => c.params.get('currentDocument.updateTime')), ['1','2','3']);
  for (const c of writes) {
    assert.equal(c.params.get('updateMask.fieldPaths'), 'monuments');
    assert.deepEqual(Object.keys(JSON.parse(c.body).fields), ['monuments']);
    assert.ok(!c.body.includes('local-only'));
  }
  assert.equal(fields.data.stringValue, 'CarDex');
  assert.equal(fields.showcase.stringValue, 'photos');
});

test('Sans connexion ou en cas de refus, les records locaux restent disponibles', async () => {
  let count = 0;
  const denied = async () => { count++; return { status: 403, ok: false }; };
  const local = await device({a:100}, denied, false);
  await local.events['monuments-record']();
  assert.equal(count, 0);
  const pc = await device({b:200}, denied);
  assert.equal(count, 1);
  assert.deepEqual(pc.read(), {b:200});
  assert.match(pc.status(), /refusée/);
});
