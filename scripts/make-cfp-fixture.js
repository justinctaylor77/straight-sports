// Builds a TEST-ONLY BRACKETS_FIXTURE for the v1.8.1 QA: ESPN's real Selection Day CFP events (tests/fixtures/cfp-espn-real-2026-12-06.json) with
// made-up results so the page can be checked in its final / live / postponed states. Never used by the app unless BRACKETS_FIXTURE is set (local only).
// Usage: node scripts/make-cfp-fixture.js <out.json> [live|final|real]
const fs = require('fs'); const path = require('path');
const out = process.argv[2] || '/tmp/cfp-live.json'; const mode = process.argv[3] || 'live';
const real = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tests', 'fixtures', 'cfp-espn-real-2026-12-06.json'), 'utf8'));
const events = JSON.parse(JSON.stringify(real.events));
const ev = (id) => events.find((e) => e.id === id); const comp = (e, tid) => e.competitions[0].competitors.find((c) => c.team.id === tid);
const st = (e, name, state, detail) => { e.competitions[0].status = { type: { name, state, completed: state === 'post', detail, shortDetail: detail } }; };
const fin = (id, win, ws, lose, ls) => { const e = ev(id); st(e, 'STATUS_FINAL', 'post', 'Final'); const w = comp(e, win); const l = comp(e, lose); w.score = String(ws); l.score = String(ls); w.winner = true; l.winner = false; };
if (mode !== 'real') {
  fin('401874295', '84', 35, '252', 31);   // Indiana 35, BYU 31 (TEST DATA)
  const t = ev('401874296'); st(t, 'STATUS_IN_PROGRESS', 'in', '2nd Quarter'); comp(t, '2633').score = '14'; comp(t, '2294').score = '10'; // Tennessee 14, Iowa 10 live
  st(ev('401874297'), 'STATUS_POSTPONED', 'pre', 'Postponed');                          // Texas v Boise State postponed
  if (mode === 'final') { fin('401874296', '2633', 27, '2294', 20); fin('401874298', '2641', 24, '2390', 21); }
}
fs.writeFileSync(out, JSON.stringify({ _test_data: true, events }));
console.log(`wrote ${out} (${mode})`);
