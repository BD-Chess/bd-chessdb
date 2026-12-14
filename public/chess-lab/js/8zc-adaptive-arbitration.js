/* ChessDCC / BD x AI Lab — P2 R6, experimental standalone module. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module && module.exports) {
    module.exports = factory();
  } else {
    root.ChessArbitration = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '1.0.0-p2-r6';
  const POLICIES = Object.freeze(['A0', 'A1', 'A2', 'A3']);
  const DEFAULT_SEED = 20261214;
  const K = Math.log(10) / 400;
  const EPS = 1e-9;

  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;

  function integer(x, name, min, max = Number.MAX_SAFE_INTEGER) {
    if (!Number.isSafeInteger(x) || x < min || x > max) {
      throw new RangeError(name + ' out of range');
    }
    return x;
  }

  function checkPolicy(policy) {
    if (!POLICIES.includes(policy)) {
      throw new RangeError('unknown policy');
    }
  }

  function mulberry32(seed) {
    let a = integer(seed, 'seed', 0, 0xffffffff) >>> 0;

    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Expected score proxy, not a calibrated Stockfish win-only probability.

  function cpToExpectedScore(cp) {
    if (!finite(cp)) {
      throw new TypeError('finite cp required');
    }

    if (cp >= 10000) return 1;
    if (cp <= -10000) return 0;

    return clamp(
      1 / (1 + Math.exp(-K * cp)),
      EPS,
      1 - EPS
    );
  }

  function wdlToExpectedScore(wdl) {
    const v = Array.isArray(wdl)
      ? wdl
      : wdl && [wdl.win, wdl.draw, wdl.loss];

    if (
      !v ||
      v.length !== 3 ||
      !v.every(x => finite(x) && x >= 0)
    ) {
      throw new TypeError(
        'WDL must contain three nonnegative numbers'
      );
    }

    const scale = Math.max(...v);

    if (scale === 0) {
      throw new RangeError('empty WDL');
    }

    const [w, d, l] = v.map(x => x / scale);

    return (w + 0.5 * d) / (w + d + l);
  }

  function evaluate(c) {
    if (c.tbOutcome !== undefined) {
      if (![-1, 0, 1].includes(c.tbOutcome)) {
        throw new RangeError('invalid TB outcome');
      }

      return {
        value: (1 + c.tbOutcome) / 2,
        hard: 'tb'
      };
    }

    if (c.cp !== undefined && !finite(c.cp)) {
      throw new TypeError('invalid cp');
    }

    if (finite(c.cp) && Math.abs(c.cp) >= 10000) {
      return {
        value: c.cp > 0 ? 1 : 0,
        hard: 'mate'
      };
    }

    const value = c.wdl !== undefined
      ? wdlToExpectedScore(c.wdl)
      : cpToExpectedScore(c.cp);

    return {
      value: clamp(value, EPS, 1 - EPS),
      hard: null
    };
  }

  function sensor(s, key, fallback) {
    const v = s[key];

    if (v === undefined || v === null) {
      return fallback;
    }

    if (!finite(v) || v < 0 || v > 1) {
      throw new RangeError(
        'sensor ' + key + ' must be in [0,1]'
      );
    }

    return v;
  }

  function gapRisk(p) {
    if (p.sfGapCp == null) {
      return 0.65;
    }

    if (!finite(p.sfGapCp) || p.sfGapCp < 0) {
      throw new RangeError('invalid sfGapCp');
    }

    return 1 - clamp(p.sfGapCp / 180, 0, 1);
  }

  function classifyPosition(position = {}, dccSensors = {}) {
    const p = position;
    const s = dccSensors || {};

    const gap = gapRisk(p);

    const stability = sensor(s, 'stability', 0.5);
    const volatility = sensor(s, 'volatility', 0.5);
    const complexity = sensor(s, 'complexity', 0.5);
    const tunnel = sensor(s, 'tunnel', 0);
    const recovery = sensor(s, 'recovery', 0.5);
    const floor = sensor(s, 'floor', 0.5);

    const disagreement = p.engineDisagreementCp == null
      ? 0
      : clamp(
          Math.abs(p.engineDisagreementCp) / 180,
          0,
          1
        );

    if (
      p.engineDisagreementCp != null &&
      !finite(p.engineDisagreementCp)
    ) {
      throw new TypeError('invalid engineDisagreementCp');
    }

    const dccRisk =
      0.24 * (1 - stability) +
      0.22 * volatility +
      0.18 * complexity +
      0.20 * tunnel +
      0.08 * (1 - recovery) +
      0.08 * (1 - floor);

    let risk = clamp(
      Math.max(
        0.65 * gap,
        0.82 * disagreement,
        0.25 * gap + 0.85 * dccRisk,
        0.82 * tunnel
      ),
      0,
      1
    );

    let type;

    if (p.tablebase === true) {
      type = 'endgame_tb';
      risk = 0;
    } else if (p.legalMoveCount === 1) {
      type = 'forced';
      risk = 0;
    } else if (tunnel >= 0.65) {
      type = 'tactical_tunnel';
    } else if (risk >= 0.42) {
      type = 'contested';
    } else {
      type = 'settled';
    }

    return {
      type,
      risk,
      dccRisk,
      gapRisk: gap,
      disagreementRisk: disagreement
    };
  }

  function allocateBudget(
    position = {},
    dccSensors = {},
    totalBudgetMs = 1000,
    policy = 'A3'
  ) {
    integer(totalBudgetMs, 'totalBudgetMs', 0);
    checkPolicy(policy);

    let share = 0;
    let reserve = 0;

    // A0: all time belongs to the primary engine.

    // A1: naive equal split after arbitration overhead.
    if (policy === 'A1') {
      share = 0.5;
      reserve = 20;
    }

    if (policy === 'A2') {
      // Strict ablation: only top-two gap and game phase.
      const risk = gapRisk(position);

      if (risk >= 0.55) {
        share = 0.45;
        reserve = 25;
      } else if (
        risk >= 0.20 ||
        (position.phase === 'endgame' && risk > 0)
      ) {
        share = 0.20;
        reserve = 15;
      }
    }

    if (policy === 'A3') {
      const c = classifyPosition(position, dccSensors);

      if (
        c.type === 'tactical_tunnel' ||
        c.risk >= 0.60
      ) {
        share = 0.65;
        reserve = 40;
      } else if (c.type === 'contested') {
        share = 0.45;
        reserve = 30;
      } else if (c.risk >= 0.30) {
        share = 0.20;
        reserve = 15;
      }
    }

    let overheadMs = Math.min(
      reserve,
      Math.floor(totalBudgetMs * 0.10)
    );

    let secondaryMs = Math.floor(
      (totalBudgetMs - overheadMs) * share
    );

    if (secondaryMs === 0) {
      overheadMs = 0;
    }

    const primaryMs =
      totalBudgetMs - overheadMs - secondaryMs;

    return {
      primaryMs,
      secondaryMs,
      overheadMs,
      totalBudgetMs
    };
  }

  function candidates(list, legal) {
    if (!Array.isArray(list)) {
      throw new TypeError('candidate array required');
    }

    const map = new Map();

    for (const c of list) {
      if (
        !c ||
        typeof c.move !== 'string' ||
        !c.move.length
      ) {
        throw new TypeError('move required');
      }

      if (legal && !legal.has(c.move)) {
        continue;
      }

      if (map.has(c.move)) {
        throw new Error(
          'duplicate candidate: ' + c.move
        );
      }

      map.set(c.move, {
        raw: c,
        ...evaluate(c)
      });
    }

    return map;
  }

  const lexical = (a, b) =>
    a < b ? -1 : a > b ? 1 : 0;

  function top(map) {
    let best = null;

    for (const [move, e] of map) {
      if (
        !best ||
        e.value > best.value ||
        (
          e.value === best.value &&
          lexical(move, best.move) < 0
        )
      ) {
        best = {
          move,
          value: e.value
        };
      }
    }

    return best;
  }

  function usedTime(allocation, actual) {
    const keys = [
      'primaryMs',
      'secondaryMs',
      'overheadMs'
    ];

    let total = 0;

    for (const k of keys) {
      const value = actual === undefined
        ? allocation[k]
        : actual[k];

      if (
        !finite(value) ||
        value < 0 ||
        value > allocation[k]
      ) {
        throw new RangeError(
          'budget exceeded: ' + k
        );
      }

      total += value;
    }

    return total;
  }

  /*
   * Contract:
   *
   * All cp/WDL/TB values must use the root side-to-move
   * perspective.
   *
   * WDL order: win / draw / loss.
   *
   * tbOutcome must originate from a verified tablebase.
   *
   * legalMoves, if supplied, is an externally verified
   * root legality whitelist.
   *
   * Pass pre-search position/sensors; no oracle or
   * post-search sensor data.
   *
   * actualMs optionally reports elapsed sequential
   * stage durations.
   *
   * Example candidate:
   * {
   *   move: 'e2e4',
   *   cp: 42,
   *   wdl: [300, 500, 200],
   *   stability: 0.85
   * }
   */

  function arbitrate(input) {
    const {
      position = {},
      dccSensors = {},
      totalBudgetMs = 1000,
      policy = 'A3',
      primary = [],
      secondary = [],
      legalMoves,
      actualMs
    } = input;

    const budgetAllocation = allocateBudget(
      position,
      dccSensors,
      totalBudgetMs,
      policy
    );

    const usedMs = usedTime(
      budgetAllocation,
      actualMs
    );

    if (
      legalMoves !== undefined &&
      !Array.isArray(legalMoves)
    ) {
      throw new TypeError(
        'legalMoves must be an array'
      );
    }

    const legal = legalMoves === undefined
      ? null
      : new Set(legalMoves);

    const pm = candidates(primary, legal);

    const sm = budgetAllocation.secondaryMs > 0
      ? candidates(secondary, legal)
      : new Map();

    const pTop = top(pm);
    const sTop = top(sm);

    if (!pTop) {
      throw new Error('no valid primary candidates');
    }

    const agreement = sTop
      ? pTop.move === sTop.move
      : null;

    const c = policy === 'A3'
      ? classifyPosition(position, dccSensors)
      : null;

    const risk = c
      ? c.risk
      : policy === 'A2'
        ? gapRisk(position)
        : 0;

    const weight = policy === 'A3'
      ? (
          risk >= 0.60 ||
          c.type === 'tactical_tunnel'
            ? 0.72
            : risk >= 0.42
              ? 0.55
              : 0.25
        )
      : policy === 'A2'
        ? 0.45
        : 0.50;

    const guard = policy === 'A3'
      ? (risk >= 0.60 ? 0.008 : 0.035)
      : policy === 'A2'
        ? 0.015
        : 0;

    const scores = [];

    const moves = Array.from(
      new Set([...pm.keys(), ...sm.keys()])
    ).sort(lexical);

    for (const move of moves) {
      const p = pm.get(move);
      const s = sm.get(move);

      let hard = null;
      let value = null;
      let bonus = 0;

      let eligible = Boolean(p);

      // Only a verified tablebase may introduce an
      // otherwise unscored move, and only if a root
      // legality whitelist is supplied.

      if (
        !p &&
        s &&
        s.hard === 'tb' &&
        legal
      ) {
        eligible = true;
      }

      if (eligible) {
        if (
          p &&
          s &&
          p.hard === 'tb' &&
          s.hard === 'tb' &&
          p.value !== s.value
        ) {
          throw new Error(
            'conflicting verified tablebase outcomes'
          );
        }

        // Priority:
        // 1. Verified tablebase.
        // 2. Primary mate sentinel.
        // 3. Secondary mate sentinel.
        // 4. Calibrated soft evaluation.

        const exact =
          p && p.hard === 'tb'
            ? p
            : s && s.hard === 'tb'
              ? s
              : p && p.hard
                ? p
                : s && s.hard
                  ? s
                  : null;

        if (exact) {
          value = exact.value;
          hard = exact.hard;
        } else if (p && s) {
          value =
            (1 - weight) * p.value +
            weight * s.value;

          if (policy === 'A3') {
            bonus = 0.018 * (
              sensor(p.raw, 'stability', 0.5) +
              sensor(s.raw, 'stability', 0.5) -
              1
            );

            value = clamp(
              value + bonus,
              EPS,
              1 - EPS
            );
          }
        } else {
          value = p.value;
        }
      }

      scores.push({
        move,
        primary: p ? p.value : null,
        secondary: s ? s.value : null,
        score: value,
        hard,
        eligible,
        dccBonus: bonus
      });
    }

    const ranked = scores
      .filter(x => x.eligible)
      .sort((a, b) =>
        b.score - a.score ||
        Number(b.move === pTop.move) -
        Number(a.move === pTop.move) ||
        lexical(a.move, b.move)
      );

    const baseline = scores.find(
      x => x.move === pTop.move
    );

    let winner = ranked[0];
    let reason = 'primary_retained';

    if (
      winner.move !== baseline.move &&
      !winner.hard &&
      !baseline.hard &&
      winner.score - baseline.score <= guard
    ) {
      winner = baseline;
      reason = 'guard_band';
    } else if (winner.move !== baseline.move) {
      reason = winner.hard || baseline.hard
        ? 'mate_tb_protection'
        : 'arbitration_switch';
    } else if (winner.hard) {
      reason = 'mate_tb_protection';
    } else if (agreement === true) {
      reason = 'engine_agreement';
    } else if (sm.size === 0) {
      reason = 'primary_only';
    }

    return {
      selectedMove: winner.move,
      policy,
      budgetAllocation,
      usedMs,
      reason,
      calibratedScores: scores,
      agreement
    };
  }

  function pairedBootstrapCI(
    diffs,
    iterations = 1000,
    seed = DEFAULT_SEED
  ) {
    if (
      !Array.isArray(diffs) ||
      !diffs.length ||
      !diffs.every(finite)
    ) {
      throw new TypeError(
        'nonempty finite diffs required'
      );
    }

    integer(
      iterations,
      'iterations',
      1,
      1000000
    );

    const rng = mulberry32(seed);
    const n = diffs.length;
    const boot = [];

    for (let b = 0; b < iterations; b++) {
      let sum = 0;

      for (let i = 0; i < n; i++) {
        sum += diffs[
          Math.floor(rng() * n)
        ];
      }

      boot.push(sum / n);
    }

    boot.sort((a, b) => a - b);

    const quantile = p => {
      const i = p * (boot.length - 1);
      const j = Math.floor(i);

      return boot[j] +
        (boot[Math.ceil(i)] - boot[j]) * (i - j);
    };

    return {
      low: quantile(0.025),
      high: quantile(0.975),
      mean: mean(diffs)
    };
  }

  /*
   * ==================================================
   * P2 SYNTHETIC ARENA
   * ==================================================
   *
   * Synthetic frozen latent data.
   * Not FENs or actual engine measurements.
   *
   * All policies reuse identical oracle values,
   * engine blind spots and noise draws.
   *
   * The oracle is never passed to arbitrate().
   *
   * The fixture model intentionally includes:
   *
   * - complementary engine errors;
   * - confident but incorrect primary evaluations;
   * - persistent tactical blind spots;
   * - search truncation penalties;
   * - noisy secondary evaluations at low budgets;
   * - stable representative positions;
   * - informative but imperfect DCC-style sensors.
   *
   * This is a mechanism test, not a production-strength
   * chess benchmark or Elo estimate.
   */

  function generateFixtures(count, seed) {
    const rng = mulberry32(seed);
    const fixtures = [];

    const noise = () => (
      rng() +
      rng() +
      rng() +
      rng() -
      2
    ) * 55;

    for (let i = 0; i < count; i++) {
      const sharp = i < Math.floor(count / 2);

      const tunnel =
        sharp && rng() < 0.60;

      const tactical =
        !sharp && rng() < 0.45;

      // Synthetic pre-search SF top-two gap proxy.

      const gap = sharp
        ? (
            tunnel
              ? 90 + 100 * rng()
              : 10 + 60 * rng()
          )
        : 155 + 160 * rng();

      const base = -60 + 180 * rng();

      const oracle = [
        base,
        base - (
          sharp
            ? 150 + 120 * rng()
            : 175 + 100 * rng()
        ),
        base - 25 - 35 * rng()
      ];

      // Abstract move labels; randomized to prevent
      // selection based on lexical candidate ordering.

      const order = [
        'a2a3',
        'b2b3',
        'c2c3'
      ];

      for (
        let j = order.length - 1;
        j > 0;
        j--
      ) {
        const k = Math.floor(
          rng() * (j + 1)
        );

        [order[j], order[k]] =
          [order[k], order[j]];
      }

      const sensors = sharp
        ? {
            stability: 0.12 + 0.28 * rng(),
            volatility: 0.75 + 0.25 * rng(),
            complexity: 0.75 + 0.25 * rng(),
            tunnel: tunnel
              ? 0.80 + 0.20 * rng()
              : 0.40 + 0.20 * rng(),
            recovery: 0.3,
            floor: 0.3
          }
        : {
            stability: 0.84 + 0.16 * rng(),
            volatility: 0.12 * rng(),
            complexity: 0.12 + 0.25 * rng(),
            tunnel: 0.10 * rng(),
            recovery: 0.85,
            floor: 0.85
          };

      const position = {
        sfGapCp: gap,
        phase: rng() < 0.20
          ? 'endgame'
          : 'middlegame',
        legalMoveCount: 3
      };

      fixtures.push({
        sharp,
        tunnel,
        tactical,
        oracle,
        order,
        sensors,
        position,
        pTrap: rng(),
        sTrap: rng(),
        pNoise: oracle.map(noise),
        sNoise: oracle.map(noise)
      });
    }

    return fixtures;
  }

  function cachedEngine(f, kind, ms) {
    if (ms === 0) {
      return [];
    }

    const t = ms / 1000;
    const primary = kind === 'primary';

    const noise = primary
      ? f.pNoise
      : f.sNoise;

    // Persistent complementary blind spots.
    // Search truncation worsens them.

    const trapProbability = primary
      ? (
          f.sharp
            ? 0.47 +
              0.14 * (1 - Math.min(1, t))
            : (
                f.tactical
                  ? 0.04 +
                    0.70 * Math.max(0, 0.85 - t)
                  : 0.035 +
                    0.20 * Math.max(0, 0.65 - t)
              )
        )
      : (
          f.sharp
            ? 0.075 +
              0.18 * Math.max(0, 0.40 - t)
            : 0.19 +
              0.45 * Math.max(0, 0.75 - t)
        );

    const trap = (
      primary ? f.pTrap : f.sTrap
    ) < trapProbability;

    const scale =
      1 / Math.sqrt(Math.max(0.06, t));

    return f.oracle.map((cp, j) => ({
      move: f.order[j],
      cp: clamp(
        Math.round(
          cp +
          noise[j] * scale +
          (trap && j === 1 ? 440 : 0)
        ),
        -9999,
        9999
      )
    }));
  }

  function runBenchmarkSuite(options = {}) {
    const {
      count = 500,
      seed = DEFAULT_SEED,
      totalBudgetMs = 1000,
      iterations = 1000
    } = options;

    integer(count, 'count', 2, 100000);
    integer(totalBudgetMs, 'totalBudgetMs', 2);

    const fixtures = generateFixtures(
      count,
      seed
    );

    const metrics = {};
    const losses = {};

    for (const policy of POLICIES) {
      const perPosition = [];

      let severeBlunders = 0;
      let latency = 0;
      let maxLatencyMs = 0;
      let arbitrations = 0;

      for (const f of fixtures) {
        const a = allocateBudget(
          f.position,
          f.sensors,
          totalBudgetMs,
          policy
        );

        const result = arbitrate({
          policy,
          position: f.position,
          dccSensors: f.sensors,
          totalBudgetMs,
          primary: cachedEngine(
            f,
            'primary',
            a.primaryMs
          ),
          secondary: cachedEngine(
            f,
            'secondary',
            a.secondaryMs
          ),
          legalMoves: f.order
        });

        const selected = f.order.indexOf(
          result.selectedMove
        );

        const loss = Math.max(
          0,
          cpToExpectedScore(
            Math.max(...f.oracle)
          ) -
          cpToExpectedScore(
            f.oracle[selected]
          )
        );

        perPosition.push(loss);

        severeBlunders += Number(
          loss >= 0.15
        );

        latency += result.usedMs;

        maxLatencyMs = Math.max(
          maxLatencyMs,
          result.usedMs
        );

        arbitrations += Number(
          a.secondaryMs > 0
        );
      }

      losses[policy] = perPosition;

      metrics[policy] = {
        avgExpectedLoss: mean(perPosition),
        severeBlunders,
        avgLatencyMs: latency / count,
        maxLatencyMs,
        arbitrationRate:
          100 * arbitrations / count
      };
    }

    const a0 = metrics.A0;
    const a3 = metrics.A3;

    for (const p of POLICIES) {
      metrics[p].relativeSevereReduction =
        a0.severeBlunders === 0
          ? null
          : (
              a0.severeBlunders -
              metrics[p].severeBlunders
            ) / a0.severeBlunders;
    }

    // Positive difference means A3 improved over A0.

    const paired95CI_A3_vs_A0 =
      pairedBootstrapCI(
        losses.A0.map(
          (v, i) => v - losses.A3[i]
        ),
        iterations,
        seed
      );

    const goPassed =
      a3.relativeSevereReduction !== null &&
      a3.relativeSevereReduction >= 0.10 &&
      paired95CI_A3_vs_A0.low > 0 &&
      a3.avgExpectedLoss <= a0.avgExpectedLoss &&
      POLICIES.every(p =>
        metrics[p].maxLatencyMs <= totalBudgetMs &&
        metrics[p].avgLatencyMs <= 1000
      ) &&
      totalBudgetMs <= 1000;

    return {
      version: VERSION,
      benchmarkType: 'synthetic',
      productionGoPassed: false,
      count,
      seed,
      totalBudgetMs,
      strata: {
        sharp: Math.floor(count / 2),
        quiet: count - Math.floor(count / 2)
      },
      metrics,
      paired95CI_A3_vs_A0,
      goPassed
    };
  }

  return Object.freeze({
    VERSION,
    POLICIES,
    cpToExpectedScore,
    wdlToExpectedScore,
    classifyPosition,
    allocateBudget,
    arbitrate,
    pairedBootstrapCI,
    runBenchmarkSuite
  });
}));
