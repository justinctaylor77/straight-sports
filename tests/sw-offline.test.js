// v1.7.2 "Fresh Start": service worker API handling with a simulated network (online / offline / server error) in a VM.
// A saved /api copy is used only on a network error, only if <= 6 h old, and always flagged (X-SW-Stale + X-SW-Saved-At).
// Run: node tests/sw-offline.test.js
const assert = require('assert'); const fs = require('fs'); const path = require('path'); const vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');
const ORIGIN = 'https://straight-sports.test';
function loadSW({ net, clock }) {
  const stores = new Map(); const handlers = {};
  const keyOf = (r) => (typeof r === 'string' ? new URL(r, ORIGIN).href : r.url);
  const caches = {
    async open(name) { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name);
      return { async put(r, res) { m.set(keyOf(r), { body: await res.arrayBuffer(), status: res.status, headers: [...res.headers] }); },
        async match(r) { const x = m.get(keyOf(r)); return x ? new Response(x.body.slice(0), { status: x.status, headers: x.headers }) : undefined; },
        async delete(r) { return m.delete(keyOf(r)); }, async add() {} }; },
    async match(r) { for (const m of stores.values()) { const x = m.get(keyOf(r)); if (x) return new Response(x.body.slice(0), { status: x.status, headers: x.headers }); } },
    async keys() { return [...stores.keys()]; }, async delete(k) { return stores.delete(k); },
  };
  const RealDate = Date; class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [clock.t])); } static now() { return clock.t; } }
  const ctx = { self: { addEventListener: (t, f) => (handlers[t] = f), skipWaiting() {}, clients: { claim() {} } }, caches, fetch: (req) => net(req), location: { origin: ORIGIN },
    URL, Request, Response, Headers, Promise, JSON, Date: FakeDate, console };
  vm.runInNewContext(SRC, ctx, { filename: 'sw.js' });
  const fire = (url) => { let p = null; handlers.fetch({ request: new Request(ORIGIN + url), respondWith: (x) => (p = x) }); return p; };
  return { fire, stores, ctx };
}
const okJSON = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
const H = 3600e3;
let n = 0; const tests = []; const t = (name, fn) => tests.push([name, fn]);

t('SW-01 version is ss-v38', async () => { assert.ok(/const VERSION = 'ss-v38';/.test(SRC)); });
t('SW-02 online: network response returned as-is and saved with X-SW-Saved-At', async () => {
  const clock = { t: Date.parse('2026-11-27T20:00:00Z') }; const sw = loadSW({ clock, net: async () => okJSON({ events: [1, 2] }) });
  const r = await sw.fire('/api/schedule/team/277'); assert.strictEqual(r.status, 200); assert.strictEqual(r.headers.get('X-SW-Stale'), null);
  assert.deepStrictEqual(await r.json(), { events: [1, 2] });
  const saved = [...sw.stores.get('ss-v38').values()][0]; assert.ok(saved); assert.strictEqual(new Map(saved.headers).get('x-sw-saved-at'), '2026-11-27T20:00:00.000Z');
});
for (const p of ['/api/schedule/team/277', '/api/team/277', '/api/scoreboard?sport=cfb', '/api/game/cfb/401856880']) {
  t(`SW-03 offline within 6 h (${p}): saved copy served FLAGGED stale with its saved time`, async () => {
    const clock = { t: Date.parse('2026-11-27T20:00:00Z') }; let online = true;
    const sw = loadSW({ clock, net: async () => { if (!online) throw new TypeError('Failed to fetch'); return okJSON({ ok: p }); } });
    await (await sw.fire(p)).text(); online = false; clock.t += 2 * H;
    const r = await sw.fire(p); assert.strictEqual(r.status, 200); assert.strictEqual(r.headers.get('X-SW-Stale'), '1');
    assert.strictEqual(r.headers.get('X-SW-Saved-At'), '2026-11-27T20:00:00.000Z'); assert.deepStrictEqual(await r.json(), { ok: p });
  });
}
t('SW-04 offline with a copy older than 6 h: 503 {error:"offline"} and the old copy is deleted', async () => {
  const clock = { t: Date.parse('2026-11-08T20:00:00Z') }; let online = true;
  const sw = loadSW({ clock, net: async () => { if (!online) throw new TypeError('Failed to fetch'); return okJSON({ events: ['Nov 8'] }); } });
  await (await sw.fire('/api/schedule/team/277')).text(); online = false; clock.t = Date.parse('2026-11-28T02:30:00Z'); // the WVU-at-Utah night
  const r = await sw.fire('/api/schedule/team/277'); assert.strictEqual(r.status, 503); assert.deepStrictEqual(await r.json(), { error: 'offline' });
  assert.strictEqual(sw.stores.get('ss-v38').size, 0);
});
t('SW-05 offline at 6 h exactly is served; 6 h + 1 s is not', async () => {
  const clock = { t: Date.parse('2026-11-27T20:00:00Z') }; let online = true;
  const sw = loadSW({ clock, net: async () => { if (!online) throw new TypeError('x'); return okJSON({ a: 1 }); } });
  await (await sw.fire('/api/team/277')).text(); online = false; clock.t += 6 * H;
  assert.strictEqual((await sw.fire('/api/team/277')).status, 200); clock.t += 1000; assert.strictEqual((await sw.fire('/api/team/277')).status, 503);
});
t('SW-06 offline with no saved copy: 503 offline', async () => {
  const sw = loadSW({ clock: { t: Date.now() }, net: async () => { throw new TypeError('x'); } });
  const r = await sw.fire('/api/scoreboard?sport=nfl'); assert.strictEqual(r.status, 503); assert.strictEqual((await r.json()).error, 'offline');
});
t('SW-07 a pre-1.7.2 copy (no X-SW-Saved-At) is never served offline', async () => {
  const clock = { t: Date.now() }; const sw = loadSW({ clock, net: async () => { throw new TypeError('x'); } });
  const c = await sw.ctx.caches.open('ss-v38'); await c.put(ORIGIN + '/api/team/277', okJSON({ old: true }));
  const r = await sw.fire('/api/team/277'); assert.strictEqual(r.status, 503);
});
t('SW-08 server error (502 during a cold start) is passed through and NOT saved; the earlier good copy is not served', async () => {
  const clock = { t: Date.now() }; let mode = 'ok';
  const sw = loadSW({ clock, net: async () => (mode === 'ok' ? okJSON({ good: 1 }) : new Response('{"error":"x"}', { status: 502 })) });
  await (await sw.fire('/api/team/277')).text(); mode = '502';
  const r = await sw.fire('/api/team/277'); assert.strictEqual(r.status, 502); assert.strictEqual(r.headers.get('X-SW-Stale'), null);
  const saved = [...sw.stores.get('ss-v38').values()]; assert.strictEqual(saved.length, 1); assert.deepStrictEqual(JSON.parse(Buffer.from(saved[0].body).toString()), { good: 1 });
});
t('SW-09 /api/sync is never intercepted', async () => {
  const sw = loadSW({ clock: { t: Date.now() }, net: async () => okJSON({}) }); assert.strictEqual(sw.fire('/api/sync/status'), null);
});
t('SW-10 a later successful fetch replaces the saved copy and its time', async () => {
  const clock = { t: Date.parse('2026-11-27T20:00:00Z') }; let v = 1; let online = true;
  const sw = loadSW({ clock, net: async () => { if (!online) throw new TypeError('x'); return okJSON({ v }); } });
  await (await sw.fire('/api/team/277')).text(); clock.t += H; v = 2; await (await sw.fire('/api/team/277')).text(); online = false; clock.t += 60e3;
  const r = await sw.fire('/api/team/277'); assert.strictEqual(r.headers.get('X-SW-Saved-At'), '2026-11-27T21:00:00.000Z'); assert.deepStrictEqual(await r.json(), { v: 2 });
});

(async () => { for (const [name, fn] of tests) { try { await fn(); n++; } catch (e) { console.error('FAIL', name, e.stack); process.exit(1); } } console.log(`sw-offline.test: ${n} cases passed`); })();
