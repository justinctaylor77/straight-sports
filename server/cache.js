// Tiny TTL cache with in-flight de-duplication and a BOUNDED stale fallback (v1.7.2 "Fresh Start").
// If the upstream fetch fails, the last good value is served only while it is at most staleMaxMs old (default 30 min);
// after that the error is thrown instead of silently serving an old copy forever. A stale serve marks the current request's
// reqCtx store (the route wrapper turns that into an X-Stale header) and writes one log line. Keys and error messages are
// logged without their query strings, because the SeatGeek cache key carries its client_id in the query.
const { AsyncLocalStorage } = require('async_hooks');

const redact = (s) => String(s == null ? '' : s).replace(/\?[^\s]*/g, '?…');

module.exports = function makeCache({ staleMaxMs = 30 * 60e3, now = () => Date.now(), log = console } = {}) {
  const cache = new Map();
  const reqCtx = new AsyncLocalStorage();
  async function cached(key, ttlMs, fn) {
    const hit = cache.get(key);
    if (hit && hit.value !== undefined && now() - hit.t < ttlMs) return hit.value;
    let pending = hit && hit.pending;
    if (!pending) {
      pending = (async () => {
        try {
          const value = await fn();
          cache.set(key, { t: now(), value });
          return { value };
        } catch (e) {
          const age = hit && hit.value !== undefined ? now() - hit.t : Infinity;
          if (age <= staleMaxMs) {
            cache.set(key, { t: hit.t, value: hit.value, pending: null });
            log.warn(`stale-serve key=${redact(key)} ageS=${Math.round(age / 1000)} err=${redact(e && e.message)}`);
            return { value: hit.value, stale: true, t: hit.t };
          }
          cache.delete(key);
          if (Number.isFinite(age)) log.warn(`stale-expired key=${redact(key)} ageS=${Math.round(age / 1000)} err=${redact(e && e.message)}`);
          throw e;
        }
      })();
      cache.set(key, { ...(hit || {}), pending });
    }
    const r = await pending;
    if (r.stale) { const st = reqCtx.getStore(); if (st) { st.stale = true; st.staleT = Math.min(st.staleT || Infinity, r.t); } }
    return r.value;
  }
  // JSON route wrapper: each request runs in its own reqCtx, so a stale serve inside it becomes X-Stale: 1 + X-Stale-Age
  // (seconds). Team schedule / team page calls log one line with status, event count, fetchedAt and the stale flag.
  const SCHED_RE = /^\/api\/(schedule\/team|team)\//;
  const makeWrap = () => (fn) => (req, res) => reqCtx.run({ stale: false }, async () => {
    const st = reqCtx.getStore();
    try {
      res.set('Cache-Control', 'no-cache');
      const out = await fn(req, res);
      if (st.stale) { res.set('X-Stale', '1'); res.set('X-Stale-Age', String(Math.max(0, Math.round((now() - st.staleT) / 1000)))); }
      if (SCHED_RE.test(req.path)) log.log(`sched ${req.path} status=200 events=${((out && (out.events || out.schedule)) || []).length} fetchedAt=${(out && out.fetchedAt) || '-'} stale=${st.stale ? 1 : 0}`);
      res.json(out);
    } catch (e) {
      log.error(req.url, redact(e && e.message));
      if (SCHED_RE.test(req.path)) log.log(`sched ${req.path} status=${(e && e.status) || 502} events=0 fetchedAt=- stale=0`);
      res.status((e && e.status) || 502).json({ error: e && e.message });
    }
  });
  return { cache, cached, reqCtx, redact, makeWrap, staleMaxMs };
};
module.exports.redact = redact;
