// v1.8.0 Bowl Tracker: server/bowls.js (ESPN postseason -> JT Top 25 rows, record line, live / postponed / canceled, id matching, cache window, sample flag).
// Run: node tests/bowls.test.js. Uses ESPN's real postseason scoreboard as saved on 2026-12-06 and a SYNTHETIC full-matchup fixture (scripts/make-bowls-fixture.js).
const assert = require('assert'); const fs = require('fs'); const path = require('path');
const B = require('../server/bowls'); const { makeResolver } = require('../server/teamResolve');
const FX = path.join(__dirname, 'fixtures'); const J = (f) => JSON.parse(fs.readFileSync(path.join(FX, f), 'utf8'));
const teams = J('teams-2026-10-28.json').cfb; const resolve = makeResolver(teams);
const DIR = path.join(__dirname, '..', 'data', 'grok-top25'); const runs = fs.readdirSync(DIR).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')));
const info = (t) => (t ? { id: t.id, name: t.name, short: t.short, abbr: t.abbr, color: t.color, logo: `l${t.id}`, logoDark: `d${t.id}`, conference: t.conference } : null);
const jtOf = (run) => ({ ...run, ranks: run.ranks.map((r) => ({ ...r, info: info(resolve(r.team, run.teams && run.teams[r.team] && run.teams[r.team].espnId)) })) });
const slotsOf = (d) => d.events.map(B.slotOf).sort((a, b) => a.date.localeCompare(b.date));
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAIL', name); throw e; } };
const latest = jtOf(JSON.parse(fs.readFileSync(path.join(DIR, 'latest.json'), 'utf8')));
const PIN = jtOf(JSON.parse(fs.readFileSync(path.join(DIR, '2026-11-29.json'), 'utf8'))); // pinned 25-team run: exact record math must not move when a new weekly run lands
const N = latest.ranks.length; // 25 or 35: the tracker follows however many teams the latest run ranks

t('BW-01 every team in every saved JT Top 25 run resolves to its ESPN id (so game matching by id covers all 25 each week)', () => {
  assert.ok(runs.length >= 7);
  for (const run of runs) for (const r of run.ranks) {
    const id = run.teams && run.teams[r.team] && run.teams[r.team].espnId; assert.ok(id, `${run.date} ${r.team}: no stored ESPN id`);
    const byId = resolve(r.team, id); assert.ok(byId && String(byId.id) === String(id), `${run.date} ${r.team}: id ${id} -> ${byId && byId.id}`);
    const byName = resolve(r.team); assert.ok(byName && String(byName.id) === String(id), `${run.date} ${r.team}: name resolves to ${byName && byName.id}, expected ${id}`);
  }
  const l = latest.ranks; assert.ok(l.length >= 25); assert.ok(l.every((r) => r.info && r.info.id)); // latest run (25 or 35 teams): every team has an id
});
t('BW-02 ESPN as of 2026-12-06: 47 slots, only 2 have teams, none is a JT team -> every ranked team (all of the latest run) is a placeholder, no record yet', () => {
  const slots = slotsOf(J('bowls-espn-real-2026-12-06.json')); assert.strictEqual(slots.length, 47);
  assert.strictEqual(slots.filter((s) => s.a || s.b).length, 2);
  const p = B.assemble({ jt: latest, slots, fetchedAt: 'x' });
  assert.strictEqual(p.realMatched, 0); assert.strictEqual(p.rows.length, N); assert.ok(p.rows.every((r) => r.game.placeholder && r.game.state === 'pre'));
  assert.deepStrictEqual([p.summary.w, p.summary.l, p.summary.played, p.summary.live, p.anyLive], [0, 0, 0, 0, false]); assert.deepStrictEqual(p.unresolved, []);
  assert.strictEqual(p.calendarCount, 47); assert.ok(slots.some((s) => s.cfp) && slots.every((s) => s.network !== undefined));
});
const fx = slotsOf(J('bowls-espn-fixture.json')); const P = B.assemble({ jt: PIN, slots: fx, fetchedAt: 'x' }); const row = (nm) => P.rows.find((r) => r.team === nm);
t('BW-03 JT-vs-JT game (Texas v Tennessee) shows on both rows, each with the other\'s JT rank; one W and one L', () => {
  const tn = row('Tennessee').game; assert.strictEqual(tn.result, 'L'); assert.deepStrictEqual(tn.score, { us: 24, them: 27 }); assert.strictEqual(tn.opp.jtRank, 5); assert.ok(tn.cfp);
  const tx = row('Texas').game.earlier[0]; assert.strictEqual(tx.result, 'W'); assert.deepStrictEqual(tx.score, { us: 27, them: 24 }); assert.strictEqual(tx.opp.jtRank, 8);
});
t('BW-04 CFP team with several games: the row shows the live game, earlier results are listed, and every final counts', () => {
  const x = row('Texas').game; assert.ok(x.live && x.state === 'in'); assert.strictEqual(x.opp.short, 'Utah'); assert.strictEqual(x.opp.jtRank, 1); assert.deepStrictEqual(x.score, { us: 10, them: 14 }); assert.strictEqual(x.earlier.length, 1);
  const u = row('Utah').game; assert.ok(u.live); assert.deepStrictEqual(u.score, { us: 14, them: 10 }); assert.strictEqual(u.result, null); assert.strictEqual(u.network, 'TNT / truTV'); assert.strictEqual(u.detail, '4:12 - 3rd');
});
t('BW-05 record line: 4-3 (Top 12: 1-2), beat a higher-ranked opponent: 2 (JT rank when the opponent is in the JT list, else the ESPN poll rank)', () => {
  const s = P.summary; assert.deepStrictEqual([s.w, s.l, s.played], [4, 3, 7]); assert.deepStrictEqual(s.top12, { w: 1, l: 2 }); assert.strictEqual(s.beatHigher, 2);
  assert.ok(row('Oregon').finals[0].opp.jtRank === 6 && row('Houston').finals[0].opp.rank === 20 && row('Houston').finals[0].opp.jtRank === null); // the two "higher" wins
  assert.strictEqual(row('Texas').finals[0].result, 'W'); // Texas (5) over Tennessee (8): not higher
  assert.strictEqual(row('Louisville').game.result, 'W'); assert.strictEqual(row('Alabama').game.result, 'L'); // lost to ESPN #22 (lower than JT 13): a loss, not "higher"
  assert.strictEqual(s.live, 3); assert.ok(P.anyLive); // Utah and Texas (same game) + LSU
});
t('BW-06 postponed and canceled games are flagged, have no score or result, and never count', () => {
  const by = row('BYU').game, os = row('Ohio State').game;
  assert.strictEqual(by.state, 'postponed'); assert.strictEqual(by.score, null); assert.strictEqual(by.result, null);
  assert.strictEqual(os.state, 'canceled'); assert.strictEqual(os.score, null); assert.strictEqual(os.result, null);
  assert.deepStrictEqual([P.summary.postponed, P.summary.canceled], [1, 1]);
});
t('BW-07 a JT team whose opponent is still TBD gets its game (bowl, date, TV, venue) with opponent TBD; teams ESPN has not listed stay placeholders', () => {
  const m = row('Miami').game; assert.ok(!m.placeholder); assert.strictEqual(m.opp.short, 'TBD'); assert.ok(/Peach Bowl/.test(m.bowl) && m.venue === 'Mercedes-Benz Stadium');
  for (const nm of ['Florida', 'USC', 'Ole Miss', 'Indiana', 'Boise State', 'Liberty', 'UCLA', 'Texas Tech']) assert.ok(row(nm).game.placeholder, nm);
  assert.strictEqual(P.realMatched, 17);
});
t('BW-08 stateOf maps ESPN statuses (final, live, scheduled, postponed, canceled, "post but never completed")', () => {
  const S = (name, state, completed) => ({ type: { name, state, completed } });
  assert.strictEqual(B.stateOf(S('STATUS_FINAL', 'post', true)), 'post'); assert.strictEqual(B.stateOf(S('STATUS_IN_PROGRESS', 'in', false)), 'in'); assert.strictEqual(B.stateOf(S('STATUS_HALFTIME', 'in', false)), 'in');
  assert.strictEqual(B.stateOf(S('STATUS_SCHEDULED', 'pre', false)), 'pre'); assert.strictEqual(B.stateOf(S('STATUS_POSTPONED', 'post', false)), 'postponed'); assert.strictEqual(B.stateOf(S('STATUS_CANCELED', 'post', false)), 'canceled');
  assert.strictEqual(B.stateOf(S('STATUS_WEIRD', 'post', false)), 'canceled'); assert.strictEqual(B.stateOf(undefined), 'pre');
});
t('BW-09 server cache window: 10 s while a game is live / about to start / overdue, otherwise 3 minutes', () => {
  const now = Date.parse('2026-12-31T00:00:00Z'); const mk = (state, date) => ({ state, date });
  assert.strictEqual(B.ttlFor(null, now), 0);
  assert.strictEqual(B.ttlFor([mk('in', '2026-12-30T22:00Z')], now), 10e3);
  assert.strictEqual(B.ttlFor([mk('pre', '2026-12-31T00:10Z')], now), 10e3);   // starts in 10 min
  assert.strictEqual(B.ttlFor([mk('pre', '2026-12-30T23:00Z')], now), 10e3);   // kickoff passed, ESPN still "pre"
  assert.strictEqual(B.ttlFor([mk('pre', '2026-12-31T05:00Z')], now), 180e3);  // hours away
  assert.strictEqual(B.ttlFor([mk('post', '2026-12-30T20:00Z'), mk('pre', '2026-12-26T20:00Z')], now), 180e3); // long-passed pre (e.g. never played): not "hot"
});
(async () => {
  const mkB = (jt = latest) => B({ cached: async (k, ttl, fn) => fn(), fetchJSON: async () => J('bowls-espn-real-2026-12-06.json'), getJt: async () => jt });
  delete process.env.BOWLS_SAMPLE; const off = await mkB().build({ sample: true }); assert.strictEqual(off.sample, false); assert.ok(off.rows.length === N && off.rows.every((r) => r.game.placeholder));
  process.env.BOWLS_SAMPLE = '1'; const on = await mkB().build({ sample: true }); assert.strictEqual(on.sample, true); assert.ok(on.rows.every((r) => r.game.sample)); assert.ok(on.summary.played > 0);
  delete process.env.BOWLS_SAMPLE; n++;
  process.env.BOWLS_FIXTURE = path.join(FX, 'bowls-espn-fixture.json'); const fxp = await mkB(PIN).build({}); delete process.env.BOWLS_FIXTURE;
  assert.strictEqual(fxp.realMatched, P.realMatched); assert.deepStrictEqual(fxp.summary, P.summary); n++; // BW-11 fixture hook == pure assemble
  const stale = B.assemble({ jt: { ...PIN, ranks: PIN.ranks.map((r, i) => (i === 3 ? { ...r, info: null } : r)) }, slots: fx, fetchedAt: 'x' });
  assert.deepStrictEqual(stale.unresolved, ['Miami']); assert.ok(stale.rows[3].game.placeholder); n++; // BW-12 unresolved team never matches by guess

  // BW-13: a 35-team run (Top 25 + ranks 26-35). Same fixture; the "higher-ranked" rule now counts by JT rank across all 35.
  const more = [['Kentucky', '96'], ['Tulane', '2655'], ['Pittsburgh', '221'], ['Penn State', '213'], ['Illinois', '356'], ['Memphis', '235'], ['Kansas State', '2306'], ['Washington', '264'], ['Missouri', '142'], ['Nebraska', '158']];
  const ext = { ...PIN, ranks: [...PIN.ranks, ...more.map(([nm, id], i) => ({ rank: 26 + i, team: nm, record: '7-5', info: info(resolve(nm, id)) }))] };
  assert.ok(ext.ranks.every((r) => r.info && r.info.id), 'all 10 extra teams resolve');
  const E = B.assemble({ jt: ext, slots: fx, fetchedAt: 'x' }); const er = (nm) => E.rows.find((r) => r.team === nm);
  assert.strictEqual(E.rows.length, 35); assert.strictEqual(E.realMatched, 17 + 8); // the 8 extra teams that have fixture games (Missouri, Nebraska have none)
  assert.strictEqual(er('Missouri').game.placeholder, true); assert.strictEqual(er('Nebraska').game.placeholder, true);
  assert.strictEqual(er('Houston').finals[0].opp.jtRank, 27); assert.strictEqual(er('Houston').finals[0].opp.rank, 20); // Tulane is now JT #27: the JT rank wins over its ESPN rank 20
  assert.strictEqual(er('Pittsburgh').game.result, 'W'); assert.strictEqual(er('Pittsburgh').game.opp.jtRank, 13); assert.strictEqual(er('Tulane').game.result, 'L'); assert.strictEqual(er('Kentucky').game.result, 'L');
  const s = E.summary; assert.deepStrictEqual([s.w, s.l, s.played], [5, 5, 10]); assert.deepStrictEqual(s.top12, { w: 1, l: 2 });
  assert.strictEqual(s.beatHigher, 2); // Oregon (14) over Wake (6) and Pittsburgh (28) over Alabama (13); Houston (24) over Tulane is NOT one now (Tulane is JT 27, though ESPN has it #20)
  assert.deepStrictEqual([s.live, s.postponed, s.canceled], [4, 2, 2]); assert.strictEqual(s.total, 35); n++;
  // BW-14: an extra team that is the only JT team in its game still counts on its own row
  assert.strictEqual(er('Illinois').game.live, true); assert.strictEqual(er('Illinois').game.opp.jtRank, 19); n++;
  console.log(`bowls.test.js: ${n} checks passed`);
})().catch((e) => { console.error(e); process.exit(1); });
