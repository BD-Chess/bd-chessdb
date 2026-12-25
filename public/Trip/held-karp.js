/* Deterministic 0-API TSP Engine: Exact Held-Karp DP (N <= 14), 2-opt + Or-opt VND,
 * Fixed Start / Optional Fixed End (Open Path), and Time-Window / Priority Scheduler.
 * Works identically in Browser Main Thread, Web Worker (importScripts), and Node.js. */
(() => {
  'use strict';

  const MAX_EXACT_STOPS = 14;
  const EPS = 1e-9;

  function fnv1a64(str) {
    let h = 0xcbf29ce484222325n;
    const prime = 0x100000001b3n;
    for (let i = 0; i < str.length; i++) {
      h ^= BigInt(str.charCodeAt(i));
      h = (h * prime) & 0xffffffffffffffffn;
    }
    return h;
  }

  class XorShift64Star {
    constructor(seedBig) {
      let x = seedBig & 0xffffffffffffffffn;
      if (x === 0n) x = 0x9e3779b97f4a7c15n;
      this.x = x;
    }
    nextU64() {
      let x = this.x;
      x ^= (x >> 12n);
      x ^= (x << 25n) & 0xffffffffffffffffn;
      x ^= (x >> 27n);
      this.x = x;
      return (x * 2685821657736338717n) & 0xffffffffffffffffn;
    }
    nextFloat() {
      const u = this.nextU64();
      return Number((u >> 11n) & ((1n << 53n) - 1n)) / 9007199254740992;
    }
  }

  function routeLength(route, D, roundTrip) {
    let sum = 0;
    for (let i = 0; i < route.length - 1; i++) sum += D[route[i]][route[i + 1]];
    if (roundTrip && route.length > 1) sum += D[route[route.length - 1]][route[0]];
    return sum;
  }

  function buildBaseline(n, startIdx, endIdx, roundTrip) {
    const start = Number.isInteger(startIdx) && startIdx >= 0 && startIdx < n ? startIdx : 0;
    const hasEnd = !roundTrip && Number.isInteger(endIdx) && endIdx >= 0 && endIdx < n && endIdx !== start;
    const mid = [];
    for (let i = 0; i < n; i++) {
      if (i !== start && (!hasEnd || i !== endIdx)) mid.push(i);
    }
    return hasEnd ? [start, ...mid, endIdx] : [start, ...mid];
  }

  function nearestNeighbor(startIdx, D, endIdx = -1, roundTrip = true) {
    const n = D.length;
    const start = Number.isInteger(startIdx) && startIdx >= 0 && startIdx < n ? startIdx : 0;
    const hasEnd = !roundTrip && Number.isInteger(endIdx) && endIdx >= 0 && endIdx < n && endIdx !== start;
    const used = new Uint8Array(n);
    const route = [start];
    used[start] = 1;
    if (hasEnd) used[endIdx] = 1;
    const targetLen = hasEnd ? n - 1 : n;

    while (route.length < targetLen) {
      const cur = route[route.length - 1];
      let best = -1, bestD = Infinity;
      const row = D[cur];
      for (let i = 0; i < n; i++) {
        if (!used[i]) {
          const d = row[i];
          if (d < bestD) { bestD = d; best = i; }
        }
      }
      if (best === -1) break;
      route.push(best);
      used[best] = 1;
    }
    if (hasEnd) route.push(endIdx);
    return route;
  }

  /* Exact Held-Karp dynamic programming solver (deterministic, O(n^2 * 2^n)).
   * Supports symmetric and directed (asymmetric) matrices, round trips,
   * open paths with free end, and open paths with fixed START -> END. */
  function solveExact(D, startIdx = 0, roundTrip = true, endIdx = -1) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const n = D?.length || 0;
    if (!Number.isInteger(n) || n < 2 || n > MAX_EXACT_STOPS) {
      throw new Error(`Held-Karp exact solver supports 2–${MAX_EXACT_STOPS} stops.`);
    }
    for (let i = 0; i < n; i++) {
      const row = D[i];
      if (!row || row.length !== n) throw new Error('Incomplete distance matrix.');
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(row[j]) || row[j] < 0) throw new Error('Incomplete distance matrix.');
      }
    }
    const start = Number.isInteger(startIdx) && startIdx >= 0 && startIdx < n ? startIdx : 0;
    const hasEnd = !roundTrip && Number.isInteger(endIdx) && endIdx >= 0 && endIdx < n && endIdx !== start;
    const baseline = buildBaseline(n, start, hasEnd ? endIdx : -1, roundTrip);
    const baseCost = routeLength(baseline, D, roundTrip);

    if (n === 2) {
      const other = 1 - start;
      const route = [start, other];
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
      return {
        route, totalCost: routeLength(route, D, roundTrip), baseCost,
        exact: true, algorithm: 'held-karp', statesEvaluated: 1, elapsedMs: Math.max(0, elapsed)
      };
    }

    // Active subset nodes exclude START (and fixed END if open START->END).
    const nodes = [];
    for (let i = 0; i < n; i++) {
      if (i !== start && (!hasEnd || i !== endIdx)) nodes.push(i);
    }
    const m = nodes.length;
    const size = 1 << m;
    const fullMask = size - 1;
    const dp = new Float64Array(size * m);
    dp.fill(Infinity);
    const parent = new Int16Array(size * m);
    parent.fill(-1);

    const startRow = D[start];
    for (let i = 0; i < m; i++) {
      dp[(1 << i) * m + i] = startRow[nodes[i]];
    }

    let statesEvaluated = m;
    for (let mask = 1; mask < fullMask; mask++) {
      const base = mask * m;
      const unvisited = fullMask ^ mask;
      for (let last = 0; last < m; last++) {
        if ((mask & (1 << last)) === 0) continue;
        const curCost = dp[base + last];
        if (curCost === Infinity) continue;
        const rowU = D[nodes[last]];
        let rem = unvisited;
        while (rem) {
          const bit = rem & -rem;
          const next = 31 - Math.clz32(bit);
          const nextMask = mask | bit;
          const idx = nextMask * m + next;
          const cand = curCost + rowU[nodes[next]];
          if (cand < dp[idx]) {
            dp[idx] = cand;
            parent[idx] = last;
          }
          statesEvaluated++;
          rem ^= bit;
        }
      }
    }

    const fullBase = fullMask * m;
    let bestCost = Infinity;
    let bestLast = 0;
    for (let last = 0; last < m; last++) {
      const tailCost = dp[fullBase + last];
      if (tailCost === Infinity) continue;
      const closeCost = roundTrip ? D[nodes[last]][start] : (hasEnd ? D[nodes[last]][endIdx] : 0);
      const total = tailCost + closeCost;
      if (total < bestCost) {
        bestCost = total;
        bestLast = last;
      }
    }

    const inner = new Array(m);
    let mask = fullMask;
    let cur = bestLast;
    for (let pos = m - 1; pos >= 0; pos--) {
      inner[pos] = nodes[cur];
      const prev = parent[mask * m + cur];
      mask ^= (1 << cur);
      cur = prev;
    }

    const route = hasEnd ? [start, ...inner, endIdx] : [start, ...inner];
    const verifiedCost = routeLength(route, D, roundTrip);
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return {
      route,
      totalCost: verifiedCost,
      baseCost,
      exact: true,
      algorithm: 'held-karp',
      statesEvaluated,
      elapsedMs: Math.max(0, elapsed)
    };
  }

  /* Directed-safe best-improvement 2-opt with fixed START and optional fixed END. */
  function twoOpt(route, D, roundTrip, maxPasses = 50, timeLimit = 1500, hasFixedEnd = false) {
    const n = route.length;
    const maxK = hasFixedEnd ? n - 2 : n - 1;
    if (maxK < 2) return route;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const reverseDelta = new Float64Array(n);

    for (let pass = 0; pass < maxPasses; pass++) {
      reverseDelta[0] = 0;
      for (let k = 0; k < n - 1; k++) {
        reverseDelta[k + 1] = reverseDelta[k] + D[route[k + 1]][route[k]] - D[route[k]][route[k + 1]];
      }
      let bestDelta = -EPS, bestI = -1, bestK = -1;
      for (let i = 1; i < maxK; i++) {
        const a = route[i - 1], b = route[i];
        const dab = D[a][b], revI = reverseDelta[i];
        for (let k = i + 1; k <= maxK; k++) {
          const c = route[k];
          let delta = D[a][c] - dab + reverseDelta[k] - revI;
          if (k < n - 1) delta += D[b][route[k + 1]] - D[c][route[k + 1]];
          else if (roundTrip) delta += D[b][route[0]] - D[c][route[0]];
          if (delta < bestDelta) { bestDelta = delta; bestI = i; bestK = k; }
        }
      }
      if (bestI < 0) break;
      let L = bestI, R = bestK;
      while (L < R) { const tmp = route[L]; route[L] = route[R]; route[R] = tmp; L++; R--; }
      if ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0 > timeLimit) break;
    }
    return route;
  }

  /* Directed-safe Or-opt (relocating chains of length 1, 2, 3 — forward and reversed).
   * Respects fixed START (index 0) and optional fixed END (index n - 1). */
  function orOpt(route, D, roundTrip, maxPasses = 30, timeLimit = 1500, hasFixedEnd = false) {
    const n = route.length;
    const maxMovable = hasFixedEnd ? n - 2 : n - 1;
    const movableCount = maxMovable; // indices 1..maxMovable
    if (movableCount < 2) return route;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    for (let pass = 0; pass < maxPasses; pass++) {
      let improved = false;
      for (let len = 1; len <= 3; len++) {
        if (len >= movableCount) break;
        let bestDelta = -EPS, bestI = -1, bestP = -1, bestRev = false;

        for (let i = 1; i + len - 1 <= maxMovable; i++) {
          const segEnd = i + len - 1;
          const prev = route[i - 1];
          const segFirst = route[i];
          const segLast = route[segEnd];
          const next = segEnd + 1 < n ? route[segEnd + 1] : (roundTrip ? route[0] : -1);

          const remDelta = -D[prev][segFirst]
            - (next >= 0 ? D[segLast][next] : 0)
            + (next >= 0 ? D[prev][next] : 0);

          let intRev = 0;
          if (len === 2) {
            intRev = D[segLast][segFirst] - D[segFirst][segLast];
          } else if (len === 3) {
            const mid = route[i + 1];
            intRev = (D[segLast][mid] + D[mid][segFirst]) - (D[segFirst][mid] + D[mid][segLast]);
          }

          for (let p = 0; p <= maxMovable; p++) {
            if (p >= i - 1 && p <= segEnd) continue;
            const u = route[p];
            const v = p + 1 < n ? route[p + 1] : (roundTrip ? route[0] : -1);
            const dropUV = v >= 0 ? D[u][v] : 0;

            const deltaFwd = remDelta - dropUV + D[u][segFirst] + (v >= 0 ? D[segLast][v] : 0);
            if (deltaFwd < bestDelta) {
              bestDelta = deltaFwd; bestI = i; bestP = p; bestRev = false;
            }
            if (len >= 2) {
              const deltaRev = remDelta + intRev - dropUV + D[u][segLast] + (v >= 0 ? D[segFirst][v] : 0);
              if (deltaRev < bestDelta) {
                bestDelta = deltaRev; bestI = i; bestP = p; bestRev = true;
              }
            }
          }
        }

        if (bestI >= 0) {
          const seg = route.splice(bestI, len);
          if (bestRev) seg.reverse();
          const insertPos = bestP < bestI ? bestP + 1 : bestP + 1 - len;
          route.splice(insertPos, 0, ...seg);
          improved = true;
        }
        if ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0 > timeLimit) return route;
      }
      if (!improved) break;
    }
    return route;
  }

  /* Variable Neighborhood Descent combining 2-opt + Or-opt until local convergence. */
  function twoOptOrOpt(route, D, roundTrip, maxRounds = 8, timeLimit = 1500, hasFixedEnd = false) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let prevLen = routeLength(route, D, roundTrip);
    for (let r = 0; r < maxRounds; r++) {
      const rem = timeLimit - ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
      if (rem <= 0) break;
      twoOpt(route, D, roundTrip, 25, rem, hasFixedEnd);
      const rem2 = timeLimit - ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
      if (rem2 <= 0) break;
      orOpt(route, D, roundTrip, 15, rem2, hasFixedEnd);
      const curLen = routeLength(route, D, roundTrip);
      if (prevLen - curLen <= EPS) break;
      prevLen = curLen;
    }
    return route;
  }

  /* Time-window & Priority schedule evaluation.
   * Pure physical distance is always reported separately from constraint penalties. */
  function hasConstraints(points) {
    return Array.isArray(points) && points.some(p =>
      p && (Number.isFinite(p.twStart) || Number.isFinite(p.twEnd) || (p.priority != null && p.priority !== 2))
    );
  }

  function evaluateSchedule(route, D, points, opts = {}) {
    const roundTrip = !!opts.roundTrip;
    const departMin = Number.isFinite(opts.departMin) ? opts.departMin : 480; // 08:00
    const speedKmh = Number.isFinite(opts.speedKmh) && opts.speedKmh > 0 ? opts.speedKmh : 50;
    const durationMatrix = opts.durationMatrix || null;
    const defaultDwell = Number.isFinite(opts.defaultDwellMin) && opts.defaultDwellMin >= 0 ? opts.defaultDwellMin : 0;
    const roadFactor = durationMatrix ? 1 : (Number.isFinite(opts.roadFactor) ? opts.roadFactor : 1.0);

    const legs = [];
    let curTime = departMin;
    let violations = 0;
    let totalLateMin = 0;
    let weightedLateMin = 0;
    let totalWaitMin = 0;
    let totalDist = 0;

    for (let pos = 0; pos < route.length; pos++) {
      const nodeIdx = route[pos];
      const p = points[nodeIdx] || {};
      let legDist = 0;
      let travelMin = 0;
      if (pos > 0) {
        const prevIdx = route[pos - 1];
        legDist = D[prevIdx][nodeIdx];
        totalDist += legDist;
        if (durationMatrix && Number.isFinite(durationMatrix[prevIdx]?.[nodeIdx])) {
          travelMin = durationMatrix[prevIdx][nodeIdx] / 60000;
        } else {
          travelMin = ((legDist / 1000) * roadFactor) / speedKmh * 60;
        }
      }
      const arrivalMin = curTime + travelMin;
      const twStart = Number.isFinite(p.twStart) ? p.twStart : null;
      const twEnd = Number.isFinite(p.twEnd) ? p.twEnd : null;
      const priority = p.priority === 1 || p.priority === 2 || p.priority === 3 ? p.priority : 2;
      const waitMin = twStart !== null && arrivalMin < twStart ? twStart - arrivalMin : 0;
      const serviceStartMin = arrivalMin + waitMin;
      const lateMin = twEnd !== null && serviceStartMin > twEnd ? serviceStartMin - twEnd : 0;
      const violated = lateMin > 1e-4;
      if (violated) {
        violations++;
        totalLateMin += lateMin;
        const weight = priority === 1 ? 3 : priority === 2 ? 1.5 : 1;
        weightedLateMin += lateMin * weight;
      }
      totalWaitMin += waitMin;
      const dwellMin = pos === 0 ? 0 : (Number.isFinite(p.dwellMin) && p.dwellMin >= 0
        ? p.dwellMin
        : (twStart !== null || twEnd !== null ? Math.max(15, defaultDwell) : defaultDwell));
      const departAfterMin = serviceStartMin + dwellMin;
      curTime = departAfterMin;
      legs.push({
        order: pos + 1, nodeIdx, legDist, travelMin, arrivalMin, waitMin,
        serviceStartMin, dwellMin, departMin: departAfterMin,
        twStart, twEnd, lateMin, violated, priority
      });
    }

    let returnArrivalMin = null;
    if (roundTrip && route.length > 1) {
      const lastIdx = route[route.length - 1], startIdx = route[0];
      const backDist = D[lastIdx][startIdx];
      totalDist += backDist;
      const backMin = durationMatrix && Number.isFinite(durationMatrix[lastIdx]?.[startIdx])
        ? durationMatrix[lastIdx][startIdx] / 60000
        : ((backDist / 1000) * roadFactor) / speedKmh * 60;
      returnArrivalMin = curTime + backMin;
    }

    // Count explicit priority inversions among movable stops (e.g. P3 visited before P1).
    let priorityInversions = 0;
    const explicitPriorities = [];
    for (let pos = 1; pos < route.length; pos++) {
      const pr = points[route[pos]]?.priority;
      if (pr === 1 || pr === 2 || pr === 3) explicitPriorities.push(pr);
    }
    for (let i = 0; i < explicitPriorities.length; i++) {
      for (let j = i + 1; j < explicitPriorities.length; j++) {
        if (explicitPriorities[i] > explicitPriorities[j]) priorityInversions++;
      }
    }

    const totalDurationMin = (returnArrivalMin !== null ? returnArrivalMin : curTime) - departMin;
    const penalty = violations * 1e9 + weightedLateMin * 5e6 + priorityInversions * 2.5e4 + totalWaitMin * 40;

    return {
      legs, departMin, returnArrivalMin, totalDurationMin,
      totalDist, violations, totalLateMin, weightedLateMin,
      totalWaitMin, priorityInversions, penalty,
      objective: totalDist + penalty
    };
  }

  /* Constrained 2-opt + Or-opt local search optimizing schedule objective
   * (0 violations first, then minimal weighted lateness / priority order / distance). */
  function polishConstrained(route, D, points, opts, hasFixedEnd, maxPasses = 16, timeLimit = 800) {
    const n = route.length;
    const maxMovable = hasFixedEnd ? n - 2 : n - 1;
    if (maxMovable < 2) return route;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let bestRoute = route.slice();
    let bestEval = evaluateSchedule(bestRoute, D, points, opts);

    for (let pass = 0; pass < maxPasses; pass++) {
      let improved = false;
      // 1. 2-opt reversals
      for (let i = 1; i < maxMovable; i++) {
        for (let k = i + 1; k <= maxMovable; k++) {
          const cand = bestRoute.slice();
          for (let l = i, r = k; l < r; l++, r--) { const t = cand[l]; cand[l] = cand[r]; cand[r] = t; }
          const ev = evaluateSchedule(cand, D, points, opts);
          if (ev.objective < bestEval.objective - EPS) {
            bestRoute = cand; bestEval = ev; improved = true;
          }
        }
        if ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0 > timeLimit) return bestRoute;
      }
      // 2. Or-opt relocations (len 1 and 2)
      for (let len = 1; len <= 2; len++) {
        if (len >= maxMovable) break;
        for (let i = 1; i + len - 1 <= maxMovable; i++) {
          for (let p = 0; p <= maxMovable; p++) {
            if (p >= i - 1 && p <= i + len - 1) continue;
            const cand = bestRoute.slice();
            const seg = cand.splice(i, len);
            const insertPos = p < i ? p + 1 : p + 1 - len;
            cand.splice(insertPos, 0, ...seg);
            const ev = evaluateSchedule(cand, D, points, opts);
            if (ev.objective < bestEval.objective - EPS) {
              bestRoute = cand; bestEval = ev; improved = true;
            }
          }
        }
        if ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0 > timeLimit) return bestRoute;
      }
      if (!improved) break;
    }
    return bestRoute;
  }

  function solveConstrained(D, points, startIdx, endIdx, roundTrip, opts = {}) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const n = points.length;
    const start = Number.isInteger(startIdx) && startIdx >= 0 && startIdx < n ? startIdx : 0;
    const hasEnd = !roundTrip && Number.isInteger(endIdx) && endIdx >= 0 && endIdx < n && endIdx !== start;
    const schedOpts = { ...opts, roundTrip };
    const baseline = buildBaseline(n, start, hasEnd ? endIdx : -1, roundTrip);
    const baseCost = routeLength(baseline, D, roundTrip);
    const baseSchedule = evaluateSchedule(baseline, D, points, schedOpts);

    const movable = baseline.slice(1, hasEnd ? n - 1 : n);
    const wrap = mid => hasEnd ? [start, ...mid, endIdx] : [start, ...mid];

    const seeds = [baseline];
    if (n <= MAX_EXACT_STOPS) {
      try { seeds.push(solveExact(D, start, roundTrip, hasEnd ? endIdx : -1).route); } catch (_) {}
    }
    seeds.push(twoOptOrOpt(nearestNeighbor(start, D, hasEnd ? endIdx : -1, roundTrip), D, roundTrip, 6, 300, hasEnd));

    // Earliest Deadline First (twEnd -> twStart -> priority)
    const edf = movable.slice().sort((a, b) => {
      const pa = points[a] || {}, pb = points[b] || {};
      const ea = Number.isFinite(pa.twEnd) ? pa.twEnd : 1e9;
      const eb = Number.isFinite(pb.twEnd) ? pb.twEnd : 1e9;
      if (ea !== eb) return ea - eb;
      const sa = Number.isFinite(pa.twStart) ? pa.twStart : 1e9;
      const sb = Number.isFinite(pb.twStart) ? pb.twStart : 1e9;
      if (sa !== sb) return sa - sb;
      return (pa.priority ?? 2) - (pb.priority ?? 2);
    });
    seeds.push(wrap(edf));

    // Priority First (priority -> twEnd -> distance from start)
    const prio = movable.slice().sort((a, b) => {
      const pa = points[a] || {}, pb = points[b] || {};
      const da = (pa.priority ?? 2) - (pb.priority ?? 2);
      if (da !== 0) return da;
      const ea = Number.isFinite(pa.twEnd) ? pa.twEnd : 1e9;
      const eb = Number.isFinite(pb.twEnd) ? pb.twEnd : 1e9;
      if (ea !== eb) return ea - eb;
      return D[start][a] - D[start][b];
    });
    seeds.push(wrap(prio));

    // Deterministic shuffled restarts
    const seedStr = points.map(p => `${p.lat},${p.lon},${p.twStart ?? ''},${p.twEnd ?? ''},${p.priority ?? ''}`).join('|')
      + `|${start}|${hasEnd ? endIdx : -1}|${roundTrip}|${schedOpts.departMin ?? 480}`;
    const rng = new XorShift64Star(fnv1a64(seedStr));
    const extraRestarts = n <= 20 ? 12 : n <= 50 ? 6 : 2;
    for (let r = 0; r < extraRestarts; r++) {
      const arr = movable.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng.nextFloat() * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      seeds.push(wrap(arr));
    }

    let bestRoute = baseline;
    let bestEval = baseSchedule;
    const perSeedBudget = n <= 25 ? 250 : 120;

    for (const seedRoute of seeds) {
      const polished = polishConstrained(seedRoute, D, points, schedOpts, hasEnd, 12, perSeedBudget);
      const ev = evaluateSchedule(polished, D, points, schedOpts);
      if (ev.objective < bestEval.objective - EPS) {
        bestRoute = polished;
        bestEval = ev;
      }
    }

    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return {
      route: bestRoute,
      totalCost: bestEval.totalDist,
      baseCost,
      schedule: bestEval,
      baseSchedule,
      exact: false,
      algorithm: 'tw-2opt-oropt',
      elapsedMs: Math.max(0, elapsed)
    };
  }

  const api = Object.freeze({
    MAX_EXACT_STOPS,
    fnv1a64,
    XorShift64Star,
    routeLength,
    buildBaseline,
    nearestNeighbor,
    solveExact,
    twoOpt,
    orOpt,
    twoOptOrOpt,
    hasConstraints,
    evaluateSchedule,
    polishConstrained,
    solveConstrained
  });

  globalThis.TripHeldKarp = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
