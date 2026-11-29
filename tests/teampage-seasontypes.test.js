// v1.7.2 "Fresh Start": /api/team/<id> (the app's basic-list fallback) reads ESPN's default schedule plus seasontype=2 and
// seasontype=3, deduped and sorted, like /api/schedule/team. Offline mocks only. Run: node tests/teampage-seasontypes.test.js
const assert = require('assert');
const makeCache = require('../server/cache');
const ev = (id, date, state, extra = {}) => ({ id, date, name: `G${id}`, shortName: `G${id}`, competitions: [{ status: { type: { state, shortDetail: state, completed: state === 'post' } },
  competitors: [{ homeAway: 'home', team: { id: '277', displayName: 'West Virginia', abbreviation: 'WVU' }, score: '1' }, { homeAway: 'away', team: { id: '254', displayName: 'Utah', abbreviation: 'UTAH' }, score: '2' }] }], ...extra });
function mk(routes) {
  const seen = []; const { cached, cache } = makeCache({ log: { warn() {}, log() {}, error() {} } });
  const fetchJSON = async (u) => { seen.push(u); for (const [re, v] of routes) if (re.test(u)) { if (v instanceof Error) throw v; return JSON.parse(JSON.stringify(v)); } return {}; };
  return { SP: require('../server/sports')({ cached, cache, fetchJSON }), seen };
}
const team = { team: { id: '277', displayName: 'West Virginia Mountaineers', abbreviation: 'WVU', location: 'West Virginia', name: 'Mountaineers', record: { items: [{ summary: '6-6', stats: [] }] } } };
let n = 0; const tests = []; const t = (name, fn) => tests.push([name, fn]);

t('TP-01 games missing from ESPN\'s default list but present in seasontype=2 / 3 are included, deduped, date-sorted', async () => {
  const { SP, seen } = mk([
    [/teams\/277\/schedule\?seasontype=2$/, { events: [ev('8', '2026-11-08T02:30Z', 'post'), ev('14', '2026-11-14T20:30Z', 'post'), ev('21', '2026-11-21T18:00Z', 'post'), ev('28', '2026-11-28T02:00Z', 'in')] }],
    [/teams\/277\/schedule\?seasontype=3$/, { events: [ev('99', '2026-12-27T20:00Z', 'pre')] }],
    [/teams\/277\/schedule$/, { events: [ev('28', '2026-11-28T02:00Z', 'in'), ev('8', '2026-11-08T02:30Z', 'post')] }], // default list missing Nov 14 + Nov 21
    [/teams\/277$/, team],
  ]);
  const d = await SP.teamPage('277');
  assert.deepStrictEqual(d.schedule.map((e) => e.id), ['8', '14', '21', '28', '99']);
  assert.deepStrictEqual(d.schedule.map((e) => e.state), ['post', 'post', 'post', 'in', 'pre']);
  assert.ok(seen.some((u) => /schedule\?seasontype=2$/.test(u)) && seen.some((u) => /schedule\?seasontype=3$/.test(u)) && seen.some((u) => /schedule$/.test(u)));
  assert.ok(!isNaN(Date.parse(d.fetchedAt)), 'fetchedAt is an ISO time');
});
t('TP-02 a failing seasontype=2/3 call does not break the page (default list still used)', async () => {
  const { SP } = mk([[/seasontype=2$/, new Error('500')], [/seasontype=3$/, new Error('500')], [/teams\/277\/schedule$/, { events: [ev('8', '2026-11-08T02:30Z', 'post')] }], [/teams\/277$/, team]]);
  const d = await SP.teamPage('277'); assert.deepStrictEqual(d.schedule.map((e) => e.id), ['8']);
});
t('TP-03 NFL team uses the same merge (namespaced id)', async () => {
  const { SP } = mk([[/nfl\/teams\/21\/schedule\?seasontype=2$/, { events: [ev('1', '2026-09-13T17:00Z', 'post'), ev('2', '2026-11-26T21:30Z', 'post')] }], [/nfl\/teams\/21\/schedule\?seasontype=3$/, { events: [ev('3', '2027-01-16T21:30Z', 'pre')] }], [/nfl\/teams\/21\/schedule$/, { events: [ev('1', '2026-09-13T17:00Z', 'post')] }], [/nfl\/teams\/21$/, team]]);
  const d = await SP.teamPage('nfl:21'); assert.deepStrictEqual(d.schedule.map((e) => e.id), ['1', '2', '3']);
});
t('TP-04 /api/schedule/team (people.js) also stamps fetchedAt', async () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'server', 'people.js'), 'utf8'); assert.ok(/events, fetchedAt: new Date\(\)\.toISOString\(\) \}/.test(src));
});

(async () => { for (const [name, fn] of tests) { try { await fn(); n++; } catch (e) { console.error('FAIL', name, e.stack); process.exit(1); } } console.log(`teampage-seasontypes.test: ${n} cases passed`); })();
