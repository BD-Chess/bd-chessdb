// FILE: tests/chess-lab-mentor-fusion.test.mjs
// R6 K8 — 16 deterministic unit tests.
// Run: node --test tests/chess-lab-mentor-fusion.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);

const path =
  '../public/chess-lab/js/8zc-mentor-calibration-fusion.js';

const api = require(path);

const {
  VERSION,
  SHADOW_POLICY,
  fuseMentorWithCalibration: fuse,
  fuseBatch,
  formatFusionMarkdown
} = api;

function freeze(value) {
  if (
    value &&
    typeof value === 'object' &&
    !Object.isFrozen(value)
  ) {
    for (const child of Object.values(value)) {
      freeze(child);
    }

    Object.freeze(value);
  }

  return value;
}

function fixture(overrides = {}) {
  return {
    position: {
      rawCp: 75,
      regime: 'sharp',
      dccSensors: {
        stability: 0.2
      },
      endEval: 81
    },

    mentorReport: {
      passed: true,
      expectedScore: 0.64
    },

    calibrationReport: {
      shadowCandidate: 'C2',

      C0: {
        modelId: 'C0',
        expectedScore: 0.65,
        rawCpPreserved: 75
      },

      C2: {
        modelId: 'C2',
        expectedScore: 0.67,
        rawCpPreserved: 75,
        uncertaintyLow: 0.60,
        uncertaintyHigh: 0.73
      }
    },

    arbitrationSummary: {
      status: 'ok',
      disagreementA3vsA0: false
    },

    ...overrides
  };
}

function assertPolicy(result) {
  assert.deepEqual(
    result.shadowPolicy,
    SHADOW_POLICY
  );

  assert.notStrictEqual(
    result.shadowPolicy,
    SHADOW_POLICY
  );

  assert.equal(
    result.shadowPolicy.productionGoPassed,
    false
  );

  assert.equal(
    result.shadowPolicy.shadowOnly,
    true
  );

  assert.equal(
    result.shadowPolicy.activeBaseline,
    'C0'
  );

  assert.equal(
    result.shadowPolicy.verdict,
    'STOP_SHADOW_ONLY'
  );

  assert.ok(
    Object.isFrozen(result.shadowPolicy)
  );
}

function assertExact(result, expected) {
  assertPolicy(result);

  assert.equal(
    result.exactOutcomeProtected,
    true
  );

  assert.equal(
    result.mentorAlignment.status,
    'exact-override'
  );

  assert.equal(
    result.calibrationSummary.regime,
    'exact'
  );

  assert.equal(
    result.calibrationSummary.c0ExpectedScore,
    expected
  );

  assert.equal(
    result.calibrationSummary.shadowExpectedScore,
    expected
  );

  assert.equal(
    result.calibrationSummary.deltaExpectedScore,
    expected === null ? null : 0
  );

  assert.equal(
    result.calibrationSummary.uncertaintySpread,
    expected === null ? null : 0
  );
}

/*
 * TEST 01 — Version and immutable shadow policy.
 */

test('01 version and immutable shadow policy', () => {
  assert.equal(
    VERSION,
    '1.0.0-fusion-r6'
  );

  assert.deepEqual(
    SHADOW_POLICY,
    {
      shadowOnly: true,
      productionGoPassed: false,
      rawCpUntouched: true,
      dccUntouched: true,
      endEvalUntouched: true,
      activeBaseline: 'C0',
      verdict: 'STOP_SHADOW_ONLY'
    }
  );

  assert.ok(Object.isFrozen(api));
  assert.ok(Object.isFrozen(SHADOW_POLICY));

  assert.throws(
    () => {
      SHADOW_POLICY.productionGoPassed = true;
    },
    TypeError
  );

  assertPolicy(
    fuse({
      shadowPolicy: {
        productionGoPassed: true
      },
      activeBaseline: 'C3'
    })
  );
});

/*
 * TEST 02 — Missing and malformed data.
 */

test('02 missing and malformed inputs fail closed', () => {
  const inputs = [
    undefined,
    null,
    false,
    17,
    {},
    {
      position: null
    },
    {
      position: {
        rawCp: NaN
      },
      calibrationReport: {
        c0ExpectedScore: Infinity
      }
    }
  ];

  for (const input of inputs) {
    const result = fuse(input);

    assertPolicy(result);

    assert.equal(
      result.lang,
      'en'
    );

    assert.equal(
      result.mentorAlignment.status,
      'insufficient-evidence'
    );

    assert.equal(
      result.calibrationSummary.c0ExpectedScore,
      null
    );

    assert.deepEqual(
      JSON.parse(JSON.stringify(result)),
      result
    );
  }
});

/*
 * TEST 03 — Signed mate outcome.
 */

test('03 signed mate protects outcome despite shadow scores', () => {
  for (const mate of [3, -4]) {
    const input = freeze(
      fixture({
        position: {
          mate,
          rawCp: 75
        }
      })
    );

    assertExact(
      fuse(input),
      mate > 0 ? 1 : 0
    );
  }

  assert.equal(
    fuse({
      position: {
        mate: 0
      }
    }).exactOutcomeProtected,
    false
  );
});

/*
 * TEST 04 — Exact CP sentinel boundaries.
 */

test('04 signed CP sentinel is inclusive at both boundaries', () => {
  assertExact(
    fuse({
      position: {
        rawCp: 10000
      }
    }),
    1
  );

  assertExact(
    fuse({
      position: {
        cp: -10000
      }
    }),
    0
  );

  assert.equal(
    fuse({
      position: {
        rawCp: 9999
      }
    }).exactOutcomeProtected,
    false
  );

  assert.equal(
    fuse({
      position: {
        cp: -9999
      }
    }).exactOutcomeProtected,
    false
  );
});

/*
 * TEST 05 — Tablebase and explicit exact outcomes.
 */

test('05 tablebase win/draw/loss and explicit exact outcome', () => {
  for (const [outcome, expected] of [
    [-1, 0],
    [0, 0.5],
    [1, 1]
  ]) {
    assertExact(
      fuse({
        position: {
          tbOutcome: outcome
        }
      }),
      expected
    );

    assertExact(
      fuse({
        position: {
          tablebase: {
            verified: true,
            outcome
          }
        }
      }),
      expected
    );

    assertExact(
      fuse({
        position: {
          exactOutcome: expected
        }
      }),
      expected
    );
  }

  assertExact(
    fuse({
      position: {
        tablebase: 'draw'
      }
    }),
    0.5
  );

  assertExact(
    fuse({
      position: {
        tablebase: true
      }
    }),
    null
  );

  assert.equal(
    fuse({
      position: {
        tablebase: {
          verified: false,
          outcome: 1
        }
      }
    }).exactOutcomeProtected,
    false
  );
});

/*
 * TEST 06 — Exact authority and conflicting data.
 */

test('06 conflicting or unknown exact outcomes are not invented', () => {
  assertExact(
    fuse({
      position: {
        mate: 2,
        tbOutcome: -1
      }
    }),
    null
  );

  assertExact(
    fuse({
      position: {
        mate: 2
      },
      calibrationReport: {
        isExactMateOrTb: true,
        expectedScore: 0
      }
    }),
    1
  );

  assertExact(
    fuse({
      position: {
        exactOutcome: true
      }
    }),
    null
  );

  assertExact(
    fuse({
      calibrationReport: {
        isExactMateOrTb: true,
        exactSource: 'tablebase',
        expectedScore: 0.5,
        uncertaintyLow: 0.5,
        uncertaintyHigh: 0.5
      }
    }),
    0.5
  );

  assertExact(
    fuse({
      calibrationReport: {
        modelId: 'C3',
        isExactMateOrTb: true,
        expectedScore: 1
      }
    }),
    null
  );
});

/*
 * TEST 07 — English aligned sharp position.
 */

test('07 aligned sharp evidence in English', () => {
  const result = fuse(
    freeze(fixture())
  );

  assert.equal(
    result.activeBaseline,
    'C0'
  );

  assert.equal(
    result.mentorAlignment.status,
    'aligned'
  );

  assert.deepEqual(
    result.calibrationSummary,
    {
      activeModel: 'C0',
      shadowCandidate: 'C2',
      c0ExpectedScore: 0.65,
      shadowExpectedScore: 0.67,
      deltaExpectedScore: 0.02,
      uncertaintySpread: 0.13,
      regime: 'sharp'
    }
  );

  assert.match(
    result.narrativeText,
    /\[SHADOW \/ C0 ACTIVE\]/
  );

  assert.match(
    result.narrativeText,
    /Raw CP, DCC sensors and EndEval remain separate/
  );
});

/*
 * TEST 08 — Slovenian draw-heavy divergence.
 */

test('08 draw-heavy divergence in Slovenian and signed delta', () => {
  const result = fuse(
    fixture({
      lang: 'sl',

      position: {
        regime: 'draw-heavy'
      },

      calibrationReport: {
        shadowCandidate: 'C3',
        c0ExpectedScore: 0.65,
        shadowExpectedScore: 0.50,
        uncertaintySpread: 0.20
      }
    })
  );

  assert.equal(
    result.lang,
    'sl'
  );

  assert.equal(
    result.mentorAlignment.status,
    'cautious-divergence'
  );

  assert.equal(
    result.calibrationSummary.regime,
    'draw-heavy'
  );

  assert.equal(
    result.calibrationSummary.deltaExpectedScore,
    -0.15
  );

  assert.match(
    result.narrativeText,
    /previdnost/
  );

  assert.match(
    result.narrativeText,
    /C0 ostaja aktiven/
  );
});

/*
 * TEST 09 — Deterministic narrative caution thresholds.
 */

test('09 caution thresholds, interval width and arbitration disagreement', () => {
  const flat = {
    shadowCandidate: 'C1',
    c0ExpectedScore: 0.5,
    shadowExpectedScore: 0.6
  };

  const make = extra =>
    fuse({
      position: {
        regime: 'quiet'
      },

      mentorReport: {
        verified: true
      },

      calibrationReport: flat,

      ...extra
    });

  assert.equal(
    make({}).mentorAlignment.status,
    'cautious-divergence'
  );

  const narrow = {
    ...flat,
    shadowExpectedScore: 0.51
  };

  assert.equal(
    make({
      calibrationReport: narrow
    }).mentorAlignment.status,
    'aligned'
  );

  assert.equal(
    make({
      calibrationReport: {
        ...narrow,
        uncertaintySpread: 0.35
      }
    }).mentorAlignment.status,
    'cautious-divergence'
  );

  assert.equal(
    make({
      calibrationReport: narrow,

      arbitrationSummary: {
        status: 'ok',
        disagreementA3vsA0: true
      }
    }).mentorAlignment.status,
    'cautious-divergence'
  );

  assert.equal(
    make({
      calibrationReport: narrow,

      mentorReport: {
        verified: true,
        expectedScore: 0.8
      }
    }).mentorAlignment.status,
    'cautious-divergence'
  );
});

/*
 * TEST 10 — Existing mentor verification semantics.
 */

test('10 real verifier flags and verified deterministic fallback', () => {
  const invalidReports = [
    {
      status: 'flagged',
      passed: false
    },
    {
      verified: false
    },
    {
      verified: true,
      outputVerified: false
    },
    {
      assistanceLocked: true,
      verified: true
    }
  ];

  for (const mentorReport of invalidReports) {
    assert.equal(
      fuse(
        fixture({ mentorReport })
      ).mentorAlignment.status,
      'insufficient-evidence'
    );
  }

  const fallback = fuse(
    fixture({
      mentorReport: {
        verified: false,
        fallbackUsed: true,
        outputVerified: true
      }
    })
  );

  assert.equal(
    fallback.mentorAlignment.status,
    'aligned'
  );
});

/*
 * TEST 11 — Invalid numbers, intervals and candidate identities.
 */

test('11 invalid probabilities, interval and model identity never become evidence', () => {
  const invalid = fuse({
    mentorReport: {
      verified: true
    },

    calibrationReport: {
      shadowCandidate: 'C2',
      c0ExpectedScore: -0.1,
      shadowExpectedScore: '0.5'
    }
  });

  assert.equal(
    invalid.calibrationSummary.c0ExpectedScore,
    null
  );

  assert.equal(
    invalid.calibrationSummary.shadowExpectedScore,
    null
  );

  assert.equal(
    invalid.mentorAlignment.status,
    'insufficient-evidence'
  );

  const interval = fuse(
    fixture({
      calibrationReport: {
        shadowCandidate: 'C1',
        c0ExpectedScore: 0.5,

        C1: {
          expectedScore: 0.51,
          uncertaintyLow: 0.9,
          uncertaintyHigh: 0.1
        }
      }
    })
  );

  assert.equal(
    interval.calibrationSummary.uncertaintySpread,
    null
  );

  const wrongModel = fuse(
    fixture({
      calibrationReport: {
        shadowCandidate: 'C1',
        c0ExpectedScore: 0.5,

        shadow: {
          modelId: 'C2',
          expectedScore: 0.6
        }
      }
    })
  );

  assert.equal(
    wrongModel.calibrationSummary.shadowExpectedScore,
    null
  );

  const ambiguous = fuse({
    calibrationReport: {
      C0: 0.5,
      C1: 0.51,
      C2: 0.49
    },

    mentorReport: {
      verified: true
    }
  });

  assert.equal(
    ambiguous.calibrationSummary.shadowCandidate,
    null
  );
});

/*
 * TEST 12 — Position provenance and WDL regime semantics.
 */

test('12 same-position guard and draw probability not inferred from expected score', () => {
  const stale = fuse(
    fixture({
      calibrationReport: {
        rawCpPreserved: 74,
        shadowCandidate: 'C1',
        c0ExpectedScore: 0.5,
        shadowExpectedScore: 0.6
      }
    })
  );

  assert.equal(
    stale.calibrationSummary.shadowExpectedScore,
    null
  );

  assert.equal(
    stale.mentorAlignment.status,
    'insufficient-evidence'
  );

  const input = {
    mentorReport: {
      verified: true
    },

    calibrationReport: {
      C0: 0.5,
      C1: 0.5
    }
  };

  assert.equal(
    fuse(input).calibrationSummary.regime,
    'unknown'
  );

  assert.equal(
    fuse({
      ...input,

      position: {
        wdl: {
          win: 0.1,
          draw: 0.8,
          loss: 0.1
        }
      }
    }).calibrationSummary.regime,
    'draw-heavy'
  );

  assert.equal(
    fuse({
      ...input,

      arbitrationSummary: {
        positionClass: 'settled'
      }
    }).calibrationSummary.regime,
    'quiet'
  );
});

/*
 * TEST 13 — Batch reproducibility and zero mutation.
 */

test('13 batch deterministic counts, frozen inputs and no aliasing', () => {
  const items = [
    fixture(),

    fixture({
      arbitrationSummary: {
        disagreementA3vsA0: true
      }
    }),

    {
      position: {
        tbOutcome: 0
      }
    },

    {}
  ];

  const input = freeze({
    items,
    lang: 'sl'
  });

  const before = JSON.stringify(input);

  const a = fuseBatch(input);
  const b = fuseBatch(input);

  assert.deepEqual(a, b);

  assert.deepEqual(
    JSON.parse(JSON.stringify(a)),
    a
  );

  assertPolicy(a);

  assert.equal(
    a.totalCount,
    4
  );

  assert.equal(
    a.alignedCount,
    1
  );

  assert.equal(
    a.divergenceCount,
    1
  );

  assert.equal(
    a.exactProtectedCount,
    1
  );

  assert.ok(
    a.results.every(r => r.lang === 'sl')
  );

  assert.notStrictEqual(
    a.results[0].shadowPolicy,
    a.results[1].shadowPolicy
  );

  // Changing a derived output must never change any source object.

  a.results[0].calibrationSummary.c0ExpectedScore = 0;

  assert.equal(
    items[0].calibrationReport.C0.expectedScore,
    0.65
  );

  assert.equal(
    JSON.stringify(input),
    before
  );

  assert.equal(
    fuseBatch(null).totalCount,
    0
  );
});

/*
 * TEST 14 — Markdown and injection resistance.
 */

test('14 Markdown deterministic, shadow-labelled and injection-resistant', () => {
  const result = fuse(
    fixture({
      lang: 'sl'
    })
  );

  const md = formatFusionMarkdown(result);

  assert.equal(
    md,
    formatFusionMarkdown(result)
  );

  assert.match(
    md,
    /^## \[SHADOW \/ C0 ACTIVE\]/
  );

  assert.match(
    md,
    /STOP_SHADOW_ONLY/
  );

  assert.match(
    md,
    /Pričakovani izid C0: 0\.650/
  );

  const hostile = {
    ...result,

    narrativeText:
      '<script>alert(1)</script>',

    mentorAlignment: {
      status: 'aligned',
      headline: '<img src=x>',
      bullets: [
        '[x](javascript:bad)'
      ]
    },

    calibrationSummary: {
      ...result.calibrationSummary,
      shadowCandidate: '<iframe>'
    }
  };

  const safe = formatFusionMarkdown(hostile);

  assert.doesNotMatch(
    safe,
    /<|javascript:|alert\(/i
  );

  assert.match(
    safe,
    /STOP_SHADOW_ONLY/
  );

  assert.match(
    formatFusionMarkdown(null),
    /SHADOW \/ C0 ACTIVE/
  );
});

/*
 * TEST 15 — Browser UMD and safe optional dependencies.
 *
 * Uses only Node's built-in VM.
 * No jsdom, fake-indexeddb or external dependencies.
 */

test('15 browser UMD, absent optional modules and primitive-only C0 adapter', () => {
  const code = readFileSync(
    require.resolve(path),
    'utf8'
  );

  const empty = {};

  runInNewContext(code, empty);

  assert.equal(
    empty.ChessMentorCalibrationFusion.VERSION,
    VERSION
  );

  const input = freeze({
    position: {
      rawCp: 20
    },

    mentorReport: {
      verified: true
    },

    calibrationReport: {
      modelId: 'C2',
      expectedScore: 0.55,
      rawCpPreserved: 20
    }
  });

  assert.equal(
    empty.ChessMentorCalibrationFusion
      .fuseMentorWithCalibration(input)
      .calibrationSummary.c0ExpectedScore,
    null
  );

  let calls = 0;

  const denied = () => {
    throw new Error(
      'must not call upstream mutation APIs'
    );
  };

  const globals = {
    ChessCdbWdlCalibration: {
      baselineExpectedScore(cp) {
        calls++;

        assert.equal(cp, 20);

        return 0.54;
      },

      calibrateScore: denied
    },

    ChessEvidenceMentor: {
      buildEvidenceLedger: denied
    },

    ChessArbitration: {
      arbitrate: denied
    },

    ChessMentorArbitrationBridge: {
      renderVerifiedArbitrationBrief: denied
    }
  };

  runInNewContext(code, globals);

  const result =
    globals.ChessMentorCalibrationFusion
      .fuseMentorWithCalibration(input);

  assert.equal(
    result.calibrationSummary.c0ExpectedScore,
    0.54
  );

  assert.equal(
    result.mentorAlignment.status,
    'aligned'
  );

  assert.equal(calls, 1);

  // Direct evidence takes precedence over optional module calls.

  globals.ChessMentorCalibrationFusion
    .fuseMentorWithCalibration(fixture());

  assert.equal(calls, 1);

  // Optional module failure must degrade to unavailable evidence.

  globals.ChessCdbWdlCalibration
    .baselineExpectedScore = denied;

  assert.equal(
    globals.ChessMentorCalibrationFusion
      .fuseMentorWithCalibration(input)
      .calibrationSummary.c0ExpectedScore,
    null
  );
});

/*
 * TEST 16 — No accessor invocation or untrusted narrative.
 */

test('16 getters and untrusted narrative never read or rendered', () => {
  let reads = 0;

  const position = {
    rawCp: 75
  };

  Object.defineProperty(
    position,
    'dccSensors',
    {
      get() {
        reads++;

        throw new Error('read');
      }
    }
  );

  const mentorReport = {
    verified: true,
    text: '<img src=x>',
    safeText: 'e2e4'
  };

  Object.defineProperty(
    mentorReport,
    'expectedScore',
    {
      get() {
        reads++;

        return 0.9;
      }
    }
  );

  const result = fuse(
    fixture({
      position,
      mentorReport
    })
  );

  assert.equal(
    reads,
    0
  );

  assert.equal(
    result.mentorAlignment.status,
    'aligned'
  );

  assert.doesNotMatch(
    result.narrativeText,
    /<img|e2e4/
  );

  assert.equal(
    result.shadowPolicy.productionGoPassed,
    false
  );
});