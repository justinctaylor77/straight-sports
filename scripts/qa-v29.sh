#!/bin/bash
# v1.8.1: also :8792 (official CFP bracket result states). v1.8.0: also :8798 (Bowl Tracker fixture) and :8797 (BOWLS_SAMPLE dev flag).
# Starts the local servers used by qa-v29.js (:8781/:8782 = High School Football against the SYNTHETIC mocks on :8770 (YouTube OK) / :8772 (YouTube API failing) with a fake key; :8785 = account sync ON against a throwaway Neon schema sync_test_<random>, removed at the end; :8783 = sync pointed at an unreachable database; needs NEON_DATABASE_URL in the env for the sync cases, never printed): :8799 normal, :8796 with NCAA.com + Road to Nationals unreachable, :8794 with the AUSL sources unreachable. Then runs the QA.
# v1.7.2: qa-v29.js also starts/kills its own throwaway server on :8788 for the real-offline FS-04..06 cases.
cd "$(dirname "$0")/.."; rm -f /tmp/srv-*.log; pkill -f "node server/index.js" 2>/dev/null; pkill -f "scripts/mock-hsfb.js" 2>/dev/null; sleep 1
# v1.6.0: SYNTHETIC High School Football mocks (WatchESPN + KSL RSS + YouTube Data API). The fake key below is not a real key; the real YOUTUBE_API_KEY is never used or printed here.
node scripts/mock-hsfb.js 8770 ok >/tmp/mock-8770.log 2>&1 &
node scripts/mock-hsfb.js 8772 fail >/tmp/mock-8772.log 2>&1 &
HSMOCK() { echo "HSFB_WATCH_BASE=http://127.0.0.1:$1/watch HSFB_KSL_RSS=http://127.0.0.1:$1/rss YOUTUBE_API_BASE=http://127.0.0.1:$1/youtube/v3 YOUTUBE_API_KEY=qa-fake-key-not-real"; }
export SYNC_TEST_SCHEMA="sync_test_$(od -An -N5 -tx1 /dev/urandom | tr -d ' \n')"; export SYNC_TEST_PEPPER="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8799 LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8799.log 2>&1 &
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8794 AUSL_WIKI_BASE=http://127.0.0.1:9 AUSL_MLB_BASE=http://127.0.0.1:9 LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8794.log 2>&1 &
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8796 NCAA_API_BASE=http://127.0.0.1:9 RTN_API_BASE=http://127.0.0.1:9 LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8796.log 2>&1 &
env -u YOUTUBE_API_KEY PORT=8785 SYNC_PEPPER="$SYNC_TEST_PEPPER" SYNC_SCHEMA="$SYNC_TEST_SCHEMA" LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8785.log 2>&1 &
env -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8783 SYNC_PEPPER="$SYNC_TEST_PEPPER" NEON_DATABASE_URL="postgresql://u:p@127.0.0.1:9/x" SYNC_SCHEMA=sync_test_unreachable LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8783.log 2>&1 &
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY $(HSMOCK 8770) PORT=8781 LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8781.log 2>&1 &
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY $(HSMOCK 8772) PORT=8782 LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8782.log 2>&1 &
# v1.8.0 Bowl Tracker: :8798 = BOWLS_FIXTURE pinned to the 25-team 2026-11-29 run via BOWLS_JT_DATE (a /tmp copy of the SYNTHETIC full-matchup fixture that the test edits to simulate live scores); :8793 = same fixture on the LATEST JT run (25 or 35 teams); :8797 = BOWLS_SAMPLE=1 dev flag (flagged sample results, screenshots only)
cp tests/fixtures/bowls-espn-fixture.json /tmp/bowls-live.json
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8798 BOWLS_JT_DATE=2026-11-29 BOWLS_FIXTURE=/tmp/bowls-live.json LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8798.log 2>&1 &
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8793 BOWLS_FIXTURE=tests/fixtures/bowls-espn-fixture.json LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8793.log 2>&1 &
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8797 BOWLS_SAMPLE=1 LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8797.log 2>&1 &
# v1.8.1: :8792 = BRACKETS_FIXTURE (TEST-ONLY edited copy of ESPN's real CFP events: one final, one live, one postponed) to check the bracket's result states
node scripts/make-cfp-fixture.js /tmp/cfp-live.json live
env -u NEON_DATABASE_URL -u DATABASE_URL -u YOUTUBE_API_KEY PORT=8792 BRACKETS_FIXTURE=/tmp/cfp-live.json LISTS_NO_WRITE=1 node server/index.js >/tmp/srv-8792.log 2>&1 &
sleep 7; node scripts/qa-v29.js; rc=$?
pkill -f "scripts/mock-hsfb.js" 2>/dev/null
node scripts/qa-cleanup-schema.js
exit $rc
