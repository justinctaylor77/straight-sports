// Writes tests/fixtures/bowls-espn-fixture.json: a SYNTHETIC, ESPN-shaped postseason scoreboard with full matchups, used by tests/bowls.test.js and
// the v1.8.0 QA suite (BOWLS_FIXTURE=...). Real ESPN ids / names / logos; the pairings, scores and states are invented for testing only.
const fs = require('fs'); const path = require('path');
const T = { Utah: [254, 'Utah Utes', 'Utah', 'be0000'], Georgia: [61, 'Georgia Bulldogs', 'Georgia', 'ba0c2f'], 'Notre Dame': [87, 'Notre Dame Fighting Irish', 'Notre Dame', '0c2340'], Miami: [2390, 'Miami Hurricanes', 'Miami', 'f47321'],
  Texas: [251, 'Texas Longhorns', 'Texas', 'bf5700'], 'Wake Forest': [154, 'Wake Forest Demon Deacons', 'Wake Forest', '000000'], Tennessee: [2633, 'Tennessee Volunteers', 'Tennessee', 'ff8200'], Iowa: [2294, 'Iowa Hawkeyes', 'Iowa', 'ffcd00'],
  Oregon: [2483, 'Oregon Ducks', 'Oregon', '154733'], BYU: [252, 'BYU Cougars', 'BYU', '002e5d'], Alabama: [333, 'Alabama Crimson Tide', 'Alabama', '9e1b32'], Arizona: [12, 'Arizona Wildcats', 'Arizona', '0c234b'],
  'Ohio State': [194, 'Ohio State Buckeyes', 'Ohio State', 'bb0000'], Louisville: [97, 'Louisville Cardinals', 'Louisville', 'ad0000'], LSU: [99, 'LSU Tigers', 'LSU', '461d7c'], Oklahoma: [201, 'Oklahoma Sooners', 'Oklahoma', '841617'],
  Houston: [248, 'Houston Cougars', 'Houston', 'c8102e'], 'Penn State': [213, 'Penn State Nittany Lions', 'Penn State', '041e42'], 'Kansas State': [2306, 'Kansas State Wildcats', 'Kansas State', '512888'],
  Pittsburgh: [221, 'Pittsburgh Panthers', 'Pitt', '003594'], Washington: [264, 'Washington Huskies', 'Washington', '4b2e83'], Kentucky: [96, 'Kentucky Wildcats', 'Kentucky', '0033a0'], Illinois: [356, 'Illinois Fighting Illini', 'Illinois', 'e84a27'],
  Memphis: [235, 'Memphis Tigers', 'Memphis', '003087'], Tulane: [2655, 'Tulane Green Wave', 'Tulane', '006747'] };
const team = (n, o) => { const [id, displayName, short, color] = T[n]; return { id: String(id), displayName, shortDisplayName: short, location: short, color, logo: `https://a.espncdn.com/i/teamlogos/ncaa/500/${id}.png`, logoDark: `https://a.espncdn.com/i/teamlogos/ncaa/500-dark/${id}.png`, ...o }; };
const TBD = (k) => ({ id: String(-k), displayName: 'TBD' });
let n = 401900000;
function ev({ date, name, venue, city, net, a, b, st = 'pre', as, bs, cfp, detail, rankA, rankB }) {
  const name2 = { pre: 'STATUS_SCHEDULED', in: 'STATUS_IN_PROGRESS', post: 'STATUS_FINAL', postponed: 'STATUS_POSTPONED', canceled: 'STATUS_CANCELED' }[st];
  const state = st === 'in' ? 'in' : st === 'pre' ? 'pre' : 'post';
  const comp = (side, nm, sc, rk, win) => ({ homeAway: side, team: nm ? team(nm) : TBD(side === 'home' ? 1 : 2), score: String(sc == null ? 0 : sc), winner: !!win, curatedRank: { current: rk || 99 } });
  const aw = st === 'post' ? as > bs : false; const bw = st === 'post' ? bs > as : false;
  return { id: String(++n), date, name: `${a || 'TBD'} at ${b || 'TBD'}`, shortName: 'X', season: { year: 2026, type: 3, slug: 'post-season' }, competitions: [{ id: String(n), date, neutralSite: true,
    venue: venue ? { fullName: venue, address: { city: city[0], state: city[1] } } : undefined, notes: [{ type: 'event', headline: cfp ? `College Football Playoff ${name}` : name }],
    status: { displayClock: '0:00', period: st === 'in' ? 3 : 0, type: { name: name2, state, completed: st === 'post', description: st, shortDetail: detail || (st === 'pre' ? 'Dec 19 - 6:00 PM MST' : st === 'post' ? 'Final' : st), detail: detail || st } },
    broadcasts: [{ market: 'national', names: net.split(',') }], competitors: [comp('away', a, as, rankA, aw), comp('home', b, bs, rankB, bw)] }] };
}
const events = [
  ev({ date: '2026-12-19T01:00Z', name: 'First Round Game', cfp: true, net: 'ESPN', a: 'Tennessee', b: 'Texas', st: 'post', as: 24, bs: 27, venue: 'Darrell K Royal-Texas Memorial Stadium', city: ['Austin', 'TX'] }),
  ev({ date: '2026-12-19T17:00Z', name: 'First Round Game', cfp: true, net: 'ABC,ESPN', a: 'Wake Forest', b: 'Oregon', st: 'post', as: 17, bs: 28, venue: 'Autzen Stadium', city: ['Eugene', 'OR'] }),
  ev({ date: '2026-12-31T00:30Z', name: 'Quarterfinal at the Vrbo Fiesta Bowl', cfp: true, net: 'TNT,truTV', a: 'Texas', b: 'Utah', st: 'in', as: 10, bs: 14, detail: '4:12 - 3rd', venue: 'State Farm Stadium', city: ['Glendale', 'AZ'] }),
  ev({ date: '2027-01-01T05:00Z', name: 'Quarterfinal at the Goodyear Cotton Bowl Classic', cfp: true, net: 'ESPN', a: 'Oregon', b: 'Georgia', venue: 'AT&T Stadium', city: ['Arlington', 'TX'] }),
  ev({ date: '2027-01-01T05:00Z', name: 'Quarterfinal at the Rose Bowl Presented by Prudential', cfp: true, net: 'ESPN', a: 'Penn State', b: 'Notre Dame', rankA: 14, venue: 'Rose Bowl', city: ['Pasadena', 'CA'] }),
  ev({ date: '2027-01-01T05:00Z', name: 'Quarterfinal at the Chick-fil-A Peach Bowl', cfp: true, net: 'ESPN', a: null, b: 'Miami', venue: 'Mercedes-Benz Stadium', city: ['Atlanta', 'GA'] }),
  ev({ date: '2026-12-29T22:30Z', name: 'Pop-Tarts Bowl', net: 'ESPN', a: 'Kansas State', b: 'BYU', st: 'postponed', detail: 'Postponed', venue: 'Camping World Stadium', city: ['Orlando', 'FL'] }),
  ev({ date: '2026-12-30T02:00Z', name: 'Valero Alamo Bowl', net: 'ESPN', a: 'Arizona', b: 'Iowa', venue: 'Alamodome', city: ['San Antonio', 'TX'] }),
  ev({ date: '2026-12-30T16:30Z', name: 'TaxSlayer Gator Bowl', net: 'ESPN', a: 'Pittsburgh', b: 'Alabama', rankA: 22, st: 'post', as: 24, bs: 20, venue: 'EverBank Stadium', city: ['Jacksonville', 'FL'] }),
  ev({ date: '2026-12-31T19:00Z', name: 'Tony the Tiger Sun Bowl', net: 'CBS', a: 'Washington', b: 'Ohio State', st: 'canceled', detail: 'Canceled', venue: 'Sun Bowl', city: ['El Paso', 'TX'] }),
  ev({ date: '2026-12-30T20:00Z', name: 'Liberty Mutual Music City Bowl', net: 'ESPN', a: 'Kentucky', b: 'Louisville', st: 'post', as: 20, bs: 30, venue: 'Nissan Stadium', city: ['Nashville', 'TN'] }),
  ev({ date: '2027-01-02T17:00Z', name: 'Ethos Citrus Bowl', net: 'ABC', a: 'Illinois', b: 'LSU', st: 'in', as: 3, bs: 7, detail: '8:40 - 1st', venue: 'Camping World Stadium', city: ['Orlando', 'FL'] }),
  ev({ date: '2027-01-03T00:30Z', name: 'AutoZone Liberty Bowl', net: 'ABC', a: 'Memphis', b: 'Oklahoma', venue: 'Simmons Bank Liberty Stadium', city: ['Memphis', 'TN'] }),
  ev({ date: '2026-12-18T16:00Z', name: 'CURE Auto Insurance Boca Raton Bowl', net: 'ESPN', a: 'Tulane', b: 'Houston', rankA: 20, st: 'post', as: 35, bs: 38, venue: 'Flagler Credit Union Stadium', city: ['Boca Raton', 'FL'] }),
  ev({ date: '2026-12-22T22:00Z', name: 'StaffDNA Cure Bowl', net: 'ESPN', a: null, b: null, venue: 'Acrisure Bounce House', city: ['Orlando', 'FL'] }),
  ev({ date: '2027-01-26T00:30Z', name: 'National Championship Presented by AT&T', cfp: true, net: 'ABC', a: null, b: null, venue: 'Allegiant Stadium', city: ['Las Vegas', 'NV'] }),
];
const out = { _note: 'SYNTHETIC test fixture (real ESPN team ids, invented pairings/scores/states). Generated by scripts/make-bowls-fixture.js', events };
fs.writeFileSync(path.join(__dirname, '..', 'tests', 'fixtures', 'bowls-espn-fixture.json'), JSON.stringify(out, null, 1));
console.log('events', events.length);
