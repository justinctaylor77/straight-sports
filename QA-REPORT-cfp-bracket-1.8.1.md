# QA Report: Straight Sports v1.8.1 "CFP bracket fix"

Branch `fix/cfp-bracket-only` (off main 6b37248 = v1.8.0), SW `ss-v38`, package 1.8.1. Script: `scripts/qa-v29.js` / `.sh`. Run Sun Dec 6, 2026 (America/Denver) against local servers only; no push, merge or deploy.

## Result

**309 PASS / 2 FAIL / 1 SKIP of 312.**

How the numbers were reached (be aware of this): the full `qa-v29.sh` run crashed near the end at BT-35 (a page.goto timeout on the throwaway :8793 server; environment, not a product error) after 289 PASS / 4 FAIL / 1 SKIP. The cases it never reached (BT-35, BT-20, BT-22, BT-23, all 14 CB-*) and the two failures that looked like load / live-data noise (GC-02, BP-T-nba) were then re-run with `QA_ONLY`. CB-10..13 failed once because of my own test regex (the page uppercases "Fiesta Bowl"), were fixed and re-run and passed. The full suite was not re-run end to end with the final script. `npm test` (all unit suites, including the rewritten `tests/brackets.test.js`, 13 groups) passes.

## FAIL / SKIP (all pre-existing, none from this change)

- **GC-L-mlb FAIL**: MLB off-season, no live or final game in the feed. Also fails on v1.8.0 (QA-REPORT-bowl-tracker-1.8.0.md).
- **BP-LV FAIL**: `scripts/live-bigplay-v22.js` does not exist (only v21). Also fails on v1.8.0.
- **FS-10 SKIP**: no live CFB game right now (environmental).

## Failures in the full run that were resolved

- **GC-02**: "3 plays shown with raw text, blank 0, chips 1". It reads whatever NFL game ESPN has live data for today, and one play kept a player chip. It passed on re-run and passed on v1.8.0 (7 plays, 0 chips). It does not touch brackets, rankings or anything changed here: live-data noise, not a regression.
- **BP-T-nba**: 45 s selector timeout under load; passed on re-run.
- **CB-10..13** (first attempt): test regex was case-sensitive against uppercased text; fixed in the script.

## What was checked for this release

- **CB-01..03 (API):** `/api/brackets` returns only the CFP bracket (no jt / ap). Its 12 seeds equal ESPN's CFP Seedings, and its first-round pairs and the 11-game count equal ESPN's postseason scoreboard, both fetched independently by the test. Boise State is seed 12 (Group of 6 auto bid), not USC; Orange = Peach + Rose winners, Sugar = Fiesta + Cotton winners; every game has date, network and venue.
- **CB-04:** `/api/grok-top25` no longer has the old `bracket` field; ranks, notes and history intact.
- **CB-10..13 (UI):** 390 px light and dark, desktop 1280 light and dark: 11 game cards, 12 field rows, no picker, Utah 2 seed with a bye, BYU hosts Indiana, no USC, no console errors, no failed app requests.
- **CB-14:** Top N / Compare / Bracket / Bowls / Notes tab row on the JT view and the bracket page, nothing clipped at 390 px; Bracket tab and the Rankings toolbar link open `#/rankings/bracket`.
- **CB-15:** old `#/rankings/bracket/jt|ap|cfp` links show the CFP bracket; no "My Bracket", "AP Projected" or "projected bracket" wording on Home, Rankings, the JT view, Notes or How it's calculated; no leftover JT/AP bracket code.
- **CB-16, CB-17 (TEST fixture on :8792 / :8795, made-up results via `scripts/make-cfp-fixture.js`):** Final with scores and winner, winner carried into the quarterfinal, Live tag, Postponed tag, "1 of 11 games played"; later first-round finals flow into the Cotton and Fiesta games.
- **CB-18:** Bowl Tracker CFP rows agree with the bracket (opponent, TV, kickoff) for all 12 field teams.
- **CB-19:** version, CHANGELOG, README, live-refresh wiring, no banned files staged.
- Regression: the full v1.8.0 suite (versions bumped) ran as above.

## Official bracket as shown (ESPN seedings + postseason scoreboard; agrees with NCAA.com, KUTV, Texas Athletics, CBS)

1 Georgia, 2 Utah, 3 Notre Dame, 4 Wake Forest (byes); 5 Texas, 6 Tennessee, 7 Miami, 8 BYU, 9 Indiana, 10 Texas Tech, 11 Iowa, 12 Boise State.
First round Dec 18-19 at the higher seed: 9 Indiana at 8 BYU (Fri 8 PM ET, ESPN); 11 Iowa at 6 Tennessee (noon ET, ABC/ESPN); 12 Boise State at 5 Texas (3:30 PM ET, TNT/TBS/truTV); 10 Texas Tech at 7 Miami (7:30 PM ET, TNT/TBS/truTV). Quarterfinals: Fiesta (2 Utah, Dec 30), Cotton (3 Notre Dame), Peach (1 Georgia), Rose (4 Wake Forest), all Jan 1 except the Fiesta. Semifinals: Orange Jan 14 (Peach winner v Rose winner), Sugar Jan 15 (Fiesta winner v Cotton winner). Title game Jan 25, Allegiant Stadium, ABC.
CBS Sports lists the TV networks for Iowa-Tennessee and Boise State-Texas the other way round; ESPN and NCAA.com agree with each other and are used.

## Known small item

Bowl Tracker shows the ESPN short name "Boise St" for that team (from the team index and ESPN's short name) while the bracket shows "Boise State". Matching them is not a one-line change (the Bowl Tracker rows use the team index's short names across the whole JT list), so it is left as is.

Screenshots: `/workspace/cfp-bracket-fix/` (`bracket-390-light-full.png`, `bracket-390-dark-full.png`, `bracket-desktop-light-full.png`, `bracket-desktop-dark-full.png`, `*-later-rounds.png`, `rankings-tab-row-*.png`, `bowl-tracker-cfp-rows-390-light.png`). `bracket-states-test-fixture-*` are TEST DATA (made-up results), not real games.
