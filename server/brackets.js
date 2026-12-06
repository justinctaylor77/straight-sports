// Official 12-team College Football Playoff bracket (v1.8.1 "CFP bracket fix").
//
// Built ONLY from what ESPN publishes for the real bracket, never from a projection off a ranking:
//   1. ESPN's "College Football Playoff Seedings" ranking (type "tournament", 12 teams, seed = rank), released on Selection Day.
//   2. ESPN's college-football postseason scoreboard (seasontype=3, groups=80): the 11 CFP games with their seeds (curatedRank),
//      sites, dates, networks, and scores. Later rounds show TBD until teams are set; a completed feeder game's winner is carried
//      forward (a result, not a guess); otherwise the slot reads "Winner of ...".
// The two ESPN sources are cross-checked; any disagreement is reported in `verified`. If ESPN has no seeding and no CFP game with
// a team yet, the page says "not released" instead of showing anything.
//
// Format (2026-27, collegefootballplayoff.com/sports/2026/8/9/bracket-place-holder): first round 5v12, 6v11, 7v10, 8v9 at the higher
// seed's campus; quarterfinals 1 v 8/9, 2 v 7/10, 3 v 6/11, 4 v 5/12 at the Fiesta, Cotton, Peach and Rose Bowls; semifinals at the
// Orange (Peach winner v Rose winner) and Sugar (Fiesta winner v Cotton winner); title game at Allegiant Stadium.
const { slotOf } = require('./bowls');

const G6 = ['American', 'C-USA', 'MAC', 'Mountain West', 'Pac-12', 'Sun Belt'];
const SPOTLIGHT = { '254': 'Utah', '252': 'BYU' };

// Committee ranking release dates (collegefootballplayoff.com/news/2026/8/6/sc-aug-2627), all on ESPN.
const CFP_SCHEDULE = {
  source: 'College Football Playoff, 2026-27 rankings schedule',
  url: 'https://collegefootballplayoff.com/news/2026/8/6/sc-aug-2627',
  dates: [
    { date: '2026-11-03', time: '7-8 p.m. ET', note: 'First CFP Top 25 of 2026' },
    { date: '2026-11-10', time: '9-9:30 p.m. ET' },
    { date: '2026-11-17', time: '9-9:30 p.m. ET' },
    { date: '2026-11-24', time: '7:30-8 p.m. ET' },
    { date: '2026-12-01', time: '7-7:30 p.m. ET' },
    { date: '2026-12-06', time: 'noon-3 p.m. ET', note: 'Selection Day: final rankings and the official 12-team bracket' },
  ],
};
const FORMAT = {
  year: '2026-27',
  summary: 'Twelve teams: the ACC, Big 12, Big Ten and SEC champions, the highest-ranked Group of 6 team, Notre Dame if it is in the top 12, and the best remaining teams. Seeds 1-4 get first-round byes; seeds 5-12 play at the higher seed’s campus.',
  sources: [
    { name: 'College Football Playoff: 2026-27 bracket and schedule', url: 'https://collegefootballplayoff.com/sports/2026/8/9/bracket-place-holder' },
    { name: 'NCAA.com: CFP bracket, schedule, rankings, seeds', url: 'https://www.ncaa.com/news/football/article/2026-12-06/college-football-playoff-bracket-schedule-rankings-seeds' },
    { name: 'ESPN: CFP seedings and postseason scoreboard', url: 'https://www.espn.com/college-football/rankings' },
  ],
};

// Bracket structure. R1 pairs are [home seed, away seed]; each bye seed's quarterfinal opponent comes from one pair.
const R1_PAIRS = [[8, 9], [5, 12], [6, 11], [7, 10]];
const QF_OF = { 1: [8, 9], 4: [5, 12], 3: [6, 11], 2: [7, 10] }; // top seed -> its first-round pair
const QF_ORDER = [1, 4, 3, 2];
const BOWLS = { Fiesta: 'Fiesta Bowl', Cotton: 'Cotton Bowl', Peach: 'Peach Bowl', Rose: 'Rose Bowl', Orange: 'Orange Bowl', Sugar: 'Sugar Bowl' };
// Which quarterfinal winners meet in each semifinal (official bracket: the 1/4 side and the 2/3 side; bowl pairing from CFP/CBS Sports).
const SEMIS = [{ key: 'Orange', from: [1, 4] }, { key: 'Sugar', from: [2, 3] }];
const pairSeeds = (s) => [s, ...QF_OF[s]];

const isCfpEvent = (e) => /College Football Playoff/.test((e.competitions && e.competitions[0] && e.competitions[0].notes && e.competitions[0].notes[0] && e.competitions[0].notes[0].headline) || '');
const bowlKey = (name) => (Object.keys(BOWLS).find((k) => new RegExp(k, 'i').test(name)) || null);

function teamIndex(teams) { return new Map((teams || []).map((t) => [String(t.id), t])); }
const rowOf = (seed, x, t) => {
  const raw = x.team; const logos = raw.logos || [];
  return { seed, id: String(raw.id), name: raw.displayName || (t && t.name) || raw.location, short: raw.location || (t && t.short) || raw.nickname, abbr: raw.abbreviation || (t && t.abbr),
    color: raw.color || (t && t.color), logo: (logos[0] || {}).href || (t && t.logo), logoDark: ((logos.find((l) => (l.rel || []).includes('dark'))) || {}).href || (t && t.logoDark),
    conference: (t && t.conference) || null, record: x.recordSummary || (x.record && x.record.summary) || null };
};
// ESPN "CFP Seedings" ranking -> seeds
function seedsFromRanking(rk, teams) {
  const idx = teamIndex(teams);
  return ((rk && rk.ranks) || []).filter((x) => x && x.team && x.current >= 1 && x.current <= 12).map((x) => rowOf(x.current, x, idx.get(String(x.team.id)))).sort((a, b) => a.seed - b.seed);
}
const seedingsOf = (raw) => (raw.rankings || []).find((r) => r.type === 'tournament' && /playoff|cfp/i.test(`${r.name || ''} ${r.shortName || ''}`)) || null;

function tagOf(s) {
  if (G6.includes(s.conference)) return { type: 'g6', label: 'Top Group of 6 (auto bid)', short: 'Top G6 (auto)' };
  if (s.id === '87') return { type: 'nd', label: 'Notre Dame (auto bid, top 12)', short: 'Auto bid' };
  return null;
}

// ESPN events -> CFP games with seeds
function parseGames(events) {
  return (events || []).filter(isCfpEvent).map((e) => {
    const note = e.competitions[0].notes[0].headline; const s = slotOf(e);
    const round = /First Round/.test(note) ? 'R1' : /Quarterfinal/.test(note) ? 'QF' : /Semifinal/.test(note) ? 'SF' : /Championship/.test(note) ? 'F' : null;
    const seedOf = (c) => { const n = c && c.curatedRank && c.curatedRank.current; return n >= 1 && n <= 12 ? n : null; };
    const cs = e.competitions[0].competitors || [];
    const find = (ha) => cs.find((x) => x.homeAway === ha);
    const seeds = {}; const sa = find('away'); const sb = find('home');
    if (s.a) seeds[s.a.id] = seedOf(sa); if (s.b) seeds[s.b.id] = seedOf(sb);
    const full = (note.match(/ at the (.*)$/) || [])[1];
    const key = round === 'QF' || round === 'SF' ? bowlKey(note) : null;
    return { id: s.id, round, key, bowlFull: full ? full.replace(/ Presented by.*$/i, '') : (round === 'F' ? 'National Championship' : ''), slot: s, seeds };
  }).filter((g) => g.round);
}

function buildOfficial({ seedings, teams, events }) {
  const games = parseGames(events);
  const seedRows = seedsFromRanking(seedings, teams);
  const idx = teamIndex(teams);
  const notes = [];
  // Seeds: ESPN seedings list first; else from the games (first-round seeds 5-12, quarterfinal top seeds 1-4).
  const bySeed = new Map(seedRows.map((s) => [s.seed, s]));
  const fromGames = new Map();
  for (const g of games) for (const side of [g.slot.a, g.slot.b]) { if (!side) continue; const sd = g.seeds[side.id]; if (sd && (g.round === 'R1' || g.round === 'QF')) fromGames.set(sd, side); }
  if (seedRows.length === 12) {
    for (const [sd, side] of fromGames) { const s = bySeed.get(sd); if (s && s.id !== side.id) notes.push(`ESPN's seedings list ${s.short} at No. ${sd}, but its game listing has ${side.short}.`); }
  } else if (fromGames.size >= 12) {
    for (const [sd, side] of fromGames) { const t = idx.get(side.id) || {}; bySeed.set(sd, { seed: sd, id: side.id, name: side.name, short: t.location || t.short || side.short, abbr: t.abbr, color: side.color, logo: side.logo, logoDark: side.logoDark, conference: t.conference || null, record: null }); }
  }
  if (bySeed.size < 12) return null;
  const seeds = [...bySeed.values()].sort((a, b) => a.seed - b.seed).map((s) => { const t = tagOf(s); return { ...s, bye: s.seed <= 4, type: t && t.type, label: t && t.label, tagShort: t && t.short, spotlight: SPOTLIGHT[s.id] || null }; });
  const S = (n) => seeds[n - 1];
  const teamOf = (s) => ({ seed: s.seed, id: s.id, name: s.name, short: s.short, abbr: s.abbr, color: s.color, logo: s.logo, logoDark: s.logoDark, record: s.record, conference: s.conference, type: s.type, tagShort: s.tagShort, spotlight: s.spotlight });
  const seedOfId = new Map(seeds.map((s) => [s.id, s.seed]));
  const seedSet = (arr) => new Set(arr);

  const mkGame = (id, round, label, ev, extra = {}) => {
    const sl = ev ? ev.slot : null;
    return { id, round, label, bowl: ev && ev.key ? BOWLS[ev.key] : (extra.bowl || null), bowlFull: ev ? ev.bowlFull : (extra.bowlFull || ''), gameId: sl ? sl.id : null, date: sl ? sl.date : null, network: sl ? sl.network : '',
      venue: sl ? sl.venue : '', city: sl ? sl.city : '', state: sl ? sl.state : 'pre', detail: sl ? sl.detail : '', listed: !!ev, sides: [], feeds: extra.feeds || [] };
  };
  const sideOf = (team, ev, home) => {
    const sl = ev && ev.slot; const live = sl && (team ? [sl.a, sl.b].find((x) => x && x.id === team.id) : null);
    const played = sl && (sl.state === 'post' || sl.state === 'in');
    return { team, placeholder: null, home: !!home, score: live && played && live.score != null ? live.score : null, winner: !!(live && sl.state === 'post' && live.winner) };
  };
  const phSide = (text) => ({ team: null, placeholder: text, home: false, score: null, winner: false });
  const winnerOf = (g) => { if (!g || g.state !== 'post') return null; const w = g.sides.find((x) => x.winner && x.team); return w ? w.team : null; };
  const espnTeams = (ev, allowed) => { // teams ESPN has set in this event whose seed is in `allowed`
    if (!ev) return []; return [ev.slot.a, ev.slot.b].filter(Boolean).map((x) => seedOfId.get(x.id)).filter((sd) => sd && allowed.has(sd)).map((sd) => teamOf(S(sd)));
  };
    const feedSide = (feeder, allowedSeeds, ev) => { // fill a later-round slot: ESPN's team, else the feeder's winner, else a placeholder
    const e = espnTeams(ev, seedSet(allowedSeeds))[0] || winnerOf(feeder);
    return e || null;
  };

  const r1 = R1_PAIRS.map(([h, a]) => {
    const ev = games.find((g) => g.round === 'R1' && g.slot.a && g.slot.b && [g.slot.a.id, g.slot.b.id].every((id) => [S(h).id, S(a).id].includes(id)));
    const g = mkGame(`R1-${h}v${a}`, 'R1', `First round: No. ${h} v No. ${a}`, ev, { bowl: null, bowlFull: `Campus of No. ${h} seed` });
    g.sides = [sideOf(teamOf(S(h)), ev, true), sideOf(teamOf(S(a)), ev, false)];
    g.host = `Campus of No. ${h} seed`;
    return g;
  });
  const r1By = Object.fromEntries(r1.map((g) => [g.id.replace('R1-', ''), g]));
  const qf = QF_ORDER.map((top) => {
    const ev = games.find((g) => g.round === 'QF' && [g.slot.a, g.slot.b].some((x) => x && x.id === S(top).id));
    const feeder = r1By[`${QF_OF[top][0]}v${QF_OF[top][1]}`];
    const g = mkGame(`QF-${top}`, 'QF', `Quarterfinal: No. ${top} seed`, ev, { feeds: [feeder.id] });
    const other = feedSide(feeder, QF_OF[top], ev);
    g.sides = [sideOf(teamOf(S(top)), ev, false), other ? sideOf(other, ev, false) : phSide(`Winner of ${S(QF_OF[top][0]).short} v ${S(QF_OF[top][1]).short}`)];
    return g;
  });
  const qfBy = Object.fromEntries(qf.map((g) => [g.id, g]));
  const sf = SEMIS.map((m) => {
    const ev = games.find((g) => g.round === 'SF' && g.key === m.key);
    const g = mkGame(`SF-${m.key}`, 'SF', `Semifinal at the ${BOWLS[m.key]}`, ev, { feeds: m.from.map((t) => `QF-${t}`) });
    g.sides = m.from.map((t) => { const f = qfBy[`QF-${t}`]; const tm = feedSide(f, pairSeeds(t), ev); return tm ? sideOf(tm, ev, false) : phSide(`Winner of ${f.bowl || 'QF'}`); });
    return g;
  });
  const fev = games.find((g) => g.round === 'F');
  const final = mkGame('F', 'F', 'National Championship', fev, { feeds: sf.map((g) => g.id), bowl: 'National Championship' });
  final.sides = sf.map((f) => { const all = [...pairSeeds(f.feeds[0].slice(3) * 1), ...pairSeeds(f.feeds[1].slice(3) * 1)]; const tm = feedSide(f, all, fev); return tm ? sideOf(tm, fev, false) : phSide(`Winner of ${f.bowl}`); });
  // shown names for the QF placeholders in later rounds use the bowl; first round rows use team names
  const all = [...r1, ...qf, ...sf, final];
  const spot = {};
  for (const [id, nm] of Object.entries(SPOTLIGHT)) { const s = seeds.find((x) => x.id === id); spot[nm] = s ? { inField: true, seed: s.seed, bye: s.bye } : { inField: false }; }
  return { seeds, firstRound: r1, quarterfinals: qf, semifinals: sf, final, spotlight: spot,
    counts: { games: all.length, listed: all.filter((g) => g.listed).length, final: all.filter((g) => g.state === 'post').length, live: all.filter((g) => g.state === 'in').length },
    verified: { seedings: seedRows.length === 12, games: games.length, agree: notes.length === 0, notes } };
}

module.exports = function makeBrackets({ getTeams, getRawRankings, getPostseason }) {
  async function compute() {
    const generatedAt = new Date().toISOString();
    const [teams, raw, post] = await Promise.all([getTeams().then((d) => d.teams).catch(() => []), getRawRankings().catch(() => ({ rankings: [] })), getPostseason().catch(() => null)]);
    const seedings = seedingsOf(raw);
    const bracket = buildOfficial({ seedings, teams, events: (post && post.events) || [] });
    const base = { id: 'cfp', title: 'College Football Playoff Bracket', generatedAt, season: (raw.latestSeason && raw.latestSeason.year) || null, format: FORMAT };
    if (!bracket) {
      const next = CFP_SCHEDULE.dates.find((d) => d.date >= new Date().toISOString().slice(0, 10)) || null;
      return { ...base, status: 'pending', label: 'Not released yet', message: post ? 'The College Football Playoff bracket hasn’t been announced yet. This page fills in automatically once ESPN lists the 12 seeded teams.' : 'ESPN’s playoff data isn’t available right now. Try again in a moment.',
        next, schedule: CFP_SCHEDULE, source: { name: 'ESPN rankings and postseason scoreboard (checked live)', url: 'https://www.espn.com/college-football/rankings' }, bracket: null };
    }
    return { ...base, status: 'ready', label: 'Official bracket · announced Selection Day, Dec. 6', basis: 'The 12 teams, seeds, sites and times are ESPN’s published bracket. Scores and winners update from ESPN as games finish.',
      source: { name: 'ESPN CFP seedings and postseason scoreboard', headline: (seedings && seedings.headline) || null, date: (seedings && seedings.date) || null, url: 'https://www.espn.com/college-football/rankings' }, bracket };
  }
  return { compute };
};
module.exports.buildOfficial = buildOfficial;
module.exports.parseGames = parseGames;
module.exports.seedingsOf = seedingsOf;
module.exports.seedsFromRanking = seedsFromRanking;
module.exports.CFP_SCHEDULE = CFP_SCHEDULE;
module.exports.SEMIS = SEMIS;
