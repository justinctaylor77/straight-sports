// v1.7.2 "Fresh Start": server cache stale fallback is bounded (30 min), stale serves set X-Stale and log a redacted line,
// team schedule calls log status + fetchedAt. Run: node tests/fresh-cache.test.js
const assert = require('assert'); const http = require('http'); const express = require('express');
const makeCache = require('../server/cache');
let n = 0; const tests = []; const t = (name, fn) => tests.push([name, fn]);
const mkLog = () => { const L = { lines: [] }; L.warn = (...a) => L.lines.push(['warn', a.join(' ')]); L.log = (...a) => L.lines.push(['log', a.join(' ')]); L.error = (...a) => L.lines.push(['error', a.join(' ')]); return L; };
const clock = (t0 = 1_800_000_000_000) => { const c = { t: t0 }; c.now = () => c.t; return c; };

t('FC-01 fresh value is cached inside the TTL (fn runs once)', async () => {
  const c = clock(); const C = makeCache({ now: c.now, log: mkLog() }); let calls = 0;
  const f = () => { calls++; return Promise.resolve({ v: calls }); };
  assert.deepStrictEqual(await C.cached('k', 60e3, f), { v: 1 }); c.t += 30e3;
  assert.deepStrictEqual(await C.cached('k', 60e3, f), { v: 1 }); assert.strictEqual(calls, 1);
  c.t += 31e3; assert.deepStrictEqual(await C.cached('k', 60e3, f), { v: 2 });
});
t('FC-02 concurrent misses share one upstream fetch', async () => {
  const C = makeCache({ log: mkLog() }); let calls = 0;
  const f = () => new Promise((r) => setTimeout(() => r(++calls), 20));
  const [a, b] = await Promise.all([C.cached('k', 1000, f), C.cached('k', 1000, f)]);
  assert.strictEqual(a, 1); assert.strictEqual(b, 1); assert.strictEqual(calls, 1);
});
t('FC-03 upstream error within 30 min of the last good value: stale value served, request flagged, redacted log line', async () => {
  const c = clock(); const L = mkLog(); const C = makeCache({ now: c.now, log: L });
  const key = 'sg:https://api.seatgeek.com/2/events?client_id=SECRETSECRET&q=utah';
  await C.cached(key, 60e3, async () => 'good'); c.t += 20 * 60e3;
  let st;
  const v = await C.reqCtx.run({ stale: false }, async () => { const r = await C.cached(key, 60e3, async () => { throw new Error('503 https://api.seatgeek.com/2/events?client_id=SECRETSECRET'); }); st = C.reqCtx.getStore(); return r; });
  assert.strictEqual(v, 'good'); assert.strictEqual(st.stale, true); assert.strictEqual(c.t - st.staleT, 20 * 60e3);
  const line = L.lines.find((l) => /stale-serve/.test(l[1])); assert.ok(line, 'stale-serve line'); assert.ok(/ageS=1200/.test(line[1]));
  assert.ok(!/SECRETSECRET/.test(JSON.stringify(L.lines)), 'no query-string secrets in logs');
});
t('FC-04 upstream error when the last good value is older than 30 min: error thrown, entry dropped', async () => {
  const c = clock(); const L = mkLog(); const C = makeCache({ now: c.now, log: L });
  await C.cached('k', 60e3, async () => 'good'); c.t += 31 * 60e3;
  await assert.rejects(C.cached('k', 60e3, async () => { throw new Error('ESPN down'); }), /ESPN down/);
  assert.strictEqual(C.cache.has('k'), false);
  assert.ok(L.lines.some((l) => /stale-expired key=k ageS=1860/.test(l[1])));
  // and the next success is cached again normally
  assert.strictEqual(await C.cached('k', 60e3, async () => 'new'), 'new');
});
t('FC-05 exactly at the limit (30:00) is still served; one ms later is not', async () => {
  const c = clock(); const C = makeCache({ now: c.now, log: mkLog() });
  await C.cached('a', 1, async () => 'A'); c.t += 30 * 60e3;
  assert.strictEqual(await C.cached('a', 1, async () => { throw new Error('x'); }), 'A');
  const c2 = clock(); const C2 = makeCache({ now: c2.now, log: mkLog() });
  await C2.cached('a', 1, async () => 'A'); c2.t += 30 * 60e3 + 1;
  await assert.rejects(C2.cached('a', 1, async () => { throw new Error('x'); }));
});
t('FC-06 error with no previous value: thrown, nothing cached', async () => {
  const C = makeCache({ log: mkLog() });
  await assert.rejects(C.cached('k', 1000, async () => { throw new Error('boom'); }), /boom/); assert.strictEqual(C.cache.has('k'), false);
});
t('FC-07 STALE_MAX_MS default is 30 minutes', async () => { assert.strictEqual(makeCache().staleMaxMs, 30 * 60e3); });

// HTTP: X-Stale header + sched log lines through the real route wrapper
t('FC-08 route wrapper: X-Stale/X-Stale-Age only on stale serves; sched log lines with status, events, fetchedAt', async () => {
  const c = clock(); const L = mkLog(); const C = makeCache({ now: c.now, log: L }); const wrap = C.makeWrap();
  let up = true; const app = express();
  app.get('/api/schedule/team/:id', wrap(() => C.cached('ts', 60e3, async () => { if (!up) throw new Error('ESPN 500'); return { events: [1, 2, 3], fetchedAt: '2026-11-28T02:00:00.000Z' }; })));
  app.get('/api/team/:id', wrap(() => { throw Object.assign(new Error('bad team id'), { status: 400 }); }));
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    let r = await fetch(`${base}/api/schedule/team/277`); assert.strictEqual(r.status, 200); assert.strictEqual(r.headers.get('x-stale'), null);
    up = false; c.t += 5 * 60e3;
    r = await fetch(`${base}/api/schedule/team/277`); assert.strictEqual(r.status, 200); assert.strictEqual(r.headers.get('x-stale'), '1'); assert.strictEqual(r.headers.get('x-stale-age'), '300');
    assert.strictEqual((await r.json()).events.length, 3);
    c.t += 30 * 60e3; r = await fetch(`${base}/api/schedule/team/277`); assert.strictEqual(r.status, 502);
    r = await fetch(`${base}/api/team/x`); assert.strictEqual(r.status, 400);
    const s = L.lines.filter((l) => l[0] === 'log').map((l) => l[1]);
    assert.ok(s.includes('sched /api/schedule/team/277 status=200 events=3 fetchedAt=2026-11-28T02:00:00.000Z stale=0'), s.join('\n'));
    assert.ok(s.includes('sched /api/schedule/team/277 status=200 events=3 fetchedAt=2026-11-28T02:00:00.000Z stale=1'));
    assert.ok(s.includes('sched /api/schedule/team/277 status=502 events=0 fetchedAt=- stale=0'));
    assert.ok(s.includes('sched /api/team/x status=400 events=0 fetchedAt=- stale=0'));
  } finally { srv.close(); }
});
t('FC-09 server/index.js uses the shared cache module + wrapper (no private unbounded cache left)', async () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'server', 'index.js'), 'utf8');
  assert.ok(/require\('\.\/cache'\)\(\{ staleMaxMs: Number\(process\.env\.STALE_MAX_MS\) \|\| 30 \* 60e3 \}\)/.test(src));
  assert.ok(/const wrap = makeWrap\(\)/.test(src)); assert.ok(!/serve stale/.test(src) && !/async function cached/.test(src));
});

(async () => { for (const [name, fn] of tests) { try { await fn(); n++; } catch (e) { console.error('FAIL', name, e.message); process.exit(1); } } console.log(`fresh-cache.test: ${n} cases passed`); })();
