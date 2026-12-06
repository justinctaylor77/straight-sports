# Old School Sports

A customizable, low-bias sports app (installable PWA). Out of the box it covers **college football, NFL, MLB, golf (PGA/LPGA) and tennis (ATP/WTA)**; anyone who installs it can switch on more sports from the catalog (all optional and off by default).

- Scores, standings/rankings and schedules for the sports you pick
- **Gamecast** for every game or event: down & distance and field graphic (football), count/outs/bases (MLB), leaderboard and hole-by-hole scorecards (golf), set scores and server (tennis); animated (ball flight, pitch and shot plots, leaderboard bars, replay button; reduced-motion safe); auto-refreshes while live, animating only new plays
- Straight news only: opinion, betting and hot-take pieces filtered out; mute teams, players, keywords and outlets
- Follow teams **and players in every sport** (search by name or browse league → division/conference → roster). Followed teams/players are pinned first in scores, highlighted in Gamecast and boosted in news; settings stay on your device (localStorage), no account
- Dynamic backdrop: sport artwork tinted with the sport's accent, team colors + logo on team pages, the two teams split diagonally in Gamecast, player flags/headshots for golf, tennis and event sports. Respects `prefers-reduced-motion`.
- **Grok Top 25** tab in CFB rankings, with a comparison chart against the live AP/Coaches/CFP polls and the official 12-team CFP bracket page (seeds, sites, times, TV, scores)

Data comes from ESPN's public JSON feeds and public RSS feeds. No API keys are used.

## Run locally

```bash
npm install
npm start          # http://localhost:8787 (or $PORT)
```

Requires Node 20+. Deploys as-is on any Node host (e.g. Render: build `npm install`, start `npm start`).

## Sport catalog

Defined in `public/catalog.js` (client) and `server/catalog.js` (server). Every entry has `kind` (`team`, `event`, `golf`, `tennis`, `news`), a family, an accent color and a group.

| Support | Sports |
|---|---|
| Full Gamecast (box score, plays, lineups, leaders) | CFB, NFL, MLB, NBA, WNBA, NHL, MLS, NWSL, Premier League, LaLiga, Bundesliga, Serie A, Ligue 1, Champions League, Liga MX, men's and women's college basketball, college baseball |
| Leaderboard / match Gamecast | Golf (PGA, LPGA), Tennis (ATP, WTA) |
| Event cards (fight card / race sessions and results) | UFC, Formula 1, NASCAR Cup, IndyCar |
| Headlines only (no free scores feed) | Boxing |
| Results, computed standings, teams, news, championship bracket (no play-by-play) | AUSL Pro Softball (see below) |

Migration never turns on a sport. An existing saved setup keeps exactly its sports, follows and mutes.

## Grok Top 25

The Grok order comes from a weekly automation and is stored in `data/grok-top25/<YYYY-MM-DD>.json` (plus `latest.json`). AP, Coaches and CFP ranks are **always pulled live from ESPN** when the API is called and are never stored or estimated. CFP shows "not released" until ESPN publishes it.

Add a week:

```bash
node scripts/update-grok-top25.js run.json   # validates, computes movement, writes dated file + latest.json
```

Input schema (`run.json`):

```jsonc
{
  "date": "2026-10-18",            // required, YYYY-MM-DD
  "season": 2026, "week": 8, "afterWeek": 8,
  "title": "Grok Top 25",          // required
  "source": "grok-weekly-automation",
  "method": { "note": "40% predictive + 60% résumé", "predictiveWeight": 0.4, "resumeWeight": 0.6, "overrides": false },
  "ranks": [                       // required, unique teams, rank >= 1
    { "rank": 1, "team": "Ohio State", "record": "6-1", "reason": "Best predictive (SP+/FPI #1)…" }
  ],
  "justMissed": ["Auburn"],
  "apTop5": [{ "rank": 1, "team": "Miami" }],
  "notes": {                       // Grok's own text, copied verbatim every week
    "risersFallers": "Biggest risers in the hybrid view are…",
    "apVsGrok": "AP has Miami #1, …",      // optional; if Grok writes one combined paragraph, omit it and the script reuses risersFallers
    "nextWeek": "Week 8 features Utah vs. Houston, …",
    "cfpOutlook": "Projected byes: Ohio State …"   // shown as "Grok's CFP outlook"; the CFP bracket is separate, see /api/brackets
  }
}
```

Notes keys must be one of the four above and must be strings. Any that are missing get a warning and show "Not included in this week's Grok output."

The script adds `prev`, `move` (number, `"new"` or `null` for the first week), `previous` and `droppedOut`.

`GET /api/grok-top25[?date=YYYY-MM-DD]` returns the stored run with each team resolved to ESPN team info, its conference and `live: { ap, coaches, cfp }`, plus `livePolls` and `history`. (The old JT bracket is gone; the only bracket is the official CFP one at `/api/brackets`, see below.)

## CFP bracket (Rankings → Bracket, `#/rankings/bracket`)

`GET /api/brackets` (cached 60 s, 10 s while a CFP game is live) returns **only the official 12-team College Football Playoff bracket** (`id: "cfp"`); the JT and AP projected brackets were removed in v1.8.1. It is built from ESPN, never projected:

- **Seeds:** ESPN's "College Football Playoff Seedings" ranking (`/rankings`, type `tournament`, 12 teams, seed = rank), released on Selection Day.
- **Games:** ESPN's postseason scoreboard (`scoreboard?seasontype=3&groups=80`), the 11 CFP games with seeds (`curatedRank`), site, date, TV network and score. First round 5v12, 6v11, 7v10, 8v9 on campus (higher seed hosts); quarterfinals 1 v 8/9 (Peach), 2 v 7/10 (Fiesta), 3 v 6/11 (Cotton), 4 v 5/12 (Rose); semifinals Orange (Peach winner v Rose winner) and Sugar (Fiesta winner v Cotton winner); title game at Allegiant Stadium (2026-27 structure from collegefootballplayoff.com).
- The two ESPN sources are cross-checked (`bracket.verified`). A later-round slot is filled from ESPN's teams if set, else from the winner of a completed feeder game, else reads "Winner of …". If ESPN has neither seedings nor seeded games the status is `"pending"` with the committee's release dates; nothing is shown from a projection.

Old links `#/rankings/bracket/jt|ap|cfp` open the same page. Test with edited ESPN-shaped events: `node scripts/make-cfp-fixture.js /tmp/cfp.json live; BRACKETS_FIXTURE=/tmp/cfp.json PORT=8792 node server/index.js` (made-up results; local only, never set on Render).

## Big plays, account sync, tab/data fix (v1.4.0)

- **Big-play animations:** `server/bigplay.js` classifies each play (`bp` on every play, plus a game-level `big` list) per sport; `public/bigplay.js` draws the pop-out overlay (CSS only, no audio, `prefers-reduced-motion` gets a static card). Thresholds per sport are in `CHANGELOG.md`. Unit tests use trimmed real ESPN payloads (`tests/fixtures/bigplay/`). Browser test hook: `window.__ssBP`.
- **Account sync (optional, recovery code):** `server/sync.js` (router), `syncdata.js` (code format, allow-list, merge), `syncstore.js` (Postgres store + in-memory fake), `db.js` (Neon HTTPS adapter, lazy-required); client `public/sync.js` plus the Account card in Settings. Design and trade-offs: `PROPOSAL-account-sync.md` (Option B, implemented).
  - Env: `NEON_DATABASE_URL` or `DATABASE_URL` (a `postgresql://` URL), `SYNC_PEPPER` (16+ random characters, never change it), optional `SYNC_SCHEMA`. Missing either one: the feature is hidden. Never commit these; set them in Render's environment.
  - Local tests need no database: `npm test` uses the in-memory store. `tests/sync-neon.test.js` runs only when `NEON_DATABASE_URL` is set and uses a throwaway `sync_test_<random>` schema that it drops.
- **Sport strip rule:** on `#/rankings/(lists|list|playoffs)/<sport>` the strip highlights `<sport>` (`shownSport()` in `public/app.js`); on every other page it highlights the saved sport. Regression cases are `TM-*` in `scripts/qa-v21.js`.
- Browser QA: `bash scripts/qa-v21.sh` (390x844, `screenshots/v21/`).

## AUSL Pro Softball (v1.3.1 "Windmill")

The Athletes Unlimited Softball League is not on ESPN, so `server/ausl.js` (CJS provider, wired in `server/sports.js` and `server/index.js`) builds it from public data, cached server-side:
- **Wikipedia** "2026 AUSL season" game log (CC BY-SA 4.0): results, schedule, postseason. Standings are **computed** from it (not the league's table).
- **MLB Stats API** (sport 576, league 6044): team names, venues, rosters, logos only. Its terms say "individual, non-commercial, non-bulk use"; keep usage small.
- **theausl.com**: link-only. Its terms of use forbid scraping.
- `data/ausl-2026.json` is the saved fallback (flagged `stale`) when sources are down; rebuild with `node scripts/build-ausl-snapshot.js`. `AUSL_WIKI_BASE` / `AUSL_MLB_BASE` override the source URLs (used by QA to simulate outages).
- Team ids are `ausl:<MLB team id>`; game ids `YYYYMMDDNN`. No followable players, no play-by-play or Gamecast who/what (no legal source). Offseason shows the last results, final table and champion; no next-season date unless a real source gives one.
- Mute logic: `MUTE_WORDS.ausl` includes "softball" so AUSL stories survive when AUSL is picked. The provider is year-aware (tries next year's Wikipedia article, then falls back; the parser is verified only against the 2026 layout).
- Tests: `tests/ausl.test.mjs`; `npm test` runs 13 suites; `scripts/qa-v20.sh` runs browser QA at 390px (`screenshots/v20/`, gitignored) and `node scripts/qa-report-v20.js <commit>` writes `QA-REPORT-windmill.md`.

## Picker, mute-unselected, Gamecast who/what (v1.3.0 "Pick Six")

- **Teams picker** (`public/picker.js`): groups by league, sorted by location-first full name; collapsible groups, A/Z or Conference sort, search.
- **Mute unselected sports** (`muteUnselected` in settings v6): Settings › Mute. Derived at read time (`mutedSports()` / `mutedSportWords()` in `public/lib.js`), never written into `muteLeagues`; inert while `sportsChosen` is false.
- **Gamecast who/what:** `server/playwho.js` turns an ESPN play into `{text, who[{role,name,...}]}` per sport; `server/ncaa-pbp.js` is the NCAA.com fallback; `public/whoplay.js` renders it (banner, play list, graphic caption). Fixtures: `tests/fixtures/plays/` (regenerate with `node scripts/make-playwho-fixtures.js`).
- **Account sync:** design only, see `PROPOSAL-account-sync.md` (mockups `docs/mocks/`, built by `scripts/make-account-mocks.js`).
- Tests: `npm test` runs 12 suites; `scripts/qa-v19.sh` runs the browser + live QA (390px) and writes `qa-results.json` + `screenshots/v19/`; `node scripts/qa-report-v19.js <commit>` writes `QA-REPORT-pick-six.md`.

## Rankings & Brackets (v1.2.0 "Bracket Buzzer")

Hub: `#/rankings/lists`. Per sport: `#/rankings/list/<sport>` (Top list) and `#/rankings/playoffs/<sport>` (bracket / championship). Sports: `nfl nba wnba mcbb wcbb mlb cbase softball gymnastics`. API: `GET /api/lists`, `/api/lists/:sport`, `/api/playoffs/:sport` (unknown sport → 400).

- **NFL / NBA / WNBA / MLB lists** are "JT Power Rankings" from ESPN standings: `score = 100 × (0.50·A + 0.35·B + 0.15·C)` where A = shrunk win %, B = shrunk point/run differential per game, C = last-10 form (see `server/rank-lists.js`; per-league `k` and scale are listed there and in the in-app method card). Snapshots are written to `data/lists/<sport>/YYYY-MM-DD.json` and `latest.json`; movement compares with the previous snapshot.
- **College lists** show the official poll (AP/Coaches, D1Baseball, ESPN.com/USA Softball, Road to Nationals) until a JT list exists: drop `data/jt-lists/<sport>/latest.json` (`{title,date,source,ranks:[{rank,team,reason}]}`) to replace it.
- **Brackets:** pro playoffs are built from ESPN (`server/postseason.js`); NCAA tournaments and the college baseball postseason come from NCAA.com (`server/ncaa.js`); gymnastics has no bracket and shows the championship view.
- States: `preseason`, `early`, `ready`, `final`, `offseason`, `loading`, `unavailable` (lists); `complete`, `live`, `projected`, `preseason`, `none` (brackets).
- Env: `LISTS_DATA_DIR` (snapshot dir), `LISTS_NO_WRITE=1` (don't write snapshots), `JT_LISTS_DIR`, `NCAA_API_BASE` (default `https://ncaa-api.henrygd.me`), `RTN_API_BASE` (Road to Nationals).
- Tests: `npm test` runs all 8 suites; `scripts/qa-v18.sh` runs the browser QA (390px) and writes `qa-results.json` + `screenshots/v18/`; `node scripts/qa-report-v18.js <commit>` writes `QA-REPORT-bracket-buzzer.md`.

## Bowl Tracker (v1.8.0, `#/rankings/bowls`)
- `GET /api/bowls` returns one row per ranked JT team (25 or 35) with its ESPN postseason game (bowl/CFP name, date, TV, venue, opponent + rank, state `pre|in|post|postponed|canceled`, score, W/L), the record line (`summary`: W-L, Top 12, `beatHigher`, live/postponed/canceled counts) and the full ESPN `calendar`. Teams are matched to games by ESPN team id; a team ESPN has not listed yet is a placeholder. "Higher-ranked" = the opponent's JT rank if it is in the JT run, otherwise its ESPN poll rank.
- Cache: 3 min, 10 s while a game is live / about to start. The page refetches every 10 s while a game is live (nothing otherwise) and on reopen.
- Dev/QA env (never on Render): `BOWLS_SAMPLE=1` (honor `?sample=1`), `BOWLS_FIXTURE=<ESPN-shaped json>`, `BOWLS_JT_DATE=YYYY-MM-DD`, `BOWLS_ESPN_URL`. Tests: `node tests/bowls.test.js`; QA: `scripts/qa-v28.sh`, report `QA-REPORT-bowl-tracker-1.8.0.md`.

## Freshness (v1.7.2 "Fresh Start")
- **Server** (`server/cache.js`): per-key TTL cache (scoreboards 8 s live / 60 s, team pages and schedules 5 min). If ESPN errors, the last good value is served for at most 30 min (`STALE_MAX_MS`), with `X-Stale: 1` / `X-Stale-Age` and a `stale-serve` log line; after that the request fails. Team schedule/team page calls log `sched <path> status=… events=… fetchedAt=… stale=…`.
- **Service worker** (`public/sw.js`, ss-v37): `/api` is network-first; on a network error a saved copy ≤ 6 h old is returned flagged (`X-SW-Stale`, `X-SW-Saved-At`), otherwise 503 `{error:"offline"}`. `/api/sync` is never touched.
- **Client** (`public/app.js`): "Offline — showing saved data from <time>" banner for flagged responses; "Updated <time>" lines on Scores and team schedules; reopen refresh (`visibilitychange` after ≥ 20 s, `pageshow` persisted) on every screen except Settings; the live refresh also clears team/schedule entries.
- QA: `scripts/qa-v27.sh` (full suite + FS-* cases), report `QA-REPORT-fresh-start-1.7.2.md`.

## Tests and screenshots

```bash
node tests/migrate.test.mjs                 # saved settings survive upgrades unchanged
node tests/brackets.test.js                 # official CFP bracket (real Selection Day ESPN data) + Bowl Tracker agreement
node tests/sw-offline.test.js               # v1.7.2: service worker offline handling (simulated network)
npm test                                    # every tests/*.test.js|mjs suite
bash scripts/qa-v27.sh                      # v1.7.2 full local QA (servers + headless Chrome) → docs/qa-results-v27.json
node scripts/shots-v16.js [baseUrl] [outDir] [prefix]  # bracket views at 390px → screenshots/v16/
node scripts/screenshots-v4.js [baseUrl]    # Playwright: phone + desktop → screenshots/v4/ (needs playwright-core + Chrome)
```

## Sports shown by default (v1.1.0 "Two-Minute Drill")
Settings key `straightcfb.settings.v1` (schema v5). `sportsChosen: false` (the default) means the user never picked sports, so `settings.sports` is forced to every sport in `public/catalog.js` and the chip bar, Scores, News and Schedule cover all of them. Picking a sport (onboarding or Settings → Sports) sets `sportsChosen: true`; "Show all sports" in Settings → Sports resets it. Migration from v4: saved sports of just `['cfb']` (the old default) are treated as never chosen. Release notes in `CHANGELOG.md`; QA in `QA-REPORT-two-minute-drill.md` (`scripts/qa-v17.sh`).
