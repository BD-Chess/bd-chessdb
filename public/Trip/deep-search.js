/* Classical multistart + best-improvement 2-opt + Or-opt, with one cooperative deadline.
 * Costs are evaluated on demand: no second n*n matrix for road or TSP jobs.
 * Supports fixed START, optional fixed END (open path), and verified TSP optimum stopping. */
(() => {
  'use strict';
  function budgetMs(n) { return n <= 50 ? 10000 : n <= 100 ? 30000 : n <= 500 ? 60000 : n <= 1000 ? 180000 : 300000; }
  const additionalBudgetsMs = Object.freeze([60000, 300000, 900000, 3600000, 14400000, 43200000, 86400000]);

  async function verifyTarget(msg) {
    const p = msg.tspProof, r = p?.reference, e = p?.entry;
    if (msg.metric !== 'tsp-euc2d' || msg.distanceMatrix != null || !msg.roundTrip || !r || !e ||
        r.metric !== 'EUC_2D' || r.status !== 'proven' || r.id !== e.id || r.count !== e.count ||
        msg.points.length !== r.count || !Number.isSafeInteger(r.optimum) || r.optimum <= 0 ||
        r.originalSha256 !== e.originalSha256 || typeof p.originalText !== 'string') return null;
    const bytes = new TextEncoder().encode(p.originalText);
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), v => v.toString(16).padStart(2, '0')).join('');
    if (digest !== r.originalSha256) return null;
    try {
      const original = TripTspMetric.parse(p.originalText, e);
      const authenticated = TripTspMetric.authenticate(msg.points, original, e);
      if (authenticated.some((pt, i) => pt.x !== msg.points[i].x || pt.y !== msg.points[i].y || pt.tspNodeId !== msg.points[i].tspNodeId || pt.tspId !== msg.points[i].tspId)) return null;
    } catch { return null; }
    return r;
  }

  function create(msg, hooks = {}) {
    const now = hooks.now || (() => performance.now()), started = hooks.started ?? now();
    const points = msg.points, n = points.length, planar = msg.metric === 'tsp-euc2d';
    const metric = planar ? 'tsp-euc2d' : msg.distanceMatrix == null ? 'direct' : 'road';
    const increment = budgetMs(n);
    let budget = increment, segmentStarted = started, carried = 0, stoppedAt = null;
    const elapsed = () => Math.max(0, carried + (stoppedAt ?? now()) - segmentStarted);
    const freeze = () => { if (stoppedAt === null) stoppedAt = now(); };
    const canResume = () => reason === 'budget' || reason === 'cancelled';
    const start = Number.isInteger(msg.startIdx) && msg.startIdx >= 0 && msg.startIdx < n ? msg.startIdx : 0;
    const hasEnd = !msg.roundTrip && Number.isInteger(msg.endIdx) && msg.endIdx >= 0 && msg.endIdx < n && msg.endIdx !== start;
    const endIdx = hasEnd ? msg.endIdx : -1;
    const maxMovable = hasEnd ? n - 2 : n - 1;

    if (n < 2 || points.some(p => !Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 || (planar && (!Number.isFinite(p.x) || !Number.isFinite(p.y))))) {
      throw Error('All stops must have valid coordinates.');
    }
    const D = msg.distanceMatrix;
    if (!planar && D != null && (D.length !== n || D.some(row => !row || row.length !== n))) {
      throw Error('Incomplete road distance matrix.');
    }
    const distance = (a, b) => {
      const v = planar ? TripTspMetric.edge(points[a], points[b]) : D == null ? TripAirDistance.meters(points[a], points[b]) : D[a][b];
      if (!Number.isFinite(v) || v < 0) throw Error('Incomplete road distance matrix.');
      return v;
    };
    function length(route) {
      let v = 0;
      for (let i = 1; i < n; i++) v += distance(route[i - 1], route[i]);
      if (msg.roundTrip) v += distance(route[n - 1], route[0]);
      return v;
    }

    const midBase = [];
    for (let i = 0; i < n; i++) if (i !== start && (!hasEnd || i !== endIdx)) midBase.push(i);
    const baseline = hasEnd ? [start, ...midBase, endIdx] : [start, ...midBase];
    const base = length(baseline);
    let best = baseline.slice(), cost = base, candidates = 0, completed = 0, improvements = 0, work = 0, phase = 'preparing';
    let target = null, reason = null, cancelled = false, error = null, version = 0;

    function verifyBest() {
      if (!target) return;
      if (cost < target.optimum) { error = 'TSP result is below the verified optimum. Check data and metric.'; reason = 'reference-mismatch'; return; }
      if (cost === target.optimum && TripTspMetric.assess(best.map(i => points[i]), points, target, msg.roundTrip, cost)?.reached) reason = 'optimum';
    }
    function consider(route) {
      const v = length(route);
      if (v < cost) { cost = v; best = route.slice(); version++; }
      verifyBest();
    }

    function* search() {
      if (D != null && !planar) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { distance(i, j); if (++work % 128 === 0) yield; }
      let hash = 0xcbf29ce484222325n;
      const seed = points.map(p => `${p.lat},${p.lon}`).concat([String(start), String(endIdx), 'deep', String(!!msg.roundTrip)]);
      for (const part of seed) for (const c of part + '|') { hash = ((hash ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n) & 0xffffffffffffffffn; if (++work % 128 === 0) yield; }
      let rng = hash || 1n;
      function random() {
        rng ^= rng >> 12n;
        rng ^= (rng << 25n) & 0xffffffffffffffffn;
        rng ^= rng >> 27n;
        return Number((((rng * 2685821657736338717n) & 0xffffffffffffffffn) >> 11n)) / 9007199254740992;
      }

      phase = 'searching'; candidates = 1;
      const greedy = [start], used = new Uint8Array(n); used[start] = 1;
      if (hasEnd) used[endIdx] = 1;
      const targetLen = hasEnd ? n - 1 : n;
      while (greedy.length < targetLen) {
        let next = -1, near = Infinity, a = greedy[greedy.length - 1];
        for (let i = 0; i < n; i++) {
          if (!used[i]) { const d = distance(a, i); if (d < near) { near = d; next = i; } }
          if (++work % 128 === 0) yield;
        }
        greedy.push(next); used[next] = 1;
      }
      if (hasEnd) greedy.push(endIdx);

      let route = greedy.slice(); consider(route); yield;
      const reverse = new Float64Array(n);

      while (!reason) {
        // VND loop: best-improvement 2-opt followed by Or-opt (len 1..2 for large N, 1..3 for N <= 120)
        while (!reason) {
          let roundImproved = false;
          // Phase A: 2-opt
          while (!reason) {
            reverse[0] = 0;
            for (let k = 0; k < n - 1; k++) { reverse[k + 1] = reverse[k] + distance(route[k + 1], route[k]) - distance(route[k], route[k + 1]); if (++work % 128 === 0) yield; }
            let delta = -1e-9, bi = -1, bk = -1;
            for (let i = 1; i < maxMovable; i++) for (let k = i + 1; k <= maxMovable; k++) {
              const a = route[i - 1], b = route[i], c = route[k];
              let d = distance(a, c) - distance(a, b) + reverse[k] - reverse[i];
              if (k < n - 1) d += distance(b, route[k + 1]) - distance(c, route[k + 1]);
              else if (msg.roundTrip) d += distance(b, route[0]) - distance(c, route[0]);
              if (d < delta) { delta = d; bi = i; bk = k; }
              if (++work % 128 === 0) yield;
            }
            if (bi < 0) break;
            for (let a = bi, b = bk; a < b; a++, b--) [route[a], route[b]] = [route[b], route[a]];
            improvements++; roundImproved = true; consider(route); yield;
          }
          if (reason) break;

          // Phase B: Or-opt chain relocation (len 1..3 for N <= 120, len 1 for larger N)
          const maxOrLen = n <= 120 ? 3 : 1;
          let orImproved = false;
          for (let len = 1; len <= maxOrLen && len < maxMovable && !reason; len++) {
            let bestDelta = -1e-9, bi = -1, bp = -1, bRev = false;
            for (let i = 1; i + len - 1 <= maxMovable; i++) {
              const segEnd = i + len - 1;
              const prev = route[i - 1], sFirst = route[i], sLast = route[segEnd];
              const next = segEnd + 1 < n ? route[segEnd + 1] : (msg.roundTrip ? route[0] : -1);
              const remDelta = -distance(prev, sFirst) - (next >= 0 ? distance(sLast, next) : 0) + (next >= 0 ? distance(prev, next) : 0);
              let intRev = 0;
              if (len === 2) intRev = distance(sLast, sFirst) - distance(sFirst, sLast);
              else if (len === 3) {
                const mid = route[i + 1];
                intRev = (distance(sLast, mid) + distance(mid, sFirst)) - (distance(sFirst, mid) + distance(mid, sLast));
              }
              for (let p = 0; p <= maxMovable; p++) {
                if (p >= i - 1 && p <= segEnd) continue;
                const u = route[p];
                const v = p + 1 < n ? route[p + 1] : (msg.roundTrip ? route[0] : -1);
                const dropUV = v >= 0 ? distance(u, v) : 0;
                const df = remDelta - dropUV + distance(u, sFirst) + (v >= 0 ? distance(sLast, v) : 0);
                if (df < bestDelta) { bestDelta = df; bi = i; bp = p; bRev = false; }
                if (len >= 2) {
                  const dr = remDelta + intRev - dropUV + distance(u, sLast) + (v >= 0 ? distance(sFirst, v) : 0);
                  if (dr < bestDelta) { bestDelta = dr; bi = i; bp = p; bRev = true; }
                }
                if (++work % 128 === 0) yield;
              }
            }
            if (bi >= 0) {
              const seg = route.splice(bi, len);
              if (bRev) seg.reverse();
              const insertPos = bp < bi ? bp + 1 : bp + 1 - len;
              route.splice(insertPos, 0, ...seg);
              improvements++; orImproved = true; roundImproved = true; consider(route); yield;
            }
          }
          if (!orImproved && !roundImproved) break;
          if (!orImproved) break;
        }
        if (reason) break;
        completed++; yield;
        candidates++; route = greedy.slice();
        for (let i = maxMovable; i > 1; i--) {
          const j = 1 + Math.floor(random() * i);
          [route[i], route[j]] = [route[j], route[i]];
          if (++work % 128 === 0) yield;
        }
        consider(route); yield;
      }
    }

    const iterator = search();
    function snapshot() {
      if (reason) freeze();
      const used = elapsed();
      let air = 0;
      for (let i = 1; i < n; i++) air += TripAirDistance.meters(points[best[i - 1]], points[best[i]]);
      if (msg.roundTrip) air += TripAirDistance.meters(points[best[n - 1]], points[best[0]]);
      const schedOpts = (!planar && msg.scheduleOptions) ? { ...msg.scheduleOptions, roundTrip: !!msg.roundTrip } : null;
      const schedule = (schedOpts && globalThis.TripHeldKarp)
        ? TripHeldKarp.evaluateSchedule(best, D || TripAirDistance.matrix(points), points, schedOpts)
        : null;
      return {
        algorithm: 'deep', metric, pointsSorted: best.map(i => points[i]),
        totalCost: cost, baseCost: base, totalKm: planar ? null : cost / 1000, baseKm: planar ? null : base / 1000, directKm: air / 1000,
        elapsedMs: used, budgetMs: budget, additionalBudgetMs: increment, remainingMs: Math.max(0, budget - used),
        candidates, completed, improvements, work, phase, bestVersion: version,
        reason, cancelled: reason === 'cancelled', exact: reason === 'optimum', error, schedule
      };
    }

    return {
      setTarget(r) { target = r; verifyBest(); },
      cancel() { cancelled = true; },
      resume(additionalMs = increment) {
        if (!canResume() || !Number.isSafeInteger(additionalMs) || additionalMs <= 0 || additionalMs > 86400000 || !Number.isSafeInteger(budget + additionalMs)) return false;
        carried = elapsed(); segmentStarted = now(); stoppedAt = null;
        budget += additionalMs; reason = null; cancelled = false;
        return true;
      },
      get canResume() { return canResume(); },
      step(sliceMs = 8) {
        const sliceEnd = now() + sliceMs;
        do {
          if (cancelled) { reason = 'cancelled'; break; }
          if (reason) break;
          if (elapsed() >= budget || (hooks.workLimit != null && work >= hooks.workLimit)) { reason = 'budget'; break; }
          const v = iterator.next();
          if (v.done) break;
        } while (now() < sliceEnd);
        if (reason) freeze();
        return !!reason;
      },
      snapshot,
      get done() { return !!reason; }
    };
  }
  globalThis.TripDeepSearch = { budgetMs, additionalBudgetsMs, create, verifyTarget };
})();
