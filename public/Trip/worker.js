/* Web Worker: Deterministic Route Optimization
 * - Exact Held-Karp DP (N <= 14, symmetric & directed, round-trip / open / fixed END)
 * - Fast deterministic Multistart 2-opt + Or-opt VND (N > 14)
 * - Time-window & priority constrained 2-opt + Or-opt scheduler
 * - Cooperative Deep search & Exhaustive Brute Force */
'use strict';
let activeJobId;
if (!globalThis.TripBruteForce) importScripts('brute-force.js?v=20260913-budget1');
if (!globalThis.TripAirDistance) importScripts('air-distance.js?v=20260913-resume2');
if (!globalThis.TripTspMetric) importScripts('tsp-metric.js?v=20260913-budget1');
if (!globalThis.TripHeldKarp) importScripts('held-karp.js?v=20261225-wh34');
let bruteJob = null;
let deepJob = null;
let pausedDeepJob = null;

function routeLength(route, D, roundTrip) {
  return TripHeldKarp.routeLength(route, D, roundTrip);
}

function solve(points, startIdx, profile, roundTrip, distanceMatrix, requestedMetric, endIdx = -1, scheduleOptions = null) {
  const isAirComparison = profile === 'air-comparison';
  if (isAirComparison) profile = 'deep';
  const started = performance.now();
  let lastReport = -Infinity;
  const n = points.length;
  const validIndices = points.map((p, i) => (Number.isFinite(p.lat) && Number.isFinite(p.lon)) ? i : -1).filter(i => i !== -1);
  if (validIndices.length !== n || n < 2) throw new Error('All stops must have valid coordinates.');
  const airD = TripAirDistance.matrix(points);
  if (distanceMatrix != null && (distanceMatrix.length !== n || distanceMatrix.some(row =>
    !row || row.length !== n || Array.from(row).some(v => !Number.isFinite(v) || v < 0))))
    throw new Error('Incomplete road distance matrix.');

  const planar = requestedMetric === 'tsp-euc2d';
  const D = planar ? TripTspMetric.matrix(points) : distanceMatrix == null ? airD : distanceMatrix;
  const metric = planar ? 'tsp-euc2d' : distanceMatrix == null ? 'direct' : 'road';
  const fixedStart = Number.isInteger(startIdx) && startIdx >= 0 && startIdx < n ? startIdx : 0;
  const hasFixedEnd = !roundTrip && Number.isInteger(endIdx) && endIdx >= 0 && endIdx < n && endIdx !== fixedStart;
  const effectiveEnd = hasFixedEnd ? endIdx : -1;

  const schedOpts = (!planar && scheduleOptions)
    ? {
        roundTrip,
        departMin: Number.isFinite(scheduleOptions.departMin) ? scheduleOptions.departMin : 480,
        speedKmh: Number.isFinite(scheduleOptions.speedKmh) ? scheduleOptions.speedKmh : 50,
        durationMatrix: scheduleOptions.durationMatrix || null,
        roadFactor: distanceMatrix == null ? 1.2 : 1.0
      }
    : null;

  const constrained = !planar && !isAirComparison && TripHeldKarp.hasConstraints(points);

  // 1. Constrained route (Time Windows and/or Priorities)
  if (constrained) {
    const res = TripHeldKarp.solveConstrained(D, points, fixedStart, effectiveEnd, roundTrip, schedOpts || { roundTrip });
    const sortedPoints = res.route.map(i => points[i]);
    const directKm = routeLength(res.route, airD, roundTrip) / 1000.0;
    return {
      pointsSorted: sortedPoints,
      totalCost: res.totalCost,
      baseCost: res.baseCost,
      totalKm: res.totalCost / 1000.0,
      baseKm: res.baseCost / 1000.0,
      metric,
      directKm,
      algorithm: 'tw-2opt-oropt',
      exact: false,
      schedule: res.schedule,
      baseSchedule: res.baseSchedule
    };
  }

  // 2. Exact Held-Karp DP for N <= 14 (provably optimal in < 50 ms)
  if ((profile === 'exact' || (profile === 'standard' && !isAirComparison)) && n <= TripHeldKarp.MAX_EXACT_STOPS) {
    const hk = TripHeldKarp.solveExact(D, fixedStart, roundTrip, effectiveEnd);
    const sortedPoints = hk.route.map(i => points[i]);
    const directKm = routeLength(hk.route, airD, roundTrip) / 1000.0;
    const schedule = schedOpts ? TripHeldKarp.evaluateSchedule(hk.route, D, points, schedOpts) : null;
    self.postMessage({
      type: 'progress', jobId: activeJobId, algorithm: 'held-karp',
      completed: 1, starts: 1, elapsedMs: performance.now() - started, metric,
      pointsSorted: sortedPoints, totalCost: hk.totalCost, baseCost: hk.baseCost,
      totalKm: planar ? null : hk.totalCost / 1000, baseKm: planar ? null : hk.baseCost / 1000,
      directKm, exact: true, statesEvaluated: hk.statesEvaluated
    });
    return {
      pointsSorted: sortedPoints,
      totalCost: hk.totalCost,
      baseCost: hk.baseCost,
      totalKm: planar ? null : hk.totalCost / 1000.0,
      baseKm: planar ? null : hk.baseCost / 1000.0,
      metric,
      directKm,
      algorithm: 'held-karp',
      exact: true,
      statesEvaluated: hk.statesEvaluated,
      schedule
    };
  }

  // 3. Deterministic Multistart Nearest-Neighbor + 2-opt + Or-opt VND for N > 14
  let starts = n <= 60 ? 12 : n <= 200 ? 6 : 2;
  let maxRounds = n <= 80 ? 8 : 4;
  let timeBudget = 350;

  if (profile === 'deep') {
    starts = distanceMatrix == null ? (n <= 80 ? 64 : 16) : 32;
    maxRounds = 10;
    timeBudget = 1200;
  }

  const seed = points.map(p => `${p.lat},${p.lon}`).join('|')
    + `|${fixedStart}|${effectiveEnd}|${profile}|${roundTrip}|${metric}`;
  const rng = new TripHeldKarp.XorShift64Star(TripHeldKarp.fnv1a64(seed));

  const baseline = TripHeldKarp.buildBaseline(n, fixedStart, effectiveEnd, roundTrip);
  const baseLen = routeLength(baseline, D, roundTrip);
  let bestRoute = baseline.slice();
  let bestLen = baseLen;

  function report(completed) {
    const now = performance.now();
    if (completed !== 0 && completed !== starts && now - lastReport < 250) return;
    lastReport = now;
    self.postMessage({
      type: 'progress', jobId: activeJobId, algorithm: profile,
      completed, starts, elapsedMs: now - started, metric,
      pointsSorted: bestRoute.map(i => points[i]), totalCost: bestLen, baseCost: baseLen,
      totalKm: planar ? null : bestLen / 1000, baseKm: planar ? null : baseLen / 1000,
      directKm: routeLength(bestRoute, airD, roundTrip) / 1000
    });
  }
  report(0);

  const movableEnd = hasFixedEnd ? n - 2 : n - 1;
  for (let s = 0; s < starts; s++) {
    let route = TripHeldKarp.nearestNeighbor(fixedStart, D, effectiveEnd, roundTrip);
    if (s > 0 && movableEnd > 1) {
      // Deterministic Fisher-Yates shuffle over movable stops only
      for (let i = movableEnd; i > 1; i--) {
        const j = 1 + Math.floor(rng.nextFloat() * i);
        const tmp = route[i]; route[i] = route[j]; route[j] = tmp;
      }
    }
    route = TripHeldKarp.twoOptOrOpt(route, D, roundTrip, maxRounds, timeBudget, hasFixedEnd);
    const len = routeLength(route, D, roundTrip);
    if (len < bestLen) { bestLen = len; bestRoute = route.slice(); }
    report(s + 1);
  }

  const sortedPoints = bestRoute.map(i => points[i]);
  const schedule = schedOpts ? TripHeldKarp.evaluateSchedule(bestRoute, D, points, schedOpts) : null;
  return {
    pointsSorted: sortedPoints,
    totalCost: bestLen,
    baseCost: baseLen,
    totalKm: planar ? null : bestLen / 1000.0,
    baseKm: planar ? null : baseLen / 1000.0,
    metric,
    directKm: routeLength(bestRoute, airD, roundTrip) / 1000.0,
    algorithm: profile,
    exact: false,
    operatorSet: '2-opt+Or-opt',
    schedule
  };
}

// 4. Cooperative exhaustive search. Yield within ~20ms so Cancel can be handled.
function startBruteForce(msg) {
  if (msg.points.length < 2 || msg.points.length > TripBruteForce.MAX_STOPS)
    throw new Error('Brute Force supports 2–20 stops including START.');
  if (msg.points.some(p => !Number.isFinite(p.lat) || !Number.isFinite(p.lon)))
    throw new Error('All stops must have valid coordinates.');
  const directD = TripAirDistance.matrix(msg.points);
  const planar = msg.metric === 'tsp-euc2d';
  const D = planar ? TripTspMetric.matrix(msg.points) : msg.distanceMatrix == null ? directD : msg.distanceMatrix;
  const start = Number.isInteger(msg.startIdx) && msg.startIdx >= 0 && msg.startIdx < msg.points.length ? msg.startIdx : 0;
  const previousMs = msg.resumeState?.elapsedMs || 0;
  if (!Number.isFinite(previousMs) || previousMs < 0) throw new Error('Invalid Brute Force elapsed time.');
  const job = {
    msg, directD, engine: TripBruteForce.create(D, start, msg.roundTrip, msg.resumeState?.engine),
    started: performance.now(), lastReport: 0, timer: null
  };
  bruteJob = job;
  function report(final = false, cancelled = false) {
    const state = job.engine.snapshot();
    const elapsedMs = previousMs + Math.max(0, performance.now() - job.started);
    self.postMessage({
      type: final ? 'result' : 'brute-progress', jobId: msg.jobId,
      algorithm: 'brute', exact: state.done, cancelled: cancelled && !state.done,
      checked: state.checked, total: state.total, elapsedMs,
      resumeState: cancelled && !state.done ? { engine: job.engine.checkpoint(), elapsedMs } : null,
      metric: planar ? 'tsp-euc2d' : msg.distanceMatrix == null ? 'direct' : 'road',
      pointsSorted: state.route.map(i => msg.points[i]), totalCost: state.bestLength, baseCost: state.baseLength,
      totalKm: planar ? null : state.bestLength / 1000, baseKm: planar ? null : state.baseLength / 1000,
      directKm: routeLength(state.route, directD, msg.roundTrip) / 1000
    });
  }
  job.finish = cancelled => { clearTimeout(job.timer); report(true, cancelled); bruteJob = null; };
  function tick() {
    if (bruteJob !== job) return;
    const until = performance.now() + 20;
    let done;
    do { done = job.engine.step(2048); } while (!done && performance.now() < until);
    if (done) { job.finish(false); return; }
    if (performance.now() - job.lastReport >= 200) { report(); job.lastReport = performance.now(); }
    job.timer = setTimeout(tick, 0);
  }
  report();
  job.timer = setTimeout(tick, 0);
}

// Cooperative Deep runs independently from Fast and BF engines.
function startDeep(msg) {
  const started = performance.now();
  if (!globalThis.TripDeepSearch) importScripts('deep-search.js?v=20261225-wh34');
  const engine = TripDeepSearch.create(msg, { started });
  const job = { msg, engine, timer: null, lastReport: -Infinity, verified: false }; deepJob = job;
  function report(final = false, failure = null) {
    const state = engine.snapshot();
    self.postMessage({
      type: final ? 'result' : 'progress', jobId: job.msg.jobId, ...state,
      canContinue: final && !failure && job.verified && engine.canResume,
      ...(failure ? { reason: 'error', error: failure, exact: false } : {})
    });
    job.lastReport = performance.now();
  }
  job.finish = () => {
    clearTimeout(job.timer); report(true);
    if (deepJob === job) { pausedDeepJob = job.verified && engine.canResume ? job : null; deepJob = null; }
  };
  job.resume = (newId, additionalMs) => {
    if (!TripDeepSearch.additionalBudgetsMs.includes(additionalMs) || !engine.resume(additionalMs)) return false;
    job.msg = { ...job.msg, jobId: newId }; job.lastReport = -Infinity;
    deepJob = job; pausedDeepJob = null; report(); job.timer = setTimeout(tick, 0); return true;
  };
  function tick() {
    if (deepJob !== job) return;
    try {
      if (engine.step(8)) { job.finish(); return; }
      if (performance.now() - job.lastReport >= 200) report();
      job.timer = setTimeout(tick, 0);
    } catch (error) { report(true, String(error)); deepJob = null; }
  }
  report();
  TripDeepSearch.verifyTarget(msg).then(target => {
    if (deepJob !== job) return;
    job.verified = true; engine.setTarget(target); job.timer = setTimeout(tick, 0);
  }).catch(error => { if (deepJob === job) { report(true, String(error)); deepJob = null; } });
}

self.onmessage = (ev) => {
  const msg = ev.data;
  if (msg.type === 'continue-deep') {
    if (!deepJob && pausedDeepJob?.msg.jobId === msg.previousJobId) {
      if (!pausedDeepJob.resume(msg.jobId, msg.additionalBudgetMs)) {
        self.postMessage({ type: 'error', jobId: msg.jobId, error: 'Deep continuation is no longer available. Start a new calculation.' });
      }
    }
    return;
  }
  if (msg.type === 'discard-deep') { pausedDeepJob = null; return; }
  if (msg.type === 'cancel') {
    if (bruteJob?.msg.jobId === msg.jobId) bruteJob.finish(true);
    if (deepJob?.msg.jobId === msg.jobId) { deepJob.engine.cancel(); deepJob.engine.step(8); deepJob.finish(); }
    return;
  }
  if (msg.type === 'solve') {
    pausedDeepJob = null;
    if (bruteJob) { clearTimeout(bruteJob.timer); bruteJob = null; }
    if (deepJob) { clearTimeout(deepJob.timer); deepJob = null; }
    activeJobId = msg.jobId;
    try {
      if (msg.profile === 'deep') { startDeep(msg); return; }
      if (msg.profile === 'brute') { startBruteForce(msg); return; }
      const started = performance.now();
      const result = solve(msg.points, msg.startIdx, msg.profile, msg.roundTrip, msg.distanceMatrix, msg.metric, msg.endIdx, msg.scheduleOptions);
      self.postMessage({
        type: 'result', jobId: msg.jobId, ...result,
        algorithm: result.algorithm || msg.profile,
        exact: !!result.exact,
        elapsedMs: performance.now() - started
      });
    } catch (e) {
      self.postMessage({ type: 'error', jobId: msg.jobId, error: e.toString() });
    }
  }
};
