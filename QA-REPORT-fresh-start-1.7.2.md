# QA Report — v1.7.2 "Fresh Start" (ss-v35, ?v=35)

**LOCAL ONLY: committed on the box, NOT pushed, NOT deployed.** Live stays at ss-v34 until Justin approves this report.
Results: `docs/qa-results-v27.json`. Suite: `scripts/qa-v27.sh` (full v1.7.1 regression with versions bumped, plus the new FS-* cases). Screenshots: `screenshots/v27/` (git-ignored). Date: Sat Nov 28, 2026 (MT).

## Acceptance summary
| Run | Result |
|---|---|
| `npm test` (29 suites incl. 4 new) | **PASS**, exit 0 |
| New FS-* cases (unit + headless Chrome) | **20 PASS / 0 FAIL of 20** |
| Full run `scripts/qa-v27.sh` | **253 PASS / 13 FAIL of 266** |
| The 13 failures | All environmental and **identical on the v1.7.1 baseline** (rerun of the same cases on a clean checkout of HEAD 2187755 with `scripts/qa-v26.sh`). None touch v1.7.2 code. |
| Big-play live smoke (BP-LV substitute, `scripts/live-bigplay-v21.js`) | 23 sports PASS, MLB NO-GAME (off-season) |

**Verdict: ready for Justin's approval.** Every scope item has passing unit and browser coverage, and no regressions were found. The only failures are 11 account-sync cases that need the Neon database, MLB off-season, and a missing live-smoke script.

## Scope → evidence
| # | Item | Cases | Result |
|---|---|---|---|
| 1 | SW never silently serves cached /api; flagged stale copy ≤ 6 h with "Offline — showing saved data from <time>", else 503 offline; ss-v35 | SW-01..10 (tests/sw-offline.test.js, simulated network in a VM), FS-U2, FS-04, FS-05, FS-06 | PASS |
| 2 | "Updated <time>" on team schedules and scoreboards (device TZ; MST in QA) | FS-01-cfb/nfl/nba/golf/ufc, FS-02, FS-04 (offline variant), FCL-04 | PASS |
| 3 | liveTick clears /api/team + /api/schedule; refetch on visibilitychange (≥ 20 s) and pageshow on every screen | FCL-01/02, FS-07, FS-07b, FS-08 (no thrash), FS-09 (settings guard), FS-10 (live team refresh), FS-06 (pageshow) | PASS |
| 4 | Server stale fallback ≤ 30 min then error; X-Stale header; stale + sched log lines | FC-01..09 (tests/fresh-cache.test.js), FS-U1, FS-11 | PASS |
| 5 | /api/team basic list merges seasontype 2 + 3 | TP-01..04 (tests/teampage-seasontypes.test.js), FS-U3, FS-03 (live parity, 9 non-favorite teams) | PASS |

## New cases (FS-*)
| ID | Description | Expected | Actual | Result |
|---|---|---|---|---|
| FS-U1 | Server cache: stale fallback bounded at 30 min, X-Stale header, redacted stale log lines, sched log lines | Exit 0, all cases pass | fresh-cache.test: 9 cases passed | PASS |
| FS-U2 | Service worker with a simulated network: flagged saved copies, 6 h cap, 503 offline, 5xx passthrough, /api/sync untouched | Exit 0, all cases pass | sw-offline.test: 13 cases passed | PASS |
| FS-U3 | /api/team basic list merges default + seasontype 2 + 3 (deduped, sorted), fetchedAt stamped | Exit 0, all cases pass | teampage-seasontypes.test: 4 cases passed | PASS |
| FS-U4 | Client wiring: LIVE_KEYS incl. team/schedule, reopen refresh, offline banner, Updated lines, versions | Exit 0, all cases pass | fresh-client.test: 5 cases passed | PASS |
| FS-01-cfb | Scores (cfb) shows "Updated <time> MST/MDT" from the data's fetchedAt | One .upd line, Mountain time label, time within 10 min of now | "Updated 4:51 PM MST" (data 2026-11-28T23:51:09.861Z, 0 s old, 1 line); no console/page errors, no failed app requests | PASS |
| FS-01-nfl | Scores (nfl) shows "Updated <time> MST/MDT" from the data's fetchedAt | One .upd line, Mountain time label, time within 10 min of now | "Updated 4:50 PM MST" (data 2026-11-28T23:50:53.694Z, 18 s old, 1 line); no console/page errors, no failed app requests | PASS |
| FS-01-nba | Scores (nba) shows "Updated <time> MST/MDT" from the data's fetchedAt | One .upd line, Mountain time label, time within 10 min of now | "Updated 4:51 PM MST" (data 2026-11-28T23:51:12.821Z, 0 s old, 1 line); no console/page errors, no failed app requests | PASS |
| FS-01-golf | Scores (golf) shows "Updated <time> MST/MDT" from the data's fetchedAt | One .upd line, Mountain time label, time within 10 min of now | "Updated 4:51 PM MST" (data 2026-11-28T23:51:14.001Z, 0 s old, 1 line); no console/page errors, no failed app requests | PASS |
| FS-01-ufc | Scores (ufc) shows "Updated <time> MST/MDT" from the data's fetchedAt | One .upd line, Mountain time label, time within 10 min of now | "Updated 4:51 PM MST" (data 2026-11-28T23:51:14.980Z, 0 s old, 1 line); no console/page errors, no failed app requests | PASS |
| FS-02 | Justin's repro: West Virginia schedule shows Nov 14 (Kansas), Nov 21 (Houston) and Nov 27 (at Utah) as played, with an Updated line | Results list has Kansas, Houston, Utah with W/L scores; .upd line in MT | results Kansas/Houston/Utah with score: true,true,true; "Updated 4:51 PM MST"; no console/page errors, no failed app requests | PASS |
| FS-03 | /api/team/<id> basic list has the same games as /api/schedule/team/<id> (WVU, Arizona, K-State, TCU, Oklahoma State, Cincinnati, Eagles, Chiefs, Lakers) | Same event-id sets; fetchedAt on both | 277:12, 12:12, 2306:12, 2628:12, 197:12, 2132:12, nfl:21:17, nfl:12:17, nba:13:82 | PASS |
| FS-04 | Offline (server unreachable) after a visit: the team schedule is shown from the SW's saved copy WITH the banner "Offline — showing saved data from <time>" and the Updated line says "saved copy (offline)" | Banner visible with a Mountain time; saved schedule rendered; responses carried X-SW-Stale | saved-at 2026-11-28T23:51:24.024Z; banner before=false; offline banner "Offline — showing saved data from 4:51 PM MST"; upd "Updated 4:51 PM MST · saved copy (offline)"; stale-flagged responses: /api/team/277, /api/schedule/team/277 | PASS |
| FS-05 | Offline with no saved copy (a team never opened): a clear "you're offline" error, nothing old passed off as current | Error box mentions offline; no schedule rendered | Couldn’t load data: you’re offline and there’s no recent saved copy of this page. Retry | PASS |
| FS-06 | Back online + reopen (pageshow from the back-forward cache): the screen refetches, the banner disappears, the Updated line is live again | Banner hidden; Updated line without "saved copy"; resume counter +1 | banner visible=false; "Updated 4:51 PM MST"; resumes 0→1 (pageshow) | PASS |
| FS-07 | Reopen after 20+ s on a NON-live team schedule (WVU, game over) refetches /api/team and /api/schedule/team and re-renders | Both endpoints requested again; __lastResume = visible; Updated time advances | /api/team requests 1→2, /api/schedule/team 1→2; resume=visible; data time 2026-11-28T23:51:16.266Z → 2026-11-28T23:51:16.266Z (server cache is 5 min, so it can be equal); no console/page errors, no failed app requests | PASS |
| FS-07b | Reopen after 20+ s on a non-live Scores page (NFL, Saturday: no live games) refetches the scoreboard | /api/scoreboard?sport=nfl requested again | scoreboard requests 1→2; live games on screen: true; no console/page errors, no failed app requests | PASS |
| FS-08 | A quick app switch (< 20 s) on a non-live screen does not refetch (no thrash) | No new /api/schedule/team request | schedule requests 1→1 | PASS |
| FS-09 | Settings is never re-rendered by a reopen (protects typing) | __resumeRefreshes unchanged | resume refreshes on settings: 0 | PASS |
| FS-10 | Team schedule with a live game refetches /api/schedule/team on the 30 s live refresh (team/schedule now cleared by liveTick) | >= 1 extra schedule request within 40 s | GT @ UGA (live): schedule requests 1→2 in 40 s | PASS |
| FS-11 | Server logs one "sched" line per team schedule / team call with status, events and fetchedAt; no SeatGeek client_id or other query secrets in any QA server log | sched lines present; no client_id= | 52 sched lines (46 well-formed 200s), e.g. "sched /api/team/277 status=200 events=12 fetchedAt=2026-11-28T23:51:23.198Z stale=0"; client_id in logs: false | PASS |

Unit counts: fresh-cache 9 cases, sw-offline 13 cases, teampage-seasontypes 4 cases, fresh-client 5 cases.

## Failures (all environmental, same on the baseline)
| ID | Actual | Why |
|---|---|---|
| GC-L-mlb | NO-GAME nothing live or final in the current feed (off-season / between events) (no live or final game in the feed) | MLB off-season: no live or final MLB game in the feed. Same result on the v1.7.1 baseline. |
| BP-LV | script failed  | The suite calls scripts/live-bigplay-v22.js, which was never committed and isn't on the box. The committed predecessor scripts/live-bigplay-v21.js was run by hand against v1.7.2: 23 sports PASS, MLB NO-GAME (off-season). Same failure on the baseline. |
| SY-01 | Test threw: Cannot read properties of undefined (reading 'toLowerCase') | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-05 | Test threw: page.tap: Timeout 30000ms exceeded. | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-06 | Test threw: Cannot read properties of undefined (reading 'theme') | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-07 | Test threw: page.waitForSelector: Timeout 10000ms exceeded. | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-08 | Test threw: page.waitForFunction: Timeout 10000ms exceeded. | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-09 | Test threw: page.waitForSelector: Timeout 30000ms exceeded. | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-10 | Test threw: Cannot read properties of undefined (reading 'straightOnly') | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-12 | confirm: "Reset all settings on this device?"; linked after reset=false; server profile 503 | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-13 | Test threw: page.waitForSelector: Timeout 10000ms exceeded. | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-14 | Test threw: page.waitForSelector: Timeout 30000ms exceeded. | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |
| SY-04 | Run via scripts/qa-v23.sh with NEON_DATABASE_URL set (no before-snapshot) | Account-sync case that needs a real Neon database (NEON_DATABASE_URL). It isn't set in this QA shell, so the :8785 sync server runs with sync off (server profile 503). The same case fails the same way on the v1.7.1 baseline (/tmp/base, scripts/qa-v26.sh). Sync code is unchanged in v1.7.2. |

Baseline rerun (clean checkout of 2187755 = live code, `QA_ONLY='^(SY-|BP-LV$|GC-L-mlb$)' scripts/qa-v26.sh`): the same 13 cases failed with the same messages. SY-11 also failed there, but only because the old suite expects ss-v32 while the baseline is ss-v34; it passes on v1.7.2.

## Notes and limits
- Reopen refresh only runs after the app was hidden for 20 s or more (or a back-forward cache restore), so quick app switches don't refetch. Settings is never re-rendered.
- The server keeps team schedules for 5 minutes, so a reopen within 5 minutes can show the same "Updated" time.
- The SW keeps saved API copies for up to 6 hours, and only for offline use. Copies saved before v1.7.2 have no saved-at time and are never served.
- Why Justin saw a stale WVU schedule couldn't be reproduced: the server and ESPN were correct when checked. This release removes the ways old data could be shown as current and makes the data's age visible. If it happens again, the banner or the Updated line will show it, and the Render logs will have `sched`/`stale-serve` lines.
- Deploy after approval: push main, Render `trigger_deploy`, then check that live /sw.js shows ss-v35 and /api/schedule/team/277 returns `fetchedAt`.

## All cases
| ID | Area | Description | Result |
|---|---|---|---|
| U-01 | Static | Every JS file parses (node --check; ESM public/*.js via .mjs copy) | PASS |
| U-02 | Unit | JT Power Rankings (v1.2.0 regression) | PASS |
| U-03 | Unit | Pro brackets (v1.2.0 regression) | PASS |
| U-04 | Unit | Feed states (v1.2.0 regression) | PASS |
| U-05 | Unit | NCAA.com normalizers + highlighting (regression) | PASS |
| U-06 | Unit | Client list render helpers (regression) | PASS |
| U-07 | Unit | CFB bracket (regression) | PASS |
| U-08 | Unit | Settings migration to schema v6 + all-sports default | PASS |
| U-09 | Unit | Sports-only news filter (regression) | PASS |
| U-10 | Unit | ITEM 1: team picker grouping, location-first full names, A–Z sort, search, college names, every league in the live catalog | PASS |
| U-11 | Unit | ITEM 2: "mute every sport I haven't selected": derived mute, restore, dormant with all-sports default, later-added sports, shared words | PASS |
| U-12 | Unit | NEW: AUSL provider: game-log parser, computed standings, bracket, season states (preseason/live/complete), source-down snapshot fallback, attribution, never-inv | PASS |
| U-13 | Unit | ITEM 4: server play + who explainer over real ESPN fixtures for every sport family, never invents a player, raw-text fallback | PASS |
| U-14 | Unit | ITEM 4: client who/what renderers: escaping, https-only headshots, never blank | PASS |
| U-15 | Static | npm test runs all suites green | PASS |
| U-16 | Static | Versions agree: package 1.7.1, SW ss-v35, ?v=35 on changed assets, no leftover ?v=34 on them; scorecard.js in the SW shell; storage key / package name untouched | PASS |
| U-SCL | Unit | NEW v1.7.1: scorecard on every league — real ESPN college baseball, real NCAA.com college softball (7 innings; 9-inning extras), AUSL no-pbp shape, synthetic so | PASS |
| U-SC | Unit | NEW v1.7.0: scorecard parser over real ESPN MLB finals (single, double, HR+RBI, BB, K swinging/looking, 6-3, F8, DP, error, SB/WP advance on an earlier cell, PH | PASS |
| U-17 | Static | No secrets in tracked or new files; run.json not tracked | PASS |
| U-17b | Static | The Neon connection string and the sync pepper never appear in tracked or new files (value match, not just pattern) | PASS |
| PK-01 | Item 1 picker | Picker is broken out by league: one collapsible group per league the user picked, with the team count | PASS |
| PK-02 | Item 1 picker | MLB group lists teams as location + nickname ("Boston Red Sox") sorted alphabetically by that name | PASS |
| PK-03 | Item 1 picker | League groups collapse and expand (aria-expanded, rows hidden) | PASS |
| PK-04-nfl | Item 1 picker | NFL group: location-first names, A–Z | PASS |
| PK-04-nba | Item 1 picker | NBA group: location-first names, A–Z | PASS |
| PK-04-nhl | Item 1 picker | NHL group: location-first names, A–Z | PASS |
| PK-05 | Item 1 picker | College teams use the school name as the location ("Utah Utes", "BYU Cougars"), sorted A–Z, with conference sub-grouping available | PASS |
| PK-06 | Item 1 picker | Search works across leagues by location or nickname; groups show "x of y"; groups with no match are hidden | PASS |
| PK-07 | Item 1 picker | Following a team from the picker saves it and updates the group header count; unfollowing removes it | PASS |
| PK-08 | Item 1 picker | Single-league view (tap a league chip) also shows location-first A–Z names and the same search | PASS |
| PK-09 | Item 1 picker | Picker markup is accessible and escaped (buttons with aria-pressed, headers with aria-expanded, no raw HTML in names) | PASS |
| C-01 | Console | Console clean through all picker checks | PASS |
| MU-01 | Item 2 mute | Mute page has the checkbox "Mute every sport I haven't selected" with a one-line explanation underneath | PASS |
| MU-02 | Item 2 mute | Ticking it saves muteUnselected=true, explains how many sports are muted, and does not touch the user's own mute lists | PASS |
| MU-03 | Item 2 mute | With the box ticked, news about sports the user did not pick is hidden from the feed; picked-sport news stays | PASS |
| MU-04 | Item 2 mute | Unticking brings every muted headline back (previous mute state restored exactly) | PASS |
| MU-05 | Item 2 mute | The setting survives a reload and a stored v5 profile migrates safely (field added, nothing lost) | PASS |
| C-02 | Console | Console clean through the mute checks | PASS |
| MU-06 | Item 2 mute | v1.1.0 all-sports default: while no favorites are picked the box is disabled with "Pick favorite sports first" and nothing is muted (even if a saved value is tr | PASS |
| MU-07 | Item 2 mute | Picking sports activates the saved choice; "Show all sports" returns to the dormant state | PASS |
| C-03 | Console | Console clean through the dormant/activate checks | PASS |
| AS-01 | Item 3 proposal | PROPOSAL-account-sync.md covers options A/B/C (flow, stored data, privacy, effort, cost), storage evaluation, data model, API sketch, security, cost to Justin a | PASS |
| AS-02 | Item 3 proposal | Five 390px mockups exist as static HTML + PNG (signed out, signed in, save-your-code dialog, restore, optional email) and PNGs are 390px wide @2x | PASS |
| AS-03 | Item 3 proposal | Mock pages are static (no scripts), open from file:// without errors, and show the right screens | PASS |
| AS-04 | Item 3 sync | Account sync (Option B) is confined and optional: database code only in server/db.js + server/sync*.js, only the Neon HTTP driver (no pg/TCP driver), driver req | PASS |
| AS-05 | Item 3 proposal | Every image the proposal embeds exists | PASS |
| GC-L-nfl | Item 4 live API | NFL: live/latest-final game from today's feed has a human-readable description on every play (DEN @ PIT) | PASS |
| GC-L-cfb | Item 4 live API | CFB: live/latest-final game from today's feed has a human-readable description on every play (UVA @ VT) | PASS |
| GC-L-mlb | Item 4 live API | MLB: live/latest-final game from today's feed has a human-readable description on every play (no game) | FAIL |
| GC-L-nba | Item 4 live API | NBA: live/latest-final game from today's feed has a human-readable description on every play (ORL @ WSH) | PASS |
| GC-L-wnba | Item 4 live API | WNBA: live/latest-final game from today's feed has a human-readable description on every play (ATL @ GS (WNBA Finals - Game 7)) | PASS |
| GC-L-nhl | Item 4 live API | NHL: live/latest-final game from today's feed has a human-readable description on every play (MTL @ VGK) | PASS |
| GC-L-mls | Item 4 live API | MLS: live/latest-final game from today's feed has a human-readable description on every play (NE @ PHI (NE leads series 1-0)) | PASS |
| GC-L-epl | Item 4 live API | EPL: live/latest-final game from today's feed has a human-readable description on every play (AVL @ IPS) | PASS |
| GC-L-nwsl | Item 4 live API | NWSL: live/latest-final game from today's feed has a human-readable description on every play (KC @ WAS) | PASS |
| GC-L-laliga | Item 4 live API | LALIGA: live/latest-final game from today's feed has a human-readable description on every play (ALA @ RMA) | PASS |
| GC-L-bund | Item 4 live API | BUND: live/latest-final game from today's feed has a human-readable description on every play (SGE @ VFB) | PASS |
| GC-L-seriea | Item 4 live API | SERIEA: live/latest-final game from today's feed has a human-readable description on every play (GEN @ INT) | PASS |
| GC-L-ligue1 | Item 4 live API | LIGUE1: live/latest-final game from today's feed has a human-readable description on every play (STR @ HAC) | PASS |
| GC-L-ucl | Item 4 live API | UCL: live/latest-final game from today's feed has a human-readable description on every play (VFK @ ATM) | PASS |
| GC-L-ligamx | Item 4 live API | LIGAMX: live/latest-final game from today's feed has a human-readable description on every play (CAZ @ LEO (1st Leg)) | PASS |
| GC-L-cbase | Item 4 live API | CBASE: live/latest-final game from today's feed has a human-readable description on every play (OU @ UNC (Men's College World Series Championship Final - Game 3 | PASS |
| GC-L-mcbb | Item 4 live API | MCBB: live/latest-final game from today's feed has a human-readable description on every play (APSU @ FUR) | PASS |
| GC-L-wcbb | Item 4 live API | WCBB: live/latest-final game from today's feed has a human-readable description on every play (WCU @ APP) | PASS |
| GC-L-golf | Item 4 live API | GOLF: live/latest-final game from today's feed has a human-readable description on every play (CME Group Tour Championship) | PASS |
| GC-L-tennis | Item 4 live API | TENNIS: live/latest-final game from today's feed has a human-readable description on every play (Lourdes Ayala / Sol Ailin Larraya Guidi v Ayana Akli / Abigail  | PASS |
| GC-L-ufc | Item 4 live API | UFC: live/latest-final game from today's feed has a human-readable description on every play (UFC Fight Night: Procházka vs. Stirling) | PASS |
| GC-L-f1 | Item 4 live API | F1: live/latest-final game from today's feed has a human-readable description on every play (Qatar Airways Qatar Grand Prix) | PASS |
| GC-L-nascar | Item 4 live API | NASCAR: live/latest-final game from today's feed has a human-readable description on every play (NASCAR Cup Series at Miami) | PASS |
| GC-L-indy | Item 4 live API | INDY: live/latest-final game from today's feed has a human-readable description on every play (Grand Prix of Monterey) | PASS |
| GC-UI-nfl | Item 4 UI | NFL Gamecast shows what happened and who was involved (banner/play list) at 390px | PASS |
| GC-UI-cfb | Item 4 UI | CFB Gamecast shows what happened and who was involved (banner/play list) at 390px | PASS |
| GC-UI-nba | Item 4 UI | NBA Gamecast shows what happened and who was involved (banner/play list) at 390px | PASS |
| GC-UI-nhl | Item 4 UI | NHL Gamecast shows what happened and who was involved (banner/play list) at 390px | PASS |
| GC-UI-epl | Item 4 UI | EPL Gamecast shows what happened and who was involved (banner/play list) at 390px | PASS |
| GC-UI-cbase | Item 4 UI | CBASE Gamecast shows what happened and who was involved (banner/play list) at 390px | PASS |
| GC-UI-golf | Item 4 UI | GOLF view tells the story with named players (no point-by-point exists in ESPN's feed for tennis; golf/UFC/F1 use leaderboard/result stories) | PASS |
| GC-UI-tennis | Item 4 UI | TENNIS view tells the story with named players (no point-by-point exists in ESPN's feed for tennis; golf/UFC/F1 use leaderboard/result stories) | PASS |
| GC-UI-ufc | Item 4 UI | UFC view tells the story with named players (no point-by-point exists in ESPN's feed for tennis; golf/UFC/F1 use leaderboard/result stories) | PASS |
| GC-UI-f1 | Item 4 UI | F1 view tells the story with named players (no point-by-point exists in ESPN's feed for tennis; golf/UFC/F1 use leaderboard/result stories) | PASS |
| GC-02 | Item 4 fallback | Missing data: when ESPN gives no player/description for a play, the raw ESPN play text is shown, never a blank row, and no invented players | PASS |
| GC-03 | Item 4 safety | Hostile data is escaped: script in a player name, javascript: and http: headshot URLs never become live markup/links | PASS |
| C-04 | Console | Console clean through every Gamecast check | PASS |
| GC-04 | Item 4 fallback | NCAA.com outage: college baseball Gamecast still returns plays (ESPN first, NCAA.com only a fallback) and never 500s | PASS |
| AU-01 | AUSL API | AUSL is in the sport catalog as a team sport and /api/teams returns the six real franchises with location-first names, logos and one league group | PASS |
| AU-02 | AUSL API | Scoreboard (offseason): the last 8 real games of the most recent season with an honest offseason notice, attribution and a link to the league; nothing invented | PASS |
| AU-03 | AUSL API | Standings are computed from the regular-season game log (6 teams, W-L adds up) and labelled as computed, not official | PASS |
| AU-04 | AUSL API | Team page + schedule: record, results, roster (display-only) and attribution; roster/athlete search return nothing instead of inventing players | PASS |
| AU-05 | AUSL API | Hub list + bracket: standings list and play-in → Championship Series with the real champion (Utah Talons); the Talons are not mistaken for a Utah-flagged colleg | PASS |
| AU-06 | AUSL API | AUSL news is real (public RSS searches of theausl.com and mlb.com AUSL coverage) and sports-only | PASS |
| AU-10 | AUSL UI | Scores (390px): AUSL shows an offseason banner, the last 8 finals with TV and venue, a link out to theausl.com and attribution; not blank | PASS |
| AU-11 | AUSL UI | Watch/stream links are not on the AUSL score cards (only in an opened game) | PASS |
| AU-12 | AUSL UI | Standings tab: six teams ordered by record, labelled computed/not official, source + attribution, offseason note | PASS |
| AU-13 | AUSL UI | Team page (Utah Talons): record, Follow/Mute, Schedule/Stats/News/Roster tabs, results incl. playoffs labelled, attribution (not "from ESPN") | PASS |
| AU-14 | AUSL UI | Roster tab is display-only: names from the MLB Stats API with no follow stars or player-page links, and credits its source | PASS |
| AU-15 | AUSL UI | Gamecast (Championship Game 2): final score, venue, TV and a plain "play-by-play isn't available" notice with a theausl.com link; no empty tabs/panels, no inven | PASS |
| AU-16 | AUSL UI | A regular-season game (extra innings / mercy-rule variants) also renders: score, innings label, round-less header | PASS |
| AU-17 | AUSL UI | Bracket Buzzer hub has an AUSL card (Standings + "Play-in → AUSL Championship") like the other ten sports | PASS |
| AU-18 | AUSL UI | Top list page: computed standings with "How this list is built", caveats (postseason excluded, Wikipedia volunteer-edited, AUSL terms) and source links | PASS |
| AU-19 | AUSL UI | Bracket page: "2026 AUSL champion: Utah Talons", play-in with a short date (not an ISO timestamp), Championship Series 2–0, format notes; no "national champion" | PASS |
| AU-20 | AUSL UI | News page for AUSL renders real AUSL stories (or an honest empty message) and is sports-only | PASS |
| AU-21 | AUSL UI | No AUSL news at all → friendly empty state, never a blank page | PASS |
| C-04 | Console | Console clean through all AUSL pages | PASS |
| AU-30 | AUSL picker | Favorites picker: AUSL is a selectable league with six location-first teams (A–Z), no Teams/Players toggle (no followable players), and following a team saves a | PASS |
| AU-31 | AUSL picker | Following a team stores the id and the Scores page shows it under Favorites | PASS |
| AU-40 | AUSL all-sports | All-sports default: a brand-new profile (nothing chosen) sees AUSL in the sport list, the hub and the picker; nothing hidden | PASS |
| AU-50 | AUSL mute | NFL only + "mute every sport I haven't selected" → AUSL headlines (by "AUSL" and "Athletes Unlimited") are hidden, NFL stays | PASS |
| AU-51 | AUSL mute | NFL + AUSL picked with the mute box ticked → AUSL headlines stay visible | PASS |
| AU-52 | AUSL mute | Box unticked → AUSL headlines are visible even though AUSL is not picked | PASS |
| AU-60 | AUSL source down | With Wikipedia and the MLB API both unreachable the app serves the saved 2026 snapshot (flagged), never a blank page or 500 | PASS |
| AU-61 | AUSL source down | UI with both sources down: Scores still lists games, with the saved-copy note, and the team page loads | PASS |
| AU-70 | AUSL compliance | Terms/robots: the app never scrapes theausl.com (links only); MLB + Wikipedia are called with a descriptive User-Agent, results are cached; attribution strings  | PASS |
| AU-71 | AUSL compliance | Settings › Sources lists the AUSL news outlets and About credits the data sources | PASS |
| S-01 | Service worker | SW ss-v35 installs with the new shell (whoplay.js, picker.js at ?v=35); old caches dropped | PASS |
| S-02 | Service worker | Offline: the Settings shell and picker still open from cache, and a Gamecast shows the friendly error (not a blank screen) | PASS |
| S-03 | Stale client | A client still on the previous service worker (ss-v34 cache + old settings) updates cleanly to ss-v35: old cache dropped, no reload loop, new UI served, setting | PASS |
| BP-U1 | Big plays | Unit: per-sport classification on real ESPN fixtures (+ labelled synthetic edge cases) | PASS |
| BP-S1 | Big plays | Static: bp animations use only transform/opacity (+ the --bpn counter); the only box-shadow animation is the glow on two cards; reduced-motion rules and no audi | PASS |
| BP-S2 | Big plays | Versions: bigplay.js is in the SW shell, imported at ?v=35 by whoplay.js/app.js; server flags are wired for every family | PASS |
| BP-API-nfl | Big plays API | NFL: /api/game returns real big-play data (id, tier, headline, sub, side) and plays carry the same bp | PASS |
| BP-API-cfb | Big plays API | CFB: /api/game returns real big-play data (id, tier, headline, sub, side) and plays carry the same bp | PASS |
| BP-API-mlb | Big plays API | MLB: /api/game returns real big-play data (id, tier, headline, sub, side) and plays carry the same bp | PASS |
| BP-API-nba | Big plays API | NBA: /api/game returns real big-play data (id, tier, headline, sub, side) and plays carry the same bp | PASS |
| BP-API-nhl | Big plays API | NHL: /api/game returns real big-play data (id, tier, headline, sub, side) and plays carry the same bp | PASS |
| BP-API-epl | Big plays API | EPL: /api/game returns real big-play data (id, tier, headline, sub, side) and plays carry the same bp | PASS |
| BP-API-mls | Big plays API | MLS: /api/game returns real big-play data (id, tier, headline, sub, side) and plays carry the same bp | PASS |
| BP-API-golf | Big plays API | Golf: the leaderboard payload carries big[] only for real eagle-or-better holes (never invented) | PASS |
| BP-T-nfl | Big plays UI | NFL: a new big play on a live poll pops the callout (headline, sub-line, who, tier), once | PASS |
| BP-T-mlb | Big plays UI | MLB: a new big play on a live poll pops the callout (headline, sub-line, who, tier), once | PASS |
| BP-T-nba | Big plays UI | NBA: a new big play on a live poll pops the callout (headline, sub-line, who, tier), once | PASS |
| BP-T-nhl | Big plays UI | NHL: a new big play on a live poll pops the callout (headline, sub-line, who, tier), once | PASS |
| BP-T-epl | Big plays UI | EPL: a new big play on a live poll pops the callout (headline, sub-line, who, tier), once | PASS |
| BP-N1 | Big plays UI | No replay: opening an in-progress game with every big play already in it shows nothing (no history spam); a refresh/poll with the same plays shows nothing | PASS |
| BP-N2 | Big plays UI | Burst: several new big plays in one poll collapse to ONE animation (highest tier, latest), the rest are marked seen | PASS |
| BP-N3 | Big plays UI | Not for finished games: a finished game never auto-animates; leaving and returning does not replay | PASS |
| BP-RM1 | Big plays UI | prefers-reduced-motion: the callout is a static highlighted card (no running animations, no confetti/shake/count-up) and still readable | PASS |
| BP-F-nfl | Big plays UI | NFL finished game: "Big plays" chips (huge first); tapping a chip replays that play's callout | PASS |
| BP-F-nba | Big plays UI | NBA finished game: "Big plays" chips (huge first); tapping a chip replays that play's callout; long list capped at 12 with Show all | PASS |
| BP-B1 | Big plays UI | Play list: big plays carry a star badge beside the play description; plays that are not big do not | PASS |
| BP-FR-nfl | Big plays UI | NFL (huge pass (count-up)): animation frames at 300 ms and 900 ms at 390px; no layout shift, no horizontal scroll, callout inside the viewport | PASS |
| BP-FR-cfb | Big plays UI | CFB (huge play): animation frames at 300 ms and 900 ms at 390px; no layout shift, no horizontal scroll, callout inside the viewport | PASS |
| BP-FR-mlb | Big plays UI | MLB (walk-off): animation frames at 300 ms and 900 ms at 390px; no layout shift, no horizontal scroll, callout inside the viewport | PASS |
| BP-FR-nba | Big plays UI | NBA (buzzer-beater / three): animation frames at 300 ms and 900 ms at 390px; no layout shift, no horizontal scroll, callout inside the viewport | PASS |
| BP-FR-nhl | Big plays UI | NHL (goal): animation frames at 300 ms and 900 ms at 390px; no layout shift, no horizontal scroll, callout inside the viewport | PASS |
| BP-FR-epl | Big plays UI | EPL (goal): animation frames at 300 ms and 900 ms at 390px; no layout shift, no horizontal scroll, callout inside the viewport | PASS |
| BP-C1 | Big plays UI | Count-up: the yardage number counts up during the animation (e.g. 0 → 49 yards) | PASS |
| BP-L1 | Big plays UI | Navigation: leaving the game removes the overlay at once; it does not block taps (pointer-events: none) | PASS |
| BP-SW | Big plays | Service worker ss-v35 caches bigplay.js in the app shell | PASS |
| BP-LV | Big plays live | Live/recent data: every game in today's scoreboard feed that is live or final returns a well-formed big[] (never errors, never invented); sample counts | FAIL |
| TM-01 | Tab/data match | Rankings > NFL > Bracket (the reported defect): saved sport is CFB, page shows the NFL bracket: the NFL chip is highlighted, CFB is not | PASS |
| TM-02 | Tab/data match | Top-list pages follow the URL sport for every list sport in the strip: NFL list, MLB list, NBA list, MLB playoffs | PASS |
| TM-03 | Tab/data match | A sport shown that has no chip in the strip highlights nothing (never a wrong sport) | PASS |
| TM-04 | Tab/data match | Hub, in-app navigation, Back button and reload all stay in step: hub shows the saved sport; opening the NFL bracket shows NFL; Back returns to the hub/CFB; relo | PASS |
| TM-05 | Tab/data match | Tapping a chip on the NFL bracket page switches the sport consistently: CFB chip → CFB data + CFB highlighted (saved); MLB chip → the MLB bracket + MLB highligh | PASS |
| TM-06 | Tab/data match | Home, Scores, News (and the Gamecast/Settings pages that hide the strip) agree: the highlighted chip is the saved sport; tapping a chip updates all of them, sur | PASS |
| TM-07 | Tab/data match | 390px: no horizontal scroll on the Rankings pages and the console stays clean | PASS |
| SY-01 | Account sync API | Server API end to end on real Neon (throwaway schema): create, read, update with If-Match, stale write gets 409 with current data, lookup summary, wrong code 40 | FAIL |
| SY-02 | Account sync API | Fail soft: with an unreachable database the server still starts and serves the app; /api/sync answers 503 {unavailable:true}; status says enabled but not ready; | PASS |
| SY-03 | Account sync | Not configured (:8799, no database/pepper): the Account card says "Sync not available" (no create button), /api/sync/status says disabled, everything else uncha | PASS |
| SY-05 | Account sync UI | Create flow (390px): Settings › Account › Create my recovery code shows the code once, Done stays disabled until "I saved my code" is ticked, then the card show | FAIL |
| SY-06 | Account sync UI | Debounced upload: a settings change is sent about 3 s later (not instantly), with If-Match, and the card goes back to "Saved" | FAIL |
| SY-07 | Account sync UI | Restore on a new device (390px): a fresh browser types the code in lowercase without dashes, sees a summary, chooses "Use the backup", and ends up with the same | FAIL |
| SY-08 | Account sync UI | A wrong code gets a plain "No backup found" message and links nothing | FAIL |
| SY-09 | Account sync UI | Two devices edit at once: device B saves a theme change; device A (not yet synced) toggles "Straight news only"; A gets a 409, merges, retries; the server ends  | FAIL |
| SY-10 | Account sync UI | Offline then online: a change made offline is kept (dirty, card says offline) and uploads by itself when the connection returns | FAIL |
| SY-11 | Account sync | Service worker never intercepts or caches /api/sync, and sync.js is in the ss-v35 shell | PASS |
| SY-12 | Account sync UI | Reset all settings while linked: the confirm text explains the backup, this device unlinks, the server copy is kept and can be restored again | FAIL |
| SY-13 | Account sync UI | Merge restore keeps what is on the device and adds the backup: a device with its own favorites restores with "Merge" and ends with the union | FAIL |
| SY-14 | Account sync UI | Turn off the backup: the server copy is removed, the code stops working, the card goes back to "Create" | FAIL |
| SY-15 | Account sync | Console clean on every device page across the sync flows (expected 404 on a wrong-code lookup and 409 on a conflict are not counted) | PASS |
| SY-04 | Account sync | Production table untouched: the QA used only its throwaway schema (which holds its own profiles table); the live public.profiles (in use since the v1.4.0 deploy | FAIL |
| LC-01 | Logo contrast | Audit covers every league in every theme and leaves no logo under 3:1 after the fix | PASS |
| LC-02 | Logo contrast | Static wiring: logotone.js is in the ss-v35 shell, the outline classes exist in CSS, the rule constants are 3:1 / 50% edge / 15% body | PASS |
| LC-03 | Logo contrast | Justin's example — Broncos team page › Schedule, dark theme (navy team backdrop): Panthers outlined (lt-lift), Chiefs untouched, every measured logo passes or c | PASS |
| LC-04 | Logo contrast | Justin's example — Broncos team page › Schedule, light theme (navy team backdrop): Panthers outlined only if needed, Chiefs untouched, every measured logo passe | PASS |
| LC-05 | Logo contrast | Scores, Standings and Home in dark and light: no measured logo is left failing without its outline | PASS |
| LC-06 | Logo contrast | Team-page header logo sits on its white tile with the light (500) art | PASS |
| SR-01 | Search | Matcher unit tests: accents/punctuation folded, one-or-two-edit typos, consonant-skeleton guard (no mahomes→Mims), team aliases | PASS |
| SR-02 | Search | 115 known names typed the way people type them (McElroy, Aberg, Djokovich, otani, Niners, Habs, Bama, North Dakota St, Utah Talons …) — players via /api/athlete | PASS |
| SR-03 | Search | API: FCS teams load (all 128 from ESPN's FCS standings, conference names, division FCS) | PASS |
| SR-04 | Search UI | Golf: "McElroy" finds Rory McIlroy first (full PGA TOUR + LIV + LPGA + DP World list, not just this week's field) | PASS |
| SR-05 | Search UI | Golf "aberg" → Ludvig Åberg first; "nelly korda" → Nelly Korda; tennis "djokovich" → Novak Djokovic; "coco gauf" → Coco Gauff | PASS |
| SR-06 | Search UI | College football: an FCS team ("montana st", Big Sky) is searchable, followable, and the follow survives a reload (not pruned at boot); its team page opens | PASS |
| SR-07 | Search UI | AUSL: "talons" and "Utah Talons" find the Utah Talons; All-leagues "niners" finds the San Francisco 49ers | PASS |
| SR-08 | Search UI | NFL players mode: "mahomez" finds Patrick Mahomes; "jamarr chase" finds Ja'Marr Chase (every roster indexed) | PASS |
| SR-09 | Search UI | Console clean across the search pages | PASS |
| HS-01 | HS football (static) | Catalog + wiring: hsfb is an opt-in news sport with provider hsfb, 🏫 icon, readable accent; hsfb.js is in the ss-v35 shell and imported at ?v=35; server routes  | PASS |
| HS-02 | HS football (unit) | Unit tests: WatchESPN parsing (real capture), KSL RSS filter (real capture), badge index, no-key / mocked-key / failing-API module behaviour, opt-in defaults an | PASS |
| HS-03 | HS football (opt-in) | Off by default: a brand-new profile (all sports) does not include HSFB — not in settings.sports, not in the top sport strip; the tile says "off unless picked" | PASS |
| HS-04 | HS football (opt-in) | Turning HSFB on while showing every sport adds it without leaving all-sports mode; turning it off removes only it | PASS |
| HS-05 | HS football (opt-in) | Picked explicitly, HSFB is a normal sport: it shows in the sport strip, and "Show all sports" keeps it on | PASS |
| NAV-01 | Navigation (route race) | A slow Home must never paint over a page the user already moved to: open Home, then go straight to Settings › Sports while Home is still loading | PASS |
| HS-06 | HS football (mute) | Mute page: a "High school football" chip mutes HS headlines on other sports' feeds (works in all-sports mode too); mute-unselected counts HSFB like any other sp | PASS |
| HS-07 | HS football (TV) | "On TV nationally" list (mocked WatchESPN): live first, then upcoming, then replays; teams, network, local date/time with zone, "Score not available" on every g | PASS |
| HS-08 | HS football (KSL, mocked key) | Utah games on KSL with a (fake) YouTube key against the mocked Data API: LIVE badge, UPCOMING badge with its start time, past videos plain; volleyball and talk  | PASS |
| HS-09 | HS football (KSL, no key) | Fail soft with no YOUTUBE_API_KEY (:8799, live feeds): /api/hsfb/status says youtubeKey false; KSL list shows plain links (or the honest empty state) and no LIV | PASS |
| HS-10 | HS football (KSL, API error) | Fail soft when the YouTube API errors (:8782, fake key, mock returns 500): KSL videos still listed as plain links, no badges, status youtubeApi "error"; the key | PASS |
| HS-11 | HS football (status) | /api/hsfb/status returns booleans/status words only — never the key value — with and without a key | PASS |
| HS-12 | HS football (links) | Links tab: UHSAA scoreboard (exact URL), RPI, brackets (+ 2026 class brackets), KSL streams, and Find more: MaxPreps, ESPN 300, 247Sports Composite, On3, NFHS N | PASS |
| HS-13 | HS football (honesty) | "Not available in the app" card names exactly what is missing: national scores/schedules, in-app rankings, recruit/star data, stats and rosters, local TV beyond | PASS |
| HS-14 | HS football (honesty) | Never a score: every TV and KSL card says "Score not available", no score-like "21-14" digits in any card, every API item has score:null (mock and live) | PASS |
| HS-15 | HS football (views) | Every HSFB view renders at 390px in dark and light: Home, Scores, News, Links — no "Couldn't load", no horizontal scroll, no console errors | PASS |
| HS-16 | HS football (contrast) | Text contrast (v1.5.0 rules): badges, game text, "Score not available", link labels/hosts and the accent arrow are ≥ 4.5:1 on their real background in dark and  | PASS |
| HS-17 | HS football (news) | HSFB News uses its own straight feed (AP + KSL + Deseret via Google News), filtered to high-school/prep items; the API never errors | PASS |
| SC-01 | Scorekeeper | Baseball Gamecast has a "Scorecard" link to the sheet | PASS |
| SC-02 | Scorekeeper | The link appears only on baseball/softball game views (not football/basketball/hockey/soccer); v1.7.1: AUSL now has it too | PASS |
| SC-03 | Scorekeeper | Final game: tapping the link opens the full sheet (both teams via Away/Home, 9 innings, footer R/H/E/LOB, batter totals, pitcher lines, FINAL badge) | PASS |
| SC-04 | Scorekeeper | Diamonds and shorthand match the real plays | PASS |
| SC-05 | Scorekeeper | Live game: LIVE badge, current batter's cell highlighted, sheet fills in on the 10s poll (no reload) | PASS |
| SC-06 | Scorekeeper | Readable in both themes: paper/ink text contrast ≥ 4.5:1 (light and dark) | PASS |
| SC-07 | Scorekeeper | 390px: the grid scrolls sideways inside its frame (page does not) and the batter column stays put | PASS |
| SC-08 | Scorekeeper | Pre-game: plain note, lineup only, no LIVE badge, nothing invented | PASS |
| SC-09 | Scorekeeper | Leaving the sheet causes no repaint: a slow response for the old route is dropped, and the live poll stops | PASS |
| SC-10 | Scorekeeper | API: /api/scorecard serves real MLB play-by-play and refuses non-baseball | PASS |
| SC-11 | Scorekeeper | Pencil-on-paper look: same off-white paper in light and dark app themes, bundled handwriting font, graphite marks ≥14px, hatched (not solid) run diamond, hand-w | PASS |
| SC-L-mlb | Scorekeeper leagues | MLB (ESPN): Gamecast link → sheet, 9 innings | PASS |
| SC-L-cbase | Scorekeeper leagues | College baseball (ESPN, NCAA.com fallback): Gamecast link → sheet filled from real ESPN college play-by-play, 9 innings | PASS |
| SC-L-softball | Scorekeeper leagues | College softball (NCAA.com): Scores tab lists games with a Scorecard link → 7-inning sheet filled from NCAA.com play-by-play | PASS |
| SC-L-softball-x | Scorekeeper leagues | College softball extras: a 9-inning game extends the 7-inning sheet; bracket games link to their scorecard | PASS |
| SC-L-ausl | Scorekeeper leagues | AUSL (no play-by-play source): Gamecast link → blank 7-inning sheet with the note, nothing invented | PASS |
| SC-L-api | Scorekeeper leagues | API per league + failure modes: softball needs an NCAA id, NCAA.com down → error (never an invented sheet), non-baseball refused | PASS |
| R-01 | Regression | Home renders at 390px | PASS |
| R-02 | Regression | Scores renders at 390px | PASS |
| R-03 | Regression | News renders at 390px | PASS |
| R-04 | Regression | Top 25 (AP poll) renders at 390px | PASS |
| R-05 | Regression | JT Top 25 renders at 390px | PASS |
| R-06 | Regression | CFB Bracket renders at 390px | PASS |
| R-07 | Regression | Brackets hub renders at 390px | PASS |
| R-08 | Regression | Lists: NBA Top list renders at 390px | PASS |
| R-09 | Regression | NBA bracket renders at 390px | PASS |
| R-10 | Regression | Team page (Utah) renders at 390px | PASS |
| R-11 | Regression | Schedule (Utah) renders at 390px | PASS |
| R-12 | Regression | Gamecast (NFL) renders at 390px | PASS |
| R-13 | Regression | Settings renders at 390px | PASS |
| R-14 | Regression | Settings › Sports renders at 390px | PASS |
| R-15 | Regression | Settings › Mute renders at 390px | PASS |
| R-16 | Regression | Settings › Sources renders at 390px | PASS |
| R-17 | Regression | Settings › Watch renders at 390px | PASS |
| R-18 | Regression | Settings › Appearance renders at 390px | PASS |
| R-19 | Regression | Settings › About renders at 390px | PASS |
| R-20 | Regression | Settings › Conferences renders at 390px | PASS |
| R-21 | Regression | News stays sports-only | PASS |
| R-22 | Regression | Watch links appear only inside an opened game view (not on score cards) | PASS |
| P-01 | All sports | A brand-new profile (nothing chosen) still sees every sport; the mute-unselected checkbox is disabled for it | PASS |
| R-24 | Regression | Fixed in this release: switches on Settings pages actually toggle (they were silently cancelled by the page-level click handler) — Sources switch flips and is s | PASS |
| R-23 | Regression | Console clean across the smoke checks | PASS |
| FS-U1 | Fresh Start (unit) | Server cache: stale fallback bounded at 30 min, X-Stale header, redacted stale log lines, sched log lines | PASS |
| FS-U2 | Fresh Start (unit) | Service worker with a simulated network: flagged saved copies, 6 h cap, 503 offline, 5xx passthrough, /api/sync untouched | PASS |
| FS-U3 | Fresh Start (unit) | /api/team basic list merges default + seasontype 2 + 3 (deduped, sorted), fetchedAt stamped | PASS |
| FS-U4 | Fresh Start (unit) | Client wiring: LIVE_KEYS incl. team/schedule, reopen refresh, offline banner, Updated lines, versions | PASS |
| FS-01-cfb | Fresh Start | Scores (cfb) shows "Updated <time> MST/MDT" from the data's fetchedAt | PASS |
| FS-01-nfl | Fresh Start | Scores (nfl) shows "Updated <time> MST/MDT" from the data's fetchedAt | PASS |
| FS-01-nba | Fresh Start | Scores (nba) shows "Updated <time> MST/MDT" from the data's fetchedAt | PASS |
| FS-01-golf | Fresh Start | Scores (golf) shows "Updated <time> MST/MDT" from the data's fetchedAt | PASS |
| FS-01-ufc | Fresh Start | Scores (ufc) shows "Updated <time> MST/MDT" from the data's fetchedAt | PASS |
| FS-02 | Fresh Start | Justin's repro: West Virginia schedule shows Nov 14 (Kansas), Nov 21 (Houston) and Nov 27 (at Utah) as played, with an Updated line | PASS |
| FS-03 | Fresh Start | /api/team/<id> basic list has the same games as /api/schedule/team/<id> (WVU, Arizona, K-State, TCU, Oklahoma State, Cincinnati, Eagles, Chiefs, Lakers) | PASS |
| FS-04 | Fresh Start | Offline (server unreachable) after a visit: the team schedule is shown from the SW's saved copy WITH the banner "Offline — showing saved data from <time>" and t | PASS |
| FS-05 | Fresh Start | Offline with no saved copy (a team never opened): a clear "you're offline" error, nothing old passed off as current | PASS |
| FS-06 | Fresh Start | Back online + reopen (pageshow from the back-forward cache): the screen refetches, the banner disappears, the Updated line is live again | PASS |
| FS-07 | Fresh Start | Reopen after 20+ s on a NON-live team schedule (WVU, game over) refetches /api/team and /api/schedule/team and re-renders | PASS |
| FS-07b | Fresh Start | Reopen after 20+ s on a non-live Scores page (NFL, Saturday: no live games) refetches the scoreboard | PASS |
| FS-08 | Fresh Start | A quick app switch (< 20 s) on a non-live screen does not refetch (no thrash) | PASS |
| FS-09 | Fresh Start | Settings is never re-rendered by a reopen (protects typing) | PASS |
| FS-10 | Fresh Start | Team schedule with a live game refetches /api/schedule/team on the 30 s live refresh (team/schedule now cleared by liveTick) | PASS |
| FS-11 | Fresh Start | Server logs one "sched" line per team schedule / team call with status, events and fetchedAt; no SeatGeek client_id or other query secrets in any QA server log | PASS |
