// v1.8.0 "Bowl Tracker": every JT Top 25 team's bowl / CFP game, from ESPN's college-football postseason scoreboard (seasontype=3).
// Real data only. A JT team gets a game only when ESPN lists that team (matched by ESPN team id) in a postseason event; until then it is a
// placeholder ("TBA"). Nothing is guessed. Live games carry the score + clock; postponed / canceled games are flagged and never counted in the record.
//
// Dev-only hooks (never set on Render):
//   BOWLS_SAMPLE=1       lets ?sample=1 return clearly flagged SAMPLE results (used for screenshots). Without it ?sample is ignored.
//   BOWLS_FIXTURE=<file> read the postseason events from an ESPN-shaped JSON file instead of ESPN (used by the QA suite for full matchups).
const fs = require('fs');
const SB = process.env.BOWLS_ESPN_URL || 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?seasontype=3&limit=200&groups=80';

const isTbd = (c) => !c || !c.team || String(c.team.id).startsWith('-') || /^tbd$/i.test(c.team.displayName || '');
const net = (c, e) => (c.broadcasts || []).flatMap((b) => b.names || []).join(' / ') || (c.broadcast || e.broadcast) || '';

// ESPN status -> our state: pre | in | post (final) | postponed | canceled
function stateOf(st) {
  const t = (st && st.type) || {}; const n = String(t.name || '');
  if (/CANCEL/i.test(n)) return 'canceled';
  if (/POSTPON/i.test(n)) return 'postponed';
  if (t.state === 'in') return 'in';
  if (t.state === 'post') return t.completed ? 'post' : 'canceled'; // finished-looking but never completed: not played
  return 'pre';
}
function slotOf(e) {
  const c = e.competitions[0]; const note = (c.notes && c.notes[0] && c.notes[0].headline) || e.name;
  const st = c.status || {}; const state = stateOf(st); const t = st.type || {};
  const side = (x) => (isTbd(x) ? null : { id: String(x.team.id), name: x.team.displayName, short: x.team.shortDisplayName || x.team.location, color: x.team.color, logo: x.team.logo, logoDark: x.team.logoDark,
    score: state === 'pre' || state === 'postponed' || state === 'canceled' ? null : Number(x.score), winner: !!x.winner,
    espnRank: x.curatedRank && x.curatedRank.current > 0 && x.curatedRank.current <= 25 ? x.curatedRank.current : null });
  const cs = c.competitors || [];
  const v = c.venue || {}; const city = v.address && [v.address.city, v.address.state].filter(Boolean).join(', ');
  return { id: String(e.id), name: String(note).replace(/^College Football Playoff /, 'CFP ').replace(/ Presented by.*$/, ''), cfp: /College Football Playoff/.test(note), date: e.date, network: net(c, e),
    venue: v.fullName && v.fullName !== 'undefined' ? v.fullName : '', city: city || '', state, detail: t.shortDetail || t.detail || '', clock: state === 'in' ? (t.shortDetail || '') : '',
    a: side(cs.find((x) => x.homeAway === 'away') || cs[1]), b: side(cs.find((x) => x.homeAway === 'home') || cs[0]) };
}

// ---- pure: JT run (with `info.id` per team, as server/grok.js returns it) + slots -> payload ----
function assemble({ jt, slots, fetchedAt }) {
  const jtRank = new Map(jt.ranks.filter((r) => r.info).map((r) => [String(r.info.id), r.rank]));
  const sideInfo = (me, opp) => ({ opp: opp ? { name: opp.name, short: opp.short, id: opp.id, logo: opp.logo, logoDark: opp.logoDark, color: opp.color, rank: opp.espnRank, jtRank: jtRank.get(opp.id) || null } : { name: 'TBD', short: 'TBD' },
    score: (opp && (me.score != null)) ? { us: me.score, them: opp.score } : null });
  const rows = jt.ranks.map((r) => {
    const id = r.info && String(r.info.id);
    const base = { rank: r.rank, team: r.team, info: r.info, record: r.record, conference: r.conference };
    const all = id ? slots.filter((x) => (x.a && x.a.id === id) || (x.b && x.b.id === id)).sort((p, q) => p.date.localeCompare(q.date)) : [];
    const mk = (s) => { const me = s.a && s.a.id === id ? s.a : s.b; const opp = me === s.a ? s.b : s.a; const si = sideInfo(me, opp);
      return { placeholder: false, bowl: s.name, cfp: s.cfp, date: s.date, network: s.network, venue: s.venue, city: s.city, state: s.state, live: s.state === 'in', detail: s.detail, gameId: s.id, opp: si.opp,
        score: s.state === 'post' || s.state === 'in' ? si.score : null, result: s.state === 'post' && opp ? (me.winner ? 'W' : 'L') : null }; };
    // A CFP team can have several games: the row shows its live game, else its next one, else its latest result; earlier results are listed under it and all count in the record.
    const live = all.find((x) => x.state === 'in'); const next = all.find((x) => x.state === 'pre' || x.state === 'postponed');
    const shown = live || next || all[all.length - 1];
    if (!shown) return { ...base, game: { placeholder: true, state: 'pre' }, finals: [] };
    const finals = all.filter((x) => x.state === 'post' && (x.a && x.b)).map(mk);
    const game = mk(shown);
    game.earlier = finals.filter((f) => f.gameId !== shown.id).map((f) => ({ bowl: f.bowl, result: f.result, score: f.score, opp: f.opp }));
    return { ...base, game, finals };
  });
  return finish({ jt, rows, slots, fetchedAt, sample: false });
}
// record line. "Higher-ranked" (approved by Justin): the opponent's JT rank if it is in the JT Top 25, otherwise its ESPN poll rank.
function finish({ jt, rows, slots, fetchedAt, sample }) {
  const fin = rows.flatMap((r) => (r.finals || (r.game.result ? [r.game] : [])).map((g) => ({ rank: r.rank, g })));
  const wl = (a) => ({ w: a.filter((x) => x.g.result === 'W').length, l: a.filter((x) => x.g.result === 'L').length });
  const higher = (x) => { const o = x.g.opp || {}; const or = o.jtRank || o.rank; return !!or && or < x.rank; };
  const summary = { ...wl(fin), top12: wl(fin.filter((x) => x.rank <= 12)), played: fin.length, teamsDone: rows.filter((r) => r.game.result).length, total: rows.length,
    beatHigher: fin.filter((x) => x.g.result === 'W' && higher(x)).length,
    live: rows.filter((r) => r.game.live).length, postponed: rows.filter((r) => r.game.state === 'postponed').length, canceled: rows.filter((r) => r.game.state === 'canceled').length };
  const cal = slots.map((s) => ({ ...s }));
  return { sample: !!sample, jtDate: jt.date, jtWeek: jt.week, fetchedAt, rows, summary, anyLive: summary.live > 0 || cal.some((s) => s.state === 'in'),
    unresolved: jt.ranks.filter((r) => !r.info).map((r) => r.team),
    calendar: cal, realMatched: rows.filter((r) => !r.game.placeholder).length, calendarCount: cal.length, calendarWithTeams: cal.filter((s) => s.a || s.b).length,
    source: 'ESPN college football postseason scoreboard' };
}

// Server cache window: 10 s while a game is live or about to start (or its kickoff has passed but ESPN still says "pre"), otherwise 3 minutes.
function ttlFor(slots, now = Date.now()) {
  if (!slots) return 0;
  const hot = slots.some((s) => s.state === 'in' || (s.state === 'pre' && (Date.parse(s.date) - now) < 15 * 60e3 && (now - Date.parse(s.date)) < 6 * 3600e3));
  return hot ? 10e3 : 3 * 60e3;
}

// ---- DEV ONLY: clearly flagged SAMPLE results, used for the preview screenshots (BOWLS_SAMPLE=1) ----
function sampleFor(jt, slots) {
  const open = slots.filter((s) => !s.a && !s.b);
  const bowls = open.filter((s) => !s.cfp);
  const fr = open.filter((s) => /First Round/.test(s.name)); const qf = open.filter((s) => /Quarterfinal/.test(s.name));
  return jt.ranks.map((r, i) => {
    const slot = i < 4 ? qf[i % qf.length] : i < 8 ? fr[(i - 4) % fr.length] : bowls[((i - 8) * 3) % bowls.length];
    const oppRank = [4, 9, 12, 17, 21, null, 6, null, 14, null][i % 10];
    const win = [1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0][i];
    const final = i < 19 && i !== 2; const pts = [[31, 17], [27, 24], [20, 23], [38, 14], [17, 21], [34, 28], [24, 10], [41, 20], [13, 16], [30, 27]][i % 10];
    const hi = Math.max(...pts); const lo = Math.min(...pts); const us = win ? hi : lo; const them = win ? lo : hi;
    return { rank: r.rank, team: r.team, info: r.info, record: r.record, conference: r.conference,
      game: { sample: true, placeholder: false, bowl: slot ? slot.name : 'Sample Bowl', cfp: slot ? slot.cfp : false, date: slot ? slot.date : null, network: slot ? slot.network : '', venue: slot ? slot.venue : '', city: slot ? slot.city : '',
        opp: { name: 'Sample Opponent', short: 'Sample opp.', rank: oppRank, jtRank: null }, state: final ? 'post' : 'pre', live: false, score: final ? { us, them } : null, result: final ? (win ? 'W' : 'L') : null } };
  });
}

module.exports = function makeBowls({ cached, fetchJSON, getJt, now = () => Date.now() }) {
  let last = null; // last slots seen, to pick the cache window
  const fetchSlots = async () => {
    const d = process.env.BOWLS_FIXTURE ? JSON.parse(fs.readFileSync(process.env.BOWLS_FIXTURE, 'utf8')) : await fetchJSON(SB);
    const v = { fetchedAt: new Date(now()).toISOString(), slots: (d.events || []).map(slotOf).sort((x, y) => x.date.localeCompare(y.date)) };
    last = v.slots; return v;
  };
  const slots = () => (process.env.BOWLS_FIXTURE ? fetchSlots() : cached('bowl-slots', ttlFor(last, now()), fetchSlots));
  async function build({ sample } = {}) {
    const [jt, cal] = await Promise.all([getJt(), slots()]);
    if (!jt) { const e = new Error('no JT Top 25 run'); e.status = 404; throw e; }
    if (sample && process.env.BOWLS_SAMPLE === '1') return finish({ jt, rows: sampleFor(jt, cal.slots), slots: cal.slots, fetchedAt: cal.fetchedAt, sample: true });
    return assemble({ jt, slots: cal.slots, fetchedAt: cal.fetchedAt });
  }
  return { build };
};
module.exports.assemble = assemble; module.exports.slotOf = slotOf; module.exports.stateOf = stateOf; module.exports.ttlFor = ttlFor;
