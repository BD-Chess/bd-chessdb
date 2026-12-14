// FILE: public/chess-lab/js/8zc-mentor-calibration-fusion.js
// R6 K8: Evidence Mentor × Calibration Narrative Fusion.
// Checked the four upstream API sources on GitHub main (read-only).
// Local Node v22.16.0: 16/16 unit tests PASS, including browser UMD via vm.
// Live LAB integration, empirical thresholds and mirror contents are unverified.
// No repository, production, CURRENT, or live board changes performed.

(function (root, factory) {
  'use strict';

  if (typeof module === 'object' && module && module.exports) {
    module.exports = factory(root);
  } else {
    root.ChessMentorCalibrationFusion = factory(root);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const VERSION = '1.0.0-fusion-r6';

  const SHADOW_POLICY = Object.freeze({
    shadowOnly: true,
    productionGoPassed: false,
    rawCpUntouched: true,
    dccUntouched: true,
    endEvalUntouched: true,
    activeBaseline: 'C0',
    verdict: 'STOP_SHADOW_ONLY'
  });

  // Narrative-only heuristics, not empirically validated GO gates.
  const DELTA_LIMIT = 0.10;
  const SPREAD_LIMIT = 0.35;
  const EPS = 1e-12;
  const EXACT_CP = 10000;

  const SHADOW_IDS = Object.freeze([
    'C1',
    'C2',
    'C3'
  ]);

  const REGIMES = Object.freeze([
    'sharp',
    'quiet',
    'draw-heavy'
  ]);

  const STATUSES = Object.freeze([
    'aligned',
    'cautious-divergence',
    'exact-override',
    'insufficient-evidence'
  ]);

  const LABEL = '[SHADOW / C0 ACTIVE]';

  // Data-only inputs: ignore inherited properties and accessor properties.
  // Upstream reports must describe the same root position and score perspective.
  // No free-form mentor text, moves, FEN, raw sensors or EndEval are rendered.

  function get(obj, key) {
    if (
      obj === null ||
      (typeof obj !== 'object' && typeof obj !== 'function')
    ) {
      return undefined;
    }

    try {
      const d = Object.getOwnPropertyDescriptor(obj, key);

      return d && Object.hasOwn(d, 'value')
        ? d.value
        : undefined;
    } catch (_) {
      return undefined;
    }
  }

  const copyPolicy = () =>
    Object.freeze({ ...SHADOW_POLICY });

  const language = value =>
    value === 'sl' ? 'sl' : 'en';

  const finite = value =>
    typeof value === 'number' && Number.isFinite(value);

  const probability = value =>
    finite(value) && value >= 0 && value <= 1
      ? (value === 0 ? 0 : value)
      : null;

  const first = (...values) =>
    values.find(v => v !== null && v !== undefined);

  const score = (...values) =>
    first(...values.map(probability)) ?? null;

  const modelId = value =>
    SHADOW_IDS.includes(value) ? value : null;

  const round = value =>
    value === null ? null : Number(value.toFixed(12));

  const rawCp = position =>
    [
      get(position, 'rawCp'),
      get(position, 'cp')
    ].find(finite) ?? null;

  function outcomeScore(value) {
    if (value === 'win' || value === 1) return 1;
    if (value === 'draw' || value === 0) return 0.5;
    if (value === 'loss' || value === -1) return 0;

    return null;
  }

  function exactScore(value) {
    return value === 0
      ? 0
      : value === 0.5 || value === 1
        ? value
        : null;
  }

  function exactEvidence(obj, cp = null) {
    const values = [];
    let protectedFlag = false;

    function mark(value) {
      protectedFlag = true;

      if (value !== null) {
        values.push(value);
      }
    }

    if (
      [
        'isExactMateOrTb',
        'exactOutcomeProtected',
        'isExact',
        'exact',
        'isMate',
        'isTablebase'
      ].some(key => get(obj, key) === true)
    ) {
      mark(exactScore(get(obj, 'expectedScore')));
    }

    if (
      ['mate', 'tablebase', 'cp_sentinel']
        .includes(get(obj, 'exactSource'))
    ) {
      mark(exactScore(get(obj, 'expectedScore')));
    }

    const explicit = get(obj, 'exactOutcome');

    // Numeric exactOutcome is expected score (0/0.5/1).
    // Numeric tbOutcome is signed WDL (-1/0/1).

    if (explicit === true) {
      mark(exactScore(get(obj, 'expectedScore')));
    } else if (
      explicit === 'win' ||
      explicit === 'draw' ||
      explicit === 'loss'
    ) {
      mark(outcomeScore(explicit));
    } else if (exactScore(explicit) !== null) {
      mark(exactScore(explicit));
    } else if (
      explicit &&
      typeof explicit === 'object' &&
      get(explicit, 'verified') !== false
    ) {
      mark(
        first(
          exactScore(get(explicit, 'expectedScore')),
          exactScore(get(explicit, 'score')),
          outcomeScore(get(explicit, 'outcome'))
        ) ?? null
      );
    }

    const tb = get(obj, 'tablebase');
    const tbValue = outcomeScore(get(obj, 'tbOutcome'));

    if (tbValue !== null) {
      mark(tbValue);
    }

    if (tb === true) {
      mark(null);
    } else if (get(tb, 'verified') === true) {
      mark(outcomeScore(get(tb, 'outcome')));
    } else if (outcomeScore(tb) !== null) {
      mark(outcomeScore(tb));
    }

    const mate = first(
      get(obj, 'mate'),
      get(obj, 'mateIn')
    );

    if (Number.isSafeInteger(mate) && mate !== 0) {
      mark(mate > 0 ? 1 : 0);
    }

    if (get(obj, 'scoreType') === 'mate') {
      mark(null);
    }

    if (finite(cp) && Math.abs(cp) >= EXACT_CP) {
      mark(cp > 0 ? 1 : 0);
    }

    const conflict = values.some(
      value => value !== values[0]
    );

    return {
      protected: protectedFlag,
      score: conflict ? null : (values[0] ?? null),
      conflict
    };
  }

  function reportMatches(report, position) {
    const cp = rawCp(position);
    const recordedCp = get(report, 'rawCpPreserved');

    if (
      cp !== null &&
      finite(recordedCp) &&
      cp !== recordedCp
    ) {
      return false;
    }

    for (const key of ['fen', 'positionId', 'perspective']) {
      const a = get(position, key);
      const b = get(report, key);

      if (
        typeof a === 'string' &&
        typeof b === 'string' &&
        a !== b
      ) {
        return false;
      }
    }

    return true;
  }

  function findModel(report, id) {
    const direct = get(report, id);

    if (direct !== undefined && direct !== null) {
      return direct;
    }

    for (const key of ['models', 'predictions']) {
      const collection = get(report, key);
      const entry = get(collection, id);

      if (entry !== undefined && entry !== null) {
        return entry;
      }

      if (Array.isArray(collection)) {
        for (let i = 0; i < collection.length; i++) {
          const entry = get(collection, String(i));

          if (
            get(entry, 'modelId') === id ||
            get(entry, 'id') === id
          ) {
            return entry;
          }
        }
      }
    }

    return get(report, 'modelId') === id
      ? report
      : undefined;
  }

  function matchesModel(report, id) {
    const claimed = first(
      get(report, 'modelId'),
      get(report, 'id')
    );

    return claimed === undefined || claimed === id;
  }

  function modelScore(report) {
    return score(
      report,
      get(report, 'expectedScore')
    );
  }

  function baselineFromRoot(cp) {
    // The verified R6 baselineExpectedScore API takes a primitive CP only.
    // Never invoke fitting, arbitration, mentor rendering or board operations.
    //
    // ChessEvidenceMentor, ChessArbitration and ChessMentorArbitrationBridge
    // are consumed through their existing result objects, not rerun here.

    if (cp === null || Math.abs(cp) >= EXACT_CP) {
      return null;
    }

    try {
      const api = get(root, 'ChessCdbWdlCalibration');
      const fn = get(api, 'baselineExpectedScore');

      return typeof fn === 'function'
        ? probability(fn(cp))
        : null;
    } catch (_) {
      return null;
    }
  }

  function chooseCandidate(report) {
    const explicit = first(
      get(report, 'shadowCandidate'),
      get(report, 'shadowModel'),
      get(get(report, 'shadow'), 'modelId'),
      get(get(report, 'shadow'), 'id'),
      get(report, 'modelId')
    );

    if (explicit !== undefined && explicit !== 'C0') {
      return modelId(explicit);
    }

    // No implicit winner selection.
    // Auto-select only when exactly one candidate exists.

    const available = SHADOW_IDS.filter(
      id => findModel(report, id) != null
    );

    return available.length === 1
      ? available[0]
      : null;
  }

  function uncertainty(report, candidate, shadowScore) {
    if (shadowScore === null) {
      return null;
    }

    const low = score(
      get(candidate, 'uncertaintyLow'),
      get(candidate, 'ciLow'),
      get(report, 'shadowUncertaintyLow')
    );

    const high = score(
      get(candidate, 'uncertaintyHigh'),
      get(candidate, 'ciHigh'),
      get(report, 'shadowUncertaintyHigh')
    );

    if (low !== null || high !== null) {
      return (
        low !== null &&
        high !== null &&
        low <= shadowScore &&
        shadowScore <= high
      )
        ? round(high - low)
        : null;
    }

    return score(
      get(candidate, 'uncertaintySpread'),
      get(report, 'uncertaintySpread')
    );
  }

  function drawHeavy(wdl) {
    const w = probability(
      Array.isArray(wdl)
        ? get(wdl, '0')
        : get(wdl, 'win')
    );

    const d = probability(
      Array.isArray(wdl)
        ? get(wdl, '1')
        : get(wdl, 'draw')
    );

    const l = probability(
      Array.isArray(wdl)
        ? get(wdl, '2')
        : get(wdl, 'loss')
    );

    return (
      w !== null &&
      d !== null &&
      l !== null &&
      Math.abs(w + d + l - 1) <= 1e-6 &&
      d >= 0.60
    );
  }

  function regimeFor(position, report, arbitration) {
    for (const source of [position, report]) {
      const regime = get(source, 'regime');

      if (REGIMES.includes(regime)) {
        return regime;
      }
    }

    const type = first(
      get(arbitration, 'positionClass'),
      get(get(arbitration, 'classification'), 'type'),
      get(arbitration, 'type')
    );

    if (
      ['sharp', 'contested', 'tactical_tunnel', 'forced']
        .includes(type)
    ) {
      return 'sharp';
    }

    if (
      drawHeavy(get(position, 'wdl')) ||
      drawHeavy(get(report, 'wdl'))
    ) {
      return 'draw-heavy';
    }

    if (['quiet', 'settled'].includes(type)) {
      return 'quiet';
    }

    // Expected score near 0.5 is NOT evidence of a high draw probability.

    return 'unknown';
  }

  function verifiedMentor(report) {
    if (
      get(report, 'assistanceLocked') === true ||
      get(report, 'status') === 'locked' ||
      get(report, 'status') === 'flagged' ||
      get(report, 'passed') === false ||
      get(report, 'outputVerified') === false
    ) {
      return false;
    }

    // The bridge distinguishes LLM verification from verification
    // of the deterministic fallback actually returned to the user.

    if (get(report, 'fallbackUsed') === true) {
      return get(report, 'outputVerified') === true;
    }

    if (get(report, 'verified') === false) {
      return false;
    }

    return (
      get(report, 'passed') === true ||
      get(report, 'verified') === true ||
      get(report, 'outputVerified') === true ||
      get(report, 'status') === 'verified'
    );
  }

  function exactSummary(candidate, value) {
    return {
      activeModel: 'C0',
      shadowCandidate: candidate,
      c0ExpectedScore: value,
      shadowExpectedScore: value,
      deltaExpectedScore: value === null ? null : 0,
      uncertaintySpread: value === null ? null : 0,
      regime: 'exact'
    };
  }

  const TEXT = Object.freeze({
    en: Object.freeze({
      headlines: Object.freeze({
        aligned:
          'Verified mentor evidence; no material divergence detected.',
        'cautious-divergence':
          'Shadow comparison warrants caution.',
        'exact-override':
          'Exact outcome protection: fitted calibration bypassed.',
        'insufficient-evidence':
          'Insufficient comparable or verified evidence.'
      }),

      regimes: Object.freeze({
        exact: 'exact',
        sharp: 'sharp',
        quiet: 'quiet',
        'draw-heavy': 'draw-heavy',
        unknown: 'unknown'
      }),

      active: 'C0 expected score',
      shadow: 'Shadow expected score',
      delta: 'Shadow minus C0',
      spread: 'Shadow interval width',
      regime: 'Regime',
      missing: 'unavailable',

      guard:
        'Raw CP, DCC sensors and EndEval remain separate and unchanged.',

      aligned:
        'Numerical consistency is not proof of strategic correctness.',

      divergence:
        'A score discrepancy, wide interval or arbitration disagreement is diagnostic only.',

      exact:
        'No fitted score or uncertainty may replace an exact outcome.',

      unknownExact:
        'The exact outcome value is unavailable or conflicting; no value is invented.',

      insufficient:
        'Missing or unverified inputs do not establish agreement.',

      stop:
        'Shadow only; C0 remains active. No production activation.'
    }),

    sl: Object.freeze({
      headlines: Object.freeze({
        aligned:
          'Mentorjevi dokazi so preverjeni; bistveno odstopanje ni zaznano.',
        'cautious-divergence':
          'Primerjava v senci zahteva previdnost.',
        'exact-override':
          'Zaščita eksaktnega izida: prilagojena kalibracija je izključena.',
        'insufficient-evidence':
          'Premalo primerljivih ali preverjenih dokazov.'
      }),

      regimes: Object.freeze({
        exact: 'eksakten',
        sharp: 'oster',
        quiet: 'miren',
        'draw-heavy': 'z veliko verjetnostjo remija',
        unknown: 'neznan'
      }),

      active: 'Pričakovani izid C0',
      shadow: 'Pričakovani izid v senci',
      delta: 'Senca minus C0',
      spread: 'Širina intervala v senci',
      regime: 'Režim',
      missing: 'ni podatka',

      guard:
        'Raw CP, DCC senzorji in EndEval ostanejo ločeni in nespremenjeni.',

      aligned:
        'Številčna skladnost ni dokaz strateške pravilnosti.',

      divergence:
        'Razlika izidov, širok interval ali nesoglasje arbitraže so le diagnostični znaki.',

      exact:
        'Prilagojena ocena ali negotovost ne sme nadomestiti eksaktnega izida.',

      unknownExact:
        'Vrednost eksaktnega izida manjka ali je protislovna; ne ugibamo.',

      insufficient:
        'Manjkajoči ali nepreverjeni vhodi ne dokazujejo skladnosti.',

      stop:
        'Samo v senci; C0 ostaja aktiven. Brez produkcijskega vklopa.'
    })
  });

  function render(summary, status, lang) {
    const t = TEXT[lang];

    const fmt = n =>
      n === null ? t.missing : n.toFixed(3);

    const headline =
      `${LABEL} ${t.headlines[status]}`;

    const metrics = [
      `${t.active}: ${fmt(summary.c0ExpectedScore)}.`,
      `${t.shadow} (${summary.shadowCandidate ?? t.missing}): ${fmt(summary.shadowExpectedScore)}.`,
      `${t.delta}: ${fmt(summary.deltaExpectedScore)}.`,
      `${t.spread}: ${fmt(summary.uncertaintySpread)}.`,
      `${t.regime}: ${t.regimes[summary.regime]}.`
    ];

    const caution =
      status === 'aligned'
        ? t.aligned
        : status === 'cautious-divergence'
          ? t.divergence
          : status === 'exact-override'
            ? (
                summary.c0ExpectedScore === null
                  ? t.unknownExact
                  : t.exact
              )
            : t.insufficient;

    return {
      alignment: {
        status,
        headline,
        bullets: [
          ...metrics,
          caution,
          t.guard,
          t.stop
        ]
      },

      narrative:
        `${headline} ${metrics.join(' ')} ${caution} ${t.guard} ${t.stop}`
    };
  }

  function fuseMentorWithCalibration(input = {}) {
    const position = get(input, 'position');
    const mentor = get(input, 'mentorReport');
    const supplied = get(input, 'calibrationReport');

    const report = reportMatches(supplied, position)
      ? supplied
      : undefined;

    const arbitration = first(
      get(input, 'arbitrationSummary'),
      get(mentor, 'arbitrationSummary')
    );

    const arb =
      reportMatches(arbitration, position) &&
      !['unavailable', 'terminal'].includes(
        get(arbitration, 'status')
      )
        ? arbitration
        : undefined;

    const lang = language(get(input, 'lang'));
    const cp = rawCp(position);
    const candidateId = chooseCandidate(report);

    const c0Input = first(
      findModel(report, 'C0'),
      get(report, 'c0'),
      get(report, 'baseline')
    );

    const shadowInput =
      candidateId === null
        ? undefined
        : first(
            findModel(report, candidateId),
            get(report, 'shadow'),
            get(report, 'candidate')
          );

    const baseline =
      reportMatches(c0Input, position) &&
      matchesModel(c0Input, 'C0')
        ? c0Input
        : undefined;

    const candidate =
      reportMatches(shadowInput, position) &&
      matchesModel(shadowInput, candidateId)
        ? shadowInput
        : undefined;

    const candidateMismatch =
      shadowInput !== undefined &&
      candidate === undefined;

    const baselineMismatch =
      c0Input !== undefined &&
      baseline === undefined;

    const usableId =
      candidateMismatch ? null : candidateId;

    const posExact = exactEvidence(position, cp);

    const reportExact = exactEvidence(
      report,
      get(report, 'rawCpPreserved')
    );

    const baseExact = exactEvidence(
      baseline,
      get(baseline, 'rawCpPreserved')
    );

    const shadowExact = exactEvidence(
      candidate,
      get(candidate, 'rawCpPreserved')
    );

    const protectedFlag = [
      posExact,
      reportExact,
      baseExact,
      shadowExact
    ].some(e => e.protected);

    let summary;
    let status;

    if (protectedFlag) {
      // Position evidence has authority over fitted outputs.
      // A shadow-only exact assertion triggers the guard but
      // cannot establish a root outcome alone.

      const authoritative = [baseExact];

      if (modelId(get(report, 'modelId')) === null) {
        authoritative.push(reportExact);
      }

      const known = authoritative
        .filter(e => e.score !== null)
        .map(e => e.score);

      const conflict =
        authoritative.some(e => e.conflict) ||
        known.some(v => v !== known[0]);

      const exactValue = posExact.conflict
        ? null
        : posExact.score ??
          (conflict ? null : (known[0] ?? null));

      summary = exactSummary(
        usableId,
        exactValue
      );

      status = 'exact-override';
    } else {
      const c0 = score(
        baselineMismatch
          ? null
          : get(report, 'c0ExpectedScore'),

        modelScore(baseline),

        baselineFromRootIfNeeded(
          report,
          baseline,
          cp,
          baselineMismatch
        )
      );

      const shadow =
        usableId === null
          ? null
          : score(
              get(report, 'shadowExpectedScore'),
              modelScore(candidate)
            );

      const delta =
        c0 === null || shadow === null
          ? null
          : round(shadow - c0);

      const spread =
        usableId === null
          ? null
          : uncertainty(
              report,
              candidate,
              shadow
            );

      summary = {
        activeModel: 'C0',
        shadowCandidate: usableId,
        c0ExpectedScore: c0,
        shadowExpectedScore: shadow,
        deltaExpectedScore: delta,
        uncertaintySpread: spread,
        regime: regimeFor(position, report, arb)
      };

      const mentorScore = score(
        get(mentor, 'expectedScore')
      );

      const mentorOK =
        reportMatches(mentor, position) &&
        verifiedMentor(mentor);

      const disagreement =
        get(arb, 'disagreementA3vsA0') === true ||
        get(arb, 'agreement') === false;

      const material =
        delta !== null &&
        (
          Math.abs(delta) >= DELTA_LIMIT - EPS ||

          (
            spread !== null &&
            spread >= SPREAD_LIMIT - EPS
          ) ||

          disagreement ||

          (
            mentorScore !== null &&
            (
              Math.abs(mentorScore - c0) >= DELTA_LIMIT - EPS ||
              Math.abs(mentorScore - shadow) >= DELTA_LIMIT - EPS
            )
          )
        );

      status =
        !mentorOK || delta === null
          ? 'insufficient-evidence'
          : material
            ? 'cautious-divergence'
            : 'aligned';
    }

    const { alignment, narrative } = render(
      summary,
      status,
      lang
    );

    return {
      version: VERSION,
      shadowPolicy: copyPolicy(),
      lang,
      activeBaseline: 'C0',
      exactOutcomeProtected: protectedFlag,
      calibrationSummary: summary,
      mentorAlignment: alignment,
      narrativeText: narrative
    };
  }

  function baselineFromRootIfNeeded(
    report,
    baseline,
    cp,
    mismatch
  ) {
    if (
      mismatch ||
      score(
        get(report, 'c0ExpectedScore'),
        modelScore(baseline)
      ) !== null
    ) {
      return null;
    }

    return baselineFromRoot(cp);
  }

  function fuseBatch(input = {}) {
    const items = get(input, 'items');
    const lang = get(input, 'lang');
    const results = [];

    if (Array.isArray(items)) {
      for (let i = 0; i < items.length; i++) {
        const item = get(items, String(i));

        results.push(
          fuseMentorWithCalibration({
            position: get(item, 'position'),
            mentorReport: get(item, 'mentorReport'),
            calibrationReport: get(item, 'calibrationReport'),
            arbitrationSummary: get(item, 'arbitrationSummary'),

            lang:
              lang === 'sl' || lang === 'en'
                ? lang
                : get(item, 'lang')
          })
        );
      }
    }

    return {
      version: VERSION,
      shadowPolicy: copyPolicy(),

      totalCount: results.length,

      alignedCount: results.filter(
        r => r.mentorAlignment.status === 'aligned'
      ).length,

      divergenceCount: results.filter(
        r => r.mentorAlignment.status === 'cautious-divergence'
      ).length,

      exactProtectedCount: results.filter(
        r => r.exactOutcomeProtected
      ).length,

      results
    };
  }

  function formatFusionMarkdown(result) {
    // Rebuild from allowlisted enums and validated numbers.
    // Never interpolate arbitrary incoming narrative, HTML,
    // move strings or Markdown links.

    const lang = language(get(result, 'lang'));
    const src = get(result, 'calibrationSummary');

    const id = modelId(
      get(src, 'shadowCandidate')
    );

    const exact =
      get(result, 'exactOutcomeProtected') === true;

    const c0 = probability(
      get(src, 'c0ExpectedScore')
    );

    const shadow = id === null
      ? null
      : probability(get(src, 'shadowExpectedScore'));

    const delta =
      c0 === null || shadow === null
        ? null
        : round(shadow - c0);

    const summary = exact
      ? exactSummary(id, exactScore(c0))
      : {
          activeModel: 'C0',
          shadowCandidate: id,
          c0ExpectedScore: c0,
          shadowExpectedScore: shadow,
          deltaExpectedScore: delta,

          uncertaintySpread:
            shadow === null
              ? null
              : probability(get(src, 'uncertaintySpread')),

          regime:
            REGIMES.includes(get(src, 'regime'))
              ? get(src, 'regime')
              : 'unknown'
        };

    const requested = get(
      get(result, 'mentorAlignment'),
      'status'
    );

    const status = exact
      ? 'exact-override'
      : (
          delta !== null &&
          STATUSES.includes(requested) &&
          requested !== 'exact-override'
        )
          ? requested
          : 'insufficient-evidence';

    const { alignment } = render(
      summary,
      status,
      lang
    );

    return [
      `## ${alignment.headline}`,
      '',
      ...alignment.bullets.map(b => `- ${b}`),
      '',
      `**${SHADOW_POLICY.verdict}**`
    ].join('\n');
  }

  return Object.freeze({
    VERSION,
    SHADOW_POLICY,
    fuseMentorWithCalibration,
    fuseBatch,
    formatFusionMarkdown
  });
});