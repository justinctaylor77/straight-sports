// v1.7.2 "Fresh Start": client wiring (static). Behaviour is covered end to end by scripts/qa-v27.js (FS-* browser cases).
// Run: node tests/fresh-client.test.mjs
import assert from 'assert'; import fs from 'fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const idx = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAIL', name, e.message); process.exit(1); } };
t('FCL-01 live refresh clears team + schedule entries too', () => {
  const m = app.match(/const LIVE_KEYS = (\/.*\/);/); assert.ok(m); const re = eval(m[1]);
  for (const k of ['/api/scoreboard?sport=cfb', '/api/game/cfb/1', '/api/scorecard/mlb/1', '/api/team/277', '/api/schedule/team/277']) assert.ok(re.test(k), k);
  for (const k of ['/api/teams?sport=cfb', '/api/sources', '/api/news?sport=cfb']) assert.ok(!re.test(k), k);
  assert.ok(/for \(const k of mem\.keys\(\)\) if \(LIVE_KEYS\.test\(k\)\) mem\.delete\(k\);/.test(app));
});
t('FCL-02 reopen refresh on every screen: visibilitychange (>= 20 s away or live) + pageshow(persisted)', () => {
  assert.ok(/if \(refreshLive \|\| away >= 20e3\) resumeRefresh\('visible'\)/.test(app));
  assert.ok(/addEventListener\('pageshow', \(e\) => \{ if \(e\.persisted\) resumeRefresh\('pageshow'\); \}\)/.test(app));
  assert.ok(!/if \(!document\.hidden && refreshLive\) liveTick\(\)/.test(app), 'old live-only handler removed');
  assert.ok(/function resumeRefresh[\s\S]{0,400}route\(true\)/.test(app));
});
t('FCL-03 api() recognises the service worker\'s stale flag and shows the offline banner', () => {
  assert.ok(/r\.headers\.get\('X-SW-Stale'\) === '1'/.test(app) && /X-SW-Saved-At/.test(app));
  assert.ok(/Offline — showing saved data from \$\{fmtWhen/.test(app));
  assert.ok(/OFFLINE_AT = null;/.test(app) && /if \(OFFLINE_AT == null\) offlineEl\(\)\.hidden = true;/.test(app));
  assert.ok(/\.offline-note \{/.test(css));
});
t('FCL-04 "Updated <time>" on scores (team, events, golf, tennis) and the team schedule (+ basic list)', () => {
  assert.ok(/\$\{srcFoot\}\$\{updatedLine\(path, sb\)\}/.test(app));
  for (const s of ["updatedLine(sbPath(sp), eb)", "updatedLine(sbPath('golf'), gb)", "updatedLine(sbPath('tennis'), tb)", 'updatedLine(`/api/schedule/team/${encodeURIComponent(id)}`, sd)', 'updatedLine(`/api/team/${id}`, d)']) assert.ok(app.includes(s), s);
  assert.ok(/timeZoneName: 'short'/.test(app));
});
t('FCL-05 versions: package 1.8.1, SW ss-v38, ?v=38 everywhere, no ?v=32 left', () => {
  assert.strictEqual(pkg.version, '1.8.1'); assert.ok(/'ss-v38'/.test(sw));
  assert.ok(/app\.js\?v=38/.test(idx) && /styles\.css\?v=38/.test(idx) && /app\.js\?v=38/.test(sw));
  for (const f of fs.readdirSync(new URL('../public/', import.meta.url))) if (/\.(js|html)$/.test(f)) assert.ok(!/\?v=32\b/.test(fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8')), f);
});
console.log(`fresh-client.test: ${n} cases passed`);
