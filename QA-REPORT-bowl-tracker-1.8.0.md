# QA Report: Straight Sports v1.8.0 "Bowl Tracker"

Branch `mockup/bowl-tracker` (rebased on main 31aaff6), SW `ss-v37`. Script: `scripts/qa-v28.js` / `.sh`. Run on Sun Dec 6, 2026 (America/Denver). Local servers only; no push, merge or deploy.

## Result

**295 PASS / 2 FAIL / 1 SKIP of 298** (after re-running the 8 cases that failed in the first full run; see below).

- Full suite run once end to end (first run: 287 PASS / 10 FAIL / 1 SKIP). 8 failures were test-script problems and passed in subset re-runs after the test fix (S-01, BP-T-epl, HS-07, BT-13, BT-17, BT-21, BT-41, BT-42). The full suite was not re-run end to end with the final script.
- `npm test` (all unit tests) and `tests/bowls.test.js` (14 checks) pass.
- Bowl Tracker: 0 of 35 JT teams had a real ESPN bowl/CFP matchup at last check (ESPN had 2 of 47 slots with teams, none JT). Placeholders show for the rest; full matchups were tested with a synthetic fixture (JT-vs-JT, CFP, live, postponed, canceled).
- Tracked: all 35 ranked teams (Top 25 + 26-35), one row each; "higher-ranked" counts by JT rank across all 35.
- Fixed in this release: week picker clipped at 390px (BT-40), bottom rows of "Also ranked 26-35" under the tab bar (BT-41), 35-team list display (BT-42).

## Open FAIL / SKIP

- **GC-L-mlb FAIL**: MLB off-season: no live/final game in feed. Also FAILs on v1.7.2 baseline (qa-v27).
- **BP-LV FAIL**: scripts/live-bigplay-v22.js does not exist (only v21). Also FAILs on v1.7.2 baseline.
- **FS-10 SKIP**: No live CFB game right now (environmental SKIP).

## Failures in the first full run that were resolved

- **S-01**: test regex expected v=35; fixed to v=37
- **BP-T-epl**: timeout under load; passes on re-run
- **HS-07**: screenshot timeout under load; passes on re-run
- **BT-41**: full-run state leak (Compare tab left active by BT-R1); test now taps Top first
- **BT-42**: same state leak as BT-41
- **BT-21**: Calendar filter left on by BT-12; test now resets to All
- **BT-17**: same as BT-21
- **BT-13**: test regex fixes (badge letter, uppercase text)

Note: the Rankings page link still reads "JT Top 25" with a 35-team list. That label comes from main (31aaff6) and is not changed here.

## Every check

| ID | Area | Status | Detail |
|---|---|---|---|
| U-01 | Static | PASS | 137 files OK |
| U-02 | Unit | PASS | rank-lists: 12 tests passed |
| U-03 | Unit | PASS | postseason: 12 tests passed |
| U-04 | Unit | PASS | feeds: 16 tests passed |
| U-05 | Unit | PASS | ncaa+highlight: 9 tests passed |
| U-06 | Unit | PASS | lists-render: 12 tests passed |
| U-07 | Unit | PASS | brackets.test.js: 10 groups passed |
| U-08 | Unit | PASS | migrate.test: all assertions passed / migrate v5 (all-sports default): ok |
| U-09 | Unit | PASS | news-filter ok |
| U-10 | Unit | PASS | picker.test: 486 assertions passed |
| U-11 | Unit | PASS | mute-unselected.test: 79 assertions passed |
| U-12 | Unit | PASS | ausl.test.mjs: 30 passed |
| U-13 | Unit | PASS | playwho.test: 1835 assertions passed |
| U-14 | Unit | PASS | whoplay.test: 24 assertions passed |
| U-15 | Static | PASS | tabsport.test.mjs: 11 assertions passed / whoplay.test: 24 assertions passed |
| U-16 | Static | PASS | package 1.8.0, lock 1.8.0, name straight-sports, SW ss-v37, leftover ?v=36 refs in 0 files |
| U-SCL | Unit | PASS | scorecard-leagues: 50 assertions passed |
| U-SC | Unit | PASS | scorecard: 59 assertions passed |
| U-17 | Static | PASS | key-like literals: none; SeatGeek value in files: none; YouTube/Neon/pepper values in files: none (1 set); run.json tracked: false |
| U-17b | Static | PASS | 2 secret value(s) checked across tracked/new files: none found |
| PK-01 | Item 1 picker | PASS | nfl[true] 🏈 NFL 32 teams / mlb[false] ⚾ MLB 30 teams / nba[false] 🏀 NBA 30 teams / nhl[false] 🏒 NHL 32 teams / cfb[false] 🏈 College Football |
| PK-02 | Item 1 picker | PASS | 30 teams; first 4: Arizona Diamondbacks, Athletics, Atlanta Braves, Baltimore Orioles; Boston Red Sox at #5; sorted=true |
| PK-03 | Item 1 picker | PASS | collapsed {"e":"false","n":0}; reopened {"e":"true","n":30} |
| PK-04-nfl | Item 1 picker | PASS | 32 teams; found Dallas Cowboys, Philadelphia Eagles, Kansas City Chiefs; sorted=true; first: Arizona Cardinals, Atlanta Falcons, Baltimore R |
| PK-04-nba | Item 1 picker | PASS | 30 teams; found Boston Celtics, Utah Jazz, Golden State Warriors; sorted=true; first: Atlanta Hawks, Boston Celtics, Brooklyn Nets |
| PK-04-nhl | Item 1 picker | PASS | 32 teams; found Boston Bruins, Utah Mammoth, Vegas Golden Knights; sorted=true; first: Anaheim Ducks, Boston Bruins, Buffalo Sabres |
| PK-05 | Item 1 picker | PASS | 138 FBS teams; Utah Utes=true, BYU Cougars=true; sorted=true; 11 conference sub-headers e.g. ACC, American, Big 12, Big Ten |
| PK-06 | Item 1 picker | PASS | "boston" → Boston Red Sox, Boston Celtics, Boston Bruins, Boston College Eagles in /////////mlb/nba/nhl/cfb (1 of 30; 1 of 30; 1 of 32; 1 of |
| PK-07 | Item 1 picker | PASS | after tap: "30 teams · 1 following" follow=mlb:2; after untap: "30 teams" follow=0 |
| PK-08 | Item 1 picker | PASS | 30 NBA teams sorted=true; "uta" → Utah Jazz |
| PK-09 | Item 1 picker | PASS | {"rows":262,"bad":0,"hd":0,"inj":0} |
| C-01 | Console | PASS | no console/page errors, no failed app requests (third-party CDN noise ignored: 0) |
| MU-01 | Item 2 mute | PASS | {"label":"Mute every sport I haven’t selected","sub":"Hides every sport you didn’t pick, even ones added later. Untick to bring them back.", |
| MU-02 | Item 2 mute | PASS | {"mu":true,"ml":[],"kw":[],"mt":[],"v":6,"note":"Muting 28 sports: news and games outside NFL are hidden."} |
| MU-03 | Item 2 mute | PASS | visible: NFL: Chiefs beat Bills in overtime thriller |
| MU-04 | Item 2 mute | PASS | muteUnselected=false, own mutes 0/0; 6/6 headlines visible |
| MU-05 | Item 2 mute | PASS | reload kept=true; migrated v6, muteUnselected=false, sports nfl,golf, follow cfb:254, muteLeagues betting |
| C-02 | Console | PASS | no console/page errors, no failed app requests (CDN noise 0) |
| MU-06 | Item 2 mute | PASS | disabled=true, checked=false, hint "Pick favorite sports first", link=true; news visible 6/6 |
| MU-07 | Item 2 mute | PASS | {"dis":false,"chk":true,"note":"Muting 28 sports: news and games outside NFL are hidden."} |
| C-03 | Console | PASS | no console/page errors, no failed app requests (CDN noise 0) |
| AS-01 | Item 3 proposal | PASS | 170 lines, 24 required items present |
| AS-02 | Item 3 proposal | PASS | all present; sizes 780x1688 |
| AS-03 | Item 3 proposal | PASS | signed-out: scripts=0 ok=true · signed-in: scripts=0 ok=true · save-code: scripts=0 ok=true · restore: scripts=0 ok=true · email-later: scri |
| AS-04 | Item 3 sync | PASS | @neondatabase in: server/db.js; lazy require=true; other db deps: none; /api/sync in: public/app.js,public/sw.js,public/sync.js,server/index |
| AS-05 | Item 3 proposal | PASS | 5 images, missing: none |
| GC-L-nfl | Item 4 live API | PASS | football, post, 177 plays, 149 with players, blank 0, source ESPN; roles: Rusher 51, Tackled by 136, Passer 69, Target 66, Quarterback 6, Ki |
| GC-L-cfb | Item 4 live API | PASS | football, post, 184 plays, 159 with players, blank 0, source ESPN; roles: Rusher 65, Tackled by 125, Kicker 11, Penalty on 11, Passer 61, Ta |
| GC-L-mlb | Item 4 live API | FAIL | NO-GAME nothing live or final in the current feed (off-season / between events) (no live or final game in the feed) |
| GC-L-nba | Item 4 live API | PASS | generic, post, 154 plays, 147 with players, blank 0, source ESPN; roles: Shooter 107, Rebound 16, Turnover 2, Steal 1, Subbed in 16, Subbed  |
| GC-L-wnba | Item 4 live API | PASS | generic, post, 133 plays, 118 with players, blank 0, source ESPN; roles: Shooter 87, Player 2, Jump ball 2, Gains possession 1, Subbed in 7, |
| GC-L-nhl | Item 4 live API | PASS | generic, post, 85 plays, 76 with players, blank 0, source ESPN; roles: Shot 34, Goalie 22, Hit by 14, Hit on 14, Giveaway 14, Won faceoff 8  |
| GC-L-mls | Item 4 live API | PASS | generic, post, 26 plays, 16 with players, blank 0, source ESPN; roles: Comes on 7, Goes off 7, Booked 6, Scorer 3, Assist 1 · e.g. Goal: Goa |
| GC-L-epl | Item 4 live API | PASS | generic, in, 1 plays, 0 with players, blank 0, source ESPN; roles:  |
| GC-L-nwsl | Item 4 live API | PASS | generic, post, 30 plays, 14 with players, blank 0, source ESPN; roles: Scorer 3, Assist 2, Comes on 7, Goes off 7, Booked 4 · e.g. Yellow Ca |
| GC-L-laliga | Item 4 live API | PASS | generic, in, 7 plays, 3 with players, blank 0, source ESPN; roles: Booked 2, Scorer 1, Assist 1 · e.g. Goal: Goal! Osasuna 1, Elche 0. Aimar |
| GC-L-bund | Item 4 live API | PASS | generic, post, 29 plays, 17 with players, blank 0, source ESPN; roles: Comes on 10, Goes off 10, Booked 4, Scorer 2, Assist 2, Own goal 1 ·  |
| GC-L-seriea | Item 4 live API | PASS | generic, post, 26 plays, 16 with players, blank 0, source ESPN; roles: Booked 4, Scorer 4, Comes on 8, Goes off 8, Assist 2 · e.g. Goal - He |
| GC-L-ligue1 | Item 4 live API | PASS | generic, in, 1 plays, 0 with players, blank 0, source ESPN; roles:  |
| GC-L-ucl | Item 4 live API | PASS | generic, post, 20 plays, 14 with players, blank 0, source ESPN; roles: Sent off 1, Comes on 10, Goes off 10, Booked 1, Scorer 2, Assist 1 ·  |
| GC-L-ligamx | Item 4 live API | PASS | generic, post, 27 plays, 17 with players, blank 0, source ESPN; roles: Booked 5, Comes on 10, Goes off 10, Scorer 2, Assist 2 · e.g. Yellow  |
| GC-L-cbase | Item 4 live API | PASS | baseball, post, 226 plays, 187 with players, blank 0, source ESPN; roles: Pitcher 187, Batter 172, Runner on 2nd 14, Runner on 3rd 11 · e.g. |
| GC-L-mcbb | Item 4 live API | PASS | generic, post, 151 plays, 141 with players, blank 0, source ESPN; roles: Rebound 13, Player 25, Shooter 102, Assist 35, Turnover 1 · e.g. Ma |
| GC-L-wcbb | Item 4 live API | PASS | generic, post, 138 plays, 133 with players, blank 0, source ESPN; roles: Rebound 9, Shooter 84, Assist 29, Player 36, Turnover 4 · e.g. Made |
| GC-L-golf | Item 4 live API | PASS | golf, post, 12 plays, 12 with players, blank 0, source ESPN; roles: Player 12 · e.g. +E: Hideki Matsuyama made a +e (4) on hole 18 (par 4);  |
| GC-L-tennis | Item 4 live API | PASS | tennis, post, 1 plays, 1 with players, blank 0, source ESPN; roles: Player 2 · e.g. Match result: Lucija Ciric Bagaric / Angelica Moratelli  |
| GC-L-ufc | Item 4 live API | PASS | event, post, 14 plays, 14 with players, blank 0, source ESPN; roles: Opponent 14, Winner 14 · e.g. Result: Anvarbek Daniyalbekov defeated Ro |
| GC-L-f1 | Item 4 live API | PASS | event, in, 5 plays, 5 with players, blank 0, source ESPN; roles: P1 5, P2 5, P3 5 · e.g. Running order: 1. Oscar Piastri, 2. Max Verstappen, |
| GC-L-nascar | Item 4 live API | PASS | event, post, 1 plays, 1 with players, blank 0, source ESPN; roles: Winner 1, P2 1, P3 1 · e.g. Result: 1. Ryan Blaney, 2. Tyler Reddick, 3.  |
| GC-L-indy | Item 4 live API | PASS | event, post, 1 plays, 1 with players, blank 0, source ESPN; roles: Winner 1, P2 1, P3 1 · e.g. Result: 1. Scott McLaughlin, 2. Kyle Kirkwood |
| GC-UI-nfl | Item 4 UI | PASS | 8 play sentences, 10 player chips (roles: Quarterback, Kicker, Passer, Target, Extra point), banner=true, scrollWidth 390; e.g. "Patrick Mah |
| GC-UI-cfb | Item 4 UI | PASS | 10 play sentences, 28 player chips (roles: Rusher, Tackled by, Quarterback, Sacked by, Extra point, Recovered by), banner=true, scrollWidth  |
| GC-UI-nba | Item 4 UI | PASS | 2 play sentences, 1 player chips (roles: Shooter), banner=true, scrollWidth 390; e.g. "End of Game" |
| GC-UI-nhl | Item 4 UI | PASS | 7 play sentences, 17 player chips (roles: Shot, Goalie, Goal, Assist), banner=true, scrollWidth 390; e.g. "Game End" |
| GC-UI-epl | Item 4 UI | PASS | 4 play sentences, 5 player chips (roles: Booked, Shooter, Scorer, Assist), banner=true, scrollWidth 390; e.g. "Tyler Dibling (Everton) is sh |
| GC-UI-cbase | Item 4 UI | PASS | 13 play sentences, 32 player chips (roles: Pitcher, Batter, Runner on 2nd, Runner on 3rd), banner=true, scrollWidth 390; e.g. "End of the 9t |
| GC-UI-golf | Item 4 UI | PASS | 24 story/player elements, page 3549 chars, scrollWidth 390; e.g. "Sam Burns made a +e (4) on hole 18 (par 4); now -14 through 18" |
| GC-UI-tennis | Item 4 UI | PASS | 3 story/player elements, page 1544 chars, scrollWidth 390; e.g. "Lucija Ciric Bagaric / Angelica Moratelli vs Madeleine Brooks / Dalayna Hew |
| GC-UI-ufc | Item 4 UI | PASS | 14 story/player elements, page 2263 chars, scrollWidth 390; e.g. "Roman Kopylov defeated Israel Adesanya, round 5 at 5:00" |
| GC-UI-f1 | Item 4 UI | PASS | 1 story/player elements, page 906 chars, scrollWidth 390; e.g. "1. Oscar Piastri, 2. Max Verstappen, 3. Kimi Antonelli" |
| GC-02 | Item 4 fallback | PASS | 7 plays shown with raw text, blank 0, chips 0; e.g. "P.Mahomes kneels to LA 20 for -1 yards." |
| GC-03 | Item 4 safety | PASS | {"x":0,"inj":0,"bad":0,"text":true} |
| C-04 | Console | PASS | no console/page errors, no failed app requests (CDN noise 0) |
| GC-04 | Item 4 fallback | PASS | HTTP 200, 226 plays |
| AU-01 | AUSL API | PASS | catalog AUSL Pro Softball (team, Baseball); teams: Carolina Blaze, Chicago Bandits, Oklahoma City Spark, Portland Cascade, Texas Volts, Utah |
| AU-02 | AUSL API | PASS | 8 events, season 2026/complete; newest UTA @ CHI 6-1; notice: Offseason. The 2026 AUSL season is over; here are its last games. The league p |
| AU-03 | AUSL API | PASS | 6 rows, total W 75 / L 75; first Utah Talons; note "Computed from the season’s game results. Ties are ordered by head-to-h" |
| AU-04 | AUSL API | PASS | rec 16-9, 27 games, roster 19 (display-only), /roster [], game limited=[object Object], plays 0 |
| AU-05 | AUSL API | PASS | list standings/offseason; bracket complete: 2026 AUSL champion: Utah Talons; Beat Chicago Bandits 2–0 in the best-of-3 AUSL Championship Ser |
| AU-06 | AUSL API | PASS | 2 items today; sources ausl-ap:ok ausl-reuters:ok ausl-site:ok ausl-mlb:ok |
| AU-10 | AUSL UI | PASS | 8 games; banner true; attribution true |
| AU-11 | AUSL UI | PASS | 0 watch links |
| AU-12 | AUSL UI | PASS | order idx 287,310,334,357,381,402; computed note true |
| AU-13 | AUSL UI | PASS | UTAH TALONS / 16-9 · 1st in the AUSL · AUSL / + Follow / Mute / Schedule / Stats / News / Roster / UPCOMING / 0 · times in MST / No upcoming |
| AU-14 | AUSL UI | PASS | text 651 chars, follow stars 0, player links 0, credit true |
| AU-15 | AUSL UI | PASS | tabs []; theausl.com links 2; notice true |
| AU-16 | AUSL UI | PASS | SPARK / 14-11 / 12 / – / 4 / Final/8 / BLAZE / 9-16 / Smith Family Stadium · TV: ESPNU / 📋 Scorecard / Play-by-play isn’t availab |
| AU-17 | AUSL UI | PASS | 11 cards; AUSL card present |
| AU-18 | AUSL UI | PASS | chips/method/caveats present; 1368 chars |
| AU-19 | AUSL UI | PASS | AUSL PRO SOFTBALL / CHAMPIONSHIP & PLAYOFF BRACKET / 🥎 AUSL / 🏈 NFL / 🏀 NBA / 🏀 WNBA / 🏀 NCAAM / 🏀 NCAAW / ⚾ MLB / ⚾ CBASE / 🥎 Softball / 🤸  |
| AU-20 | AUSL UI | PASS | 0 story links, 486 chars |
| AU-21 | AUSL UI | PASS | AUSL NEWS / MANY OUTLETS, SIDE BY SIDE · YOUR MUTES APPLIED EVERYWHERE / My teams / All AUSL / Straight only / LATEST / 0 headlines · 0 outl |
| C-04 | Console | PASS | no console/page errors, no failed app requests (CDN noise 0) |
| AU-30 | AUSL picker | PASS | chip=true; names found 6/6; sorted=true; players toggle=false |
| AU-31 | AUSL picker | PASS | follow=["ausl:6481"] |
| AU-40 | AUSL all-sports | PASS | sports tile=true; hub card=true; picker mentions AUSL=true |
| AU-50 | AUSL mute | PASS | visible: NFL: Chiefs beat Bil |
| AU-51 | AUSL mute | PASS | visible: NFL: Chiefs beat Bil / AUSL: Utah Talons sw / Athletes Unlimited S |
| AU-52 | AUSL mute | PASS | visible: NFL: Chiefs beat Bil / AUSL: Utah Talons sw / Athletes Unlimited S |
| AU-60 | AUSL source down | PASS | statuses 200/200/200/200/200; 8 games; notice "ource couldn’t be reached, so this is a saved copy of the 2026 season."; teams 6 |
| AU-61 | AUSL source down | PASS | scores: 8 games, saved-copy note=true; team page true |
| AU-70 | AUSL compliance | PASS | hosts in provider: https://en.wikipedia.org, https://statsapi.mlb.com, https://straight, https://theausl.com, https://www.mlbstatic.com; the |
| AU-71 | AUSL compliance | PASS | 5 AUSL sources: ausl-ap, ausl-reuters, ausl-site, ausl-mlb, ausl-gnews-teams |
| S-01 | Service worker | PASS | PASS on re-run (test regex expected v=35; fixed to v=37). First run: caches ss-v37; 38 shell files; /whoplay.js?v=37,/picker.js?v=37 |
| S-02 | Service worker | PASS | offline settings view 1385 chars; offline game page: "Couldn’t load data: you’re offline and there’s no recent saved copy of this page" |
| S-03 | Stale client | PASS | before: ss-v36; after: ss-v37; main-frame navigations during update: 0; new checkbox present=true; settings v6, follow mlb:2 |
| BP-U1 | Big plays | PASS | bigplay.test.js: 458 assertions passed |
| BP-S1 | Big plays | PASS | 9 bp keyframes; non-transform/opacity: []; bpGlow props box-shadow |
| BP-S2 | Big plays | PASS | SW shell, whoplay, app, gamecast reference bigplay.js?v=37; run.json untracked |
| BP-API-nfl | Big plays API | PASS | 9 big (2 huge); 9 plays carry bp; e.g. "BIG PASS! 20-YARD PASS" |
| BP-API-cfb | Big plays API | PASS | 23 big (3 huge); 23 plays carry bp; e.g. "BIG PASS! 21-YARD PASS" |
| BP-API-mlb | Big plays API | PASS | 4 big (2 huge); 4 plays carry bp; e.g. "WALK-OFF! WALK-OFF SINGLE" |
| BP-API-nba | Big plays API | PASS | 40 big (2 huge); 41 plays carry bp; e.g. "BUZZER-BEATER! GAME-WINNING SHOT" |
| BP-API-nhl | Big plays API | PASS | 7 big (1 huge); 7 plays carry bp; e.g. "OVERTIME GOAL! " |
| BP-API-epl | Big plays API | PASS | 2 big (2 huge); 2 plays carry bp; e.g. "GOAL! 58'" |
| BP-API-mls | Big plays API | PASS | 7 big (6 huge); 7 plays carry bp; e.g. "GOAL! 81'" |
| BP-API-golf | Big plays API | PASS | 17 eagle-or-better holes in event pga-401850982 |
| BP-T-nfl | Big plays UI | PASS | before 0; shown "BIG PASS!" / "20-YARD PASS" / who "Brandon Smith · from Aaron Rodgers" / BIG PLAY · Q3 2:31; auto-hid true; overlays after  |
| BP-T-mlb | Big plays UI | PASS | before 0; shown "WALK-OFF!" / "WALK-OFF SINGLE" / who "Ben Williamson · off Shane Drohan" / HUGE PLAY · Bottom 12th; auto-hid true; overlays |
| BP-T-nba | Big plays UI | PASS | before 0; shown "BUZZER-BEATER!" / "GAME-WINNING SHOT" / who "Jayson Tatum · assist Derrick White" / HUGE PLAY · OT 0.0; auto-hid true; over |
| BP-T-nhl | Big plays UI | PASS | before 0; shown "OVERTIME GOAL!" / "" / who "Kent Johnson · assist Adam Fantilli" / HUGE PLAY · OT 2:22; auto-hid true; overlays after 2+ mo |
| BP-T-epl | Big plays UI | PASS | PASS on re-run (timeout under load; passes on re-run). First run: Test threw: page.waitForSelector: Timeout 45000ms exceeded. @    at /works |
| BP-N1 | Big plays UI | PASS | 9 big plays present, overlays 0, /api/game called 3× (initial + polls) |
| BP-N2 | Big plays UI | PASS | 6 new big plays in one poll → 1 overlay |
| BP-N3 | Big plays UI | PASS | overlays 0 |
| BP-RM1 | Big plays UI | PASS | rm=true, running animations 0, confetti false, count-up false, opacity 1, card x 27–363, "BIG PASS!", removed after ~3.6 s: true |
| BP-F-nfl | Big plays UI | PASS | 9 chips (9 visible), first "BOMB Q2 13:17 · Barion Brown · from Tyler Shough", opened silent (0 overlays), tap → "BOMB!"; scrollWidth 390; n |
| BP-F-nba | Big plays UI | PASS | 40 chips (12 visible), first "BUZZER-BEATER Q4 1.0 · Mikel Brown Jr. · assist Keon Ellis", opened silent (0 overlays), tap → "BUZZER-BEATER! |
| BP-B1 | Big plays UI | PASS | nba: 0 badges of 2 listed plays; nhl: 7 badges of 9 listed plays (★ OVERTIME GOAL); mlb: 1 badges of 9 listed plays (★ WALK-OFF); epl: 2 bad |
| BP-FR-nfl | Big plays UI | PASS | "BOMB!" · 49-YARD PASS; frames 300/900 ms; cards before 62,421,1170,1724 vs during 62,421,1170,1724; page height 4731→4731; CLS 0.0001; scro |
| BP-FR-cfb | Big plays UI | PASS | "BOMB!" · 45-YARD PASS; frames 300/900 ms; cards before 62,393,1276,1757 vs during 62,393,1276,1757; page height 5413→5413; CLS 0.0012; scro |
| BP-FR-mlb | Big plays UI | PASS | "HOME RUN!" · TAKES THE LEAD; frames 300/900 ms; cards before 62,433,1000,1567 vs during 62,433,1000,1567; page height 3962→3962; CLS 0.0000 |
| BP-FR-nba | Big plays UI | PASS | "BUZZER-BEATER!" · TIES IT AT THE BUZZER; frames 300/900 ms; cards before 62,473,1333,1456 vs during 62,473,1333,1456; page height 3510→3510 |
| BP-FR-nhl | Big plays UI | PASS | "OVERTIME GOAL!" ; frames 300/900 ms; cards before 62,374,950,1073 vs during 62,374,950,1073; page height 4470→4470; CLS 0.0000; scrollWidth |
| BP-FR-epl | Big plays UI | PASS | "GOAL!" ; frames 300/900 ms; cards before 62,376,655,778 vs during 62,376,655,778; page height 2826→2826; CLS 0.0000; scrollWidth 390; no co |
| BP-C1 | Big plays UI | PASS | mid 0, end 49 (target 49); screen-reader text "49" |
| BP-L1 | Big plays UI | PASS | taps pass through overlay: true; overlays after navigation: 0 |
| BP-SW | Big plays | PASS | caches ss-v37,scfb-img-cors; bigplay.js cached: true |
| BP-LV | Big plays live | FAIL | script failed  |
| TM-01 | Tab/data match | PASS | highlighted=nfl; pressed=nfl; title="Old School Sports · NFL"; saved sport=cfb; page: NFL / CHAMPIONSHIP & PLAYOFF BRACKET / 🏈 NFL / ⚾ MLB / |
| TM-02 | Tab/data match | PASS | nfl→nfl; mlb→mlb; nba→nba; playoffs/mlb→mlb |
| TM-03 | Tab/data match | PASS | highlighted=nothing; strip visible=true; title="Old School Sports · MLB" |
| TM-04 | Tab/data match | PASS | hub→cfb; bracket→nfl; back(#/rankings/lists)→cfb; forward+reload(#/rankings/playoffs/nfl)→nfl |
| TM-05 | Tab/data match | PASS | tap CFB → #/rankings, highlighted cfb, saved cfb; tap MLB → #/rankings/playoffs/mlb, highlighted mlb, saved mlb |
| TM-06 | Tab/data match | PASS | #/home→nfl; #/scores→nfl; #/news→nfl; tap MLB on News→mlb; reload→mlb; scores→mlb; settings strip hidden=true |
| TM-07 | Tab/data match | PASS | scrollWidth 390/390; no console/page errors, no failed app requests |
| SY-01 | Account sync API | PASS | status {"enabled":true,"ready":true}; create 201 code ok; read(lowercase,no dashes) 200 stripped=true; put 200 rev 1→2; stale put 409 (curre |
| SY-02 | Account sync API | PASS | status {"enabled":true,"ready":false} (38 ms for both calls); create 503; app / 200; /api/health 200; connection string in server log: none |
| SY-03 | Account sync | PASS | status {"enabled":false,"ready":false}; "Sync not available" shown=true; create button shown=false; scrollWidth 390 |
| SY-05 | Account sync UI | PASS | code shape ok=true; Done disabled before tick=true, after=false; card: "Backed up / Saved just now / ● On / Show my recovery code / › / Sync |
| SY-06 | Account sync UI | PASS | at 1 s: server theme dark, dirty true; at 5.5 s: server theme light, rev 1→2, dirty false |
| SY-07 | Account sync UI | PASS | summary: "Found a backup / Last saved Dec 6, 2026 / 3 sports · 1 team · 0 players · 0 muted / USE THE BACKUP ON THIS DEVICE / Merg"; restore |
| SY-08 | Account sync UI | PASS | found card shown=false; linked=false; malformed input message: "That doesn’t look like a code. It’s 12 letters and numbers, " |
| SY-09 | Account sync UI | PASS | server: theme=dark, straightOnly=false, rev 4; A after merge: theme=dark, straightOnly=false, dirty=false; B after Sync now: theme=dark, str |
| SY-10 | Account sync UI | PASS | offline: dirty=true, card line "Offline. Changes will save when you’re back online", server still straightOnly=false; after reconnect: dirty |
| SY-11 | Account sync | PASS | caches ss-v37,scfb-img-cors; cached /api/sync entries: 0; sync.js cached: true |
| SY-12 | Account sync UI | PASS | confirm: "Reset all settings on this device? Your backup is not changed, and this device stops synci"; linked after reset=false; server prof |
| SY-13 | Account sync UI | PASS | sports mlb,nhl,nfl,nba; follow mlb:5,nfl:12; linked=true |
| SY-14 | Account sync UI | PASS | linked after off=false; server read 404 |
| SY-15 | Account sync | PASS | A: {"e":[],"p":[],"f":[]}; B: {"e":[],"p":[],"f":[]} |
| SY-04 | Account sync | PASS | sync_test_fead930dc2.profiles present=true; public.profiles exists=true, rows 1→1, max(updated_at) unchanged; QA code hashes found in public |
| LC-01 | Logo contrast | PASS | 1612 logos in 19 leagues; pass every theme 1482, fixed 127, still under 3:1 after fix 0, unmeasured 3; generated 2026-10-29T04:28:54.695Z |
| LC-02 | Logo contrast | PASS | shell logotone/fuzzy/aliases: true,true,true; css lt-lift/lt-sink: true/true |
| LC-03 | Logo contrast | PASS | 18 measured logos; fixed 1; unfixed failures 0; Panthers fixed:65 lt-lift; Chiefs pass:100; no console/page errors, no failed app requests |
| LC-04 | Logo contrast | PASS | 18 measured logos; fixed 4; unfixed failures 0; Panthers pass:98 ; Chiefs pass:100; no console/page errors, no failed app requests |
| LC-05 | Logo contrast | PASS | dark #/scores: 20 measured, 1 fixed, 0 unfixed; dark #/standings: 8 measured, 0 fixed, 0 unfixed; dark #/home: 8 measured, 0 fixed, 0 unfixe |
| LC-06 | Logo contrast | PASS | first img 500/den.png |
| SR-01 | Search | PASS | fuzzy.test.mjs: 27 assertions passed / picker.test: 486 assertions passed |
| SR-02 | Search | PASS | 116/116 pass |
| SR-03 | Search | PASS | 200; 128 teams in 14 conferences (e.g. United Athletic, Southwestern Athletic, Ivy League, Coastal Athletic Association) |
| SR-04 | Search UI | PASS | McElroy → Rory McIlroy (PGA TOUR · DP World · Northern Ireland) / Dermot Mcelroy (DP World · Northern Ireland) / Jamie McLeary (PGA TOUR · D |
| SR-05 | Search UI | PASS | aberg→Ludvig Åberg; nelly korda→Nelly Korda; djokovich→Novak Djokovic; coco gauf→Coco Gauff |
| SR-06 | Search UI | PASS | row1 Montana State Bobcats (MTST · Big Sky · FCS) 147; follow kept after reload=true; team page: MONTANA STATE BOBCATS 12-1 · 1st in Big Sky |
| SR-07 | Search UI | PASS | talons→Utah Talons; Utah Talons→Utah Talons; niners→San Francisco 49ers |
| SR-08 | Search UI | PASS | mahomez→Patrick Mahomes; jamarr chase→Ja'Marr Chase |
| SR-09 | Search UI | PASS | 4 pages clean |
| HS-01 | HS football (static) | PASS | catalog hsfb opt-in/provider/icon: true; sw shell hsfb.js?v=37: true; app import: true; status route: true; header key: true; key= in URL: f |
| HS-02 | HS football (unit) | PASS | hsfb: 82 assertions passed / migrate v5 (all-sports default): ok / mute-unselected.test: 79 assertions passed |
| HS-03 | HS football (opt-in) | PASS | sportsChosen=false, 28 sports, hsfb in list=false; strip has HSFB=false; tile pressed=false, text="🏫 High School Football National TV games, |
| HS-04 | HS football (opt-in) | PASS | seeded raw list 0 (hsfb false); tap1 29, chosen=false, hsfb=true, pressed=true; tap2 28, hsfb=false, chosen=false |
| HS-05 | HS football (opt-in) | PASS | HSFB visible on home=true; after Show all: chosen=false, 29 sports, hsfb=true |
| NAV-01 | Navigation (route race) | PASS | hash #/settings/sports; bar "Sports"; [data-allsports]=true; 29 sport tiles; home text present=false |
| HS-06 | HS football (mute) | PASS | chip=true; muteLeagues=["hsfb"]; note="Muting 27 sports: news and games outside NFL, CFB are hidden." (expect 27 incl. HSFB) |
| HS-07 | HS football (TV) | PASS | PASS on re-run (screenshot timeout under load; passes on re-run). First run: Test threw: page.screenshot: Timeout 30000ms exceeded. @    at  |
| HS-08 | HS football (KSL, mocked key) | PASS | 4 videos: QAlive00001=LIVE, QAupcom0001=UPCOMING, QApast00001=-, QAplaylist1=-; upcoming line "UPCOMING"; mock stats {"videos":1,"playlistIt |
| HS-09 | HS football (KSL, no key) | PASS | status {"youtubeKey":false,"youtubeApi":"off","youtubeError":null,"youtubeCallsToday":0,"cacheMinutes":{"badges":5,"uploads":10,"rss":10,"tv |
| HS-10 | HS football (KSL, API error) | PASS | api 3 videos, badges=false; status {"youtubeKey":true,"youtubeApi":"error","youtubeError":"YouTube API HTTP 500","youtubeCallsToday":2,"cach |
| HS-11 | HS football (status) | PASS | :8781 {"youtubeKey":true,"youtubeApi":"ok","youtubeError":null,"youtubeCallsToday":2,"cacheMinutes":{"badges":5,"uploads":10,"rss":10,"tv":5 |
| HS-12 | HS football (links) | PASS | 18 links; missing: none; all new-tab+noopener: true; class brackets 7; hype words: false |
| HS-13 | HS football (honesty) | PASS | missing: none; card: National scores and schedules: No free feed carries them. / Rankings in the app: Use the UHSAA RPI and MaxPreps links i |
| HS-14 | HS football (honesty) | PASS | 8 cards, all "Score not available": true; score-like text: 0; 9 API items, all score null: true |
| HS-15 | HS football (views) | PASS | dark #/home: 1616 chars, w 390; dark #/scores: 1544 chars, w 390; dark #/news: 497 chars, w 390; dark #/rankings: 1034 chars, w 390; no cons |
| HS-16 | HS football (contrast) | PASS | min 5.7; dark .hs-b.live 6.47, dark .hs-b.up 6.7, dark .hs-b.rep 8.71, dark .hs-teams 16.06, dark .hs-meta 10.47, dark .hs-noscore 10.47, da |
| HS-17 | HS football (news) | PASS | HTTP 200; 3 items; off-topic 0 |
| SC-01 | Scorekeeper | PASS | link href #/scorecard/mlb/401908043 |
| SC-02 | Scorekeeper | PASS | nfl:0, nba:0, nhl:0, epl:0, cfb:0, ausl:1 |
| SC-03 | Scorekeeper | PASS | {"hash":"#/scorecard/mlb/401908043","cells":37,"inn":9,"foot":"RHELOB","stats":"AB R H RBI BB K","pit":6,"fin":true,"live":false,"side":"awa |
| SC-04 | Scorekeeper | PASS | {"hicks":{"t":"HR","kl":false,"run":true,"ink":true,"rbi":2,"rbiLbl":"2 RBI","out":"","end":false,"notes":""},"diaz":{"t":"E-6","kl":false," |
| SC-05 | Scorekeeper | PASS | before {"live":true,"cur":"1/5","cells":18,"side":"away","mark":1} after {"live":true,"cur":"5/6","cells":22,"side":"away","mark":1}; 2 scor |
| SC-06 | Scorekeeper | PASS | min 6.11; light .sc-p b 7.85, light .sc-t 7.85, light .sc-tbl thead td 6.26, light .sc-s 6.26, light .sc-out 7.85, light .sc-pit td 6.26, li |
| SC-07 | Scorekeeper | PASS | page 390px; {"sw":911,"cw":340,"sl":400,"l0":25,"l1":25,"gl":24} |
| SC-08 | Scorekeeper | PASS | {"note":"Scorecard fills in once the game starts.","cells":0,"live":false,"names":12} |
| SC-09 | Scorekeeper | PASS | stale paint=false (#/scores); after leaving: sheet=false, extra requests 0; no console/page errors, no failed app requests |
| SC-10 | Scorekeeper | PASS | mlb HTTP 200 TB@MIL post cells 37; nfl HTTP 400 |
| SC-11 | Scorekeeper | PASS | light {"paper":"rgb(246, 241, 227)","who":"rgb(246, 241, 227)","minSize":14,"allCaveat":true,"loaded":true,"color":"rgb(74, 74, 74)","hatch" |
| SC-L-mlb | Scorekeeper leagues | PASS | link #/scorecard/mlb/401908043; {"hash":"#/scorecard/mlb/401908043","inn":9,"rows":9,"cells":37,"note":"","src":"Source: ESPN","unk":0,"plac |
| SC-L-cbase | Scorekeeper leagues | PASS | link #/scorecard/cbase/401874451; {"hash":"#/scorecard/cbase/401874451","inn":9,"rows":9,"cells":41,"note":"","src":"Source: ESPN","unk":0," |
| SC-L-softball | Scorekeeper leagues | PASS | 12 list links (WCWS final listed: true); {"hash":"#/scorecard/softball/n6599933","inn":7,"rows":9,"cells":34,"note":"","src":"Source: NCAA.c |
| SC-L-softball-x | Scorekeeper leagues | PASS | {"hash":"#/scorecard/softball/n6599920","inn":9,"rows":9,"cells":36,"note":"","src":"Source: NCAA.com · 7-inning game","unk":0,"placed":0,"k |
| SC-L-ausl | Scorekeeper leagues | PASS | link #/scorecard/ausl/2026071802; {"hash":"#/scorecard/ausl/2026071802","inn":8,"rows":9,"cells":0,"note":"Play-by-play isn’t available for  |
| SC-L-api | Scorekeeper leagues | PASS | {"mlb":"200/9","cbase":"200/9","softball":"200/7","ausl":"200/8","sbEspnId":"400","nfl":"400","down":"502"} |
| R-01 | Regression | PASS | 3683 chars, error box=false, scrollWidth=390 |
| R-02 | Regression | PASS | 2101 chars, error box=false, scrollWidth=390 |
| R-03 | Regression | PASS | 9626 chars, error box=false, scrollWidth=390 |
| R-04 | Regression | PASS | 1307 chars, error box=false, scrollWidth=390 |
| R-05 | Regression | PASS | 1138 chars, error box=false, scrollWidth=390 |
| R-06 | Regression | PASS | 1138 chars, error box=false, scrollWidth=390 |
| R-07 | Regression | PASS | 943 chars, error box=false, scrollWidth=390 |
| R-08 | Regression | PASS | 3302 chars, error box=false, scrollWidth=390 |
| R-09 | Regression | PASS | 2033 chars, error box=false, scrollWidth=390 |
| R-10 | Regression | PASS | 664 chars, error box=false, scrollWidth=390 |
| R-11 | Regression | PASS | 664 chars, error box=false, scrollWidth=390 |
| R-12 | Regression | PASS | 2885 chars, error box=false, scrollWidth=390 |
| R-13 | Regression | PASS | 715 chars, error box=false, scrollWidth=390 |
| R-14 | Regression | PASS | 1707 chars, error box=false, scrollWidth=390 |
| R-15 | Regression | PASS | 563 chars, error box=false, scrollWidth=390 |
| R-16 | Regression | PASS | 1819 chars, error box=false, scrollWidth=390 |
| R-17 | Regression | PASS | 673 chars, error box=false, scrollWidth=390 |
| R-18 | Regression | PASS | 71 chars, error box=false, scrollWidth=390 |
| R-19 | Regression | PASS | 1574 chars, error box=false, scrollWidth=390 |
| R-20 | Regression | PASS | 271 chars, error box=false, scrollWidth=390 |
| R-21 | Regression | PASS | catalog has no political/entertainment category |
| R-22 | Regression | PASS | 0 watch links on the scores list |
| P-01 | All sports | PASS | all-sports note=true, checkbox disabled=true; page text: SPORTS  PICK THE SPORTS YOU WANT. SWITCH BETWEEN THEM WITH THE CHIPS AT THE TOP OF  |
| R-24 | Regression | PASS | nfl-ap: start true, after tap false (stored false), after 2nd tap true |
| R-23 | Regression | PASS | no console/page errors, no failed app requests (CDN noise 0) |
| FS-U1 | Fresh Start (unit) | PASS | fresh-cache.test: 9 cases passed |
| FS-U2 | Fresh Start (unit) | PASS | sw-offline.test: 13 cases passed |
| FS-U3 | Fresh Start (unit) | PASS | teampage-seasontypes.test: 4 cases passed |
| FS-U4 | Fresh Start (unit) | PASS | fresh-client.test: 5 cases passed |
| FS-01-cfb | Fresh Start | PASS | "Updated 7:53 AM MST" (data 2026-12-06T14:53:05.970Z, 10 s old, 1 line); no console/page errors, no failed app requests |
| FS-01-nfl | Fresh Start | PASS | "Updated 7:53 AM MST" (data 2026-12-06T14:53:00.128Z, 17 s old, 1 line); no console/page errors, no failed app requests |
| FS-01-nba | Fresh Start | PASS | "Updated 7:53 AM MST" (data 2026-12-06T14:53:17.893Z, 0 s old, 1 line); no console/page errors, no failed app requests |
| FS-01-golf | Fresh Start | PASS | "Updated 7:53 AM MST" (data 2026-12-06T14:53:19.127Z, 0 s old, 1 line); no console/page errors, no failed app requests |
| FS-01-ufc | Fresh Start | PASS | "Updated 7:53 AM MST" (data 2026-12-06T14:53:19.803Z, 0 s old, 1 line); no console/page errors, no failed app requests |
| FS-02 | Fresh Start | PASS | results Kansas/Houston/Utah with score: true,true,true; "Updated 7:53 AM MST"; no console/page errors, no failed app requests |
| FS-03 | Fresh Start | PASS | 277:12, 12:12, 2306:12, 2628:12, 197:12, 2132:12, nfl:21:17, nfl:12:17, nba:13:82 |
| FS-04 | Fresh Start | PASS | saved-at 2026-12-06T14:53:32.528Z; banner before=false; offline banner "Offline — showing saved data from 7:53 AM MST"; upd "Updated 7:53 AM |
| FS-05 | Fresh Start | PASS | Couldn’t load data: you’re offline and there’s no recent saved copy of this page. Retry |
| FS-06 | Fresh Start | PASS | banner visible=false; "Updated 7:53 AM MST"; resumes 0→1 (pageshow) |
| FS-07 | Fresh Start | PASS | /api/team requests 1→2, /api/schedule/team 1→2; resume=visible; data time 2026-12-06T14:53:20.549Z → 2026-12-06T14:53:20.549Z (server cache  |
| FS-07b | Fresh Start | PASS | scoreboard requests 1→2; live games on screen: true; no console/page errors, no failed app requests |
| FS-08 | Fresh Start | PASS | schedule requests 1→1 |
| FS-09 | Fresh Start | PASS | resume refreshes on settings: 0 |
| FS-10 | Fresh Start | SKIP | no live CFB game right now |
| FS-11 | Fresh Start | PASS | 48 sched lines (42 well-formed 200s), e.g. "sched /api/team/277 status=200 events=12 fetchedAt=2026-12-06T14:53:31.462Z stale=0"; client_id  |
| BT-U1 | Bowl Tracker (unit) | PASS | bowls.test.js: 14 checks passed |
| BT-01 | Bowl Tracker API | PASS | HTTP 200; 35 rows (latest JT run ranks 35); unresolved 0; ESPN lists 3 teams in 47 postseason games; JT teams matched 0 (ESPN-side count 0); |
| BT-02 | Bowl Tracker API | PASS | normal server sample=false; dev-flag server ?sample=1 → sample=true, without ?sample → false |
| BT-03 | Bowl Tracker API | PASS | matched 17; 4-3 (top12 1-2); beatHigher 2; live 3; postponed 1; canceled 1 |
| BT-04 | Bowl Tracker API | PASS | fetchedAt 2026-12-06T14:54:48.670Z / 2026-12-06T14:54:48.670Z; anyLive false |
| BT-10 | Bowl Tracker UI | PASS | tabs Top 35/Compare/Bracket/Bowls/Notes; route #/rankings/bowls; title "BOWL TRACKER"; active "Bowls"; Top 25 → #/rankings/grok; Rankings to |
| BT-R1 | Regression | PASS | Top 25 rows 35; Compare rows 25; Notes cards 3; Bracket route #/rankings/bracket/jt; How-it-works 1760 chars |
| BT-40 | JT view layout | PASS | tabs Top 35[19-77] Compare[77-151] Bracket[151-215] Bowls[215-268] Notes[268-323]; picker x 16-374 (width 358) of 390px; row scroll 358/358; |
| BT-41 | JT view layout | PASS | PASS on re-run (full-run state leak (Compare tab left active by BT-R1); test now taps Top first). First run: Test threw: page.waitForSelecto |
| BT-42 | JT view (35 teams) | PASS | PASS on re-run (same state leak as BT-41). First run: Test threw: page.waitForSelector: Timeout 60000ms exceeded. @    at /workspace/sports- |
| BT-11 | Bowl Tracker UI | PASS | 35 rows, 35 placeholders, 0 matched (API 0); chips All 35/Upcoming 35/Final 0/Calendar; scrollWidth 390 |
| BT-12 | Bowl Tracker UI | PASS | 47 slots (API 47); first slot meta "3:30 PM MT · ESPN · Cramton Bowl" (expect 3:30 PM MT); scrollWidth 390 |
| BT-21 | Bowl Tracker UI | PASS | PASS on re-run (Calendar filter left on by BT-12; test now resets to All). First run: Test threw: page.waitForSelector: Timeout 60000ms exce |
| BT-17 | Bowl Tracker UI | PASS | PASS on re-run (same as BT-21). First run: Test threw: page.waitForSelector: Timeout 60000ms exceeded. @    at /workspace/sports-app/scripts |
| BT-C1 | Console | PASS | no console/page errors, no failed app requests |
| BT-13 | Bowl Tracker UI | PASS | rows 25, placeholders 8, live 3, CFP tags 8; scrollWidth 390; Utah: "1 Utah 12-0 LIVE CFP CFP QUARTERFINAL AT THE VRBO FIESTA BOWL VS Texas  |
| BT-14 | Bowl Tracker UI | PASS | chips All 25 / Live 3 / Upcoming 16 / Final 5 / Calendar; rows per filter {"live":3,"upcoming":16,"final":5,"all":25} |
| BT-15 | Bowl Tracker UI | PASS | slots live 2 / final 5 / postponed 1 / canceled 1 |
| BT-C2 | Console | PASS | no console/page errors, no failed app requests |
| BT-30 | Bowl Tracker UI | PASS | rows 25; scrollWidth 390 (viewport 390); body brightness 20 (dark expected); console no console/page errors, no failed app requests |
| BT-31 | Bowl Tracker UI | PASS | rows 35; scrollWidth 390 (viewport 390); body brightness 20 (dark expected); console no console/page errors, no failed app requests |
| BT-32 | Bowl Tracker UI | PASS | rows 25; scrollWidth 1280 (viewport 1280); body brightness 246 (light expected); console no console/page errors, no failed app requests |
| BT-33 | Bowl Tracker UI | PASS | rows 25; scrollWidth 1280 (viewport 1280); body brightness 20 (dark expected); console no console/page errors, no failed app requests |
| BT-34 | Bowl Tracker UI | PASS | rows 35; scrollWidth 1280 (viewport 1280); body brightness 246 (light expected); console no console/page errors, no failed app requests |
| BT-16 | Bowl Tracker live | PASS | requests in first 25 s: 2; score 17–10 shown after 4.5 s (true); live games finished → 0 Live rows true; chips All 25/Upcoming 16/Final 8/Ca |
| BT-18 | Bowl Tracker live | PASS | /api/bowls requests after pageshow: 1; resume refreshes 0→1; Georgia row: "2 Georgia 11-1 CFP CFP QUARTERFINAL AT THE GOODYEAR COTTON BOWL C |
| BT-19 | Bowl Tracker live | PASS | first "Updated 8:00 AM MST", after refresh "Updated 8:01 AM MST", data-upd 2026-12-06T15:01:36.389Z |
| BT-C3 | Console | PASS | no console/page errors, no failed app requests |
| BT-35 | Bowl Tracker UI | PASS | rows 35 of 35; placeholders 16; matched 19; page record 4-4, top12 1-3, beatHigher 2; last rank shown 35; chips All 35/Live 3/Upcoming 24/Fi |
| BT-20 | Bowl Tracker offline | PASS | rows 35; banner "Offline — showing saved data from 8:01 AM MST"; updated "Updated 8:01 AM MST · saved copy (offline)" |
| BT-22 | Bowl Tracker dev flag | PASS | banner 1, sample tags 35, banner links 0; no console/page errors, no failed app requests |
| BT-23 | Bowl Tracker static | PASS | CHANGELOG entry true; README true; LIVE_KEYS true |

## Screenshots

`/workspace/bowl-tracker-release/` (390px light/dark, desktop 1280px, Bowls tab, record card, Calendar, tab row/week picker, bottom clearance).

## Deploying

Merge/push to main (Render autoDeploy is ON for main), then verify `/sw.js` shows ss-v37 and `/api/bowls` responds. Needs Justin's separate approval.
