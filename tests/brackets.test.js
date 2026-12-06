// v1.8.1 official CFP bracket (server/brackets.js): built from ESPN's CFP seedings + postseason scoreboard, never a projection.
// Uses ESPN's real data as saved on Selection Day (2026-12-06) plus edited copies for results. Run: node tests/brackets.test.js
const assert = require('assert'); const fs = require('fs'); const path = require('path');
const BR = require('../server/brackets'); const BW = require('../server/bowls'); const { makeResolver } = require('../server/teamResolve');
const FX = path.join(__dirname, 'fixtures'); const J = (f) => JSON.parse(fs.readFileSync(path.join(FX, f), 'utf8'));
const REAL = J('cfp-espn-real-2026-12-06.json'); const teams = J('teams-2026-10-28.json').cfb;
const seedings = REAL.rankings.find((r) => r.type === 'tournament'); const committee = REAL.rankings.find((r) => r.type === 'cfp');
const clone = (x) => JSON.parse(JSON.stringify(x));
const build = (events = REAL.events, sd = seedings) => BR.buildOfficial({ seedings: sd, teams, events });
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAIL', name); throw e; } };
const nm = (side) => (side.team ? `${side.team.seed}${side.team.short}` : side.placeholder);

t('BR-01 field = ESPN seedings: Georgia, Utah, Notre Dame, Wake Forest byes; Boise State (outside the committee top 25) is the 12 seed, not USC', () => {
  const b = build(); assert.deepStrictEqual(b.seeds.map((s) => s.short), ['Georgia', 'Utah', 'Notre Dame', 'Wake Forest', 'Texas', 'Tennessee', 'Miami', 'BYU', 'Indiana', 'Texas Tech', 'Iowa', 'Boise State']);
  assert.deepStrictEqual(b.seeds.map((s) => s.bye), [true, true, true, true, ...Array(8).fill(false)]);
  assert.ok(!b.seeds.some((s) => s.short === 'USC')); assert.strictEqual(committee.ranks[11].team.location, 'USC'); // the committee's #12 is the first team out
});
t('BR-02 first round: 8 BYU v 9 Indiana (Fri Dec 18, 8 PM ET, ESPN, Provo), 6 Tennessee v 11 Iowa, 5 Texas v 12 Boise State, 7 Miami v 10 Texas Tech (Dec 19), higher seed hosts', () => {
  const g = Object.fromEntries(build().firstRound.map((x) => [x.id, x]));
  assert.deepStrictEqual(g['R1-8v9'].sides.map(nm), ['8BYU', '9Indiana']); assert.strictEqual(g['R1-8v9'].date, '2026-12-19T01:00Z'); assert.strictEqual(g['R1-8v9'].network, 'ESPN'); assert.strictEqual(g['R1-8v9'].city, 'Provo, UT');
  assert.deepStrictEqual(g['R1-6v11'].sides.map(nm), ['6Tennessee', '11Iowa']); assert.strictEqual(g['R1-6v11'].network, 'ABC / ESPN'); assert.strictEqual(g['R1-6v11'].venue, 'Neyland Stadium');
  assert.deepStrictEqual(g['R1-5v12'].sides.map(nm), ['5Texas', '12Boise State']); assert.strictEqual(g['R1-5v12'].date, '2026-12-19T20:30Z'); assert.strictEqual(g['R1-5v12'].network, 'TNT / TBS / truTV');
  assert.deepStrictEqual(g['R1-7v10'].sides.map(nm), ['7Miami', '10Texas Tech']); assert.strictEqual(g['R1-7v10'].date, '2026-12-20T00:30Z');
  assert.ok(Object.values(g).every((x) => x.sides[0].home && !x.sides[1].home && x.listed && x.state === 'pre'));
});
t('BR-03 quarterfinals: Peach 1 Georgia, Rose 4 Wake Forest, Cotton 3 Notre Dame, Fiesta 2 Utah, each v the winner of its first-round game; dates, times, TV', () => {
  const q = Object.fromEntries(build().quarterfinals.map((x) => [x.id, x]));
  assert.deepStrictEqual(q['QF-1'].sides.map(nm), ['1Georgia', 'Winner of BYU v Indiana']); assert.strictEqual(q['QF-1'].bowl, 'Peach Bowl'); assert.strictEqual(q['QF-1'].date, '2027-01-01T21:00Z'); assert.strictEqual(q['QF-1'].network, 'ABC / ESPN');
  assert.deepStrictEqual(q['QF-4'].sides.map(nm), ['4Wake Forest', 'Winner of Texas v Boise State']); assert.strictEqual(q['QF-4'].bowl, 'Rose Bowl'); assert.strictEqual(q['QF-4'].date, '2027-01-02T01:00Z'); assert.strictEqual(q['QF-4'].network, 'ESPN');
  assert.deepStrictEqual(q['QF-3'].sides.map(nm), ['3Notre Dame', 'Winner of Tennessee v Iowa']); assert.strictEqual(q['QF-3'].bowl, 'Cotton Bowl'); assert.strictEqual(q['QF-3'].date, '2027-01-01T17:00Z');
  assert.deepStrictEqual(q['QF-2'].sides.map(nm), ['2Utah', 'Winner of Miami v Texas Tech']); assert.strictEqual(q['QF-2'].bowl, 'Fiesta Bowl'); assert.strictEqual(q['QF-2'].date, '2026-12-31T00:30Z'); assert.strictEqual(q['QF-2'].city, 'Glendale, AZ');
});
t('BR-04 semifinals (Orange = Peach winner v Rose winner; Sugar = Fiesta winner v Cotton winner) and the Jan 25 title game at Allegiant Stadium', () => {
  const b = build(); const [o, s] = b.semifinals;
  assert.strictEqual(o.bowl, 'Orange Bowl'); assert.deepStrictEqual(o.sides.map(nm), ['Winner of Peach Bowl', 'Winner of Rose Bowl']); assert.deepStrictEqual(o.feeds, ['QF-1', 'QF-4']); assert.strictEqual(o.date, '2027-01-15T00:30Z');
  assert.strictEqual(s.bowl, 'Sugar Bowl'); assert.deepStrictEqual(s.sides.map(nm), ['Winner of Fiesta Bowl', 'Winner of Cotton Bowl']); assert.deepStrictEqual(s.feeds, ['QF-2', 'QF-3']); assert.strictEqual(s.network, 'ABC / ESPN');
  assert.deepStrictEqual(b.final.sides.map(nm), ['Winner of Orange Bowl', 'Winner of Sugar Bowl']); assert.strictEqual(b.final.venue, 'Allegiant Stadium'); assert.strictEqual(b.final.date, '2027-01-26T00:30Z');
  assert.deepStrictEqual(b.counts, { games: 11, listed: 11, final: 0, live: 0 });
});
t('BR-05 tags: Boise State = Group of 6 auto bid, Notre Dame = auto bid; no one else is labeled (no guessed champions)', () => {
  const b = build(); assert.deepStrictEqual(b.seeds.filter((s) => s.label).map((s) => [s.short, s.type]), [['Notre Dame', 'nd'], ['Boise State', 'g6']]);
  const tm = teams.map((x) => x); assert.ok(tm.find((x) => x.id === '68'));
});
t('BR-06 the two ESPN sources agree on Selection Day; a disagreement is reported, not hidden', () => {
  assert.deepStrictEqual(build().verified, { seedings: true, games: 11, agree: true, notes: [] });
  const ev = clone(REAL.events); const g = ev.find((e) => /Fiesta/.test(JSON.stringify(e.competitions[0].notes))); g.competitions[0].competitors.find((c) => c.team.id === '254').team.id = '2633';
  assert.strictEqual(build(ev).verified.agree, false);
});
t('BR-07 no seedings but all 12 seeds on the games: field comes from the games; neither -> null ("not released")', () => {
  const b = build(REAL.events, null); assert.ok(b && b.seeds.length === 12 && b.seeds[11].short === 'Boise State' && b.verified.seedings === false);
  assert.strictEqual(BR.buildOfficial({ seedings: null, teams, events: [] }), null);
  const pre = clone(REAL.events).map((e) => { e.competitions[0].competitors.forEach((c) => { c.team = { id: '-2', displayName: 'TBD' }; c.curatedRank = { current: 99 }; }); return e; });
  assert.strictEqual(BR.buildOfficial({ seedings: null, teams, events: pre }), null);
});
t('BR-08 results flow through: a final first-round game puts its winner in the quarterfinal (even before ESPN lists the teams) and shows scores / Final', () => {
  const ev = clone(REAL.events); const g = ev.find((e) => e.id === '401874295'); const c = g.competitions[0];
  c.status = { type: { name: 'STATUS_FINAL', state: 'post', completed: true, detail: 'Final', shortDetail: 'Final' } };
  c.competitors.find((x) => x.team.id === '252').score = '31'; c.competitors.find((x) => x.team.id === '84').score = '35'; c.competitors.find((x) => x.team.id === '84').winner = true; c.competitors.find((x) => x.team.id === '252').winner = false;
  const b = build(ev); const r = b.firstRound[0];
  assert.strictEqual(r.state, 'post'); assert.deepStrictEqual(r.sides.map((s) => [s.team.short, s.score, s.winner]), [['BYU', 31, false], ['Indiana', 35, true]]);
  assert.deepStrictEqual(b.quarterfinals[0].sides.map(nm), ['1Georgia', '9Indiana']); assert.strictEqual(b.counts.final, 1);
  assert.deepStrictEqual(b.semifinals[0].sides.map(nm), ['Winner of Peach Bowl', 'Winner of Rose Bowl']);
});
t('BR-09 ESPN teams set in a later game are used as listed; live scores show; postponed/canceled are flagged and not "final"', () => {
  const ev = clone(REAL.events); const g = ev.find((e) => e.id === '401874299'); const c = g.competitions[0];
  const away = c.competitors.find((x) => x.homeAway === 'away'); away.team = clone(ev.find((e) => e.id === '401874298').competitions[0].competitors.find((x) => x.team.id === '2390').team); away.curatedRank = { current: 7 };
  c.status = { type: { name: 'STATUS_IN_PROGRESS', state: 'in', completed: false, detail: '2nd Quarter', shortDetail: '2nd Qtr' } }; c.competitors.find((x) => x.team.id === '254').score = '14'; away.score = '10';
  const b = build(ev); const q = b.quarterfinals.find((x) => x.id === 'QF-2');
  assert.deepStrictEqual(q.sides.map(nm), ['2Utah', '7Miami']); assert.strictEqual(q.state, 'in'); assert.deepStrictEqual(q.sides.map((s) => s.score), [14, 10]); assert.strictEqual(b.counts.live, 1);
  const ev2 = clone(REAL.events); ev2.find((e) => e.id === '401874297').competitions[0].status = { type: { name: 'STATUS_POSTPONED', state: 'pre', completed: false, detail: 'Postponed' } };
  assert.strictEqual(build(ev2).firstRound.find((x) => x.id === 'R1-5v12').state, 'postponed');
});
t('BR-10 later rounds with ESPN teams set (semifinal / final) land on the right feeder side by seed', () => {
  const ev = clone(REAL.events); const sf = ev.find((e) => e.id === '401874300'); const cs = sf.competitions[0].competitors; // Orange: Rose side first, Peach side second (order must not matter)
  const mk = (src, c, seed) => { c.team = clone(ev.find((e) => e.id === src).competitions[0].competitors.find((x) => x.curatedRank.current === seed).team); c.curatedRank = { current: seed }; };
  mk('401874342', cs[1], 1); mk('401874321', cs[0], 4);
  const o = build(ev).semifinals[0]; assert.deepStrictEqual(o.sides.map(nm), ['1Georgia', '4Wake Forest']);
});
t('BR-11 Bowl Tracker CFP rows agree with the bracket: same opponent, bowl/round and TV for every team in the field', () => {
  const b = build(); const slots = REAL.events.map(BW.slotOf);
  const jt = { date: 'x', week: 1, title: 'x', ranks: b.seeds.map((s, i) => ({ rank: i + 1, team: s.short, record: s.record, conference: s.conference, info: { id: s.id, short: s.short, name: s.name } })) };
  const p = BW.assemble({ jt, slots, fetchedAt: 'x' }); let checked = 0;
  for (const g of [...b.firstRound, ...b.quarterfinals]) for (const side of g.sides) {
    if (!side.team) continue; const row = p.rows.find((r) => r.info.id === side.team.id); const other = g.sides.find((x) => x !== side); const row_g = row.game;
    assert.ok(!row_g.placeholder, side.team.short); if (g.round === 'R1') { assert.strictEqual(row_g.opp.id, other.team.id); assert.ok(/First Round/.test(row_g.bowl)); }
    else if (side.team.seed <= 4) assert.ok(new RegExp(g.bowl.replace(' Bowl', '')).test(row_g.bowl)); checked++;
    assert.strictEqual(row_g.network, g.network); assert.strictEqual(row_g.date, g.date);
  }
  assert.strictEqual(checked, 8 + 4);
});
t('BR-12 pure helpers: seedings detection ignores the committee Top 25; CFP date list ends on Selection Day', () => {
  assert.strictEqual(BR.seedingsOf({ rankings: REAL.rankings }).name, 'College Football Playoff Seedings'); assert.strictEqual(BR.seedingsOf({ rankings: [committee] }), null);
  assert.strictEqual(BR.CFP_SCHEDULE.dates.slice(-1)[0].date, '2026-12-06');
});
t('BR-13 module only exposes the official bracket (no JT / AP builders left)', () => { const k = Object.keys(BR); assert.ok(!k.includes('legacyBracket') && !k.includes('buildBracket') && !k.includes('rowsFromJt')); });
console.log(`brackets.test.js: ${n} groups passed`);
