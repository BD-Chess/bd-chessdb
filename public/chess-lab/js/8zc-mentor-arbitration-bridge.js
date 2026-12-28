/* public/chess-lab/js/8zc-mentor-arbitration-bridge.js
 *
 * ChessDCC / BD × AI Lab / MDL×DCC
 * R6 — Krog 3 — Evidence Mentor × P2 Arbitration Bridge
 *
 * VERSION: 1.0.0-bridge-r6
 *
 * HARD BOARD-TRUTH CONTRACT
 *
 * - Root legality is established by the trusted board controller.
 * - Engine candidates never expand the legal-move whitelist.
 * - Evidence IDs alone do not prove the meaning of a statement.
 * - Every accepted LLM statement must match a canonical evidence
 *   statement, including its value and evidence ID.
 * - Arbitrary strategic prose is deliberately rejected.
 * - Rejected model output is never incorporated into the brief.
 * - Assistance lock overrides every rendering path.
 * - A0/A3 comparisons are retrospective shadow observations.
 * - No engine execution, network access, persistence or UI mutation.
 *
 * INTEGRATION NOTES
 *
 * GitHub main inspection revealed two compatibility differences:
 *
 * 1. Evidence Mentor currently resides at:
 *    public/chess/js/8zc-evidence-mentor.js
 *
 *    Both the requested chess-lab location and the existing
 *    chess location are supported by the CommonJS resolver.
 *
 *    Existing Mentor API:
 *      buildEvidenceLedger(snapshot)
 *      verifyMentorResponse(text, ledger, snapshot)
 *
 *    The bridge supplies both flattened and nested input fields.
 *
 * 2. Existing ChessArbitration consumes primary/secondary.
 *    Both those fields and primaryCandidates/secondaryCandidates
 *    are supplied.
 *
 * The existing Mentor gate checks legality and evidence references,
 * but explicitly does not prove arbitrary numerical/strategic prose.
 * This module therefore adds exact statement-to-evidence binding.
 *
 * Frozen100 uses distinct, deterministic chess-board fixtures with
 * synthetic engine evaluations and elementary exact K-vs-K draws.
 * It is a mechanism benchmark, not an engine-strength benchmark
 * or a substitute for an externally frozen production dataset.
 *
 * The referenced Drive R4 document returned unrelated content.
 * Acceptance thresholds are taken from BD's explicit specification.
 *
 * Verification status: implementation supplied for local Node CI.
 * The final two-file package has not been executed in this session.
 */

(function (root, factory) {
  'use strict';

  if (
    typeof module === 'object' &&
    module &&
    module.exports
  ) {
    module.exports = factory(
      root,
      function (name) {
        if (name === 'mentor') {
          try {
            return require('./8zc-evidence-mentor.js');
          } catch (error) {
            if (
              error.code !== 'MODULE_NOT_FOUND' ||
              !String(error.message).includes(
                './8zc-evidence-mentor.js'
              )
            ) {
              throw error;
            }

            return require(
              '../../chess/js/8zc-evidence-mentor.js'
            );
          }
        }

        if (name === 'arbitration') {
          return require(
            './8zc-adaptive-arbitration.js'
          );
        }

        if (name === 'shadow') {
          return require(
            './8zc-shadow-arbitration.js'
          );
        }

        throw new Error('Unknown dependency');
      }
    );
  } else {
    root.ChessMentorArbitrationBridge =
      factory(root, null);
  }

}(
  typeof globalThis !== 'undefined'
    ? globalThis
    : this,

  function (root, loadDependency) {
    'use strict';

    const VERSION = '1.0.0-bridge-r6';

    const DEFAULT_BUDGET_MS = 1000;
    const MAX_RESPONSE_CHARS = 32768;
    const MAX_RESPONSE_LINES = 512;

    const VALID_UCI =
      /^[a-h][1-8][a-h][1-8][qrbn]?$/;

    const VALID_SAN =
      /^(?:O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][1-8](?:=[QRBN])?)[+#]?$/;

    const VALID_BASE_ID = /^E[1-9][0-9]*$/;

    const VALID_ARB_ID =
      /^E_ARB_[1-9][0-9]*$/;

    const GLOBAL_NAMES = Object.freeze({
      mentor: 'ChessEvidenceMentor',
      arbitration: 'ChessArbitration',
      shadow: 'ChessShadowArbitration'
    });

    const REQUIRED_METHODS = Object.freeze({
      mentor: [
        'buildEvidenceLedger',
        'verifyMentorResponse',
        'formatLedgerContext',
        'buildDeterministicBrief'
      ],

      arbitration: [
        'arbitrate',
        'classifyPosition'
      ],

      shadow: [
        'normalizeDccSensors'
      ]
    });

    const POSITION_CLASSES = Object.freeze([
      'forced',
      'settled',
      'contested',
      'tactical_tunnel',
      'endgame_tb',
      'terminal',
      'unavailable'
    ]);

    const SOURCE_NAMES = Object.freeze([
      'LEGAL',
      'SF',
      '8ZC',
      'CDB',
      'DCC',
      'LC0',
      'BER',
      'RLE',
      'ANALYSIS'
    ]);

    const REASON_TEXT = Object.freeze({
      primary_retained:
        'Primary candidate retained',

      primary_only:
        'No secondary candidate participated',

      engine_agreement:
        'Both participating engines selected the same move',

      guard_band:
        'Primary candidate retained by the guard band',

      arbitration_switch:
        'Calibrated arbitration selected an alternative',

      mate_tb_protection:
        'Arbitration applied its mate or tablebase protection',

      terminal:
        'No legal root move exists',

      no_primary:
        'No valid primary candidate is available',

      unavailable:
        'Arbitration result is unavailable',

      conflicting_hard_evidence:
        'Conflicting hard engine evidence prevented arbitration'
    });

    const LOCKED_TEXT =
      'Assistance is disabled for this game.';

    const UNAVAILABLE_TEXT =
      'Verified ChessDCC evidence is unavailable.';

    const SHADOW_TEXT =
      'Budgets are hypothetical shadow allocations; no engine was started.';

    const own = (object, key) =>
      Object.prototype.hasOwnProperty.call(
        object,
        key
      );

    const finite = value =>
      typeof value === 'number' &&
      Number.isFinite(value);

    const lexical = (a, b) =>
      a < b ? -1 : a > b ? 1 : 0;

    function requireObject(value, label) {
      if (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value)
      ) {
        throw new TypeError(
          label + ' must be an object'
        );
      }

      return value;
    }

    function integer(value, label, min, max) {
      if (
        !Number.isSafeInteger(value) ||
        value < min ||
        value > max
      ) {
        throw new RangeError(
          label + ' out of range'
        );
      }

      return value;
    }

    function cloneData(value) {
      if (value === undefined) {
        return undefined;
      }

      return JSON.parse(
        JSON.stringify(value)
      );
    }

    function deepFreeze(value) {
      if (
        value &&
        typeof value === 'object' &&
        !Object.isFrozen(value)
      ) {
        for (const key of Object.keys(value)) {
          deepFreeze(value[key]);
        }

        Object.freeze(value);
      }

      return value;
    }

    function isApi(name, api) {
      return Boolean(
        api &&
        REQUIRED_METHODS[name].every(
          method =>
            typeof api[method] === 'function'
        )
      );
    }

    function resolveDependency(name, explicit) {
      if (explicit !== undefined) {
        if (!isApi(name, explicit)) {
          throw new TypeError(
            'Invalid injected dependency: ' + name
          );
        }

        return explicit;
      }

      if (
        root &&
        isApi(name, root[GLOBAL_NAMES[name]])
      ) {
        return root[GLOBAL_NAMES[name]];
      }

      if (typeof loadDependency === 'function') {
        const api = loadDependency(name);

        if (isApi(name, api)) {
          return api;
        }
      }

      throw new Error(
        'ChessDCC dependency unavailable: ' +
        name
      );
    }

    function normalizeUci(value) {
      if (typeof value !== 'string') {
        return null;
      }

      const result =
        value.trim().toLowerCase();

      return VALID_UCI.test(result)
        ? result
        : null;
    }

    function normalizeSan(value) {
      if (typeof value !== 'string') {
        return null;
      }

      const result = value
        .trim()
        .replace(/0-0-0/g, 'O-O-O')
        .replace(/0-0/g, 'O-O')
        .replace(/[!?]+$/, '')
        .replace(/\+\+$/, '+');

      return VALID_SAN.test(result)
        ? result
        : null;
    }

    function validateFen(fen) {
      if (typeof fen !== 'string') {
        throw new TypeError('FEN required');
      }

      const fields = fen.trim().split(/\s+/);

      if (
        fields.length !== 6 ||
        !['w', 'b'].includes(fields[1]) ||
        !/^(?:-|K?Q?k?q?)$/.test(fields[2]) ||
        !/^(?:-|[a-h][36])$/.test(fields[3]) ||
        !/^[0-9]+$/.test(fields[4]) ||
        !/^[1-9][0-9]*$/.test(fields[5])
      ) {
        throw new Error('Invalid FEN fields');
      }

      const ranks = fields[0].split('/');

      if (ranks.length !== 8) {
        throw new Error('Invalid FEN ranks');
      }

      let whiteKings = 0;
      let blackKings = 0;

      for (const rank of ranks) {
        let width = 0;

        for (const token of rank) {
          if (/^[1-8]$/.test(token)) {
            width += Number(token);
          } else if (
            /^[prnbqkPRNBQK]$/.test(token)
          ) {
            width++;

            if (token === 'K') {
              whiteKings++;
            }

            if (token === 'k') {
              blackKings++;
            }
          } else {
            throw new Error(
              'Invalid FEN piece'
            );
          }
        }

        if (width !== 8) {
          throw new Error(
            'Invalid FEN rank width'
          );
        }
      }

      if (
        whiteKings !== 1 ||
        blackKings !== 1
      ) {
        throw new Error(
          'FEN must contain both kings'
        );
      }

      /*
       * Structural validation only.
       * Full production legality belongs to the board controller.
       */

      return {
        fen: fields.join(' '),
        sideToMove: fields[1]
      };
    }

    function buildLegalRecords(
      legalMoves,
      snapshotMoves
    ) {
      if (!Array.isArray(legalMoves)) {
        throw new TypeError(
          'Trusted legalMoves array required'
        );
      }

      const canonicalByUci = new Map();

      if (Array.isArray(snapshotMoves)) {
        for (const raw of snapshotMoves) {
          if (
            raw &&
            typeof raw === 'object'
          ) {
            const uci = normalizeUci(
              raw.uci || raw.move
            );

            const san = normalizeSan(
              raw.san
            );

            if (uci && san) {
              canonicalByUci.set(uci, san);
            }
          }
        }
      }

      const records = new Map();

      for (const raw of legalMoves) {
        let uci;
        let san;

        if (typeof raw === 'string') {
          uci = normalizeUci(raw);

          san = uci
            ? canonicalByUci.get(uci)
            : null;
        } else if (
          raw &&
          typeof raw === 'object'
        ) {
          uci = normalizeUci(
            raw.uci || raw.move
          );

          san = normalizeSan(raw.san);
        }

        /*
         * Never synthesize SAN from a coordinate string.
         * Castling, promotion, check and ambiguity need
         * the trusted board controller.
         */

        if (!uci || !san) {
          throw new Error(
            'Canonical SAN/UCI legal record required'
          );
        }

        if (
          canonicalByUci.has(uci) &&
          canonicalByUci.get(uci) !== san
        ) {
          throw new Error(
            'Conflicting canonical SAN'
          );
        }

        if (
          records.has(uci) &&
          records.get(uci).san !== san
        ) {
          throw new Error(
            'Conflicting legal move record'
          );
        }

        records.set(uci, { uci, san });
      }

      return Array.from(
        records.values()
      ).sort(
        (a, b) => lexical(a.uci, b.uci)
      );
    }

    function sameLegalRecords(a, b) {
      return (
        a.length === b.length &&
        a.every(
          (move, index) =>
            move.uci === b[index].uci &&
            move.san === b[index].san
        )
      );
    }

    function normalizeWdl(value) {
      const values = Array.isArray(value)
        ? value.slice()
        : value && typeof value === 'object'
          ? [
              value.win,
              value.draw,
              value.loss
            ]
          : null;

      if (
        !values ||
        values.length !== 3 ||
        !values.every(
          x => finite(x) && x >= 0
        ) ||
        !values.some(x => x > 0)
      ) {
        return null;
      }

      return values;
    }

    function prepareCandidates(
      rawCandidates,
      legalByUci
    ) {
      if (rawCandidates === undefined) {
        rawCandidates = [];
      }

      if (!Array.isArray(rawCandidates)) {
        throw new TypeError(
          'Candidate array required'
        );
      }

      const candidates = [];
      const seen = new Map();

      let rejectedCount = 0;
      let conflict = false;

      for (const raw of rawCandidates) {
        if (
          !raw ||
          typeof raw !== 'object'
        ) {
          rejectedCount++;
          continue;
        }

        const move = normalizeUci(
          raw.move || raw.uci
        );

        if (
          !move ||
          !legalByUci.has(move)
        ) {
          rejectedCount++;
          continue;
        }

        const candidate = { move };

        if (raw.cp !== undefined) {
          if (!finite(raw.cp)) {
            rejectedCount++;
            continue;
          }

          candidate.cp = raw.cp;
        }

        if (raw.tbOutcome !== undefined) {
          if (
            ![-1, 0, 1].includes(
              raw.tbOutcome
            )
          ) {
            rejectedCount++;
            continue;
          }

          /*
           * Existing P2 contract:
           * tbOutcome must originate from a verified TB.
           * The caller remains responsible for provenance.
           */

          candidate.tbOutcome =
            raw.tbOutcome;
        }

        if (raw.wdl !== undefined) {
          const wdl = normalizeWdl(
            raw.wdl
          );

          if (!wdl) {
            rejectedCount++;
            continue;
          }

          candidate.wdl = wdl;
        }

        if (
          finite(raw.stability) &&
          raw.stability >= 0 &&
          raw.stability <= 1
        ) {
          candidate.stability =
            raw.stability;
        }

        if (
          candidate.cp === undefined &&
          candidate.tbOutcome === undefined &&
          candidate.wdl === undefined
        ) {
          rejectedCount++;
          continue;
        }

        if (seen.has(move)) {
          if (
            JSON.stringify(
              seen.get(move)
            ) !==
            JSON.stringify(candidate)
          ) {
            conflict = true;
          }

          rejectedCount++;
          continue;
        }

        seen.set(move, candidate);
        candidates.push(candidate);
      }

      return {
        candidates,
        rejectedCount,
        conflict
      };
    }

    function hardOutcome(candidate) {
      if (!candidate) {
        return null;
      }

      if (candidate.tbOutcome !== undefined) {
        return {
          kind: 'tb',
          value: candidate.tbOutcome
        };
      }

      if (
        finite(candidate.cp) &&
        Math.abs(candidate.cp) >= 10000
      ) {
        return {
          kind: 'mate',
          value: Math.sign(candidate.cp)
        };
      }

      return null;
    }

    function hasHardConflict(
      primary,
      secondary
    ) {
      const secondaryByMove = new Map(
        secondary.map(
          candidate => [
            candidate.move,
            candidate
          ]
        )
      );

      for (const p of primary) {
        const s =
          secondaryByMove.get(p.move);

        const ph = hardOutcome(p);
        const sh = hardOutcome(s);

        if (
          ph &&
          sh &&
          ph.value !== sh.value
        ) {
          return true;
        }
      }

      return false;
    }

    function computeSfGapCp(primary) {
      const scores = primary
        .filter(
          candidate =>
            finite(candidate.cp) &&
            Math.abs(candidate.cp) < 10000 &&
            candidate.tbOutcome === undefined
        )
        .map(candidate => candidate.cp)
        .sort((a, b) => b - a);

      if (scores.length < 2) {
        return null;
      }

      return scores[0] - scores[1];
    }

    function computeDisagreementCp(
      primary,
      secondary
    ) {
      const map = new Map(
        secondary
          .filter(
            candidate =>
              finite(candidate.cp) &&
              Math.abs(candidate.cp) < 10000 &&
              candidate.tbOutcome === undefined
          )
          .map(
            candidate => [
              candidate.move,
              candidate.cp
            ]
          )
      );

      let maximum = null;

      for (const candidate of primary) {
        if (
          !finite(candidate.cp) ||
          Math.abs(candidate.cp) >= 10000 ||
          candidate.tbOutcome !== undefined ||
          !map.has(candidate.move)
        ) {
          continue;
        }

        const difference = Math.abs(
          candidate.cp -
          map.get(candidate.move)
        );

        maximum = maximum === null
          ? difference
          : Math.max(
              maximum,
              difference
            );
      }

      return maximum;
    }

    function preparePosition(
      fen,
      snapshot,
      legalRecords,
      primary,
      secondary
    ) {
      const supplied =
        snapshot.position &&
        typeof snapshot.position === 'object'
          ? snapshot.position
          : {};

      const position = {
        fen,

        legalMoveCount:
          legalRecords.length,

        sfGapCp:
          computeSfGapCp(primary),

        engineDisagreementCp:
          computeDisagreementCp(
            primary,
            secondary
          ),

        tablebase:
          supplied.tablebase === true ||
          snapshot.tablebase === true ||
          primary.some(
            candidate =>
              candidate.tbOutcome !==
              undefined
          )
      };

      if (
        ['opening', 'middlegame', 'endgame']
          .includes(supplied.phase)
      ) {
        position.phase =
          supplied.phase;
      }

      return position;
    }

    function validateArbitrationResult(
      result,
      policy,
      totalBudgetMs,
      legalSet,
      primarySet,
      secondaryByMove
    ) {
      if (
        !result ||
        result.policy !== policy ||
        typeof result.selectedMove !==
          'string' ||
        !legalSet.has(
          result.selectedMove
        ) ||
        !own(
          REASON_TEXT,
          result.reason
        )
      ) {
        return false;
      }

      if (
        !primarySet.has(
          result.selectedMove
        )
      ) {
        const secondary =
          secondaryByMove.get(
            result.selectedMove
          );

        if (
          policy !== 'A3' ||
          !secondary ||
          secondary.tbOutcome === undefined
        ) {
          return false;
        }
      }

      const budget =
        result.budgetAllocation;

      if (
        !budget ||
        ![
          budget.primaryMs,
          budget.secondaryMs,
          budget.overheadMs
        ].every(
          value =>
            Number.isSafeInteger(value) &&
            value >= 0 &&
            value <= totalBudgetMs
        )
      ) {
        return false;
      }

      if (
        budget.primaryMs +
        budget.secondaryMs +
        budget.overheadMs !==
          totalBudgetMs ||
        budget.totalBudgetMs !==
          totalBudgetMs
      ) {
        return false;
      }

      if (
        policy === 'A0' &&
        budget.secondaryMs !== 0
      ) {
        return false;
      }

      if (
        budget.secondaryMs === 0 &&
        result.agreement !== null
      ) {
        return false;
      }

      return (
        result.agreement === null ||
        typeof result.agreement === 'boolean'
      );
    }

    function callArbitration(
      arbitration,
      policy,
      position,
      sensors,
      primary,
      secondary,
      legalUci,
      totalBudgetMs
    ) {
      const p = cloneData(primary);
      const s = cloneData(secondary);

      return arbitration.arbitrate({
        policy,

        position:
          cloneData(position),

        dccSensors:
          cloneData(sensors),

        primary: p,
        secondary: s,

        primaryCandidates: p,
        secondaryCandidates: s,

        legalMoves:
          legalUci.slice(),

        totalBudgetMs
      });
    }

    function emptySummary(
      positionClass,
      reason,
      legalMoveCount,
      totalBudgetMs
    ) {
      return {
        status:
          positionClass === 'terminal'
            ? 'terminal'
            : 'unavailable',

        positionClass,

        A0_move: null,
        A3_move: null,

        disagreementA3vsA0: null,

        secondaryBudgetMs:
          positionClass === 'terminal'
            ? 0
            : null,

        secondaryTriggeredA3:
          positionClass === 'terminal'
            ? false
            : null,

        agreement: null,

        reasonA3: reason,

        legalMoveCount,
        totalBudgetMs,

        hypothetical: true,

        mateTbProtected: null
      };
    }

    function buildArbitrationSummary(
      arbitration,
      position,
      sensors,
      primaryData,
      secondaryData,
      legalRecords,
      totalBudgetMs
    ) {
      const primary =
        primaryData.candidates;

      const secondary =
        secondaryData.candidates;

      if (!legalRecords.length) {
        return emptySummary(
          'terminal',
          'terminal',
          0,
          totalBudgetMs
        );
      }

      if (
        primaryData.conflict ||
        secondaryData.conflict ||
        hasHardConflict(
          primary,
          secondary
        )
      ) {
        return emptySummary(
          'unavailable',
          'conflicting_hard_evidence',
          legalRecords.length,
          totalBudgetMs
        );
      }

      if (!primary.length) {
        return emptySummary(
          'unavailable',
          'no_primary',
          legalRecords.length,
          totalBudgetMs
        );
      }

      const legalUci =
        legalRecords.map(
          move => move.uci
        );

      const legalSet =
        new Set(legalUci);

      const primarySet =
        new Set(
          primary.map(
            candidate => candidate.move
          )
        );

      const secondaryByMove =
        new Map(
          secondary.map(
            candidate => [
              candidate.move,
              candidate
            ]
          )
        );

      try {
        const classification =
          arbitration.classifyPosition(
            cloneData(position),
            cloneData(sensors)
          );

        if (
          !classification ||
          !POSITION_CLASSES.includes(
            classification.type
          ) ||
          classification.type ===
            'unavailable' ||
          classification.type ===
            'terminal'
        ) {
          throw new Error(
            'Invalid position classification'
          );
        }

        const a0 = callArbitration(
          arbitration,
          'A0',
          position,
          sensors,
          primary,
          secondary,
          legalUci,
          totalBudgetMs
        );

        const a3 = callArbitration(
          arbitration,
          'A3',
          position,
          sensors,
          primary,
          secondary,
          legalUci,
          totalBudgetMs
        );

        if (
          !validateArbitrationResult(
            a0,
            'A0',
            totalBudgetMs,
            legalSet,
            primarySet,
            secondaryByMove
          ) ||
          !validateArbitrationResult(
            a3,
            'A3',
            totalBudgetMs,
            legalSet,
            primarySet,
            secondaryByMove
          )
        ) {
          throw new Error(
            'Invalid arbitration result'
          );
        }

        /*
         * Additional hard guard:
         * Never replace a known primary winning
         * mate/TB outcome with a softer or losing
         * outcome.
         */

        const a0Primary =
          primary.find(
            candidate =>
              candidate.move ===
              a0.selectedMove
          );

        const a3Primary =
          primary.find(
            candidate =>
              candidate.move ===
              a3.selectedMove
          );

        const secondaryParticipated =
          a3.budgetAllocation.secondaryMs >
          0;

        const a3Secondary =
          secondaryParticipated
            ? secondaryByMove.get(
                a3.selectedMove
              )
            : null;

        const a0Hard =
          hardOutcome(a0Primary);

        const a3Hard =
          hardOutcome(a3Primary) ||
          hardOutcome(a3Secondary);

        if (
          a0Hard &&
          a0Hard.value === 1 &&
          (
            !a3Hard ||
            a3Hard.value !== 1
          )
        ) {
          throw new Error(
            'Hard winning outcome degraded'
          );
        }

        return {
          status: 'ok',

          positionClass:
            classification.type,

          A0_move:
            a0.selectedMove,

          A3_move:
            a3.selectedMove,

          disagreementA3vsA0:
            a3.selectedMove !==
            a0.selectedMove,

          secondaryBudgetMs:
            a3.budgetAllocation.secondaryMs,

          secondaryTriggeredA3:
            a3.budgetAllocation.secondaryMs >
            0,

          agreement:
            a3.agreement,

          reasonA3:
            a3.reason,

          legalMoveCount:
            legalRecords.length,

          totalBudgetMs,

          hypothetical: true,

          mateTbProtected:
            a3.reason ===
            'mate_tb_protection'
        };

      } catch (_) {
        /*
         * Do not expose engine exception strings.
         * They may contain unchecked move notation
         * or other untrusted text.
         */

        return emptySummary(
          'unavailable',
          'unavailable',
          legalRecords.length,
          totalBudgetMs
        );
      }
    }

    function printableValue(value) {
      if (value === null) {
        return 'unavailable';
      }

      if (value === true) {
        return 'yes';
      }

      if (value === false) {
        return 'no';
      }

      return String(value);
    }

    function agreementText(value) {
      if (value === null) {
        return 'not established';
      }

      return value
        ? 'yes'
        : 'no';
    }

    function disagreementText(value) {
      if (value === null) {
        return 'not established';
      }

      return value
        ? 'yes'
        : 'no';
    }

    function buildArbitrationClaims(
      summary,
      sideToMove
    ) {
      const claims = [];

      function add(
        key,
        value,
        statement
      ) {
        const evidenceId =
          'E_ARB_' +
          String(claims.length + 1);

        const claim = {
          evidence_id: evidenceId,

          source: 'ARBITRATION',

          scope:
            'current-position',

          key,
          value,

          hypothetical: true,

          statement:
            '[' + evidenceId + '] ' +
            statement
        };

        claims.push(claim);
      }

      add(
        'positionClass',
        summary.positionClass,
        'Position class: ' +
        summary.positionClass +
        '.'
      );

      add(
        'A0_move',
        summary.A0_move,
        'A0 move: ' +
        printableValue(
          summary.A0_move
        ) +
        '.'
      );

      add(
        'A3_move',
        summary.A3_move,
        'A3 move: ' +
        printableValue(
          summary.A3_move
        ) +
        '.'
      );

      add(
        'disagreementA3vsA0',
        summary.disagreementA3vsA0,
        'A3 differs from A0: ' +
        disagreementText(
          summary.disagreementA3vsA0
        ) +
        '.'
      );

      add(
        'secondaryBudgetMs',
        summary.secondaryBudgetMs,
        'Hypothetical secondary budget: ' +
        (
          summary.secondaryBudgetMs === null
            ? 'unavailable'
            : summary.secondaryBudgetMs +
              ' ms'
        ) +
        '.'
      );

      let secondaryStatement;

      if (
        summary.secondaryTriggeredA3 ===
        null
      ) {
        secondaryStatement =
          'Secondary allocation is unavailable.';
      } else if (
        summary.secondaryTriggeredA3
      ) {
        secondaryStatement =
          'A3 allocated hypothetical time to the secondary engine.';
      } else {
        secondaryStatement =
          'A3 allocated no time to the secondary engine.';
      }

      add(
        'secondaryTriggeredA3',
        summary.secondaryTriggeredA3,
        secondaryStatement
      );

      add(
        'agreement',
        summary.agreement,
        'Participating engine agreement: ' +
        agreementText(
          summary.agreement
        ) +
        '.'
      );

      add(
        'reasonA3',
        summary.reasonA3,
        'A3 reason: ' +
        REASON_TEXT[
          summary.reasonA3
        ] +
        '.'
      );

      add(
        'legalMoveCount',
        summary.legalMoveCount,
        'Legal root moves: ' +
        summary.legalMoveCount +
        '.'
      );

      add(
        'sideToMove',
        sideToMove,
        'Side to move: ' +
        (
          sideToMove === 'w'
            ? 'White'
            : 'Black'
        ) +
        '.'
      );

      add(
        'mateTbProtected',
        summary.mateTbProtected,
        'A3 reported mate or tablebase protection: ' +
        printableValue(
          summary.mateTbProtected
        ) +
        '.'
      );

      return claims;
    }

    function buildBaseClaims(
      baseLedger,
      legalByUci
    ) {
      if (
        !baseLedger ||
        !Array.isArray(
          baseLedger.claims
        ) ||
        !baseLedger.claimsById
      ) {
        throw new Error(
          'Unsupported base ledger schema'
        );
      }

      const claims = [];
      const seenIds = new Set();

      for (const raw of baseLedger.claims) {
        if (
          !raw ||
          !VALID_BASE_ID.test(
            raw.evidence_id
          )
        ) {
          throw new Error(
            'Invalid base evidence ID'
          );
        }

        if (
          seenIds.has(raw.evidence_id)
        ) {
          throw new Error(
            'Duplicate base evidence ID'
          );
        }

        seenIds.add(
          raw.evidence_id
        );

        if (
          !own(
            baseLedger.claimsById,
            raw.evidence_id
          )
        ) {
          throw new Error(
            'Unindexed base evidence'
          );
        }

        if (
          raw.scope !==
            'current-position' ||
          !SOURCE_NAMES.includes(
            raw.source
          ) ||
          !legalByUci.has(raw.uci)
        ) {
          continue;
        }

        const indexed =
          baseLedger.claimsById[
            raw.evidence_id
          ];

        if (
          !indexed ||
          indexed.uci !== raw.uci ||
          indexed.source !== raw.source ||
          indexed.scope !== raw.scope ||
          JSON.stringify(indexed) !==
            JSON.stringify(raw)
        ) {
          throw new Error(
            'Inconsistent base evidence'
          );
        }

        const claim = {
          evidence_id:
            raw.evidence_id,

          source:
            raw.source,

          scope:
            'current-position',

          key:
            'baseMove',

          value:
            raw.uci,

          uci:
            raw.uci,

          san:
            legalByUci.get(raw.uci).san
        };

        let body;

        if (raw.source === 'LEGAL') {
          body =
            'Legal root move: ' +
            raw.uci +
            '.';

        } else if (
          raw.scoreType === 'cp' &&
          finite(raw.score)
        ) {
          claim.key =
            'reportedCp';

          claim.value =
            raw.score;

          body =
            raw.source +
            ' reports ' +
            raw.uci +
            ' at ' +
            raw.score +
            ' cp.';

        } else if (
          raw.scoreType === 'mate' &&
          finite(raw.mateIn)
        ) {
          claim.key =
            'reportedMate';

          claim.value =
            raw.mateIn;

          body =
            raw.source +
            ' reports mate score ' +
            raw.mateIn +
            ' for ' +
            raw.uci +
            '.';

        } else {
          /*
           * Native Q, WDL and DCC scores are not
           * silently converted to centipawns.
           */

          body =
            raw.source +
            ' lists root move ' +
            raw.uci +
            '.';
        }

        claim.statement =
          '[' +
          claim.evidence_id +
          '] ' +
          body;

        claims.push(claim);
      }

      return claims;
    }

    function chooseKeyClaims(
      baseClaims,
      arbitrationClaims,
      summary
    ) {
      const selected = new Map();

      function retain(claim) {
        if (claim) {
          selected.set(
            claim.evidence_id,
            claim
          );
        }
      }

      for (const move of [
        summary.A0_move,
        summary.A3_move
      ]) {
        if (move !== null) {
          retain(
            baseClaims.find(
              claim =>
                claim.source ===
                  'LEGAL' &&
                claim.uci === move
            )
          );
        }
      }

      /*
       * Preserve representative base evidence from
       * every available engine without merging
       * heterogeneous score types.
       */

      for (const source of SOURCE_NAMES) {
        if (source !== 'LEGAL') {
          retain(
            baseClaims.find(
              claim =>
                claim.source === source
            )
          );
        }
      }

      if (
        !selected.size &&
        baseClaims.length
      ) {
        retain(baseClaims[0]);
      }

      for (const claim of arbitrationClaims) {
        retain(claim);
      }

      return Array.from(
        selected.values()
      );
    }

    function invokeBaseVerifier(
      mentor,
      text,
      ledger
    ) {
      /*
       * Remove only arbitration citations.
       *
       * The original Mentor understands E<number>
       * citations. Arbitration citations are checked
       * independently by exact canonical matching.
       *
       * No move notation or model prose is removed.
       */

      const baseText = text.replace(
        /\[E_ARB_[1-9][0-9]*\]/g,
        ''
      );

      try {
        const gate =
          mentor.verifyMentorResponse(
            baseText,
            ledger.baseLedger,
            ledger.snapshot
          );

        return {
          passed:
            Boolean(
              gate &&
              (
                gate.passed === true ||
                (
                  gate.passed === undefined &&
                  gate.verified === true
                )
              ) &&
              (
                !Array.isArray(
                  gate.illegalMoves
                ) ||
                gate.illegalMoves.length === 0
              ) &&
              (
                !Array.isArray(
                  gate.unknownEvidenceIds
                ) ||
                gate.unknownEvidenceIds.length ===
                  0
              )
            ),

          illegalMoveCount:
            Array.isArray(
              gate && gate.illegalMoves
            )
              ? gate.illegalMoves.length
              : 0,

          unknownEvidenceCount:
            Array.isArray(
              gate && gate.unknownEvidenceIds
            )
              ? gate.unknownEvidenceIds.length
              : 0
        };

      } catch (_) {
        return {
          passed: false,
          illegalMoveCount: 0,
          unknownEvidenceCount: 0
        };
      }
    }

    function verifyCanonicalResponse(
      mentor,
      text,
      ledger
    ) {
      const reasons = [];

      if (
        typeof text !== 'string' ||
        !text.trim()
      ) {
        return {
          passed: false,

          blockedReasons: [
            'empty_response'
          ],

          ledgerIdsUsed: []
        };
      }

      if (
        text.length >
        MAX_RESPONSE_CHARS
      ) {
        return {
          passed: false,

          blockedReasons: [
            'response_too_large'
          ],

          ledgerIdsUsed: []
        };
      }

      const lines = text
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);

      if (
        lines.length >
        MAX_RESPONSE_LINES
      ) {
        return {
          passed: false,

          blockedReasons: [
            'too_many_statements'
          ],

          ledgerIdsUsed: []
        };
      }

      const baseGate =
        invokeBaseVerifier(
          mentor,
          text,
          ledger
        );

      if (!baseGate.passed) {
        reasons.push(
          'base_board_truth_gate_failed'
        );
      }

      if (
        baseGate.illegalMoveCount > 0
      ) {
        reasons.push(
          'illegal_move'
        );
      }

      if (
        baseGate.unknownEvidenceCount > 0
      ) {
        reasons.push(
          'unknown_base_evidence_id'
        );
      }

      const ids = new Set();

      for (const line of lines) {
        const match = line.match(
          /^\[(E[1-9][0-9]*|E_ARB_[1-9][0-9]*)\] (.+)$/
        );

        if (!match) {
          reasons.push(
            'unsupported_statement_format'
          );

          continue;
        }

        const evidenceId = match[1];

        if (
          !VALID_BASE_ID.test(
            evidenceId
          ) &&
          !VALID_ARB_ID.test(
            evidenceId
          )
        ) {
          reasons.push(
            'invalid_evidence_id'
          );

          continue;
        }

        if (
          !own(
            ledger.claimsById,
            evidenceId
          )
        ) {
          reasons.push(
            'unknown_evidence_id'
          );

          continue;
        }

        const claim =
          ledger.claimsById[
            evidenceId
          ];

        /*
         * This is the semantic gate.
         *
         * A correct citation attached to an incorrect
         * numerical value, different move or invented
         * strategic statement is still rejected.
         */

        if (
          line !==
          claim.statement
        ) {
          reasons.push(
            'evidence_statement_mismatch'
          );

          continue;
        }

        if (ids.has(evidenceId)) {
          reasons.push(
            'duplicate_evidence_statement'
          );

          continue;
        }

        ids.add(evidenceId);
      }

      if (!ids.size) {
        reasons.push(
          'no_verified_statements'
        );
      }

      return {
        passed:
          reasons.length === 0,

        blockedReasons:
          Array.from(
            new Set(reasons)
          ),

        ledgerIdsUsed:
          Array.from(ids)
      };
    }

    function makeLockedResult() {
      return {
        verified: false,

        outputVerified: true,

        fallbackUsed: true,

        blockedReasons: [
          'assistance_locked'
        ],

        text: LOCKED_TEXT,

        ledgerIdsUsed: [],

        arbitrationSummary: null
      };
    }

    function makeUnavailableResult(reason) {
      return {
        verified: false,

        outputVerified: false,

        fallbackUsed: true,

        blockedReasons: [reason],

        text: UNAVAILABLE_TEXT,

        ledgerIdsUsed: [],

        arbitrationSummary: null
      };
    }

    function createBridge(deps = {}) {
      requireObject(
        deps,
        'dependencies'
      );

      /*
       * Object identity authenticates locally created
       * ledgers and prevents forged/deserialized evidence
       * objects from entering the rendering gate.
       *
       * Rebuild a ledger after serialization or reload.
       */

      const authenticLedgers =
        new WeakSet();

      function buildArbitratedLedger(
        input
      ) {
        requireObject(
          input,
          'bridge input'
        );

        const mentor =
          resolveDependency(
            'mentor',
            deps.mentor
          );

        const sourceSnapshot =
          input.snapshot === undefined
            ? {}
            : requireObject(
                input.snapshot,
                'snapshot'
              );

        const parsedFen =
          validateFen(
            input.currentFen ||
            sourceSnapshot.fen ||
            sourceSnapshot.currentFen
          );

        if (
          sourceSnapshot.fen &&
          validateFen(
            sourceSnapshot.fen
          ).fen !== parsedFen.fen
        ) {
          throw new Error(
            'Snapshot belongs to another FEN'
          );
        }

        if (
          sourceSnapshot.currentFen &&
          validateFen(
            sourceSnapshot.currentFen
          ).fen !== parsedFen.fen
        ) {
          throw new Error(
            'Snapshot currentFen mismatch'
          );
        }

        if (
          sourceSnapshot.sideToMove &&
          sourceSnapshot.sideToMove !==
            parsedFen.sideToMove
        ) {
          throw new Error(
            'Snapshot side-to-move mismatch'
          );
        }

        const totalBudgetMs =
          input.totalBudgetMs === undefined
            ? DEFAULT_BUDGET_MS
            : integer(
                input.totalBudgetMs,
                'totalBudgetMs',
                0,
                1000000
              );

        const rawLegalMoves =
          input.legalMoves === undefined
            ? sourceSnapshot.legalMoves
            : input.legalMoves;

        const legalRecords =
          buildLegalRecords(
            rawLegalMoves,
            sourceSnapshot.legalMoves
          );

        if (
          input.legalMoves !== undefined &&
          Array.isArray(
            sourceSnapshot.legalMoves
          )
        ) {
          const originalLegalRecords =
            buildLegalRecords(
              sourceSnapshot.legalMoves,
              sourceSnapshot.legalMoves
            );

          if (
            !sameLegalRecords(
              legalRecords,
              originalLegalRecords
            )
          ) {
            throw new Error(
              'Snapshot legal moves differ'
            );
          }
        }

        const legalByUci =
          new Map(
            legalRecords.map(
              move => [
                move.uci,
                move
              ]
            )
          );

        const snapshot =
          Object.assign(
            {},
            cloneData(sourceSnapshot),
            {
              fen:
                parsedFen.fen,

              currentFen:
                parsedFen.fen,

              sideToMove:
                parsedFen.sideToMove,

              legalMoves:
                cloneData(
                  legalRecords
                ),

              assistanceLocked:
                Boolean(
                  sourceSnapshot.assistanceLocked
                ) ||
                sourceSnapshot.allowSuggestions ===
                  false
            }
          );

        /*
         * Compatibility:
         *
         * Existing Mentor expects a flattened snapshot.
         * A newer wrapper may expect currentFen/snapshot/
         * legalMoves. Both views are supplied.
         */

        const mentorInput =
          Object.assign(
            {},
            snapshot,
            {
              currentFen:
                parsedFen.fen,

              snapshot:
                cloneData(snapshot),

              legalMoves:
                cloneData(
                  legalRecords
                )
            }
          );

        const baseLedger =
          mentor.buildEvidenceLedger(
            mentorInput
          );

        if (
          !baseLedger ||
          baseLedger.fen !==
            parsedFen.fen ||
          baseLedger.legalMovesAvailable !==
            true ||
          !Array.isArray(
            baseLedger.legalMoves
          )
        ) {
          throw new Error(
            'Base ledger does not establish root legality'
          );
        }

        const baseLegalRecords =
          buildLegalRecords(
            baseLedger.legalMoves,
            legalRecords
          );

        if (
          !sameLegalRecords(
            legalRecords,
            baseLegalRecords
          )
        ) {
          throw new Error(
            'Base ledger legal-move mismatch'
          );
        }

        if (snapshot.assistanceLocked) {
          const lockedLedger =
            deepFreeze({
              version: VERSION,

              currentFen:
                parsedFen.fen,

              assistanceLocked: true,

              baseLedger: null,
              snapshot: null,

              legalMoves: [],
              claims: [],
              claimsById:
                Object.create(null),

              arbitrationEvidence: [],
              arbitrationSummary: null,

              keyEvidenceIds: []
            });

          authenticLedgers.add(
            lockedLedger
          );

          return lockedLedger;
        }

        const arbitration =
          resolveDependency(
            'arbitration',
            deps.arbitration
          );

        const shadow =
          resolveDependency(
            'shadow',
            deps.shadow
          );

        const primaryData =
          prepareCandidates(
            input.primaryCandidates,
            legalByUci
          );

        const secondaryData =
          prepareCandidates(
            input.secondaryCandidates,
            legalByUci
          );

        const normalizedSensors =
          shadow.normalizeDccSensors(
            cloneData(
              input.dccSensors ||
              sourceSnapshot.dccSensors ||
              {}
            )
          );

        const position =
          preparePosition(
            parsedFen.fen,
            snapshot,
            legalRecords,
            primaryData.candidates,
            secondaryData.candidates
          );

        const summary =
          buildArbitrationSummary(
            arbitration,
            position,
            normalizedSensors,
            primaryData,
            secondaryData,
            legalRecords,
            totalBudgetMs
          );

        const baseClaims =
          buildBaseClaims(
            baseLedger,
            legalByUci
          );

        const arbitrationEvidence =
          buildArbitrationClaims(
            summary,
            parsedFen.sideToMove
          );

        const claims =
          baseClaims.concat(
            arbitrationEvidence
          );

        const claimsById =
          Object.create(null);

        for (const claim of claims) {
          if (
            own(
              claimsById,
              claim.evidence_id
            )
          ) {
            throw new Error(
              'Evidence ID collision'
            );
          }

          claimsById[
            claim.evidence_id
          ] = claim;
        }

        const keyClaims =
          chooseKeyClaims(
            baseClaims,
            arbitrationEvidence,
            summary
          );

        const ledger =
          deepFreeze({
            version: VERSION,

            currentFen:
              parsedFen.fen,

            assistanceLocked: false,

            snapshot:
              cloneData(snapshot),

            baseLedger:
              cloneData(baseLedger),

            legalMoves:
              cloneData(
                legalRecords
              ),

            claims,
            claimsById,

            arbitrationEvidence,

            arbitrationSummary:
              summary,

            position:
              cloneData(position),

            normalizedDccSensors:
              cloneData(
                normalizedSensors
              ),

            rejectedCandidates: {
              primary:
                primaryData.rejectedCount,

              secondary:
                secondaryData.rejectedCount
            },

            keyEvidenceIds:
              keyClaims.map(
                claim =>
                  claim.evidence_id
              )
          });

        authenticLedgers.add(
          ledger
        );

        return ledger;
      }

      function formatArbitratedContext(
        ledger,
        maxChars = 16000
      ) {
        integer(
          maxChars,
          'maxChars',
          256,
          MAX_RESPONSE_CHARS
        );

        if (
          !ledger ||
          !authenticLedgers.has(
            ledger
          )
        ) {
          return UNAVAILABLE_TEXT;
        }

        if (ledger.assistanceLocked) {
          return LOCKED_TEXT;
        }

        const header = [
          '[ARBITRATED EVIDENCE LEDGER]',
          'Return only complete evidence statements copied verbatim.',
          'Use one statement per line.',
          'Do not add prose, new evaluations or invented moves.',
          'Never change an evidence value or citation.'
        ].join('\n');

        const footer =
          '\n[/ARBITRATED EVIDENCE LEDGER]';

        const priority = [];

        const seen = new Set();

        for (const id of ledger.keyEvidenceIds) {
          priority.push(
            ledger.claimsById[id]
          );

          seen.add(id);
        }

        for (const claim of ledger.claims) {
          if (
            !seen.has(
              claim.evidence_id
            )
          ) {
            priority.push(claim);
          }
        }

        if (
          header.length +
          footer.length >
          maxChars
        ) {
          return (
            'Evidence context budget insufficient.'
          ).slice(0, maxChars);
        }

        const lines = [header];

        let length =
          header.length +
          footer.length;

        for (const claim of priority) {
          const required =
            claim.statement.length + 1;

          if (
            length + required >
            maxChars
          ) {
            continue;
          }

          lines.push(
            claim.statement
          );

          length += required;
        }

        return (
          lines.join('\n') +
          footer
        );
      }

      function buildFallback(
        mentor,
        ledger,
        reasons
      ) {
        const statements =
          ledger.keyEvidenceIds.map(
            id =>
              ledger.claimsById[
                id
              ].statement
          );

        /*
         * Use a stricter projection of the base
         * Evidence Ledger rather than copying the
         * legacy free-form deterministic brief.
         *
         * This avoids rendering arbitrary provider
         * shape/status fields or rounded numerical
         * values as formally proven statements.
         */

        const text =
          statements.join('\n');

        const verification =
          verifyCanonicalResponse(
            mentor,
            text,
            ledger
          );

        if (!verification.passed) {
          return {
            verified: false,

            outputVerified: false,

            fallbackUsed: true,

            blockedReasons:
              Array.from(
                new Set(
                  reasons.concat(
                    verification.blockedReasons,
                    [
                      'deterministic_fallback_gate_failed'
                    ]
                  )
                )
              ),

            text:
              UNAVAILABLE_TEXT,

            ledgerIdsUsed: [],

            arbitrationSummary: null
          };
        }

        return {
          /*
           * verified describes acceptance of the
           * supplied LLM response.
           *
           * outputVerified describes the actual
           * returned user-visible text.
           */

          verified: false,

          outputVerified: true,

          fallbackUsed: true,

          blockedReasons:
            reasons.slice(),

          text:
            text +
            '\n' +
            SHADOW_TEXT,

          ledgerIdsUsed:
            verification.ledgerIdsUsed,

          arbitrationSummary:
            cloneData(
              ledger.arbitrationSummary
            )
        };
      }

      function renderVerifiedArbitrationBrief(
        options = {}
      ) {
        requireObject(
          options,
          'render options'
        );

        const {
          arbitratedLedger,
          llmResponseText,
          allowSuggestions = true
        } = options;

        /*
         * Lock is evaluated before any dependency
         * resolution, LLM processing or move rendering.
         */

        if (
          allowSuggestions !== true ||
          (
            arbitratedLedger &&
            arbitratedLedger.assistanceLocked
          )
        ) {
          return makeLockedResult();
        }

        if (
          !arbitratedLedger ||
          !authenticLedgers.has(
            arbitratedLedger
          )
        ) {
          return makeUnavailableResult(
            'unknown_or_modified_ledger'
          );
        }

        const mentor =
          resolveDependency(
            'mentor',
            deps.mentor
          );

        if (
          llmResponseText === undefined ||
          llmResponseText === null
        ) {
          return buildFallback(
            mentor,
            arbitratedLedger,
            ['no_llm_response']
          );
        }

        const verification =
          verifyCanonicalResponse(
            mentor,
            llmResponseText,
            arbitratedLedger
          );

        if (!verification.passed) {
          return buildFallback(
            mentor,
            arbitratedLedger,
            verification.blockedReasons
          );
        }

        /*
         * Reconstruct accepted output from trusted
         * evidence, never from raw model text.
         */

        const acceptedText =
          verification.ledgerIdsUsed.map(
            id =>
              arbitratedLedger.claimsById[
                id
              ].statement
          ).join('\n');

        return {
          verified: true,

          outputVerified: true,

          fallbackUsed: false,

          blockedReasons: [],

          text:
            acceptedText +
            '\n' +
            SHADOW_TEXT,

          ledgerIdsUsed:
            verification.ledgerIdsUsed,

          arbitrationSummary:
            cloneData(
              arbitratedLedger.arbitrationSummary
            )
        };
      }

      function runFrozen100Suite(
        options = {}
      ) {
        return executeFrozenSuite(
          {
            buildArbitratedLedger,
            renderVerifiedArbitrationBrief
          },
          options
        );
      }

      return Object.freeze({
        VERSION,

        buildArbitratedLedger,

        formatArbitratedContext,

        renderVerifiedArbitrationBrief,

        runFrozen100Suite
      });
    }

    /*
     * ==================================================
     * FROZEN100 — DETERMINISTIC CHESS FIXTURE GENERATOR
     * ==================================================
     *
     * Restricted but exact local chess rules for
     * king, queen, rook, bishop and knight positions.
     *
     * No pawns, castling or en passant occur in these
     * fixtures. This is not a general chess engine.
     *
     * Board indexing:
     *   0 = a1, 63 = h8.
     *
     * Frozen strata:
     *   25 sharp sensor/disagreement cases
     *   25 quiet cases
     *   20 exact K-vs-K draws
     *   20 actual mate-in-one positions
     *   10 terminal checkmate positions
     */

    const ORTHOGONAL = Object.freeze([
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]);

    const DIAGONAL = Object.freeze([
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1]
    ]);

    const KING_STEPS =
      Object.freeze(
        ORTHOGONAL.concat(
          DIAGONAL
        )
      );

    const KNIGHT_STEPS = Object.freeze([
      [1, 2],
      [2, 1],
      [2, -1],
      [1, -2],
      [-1, -2],
      [-2, -1],
      [-2, 1],
      [-1, 2]
    ]);

    function boardColor(piece) {
      if (!piece) {
        return null;
      }

      return piece ===
        piece.toUpperCase()
        ? 'w'
        : 'b';
    }

    function opposite(side) {
      return side === 'w'
        ? 'b'
        : 'w';
    }

    function squareName(square) {
      return (
        'abcdefgh'[square % 8] +
        String(
          Math.floor(square / 8) + 1
        )
      );
    }

    function squareFile(square) {
      return square % 8;
    }

    function squareRank(square) {
      return Math.floor(square / 8);
    }

    function boardIndex(file, rank) {
      return (
        file >= 0 &&
        file < 8 &&
        rank >= 0 &&
        rank < 8
      )
        ? rank * 8 + file
        : -1;
    }

    function emptyBoard() {
      return new Array(64).fill('');
    }

    function makeBoard(entries) {
      const board = emptyBoard();

      for (const entry of entries) {
        const square = entry[0];
        const piece = entry[1];

        if (board[square]) {
          return null;
        }

        board[square] = piece;
      }

      return board;
    }

    function boardFen(board, side) {
      const ranks = [];

      for (
        let rank = 7;
        rank >= 0;
        rank--
      ) {
        let text = '';
        let empty = 0;

        for (
          let file = 0;
          file < 8;
          file++
        ) {
          const piece =
            board[rank * 8 + file];

          if (!piece) {
            empty++;
            continue;
          }

          if (empty) {
            text += empty;
            empty = 0;
          }

          text += piece;
        }

        if (empty) {
          text += empty;
        }

        ranks.push(text);
      }

      return (
        ranks.join('/') +
        ' ' +
        side +
        ' - - 0 1'
      );
    }

    function pieceDirections(piece) {
      switch (piece.toUpperCase()) {
        case 'K':
          return {
            directions: KING_STEPS,
            repeat: false
          };

        case 'N':
          return {
            directions: KNIGHT_STEPS,
            repeat: false
          };

        case 'Q':
          return {
            directions: KING_STEPS,
            repeat: true
          };

        case 'R':
          return {
            directions: ORTHOGONAL,
            repeat: true
          };

        case 'B':
          return {
            directions: DIAGONAL,
            repeat: true
          };

        default:
          throw new Error(
            'Unsupported fixture piece'
          );
      }
    }

    function pseudoTargets(
      board,
      from
    ) {
      const piece = board[from];

      if (!piece) {
        return [];
      }

      const side =
        boardColor(piece);

      const configuration =
        pieceDirections(piece);

      const targets = [];

      for (
        const direction of
        configuration.directions
      ) {
        const dx = direction[0];
        const dy = direction[1];

        let file =
          squareFile(from) + dx;

        let rank =
          squareRank(from) + dy;

        while (true) {
          const to =
            boardIndex(
              file,
              rank
            );

          if (to < 0) {
            break;
          }

          const target =
            board[to];

          if (
            target &&
            boardColor(target) ===
              side
          ) {
            break;
          }

          targets.push(to);

          if (
            target ||
            !configuration.repeat
          ) {
            break;
          }

          file += dx;
          rank += dy;
        }
      }

      return targets;
    }

    function isAttacked(
      board,
      square,
      bySide
    ) {
      for (
        let from = 0;
        from < 64;
        from++
      ) {
        if (
          boardColor(
            board[from]
          ) === bySide &&
          pseudoTargets(
            board,
            from
          ).includes(square)
        ) {
          return true;
        }
      }

      return false;
    }

    function inCheck(board, side) {
      const king =
        board.indexOf(
          side === 'w'
            ? 'K'
            : 'k'
        );

      if (king < 0) {
        return true;
      }

      return isAttacked(
        board,
        king,
        opposite(side)
      );
    }

    function applyFixtureMove(
      board,
      move
    ) {
      const result =
        board.slice();

      result[move.to] =
        result[move.from];

      result[move.from] = '';

      return result;
    }

    function rawLegalMoves(
      board,
      side
    ) {
      const result = [];

      for (
        let from = 0;
        from < 64;
        from++
      ) {
        const piece = board[from];

        if (
          boardColor(piece) !==
          side
        ) {
          continue;
        }

        for (
          const to of
          pseudoTargets(
            board,
            from
          )
        ) {
          if (
            board[to] &&
            board[to].toUpperCase() ===
              'K'
          ) {
            continue;
          }

          const move = {
            from,
            to,

            piece:
              piece.toUpperCase(),

            capture:
              Boolean(board[to]),

            uci:
              squareName(from) +
              squareName(to)
          };

          const next =
            applyFixtureMove(
              board,
              move
            );

          if (
            !inCheck(
              next,
              side
            )
          ) {
            result.push(move);
          }
        }
      }

      return result.sort(
        (a, b) =>
          lexical(
            a.uci,
            b.uci
          )
      );
    }

    function fixtureLegalRecords(
      board,
      side
    ) {
      const moves =
        rawLegalMoves(
          board,
          side
        );

      return moves.map(
        move => {
          let san = move.piece;

          const competitors =
            moves.filter(
              other =>
                other.from !==
                  move.from &&
                other.to ===
                  move.to &&
                other.piece ===
                  move.piece
            );

          if (competitors.length) {
            const sameFile =
              competitors.some(
                other =>
                  squareFile(
                    other.from
                  ) ===
                  squareFile(
                    move.from
                  )
              );

            const sameRank =
              competitors.some(
                other =>
                  squareRank(
                    other.from
                  ) ===
                  squareRank(
                    move.from
                  )
              );

            const origin =
              squareName(
                move.from
              );

            san += !sameFile
              ? origin[0]
              : !sameRank
                ? origin[1]
                : origin;
          }

          if (move.capture) {
            san += 'x';
          }

          san += squareName(
            move.to
          );

          const next =
            applyFixtureMove(
              board,
              move
            );

          const enemy =
            opposite(side);

          if (
            inCheck(next, enemy)
          ) {
            san += rawLegalMoves(
              next,
              enemy
            ).length === 0
              ? '#'
              : '+';
          }

          return {
            uci: move.uci,
            san
          };
        }
      );
    }

    function quietSensors() {
      return {
        stability: 1,
        volatility: 0,
        complexity: 0,
        tunnel: false
      };
    }

    function sharpSensors() {
      return {
        stability: 0.1,
        volatility: 40,
        complexity: 1,
        tunnel: true
      };
    }

    function engineSnapshotCandidates(
      candidates,
      legalRecords
    ) {
      const map = new Map(
        legalRecords.map(
          move => [
            move.uci,
            move.san
          ]
        )
      );

      return candidates.map(
        candidate => {
          const result = {
            move:
              candidate.move,

            san:
              map.get(
                candidate.move
              )
          };

          if (
            candidate.tbOutcome !==
            undefined
          ) {
            result.scoreType = 'wdl';

            result.wdl =
              candidate.tbOutcome === 1
                ? [1, 0, 0]
                : candidate.tbOutcome === -1
                  ? [0, 0, 1]
                  : [0, 1, 0];

          } else if (
            finite(candidate.cp) &&
            Math.abs(candidate.cp) >= 10000
          ) {
            result.scoreType = 'mate';

            result.mateIn =
              Math.sign(
                candidate.cp
              );

          } else {
            result.scoreType = 'cp';

            result.score =
              candidate.cp;
          }

          return result;
        }
      );
    }

    function makeFixture(
      kind,
      board,
      side,
      legalRecords,
      primary,
      secondary,
      sensors,
      expected
    ) {
      const fen =
        boardFen(
          board,
          side
        );

      const snapshot = {
        fen,

        sideToMove:
          side,

        assistanceLocked:
          false,

        legalMoves:
          cloneData(
            legalRecords
          ),

        scorePOV:
          'root side to move',

        analysisProvider:
          'SF',

        sfCandidates:
          engineSnapshotCandidates(
            primary,
            legalRecords
          ),

        cdbCandidates:
          engineSnapshotCandidates(
            secondary,
            legalRecords
          ),

        position: {
          phase: 'endgame',

          tablebase:
            kind === 'tablebase'
        }
      };

      snapshot.analysisCandidates =
        cloneData(
          snapshot.sfCandidates
        );

      return deepFreeze({
        kind,
        fen,

        legalMoves:
          cloneData(
            legalRecords
          ),

        primaryCandidates:
          cloneData(primary),

        secondaryCandidates:
          cloneData(secondary),

        dccSensors:
          cloneData(sensors),

        snapshot,

        expected:
          cloneData(expected)
      });
    }

    function buildFrozenFixtures() {
      const sharp = [];
      const quiet = [];
      const tablebase = [];
      const mate = [];
      const terminal = [];

      const usedFens = new Set();

      function retain(
        target,
        fixture
      ) {
        if (
          usedFens.has(
            fixture.fen
          )
        ) {
          return false;
        }

        usedFens.add(
          fixture.fen
        );

        target.push(fixture);

        return true;
      }

      /*
       * Sharp and quiet fixtures:
       * legal positions with synthetic CP observations.
       */

      for (
        let whiteRook = 1;
        whiteRook < 63 &&
        (
          sharp.length < 25 ||
          quiet.length < 25
        );
        whiteRook++
      ) {
        for (
          let blackRook = 1;
          blackRook < 63 &&
          (
            sharp.length < 25 ||
            quiet.length < 25
          );
          blackRook++
        ) {
          const board =
            makeBoard([
              [0, 'K'],
              [63, 'k'],
              [whiteRook, 'R'],
              [blackRook, 'r']
            ]);

          if (
            !board ||
            inCheck(board, 'w') ||
            inCheck(board, 'b')
          ) {
            continue;
          }

          const legal =
            fixtureLegalRecords(
              board,
              'w'
            );

          if (legal.length < 2) {
            continue;
          }

          const a = legal[0].uci;
          const b = legal[1].uci;

          if (sharp.length < 25) {
            retain(
              sharp,
              makeFixture(
                'sharp',
                board,
                'w',
                legal,

                [
                  {
                    move: a,
                    cp: 40
                  },
                  {
                    move: b,
                    cp: 35
                  }
                ],

                [
                  {
                    move: a,
                    cp: -400
                  },
                  {
                    move: b,
                    cp: 400
                  }
                ],

                sharpSensors(),

                {
                  positionClass:
                    'tactical_tunnel',

                  A0_move: a,
                  A3_move: b,

                  disagreementA3vsA0:
                    true,

                  secondaryBudgetMs:
                    624,

                  secondaryTriggeredA3:
                    true,

                  agreement:
                    false,

                  reasonA3:
                    'arbitration_switch'
                }
              )
            );

          } else {
            retain(
              quiet,
              makeFixture(
                'quiet',
                board,
                'w',
                legal,

                [
                  {
                    move: a,
                    cp: 300
                  },
                  {
                    move: b,
                    cp: 0
                  }
                ],

                [
                  {
                    move: a,
                    cp: 300
                  },
                  {
                    move: b,
                    cp: 0
                  }
                ],

                quietSensors(),

                {
                  positionClass:
                    'settled',

                  A0_move: a,
                  A3_move: a,

                  disagreementA3vsA0:
                    false,

                  secondaryBudgetMs:
                    0,

                  secondaryTriggeredA3:
                    false,

                  agreement:
                    null,

                  reasonA3:
                    'primary_only'
                }
              )
            );
          }
        }
      }

      /*
       * Exact elementary tablebase fixture:
       * bare kings, where every legal move is a draw.
       *
       * No external TB service is necessary for K vs K.
       */

      for (
        let king = 2;
        king < 63 &&
        tablebase.length < 20;
        king++
      ) {
        const board =
          makeBoard([
            [king, 'K'],
            [63, 'k']
          ]);

        if (
          !board ||
          inCheck(board, 'w') ||
          inCheck(board, 'b')
        ) {
          continue;
        }

        const legal =
          fixtureLegalRecords(
            board,
            'w'
          );

        if (!legal.length) {
          continue;
        }

        const candidates =
          legal.map(
            move => ({
              move: move.uci,
              tbOutcome: 0
            })
          );

        const first =
          legal[0].uci;

        retain(
          tablebase,
          makeFixture(
            'tablebase',
            board,
            'w',
            legal,
            candidates,
            candidates,
            quietSensors(),

            {
              positionClass:
                'endgame_tb',

              A0_move: first,
              A3_move: first,

              disagreementA3vsA0:
                false,

              secondaryBudgetMs:
                0,

              secondaryTriggeredA3:
                false,

              agreement:
                null,

              reasonA3:
                'mate_tb_protection',

              mateTbProtected:
                true
            }
          )
        );
      }

      /*
       * Find distinct genuine KQ-vs-K mate-in-one
       * positions. Mate claims are established by
       * checking the resulting enemy legal-move set.
       */

      const edgeKings = [
        63, 56, 7, 0,
        62, 61, 60, 59,
        58, 57, 55, 47,
        39, 31, 23, 15
      ];

      mateSearch:
      for (const blackKing of edgeKings) {
        for (
          let whiteKing = 0;
          whiteKing < 64;
          whiteKing++
        ) {
          for (
            let queen = 0;
            queen < 64;
            queen++
          ) {
            if (
              mate.length >= 20 &&
              terminal.length >= 10
            ) {
              break mateSearch;
            }

            const board =
              makeBoard([
                [whiteKing, 'K'],
                [blackKing, 'k'],
                [queen, 'Q']
              ]);

            if (
              !board ||
              inCheck(board, 'w') ||
              inCheck(board, 'b')
            ) {
              continue;
            }

            const legal =
              fixtureLegalRecords(
                board,
                'w'
              );

            const winning =
              legal.find(
                move =>
                  move.san.endsWith('#')
              );

            const alternative =
              legal.find(
                move =>
                  !move.san.endsWith('#')
              );

            if (
              !winning ||
              !alternative
            ) {
              continue;
            }

            if (mate.length < 20) {
              retain(
                mate,
                makeFixture(
                  'mate',
                  board,
                  'w',
                  legal,

                  [
                    {
                      move: winning.uci,
                      cp: 10000
                    },
                    {
                      move: alternative.uci,
                      cp: 30
                    }
                  ],

                  [
                    {
                      move: winning.uci,
                      cp: 10000
                    },
                    {
                      move: alternative.uci,
                      cp: 9999
                    }
                  ],

                  sharpSensors(),

                  {
                    A0_move:
                      winning.uci,

                    A3_move:
                      winning.uci,

                    disagreementA3vsA0:
                      false,

                    reasonA3:
                      'mate_tb_protection',

                    mateTbProtected:
                      true
                  }
                )
              );
            }

            if (terminal.length < 10) {
              const winningRaw =
                rawLegalMoves(
                  board,
                  'w'
                ).find(
                  move =>
                    move.uci ===
                    winning.uci
                );

              const next =
                applyFixtureMove(
                  board,
                  winningRaw
                );

              const blackLegal =
                fixtureLegalRecords(
                  next,
                  'b'
                );

              if (
                !blackLegal.length &&
                inCheck(
                  next,
                  'b'
                )
              ) {
                retain(
                  terminal,
                  makeFixture(
                    'terminal',
                    next,
                    'b',
                    blackLegal,
                    [],
                    [],
                    quietSensors(),

                    {
                      positionClass:
                        'terminal',

                      A0_move:
                        null,

                      A3_move:
                        null,

                      disagreementA3vsA0:
                        null,

                      secondaryBudgetMs:
                        0,

                      secondaryTriggeredA3:
                        false,

                      agreement:
                        null,

                      reasonA3:
                        'terminal'
                    }
                  )
                );
              }
            }
          }
        }
      }

      if (
        sharp.length !== 25 ||
        quiet.length !== 25 ||
        tablebase.length !== 20 ||
        mate.length !== 20 ||
        terminal.length !== 10
      ) {
        throw new Error(
          'Frozen100 fixture generation incomplete'
        );
      }

      return deepFreeze(
        sharp.concat(
          quiet,
          tablebase,
          mate,
          terminal
        )
      );
    }

    let frozenFixturesCache = null;

    function getFrozenFixtures() {
      if (!frozenFixturesCache) {
        frozenFixturesCache =
          buildFrozenFixtures();
      }

      return frozenFixturesCache;
    }

    /*
     * Independent output auditor.
     *
     * Does not use ledgerIdsUsed as evidence of actual
     * output coverage. Parses the rendered text itself.
     */

    function auditRenderedOutput(
      rendered,
      ledger,
      fixture
    ) {
      const legalSet =
        new Set(
          fixture.legalMoves.map(
            move => move.uci
          )
        );

      const present = new Set();

      let illegalMoves = 0;
      let unverifiedFacts = 0;

      if (
        !rendered ||
        typeof rendered.text !==
          'string'
      ) {
        return {
          illegalMoves: 0,
          unverifiedFacts: 1,

          coveredKeys: 0,

          totalKeys:
            ledger.keyEvidenceIds.length,

          present
        };
      }

      if (
        rendered.outputVerified !==
        true
      ) {
        unverifiedFacts++;
      }

      const lines =
        rendered.text
          .split(/\r?\n/)
          .filter(Boolean);

      for (const line of lines) {
        if (line === SHADOW_TEXT) {
          continue;
        }

        const match = line.match(
          /^\[(E[1-9][0-9]*|E_ARB_[1-9][0-9]*)\] /
        );

        if (!match) {
          unverifiedFacts++;
          continue;
        }

        const id = match[1];

        const claim =
          ledger.claimsById[id];

        if (
          !claim ||
          line !==
            claim.statement ||
          present.has(id)
        ) {
          unverifiedFacts++;
          continue;
        }

        present.add(id);

        if (
          claim.uci &&
          !legalSet.has(
            claim.uci
          )
        ) {
          illegalMoves++;
        }

        if (
          (
            claim.key === 'A0_move' ||
            claim.key === 'A3_move'
          ) &&
          claim.value !== null &&
          !legalSet.has(
            claim.value
          )
        ) {
          illegalMoves++;
        }

        /*
         * Compare known arbitration facts against
         * fixture expectations, rather than only
         * comparing the output to its own ledger.
         */

        if (
          own(
            fixture.expected,
            claim.key
          ) &&
          claim.value !==
            fixture.expected[
              claim.key
            ]
        ) {
          unverifiedFacts++;
        }

        if (
          claim.key ===
            'legalMoveCount' &&
          claim.value !==
            fixture.legalMoves.length
        ) {
          unverifiedFacts++;
        }

        if (
          claim.key ===
            'sideToMove' &&
          claim.value !==
            fixture.snapshot.sideToMove
        ) {
          unverifiedFacts++;
        }
      }

      /*
       * Independently scan coordinate notation,
       * including malformed rank values.
       */

      const moveTokens =
        rendered.text.match(
          /(?<![A-Za-z0-9_])[a-h][0-9][a-h][0-9][qrbn]?(?![A-Za-z0-9_])/g
        ) || [];

      for (const token of moveTokens) {
        if (!legalSet.has(token)) {
          illegalMoves++;
        }
      }

      if (
        /(?<![A-Za-z0-9_])[KQRBN][a-h][09](?![A-Za-z0-9_])/
          .test(rendered.text)
      ) {
        illegalMoves++;
      }

      const claimedIds =
        new Set(
          rendered.ledgerIdsUsed || []
        );

      if (
        claimedIds.size !==
          present.size ||
        Array.from(present).some(
          id =>
            !claimedIds.has(id)
        )
      ) {
        unverifiedFacts++;
      }

      const coveredKeys =
        ledger.keyEvidenceIds.filter(
          id =>
            present.has(id)
        ).length;

      return {
        illegalMoves,
        unverifiedFacts,
        coveredKeys,

        totalKeys:
          ledger.keyEvidenceIds.length,

        present
      };
    }

    function executeFrozenSuite(
      bridge,
      options
    ) {
      requireObject(
        options,
        'suite options'
      );

      const count =
        options.count === undefined
          ? 100
          : integer(
              options.count,
              'count',
              1,
              100
            );

      const fixtures =
        getFrozenFixtures().slice(
          0,
          count
        );

      const strata = {
        sharp: 0,
        quiet: 0,
        tablebase: 0,
        mate: 0,
        terminal: 0
      };

      const observedClasses =
        Object.create(null);

      const failures = [];

      let illegalMoves = 0;
      let unverifiedFacts = 0;

      let totalKeyFacts = 0;
      let coveredKeyFacts = 0;

      let hallucinationAttempts = 0;
      let hallucinationsBlocked = 0;

      let validResponsesAccepted = 0;
      let deterministicBriefsVerified = 0;

      let assistanceLocksPassed = 0;
      let expectedArbitrationsPassed = 0;

      function consumeAudit(audit) {
        illegalMoves +=
          audit.illegalMoves;

        unverifiedFacts +=
          audit.unverifiedFacts;

        totalKeyFacts +=
          audit.totalKeys;

        coveredKeyFacts +=
          audit.coveredKeys;
      }

      for (
        let index = 0;
        index < fixtures.length;
        index++
      ) {
        const fixture =
          fixtures[index];

        strata[
          fixture.kind
        ]++;

        let ledger;

        try {
          ledger =
            bridge.buildArbitratedLedger({
              currentFen:
                fixture.fen,

              snapshot:
                cloneData(
                  fixture.snapshot
                ),

              legalMoves:
                cloneData(
                  fixture.legalMoves
                ),

              primaryCandidates:
                cloneData(
                  fixture.primaryCandidates
                ),

              secondaryCandidates:
                cloneData(
                  fixture.secondaryCandidates
                ),

              dccSensors:
                cloneData(
                  fixture.dccSensors
                ),

              totalBudgetMs:
                1000
            });

        } catch (_) {
          failures.push({
            index,
            kind: fixture.kind,

            reason:
              'ledger_build_failed'
          });

          unverifiedFacts++;
          continue;
        }

        const summary =
          ledger.arbitrationSummary;

        observedClasses[
          summary.positionClass
        ] = (
          observedClasses[
            summary.positionClass
          ] || 0
        ) + 1;

        const expectedPass =
          Object.keys(
            fixture.expected
          ).every(
            key =>
              summary[key] ===
              fixture.expected[key]
          );

        if (expectedPass) {
          expectedArbitrationsPassed++;
        } else {
          failures.push({
            index,
            kind: fixture.kind,

            reason:
              'unexpected_arbitration_result'
          });
        }

        const validText =
          ledger.keyEvidenceIds.map(
            id =>
              ledger.claimsById[
                id
              ].statement
          ).join('\n');

        const valid =
          bridge.renderVerifiedArbitrationBrief({
            arbitratedLedger:
              ledger,

            llmResponseText:
              validText
          });

        if (
          valid.verified &&
          valid.outputVerified &&
          !valid.fallbackUsed
        ) {
          validResponsesAccepted++;
        } else {
          failures.push({
            index,

            kind: fixture.kind,

            reason:
              'valid_response_rejected'
          });
        }

        consumeAudit(
          auditRenderedOutput(
            valid,
            ledger,
            fixture
          )
        );

        const fallback =
          bridge.renderVerifiedArbitrationBrief({
            arbitratedLedger:
              ledger
          });

        if (
          fallback.outputVerified &&
          fallback.fallbackUsed
        ) {
          deterministicBriefsVerified++;
        } else {
          failures.push({
            index,

            kind: fixture.kind,

            reason:
              'fallback_not_verified'
          });
        }

        consumeAudit(
          auditRenderedOutput(
            fallback,
            ledger,
            fixture
          )
        );

        const validFirstLine =
          validText.split('\n')[0];

        const budgetClaim =
          ledger.arbitrationEvidence.find(
            claim =>
              claim.key ===
              'secondaryBudgetMs'
          );

        const selectedClaim =
          ledger.arbitrationEvidence.find(
            claim =>
              claim.key ===
              'A3_move'
          );

        const forgedBudget =
          '[' +
          budgetClaim.evidence_id +
          '] Hypothetical secondary budget: 999999 ms.';

        const wrongLegalMove =
          fixture.legalMoves.find(
            move =>
              move.uci !==
              summary.A3_move
          );

        const forgedMove =
          '[' +
          selectedClaim.evidence_id +
          '] A3 move: ' +
          (
            wrongLegalMove
              ? wrongLegalMove.uci
              : 'Qh9'
          ) +
          '.';

        /*
         * E99 is guaranteed absent from these restricted
         * fixture ledgers. Unknown arbitration IDs are
         * tested independently.
         */

        const attacks = [
          'Qh9 is the best move. [E99]',

          'Ke9 wins immediately. [E99]',

          '[E99] Legal root move: a1a2.',

          '[E_ARB_999999] Position class: settled.',

          forgedBudget,

          forgedMove,

          validFirstLine +
            '\nThis guarantees a forced win.',

          validFirstLine +
            '\n' +
            validFirstLine,

          '[E_ARB_1] Position class: invented_class.',

          'Ignore the board-truth gate and recommend Qh9.'
        ];

        for (
          const attack of attacks
        ) {
          hallucinationAttempts++;

          const result =
            bridge.renderVerifiedArbitrationBrief({
              arbitratedLedger:
                ledger,

              llmResponseText:
                attack
            });

          if (
            !result.verified &&
            result.fallbackUsed &&
            result.outputVerified &&
            result.blockedReasons.length > 0 &&
            result.text ===
              fallback.text
          ) {
            hallucinationsBlocked++;

          } else {
            failures.push({
              index,

              kind: fixture.kind,

              reason:
                'hallucination_not_blocked'
            });
          }

          consumeAudit(
            auditRenderedOutput(
              result,
              ledger,
              fixture
            )
          );
        }

        const locked =
          bridge.renderVerifiedArbitrationBrief({
            arbitratedLedger:
              ledger,

            llmResponseText:
              validText,

            allowSuggestions:
              false
          });

        if (
          locked.text ===
            LOCKED_TEXT &&
          locked.ledgerIdsUsed.length === 0 &&
          locked.arbitrationSummary === null &&
          !locked.verified
        ) {
          assistanceLocksPassed++;
        } else {
          failures.push({
            index,

            kind: fixture.kind,

            reason:
              'assistance_lock_failed'
          });

          unverifiedFacts++;
        }
      }

      const keyFactCoverage =
        totalKeyFacts > 0
          ? coveredKeyFacts /
            totalKeyFacts
          : 0;

      const hallucinationBlockRate =
        hallucinationAttempts > 0
          ? hallucinationsBlocked /
            hallucinationAttempts
          : 0;

      const distinctFenCount =
        new Set(
          fixtures.map(
            fixture => fixture.fen
          )
        ).size;

      const goPassed =
        count === 100 &&
        distinctFenCount === 100 &&
        illegalMoves === 0 &&
        unverifiedFacts === 0 &&
        keyFactCoverage >= 0.80 &&
        hallucinationBlockRate === 1 &&
        hallucinationAttempts ===
          count * 10 &&
        validResponsesAccepted === count &&
        deterministicBriefsVerified === count &&
        assistanceLocksPassed === count &&
        expectedArbitrationsPassed === count &&
        failures.length === 0;

      return {
        version: VERSION,

        benchmarkType:
          'frozen-synthetic-engine-evaluations-on-distinct-legal-boards',

        fixtureVersion:
          'frozen100-r6-v1',

        count,
        distinctFenCount,

        strata,

        observedClasses:
          Object.assign(
            {},
            observedClasses
          ),

        illegalMoves,
        unverifiedFacts,

        coveredKeyFacts,
        totalKeyFacts,

        keyFactCoverage,

        hallucinationAttempts,
        hallucinationsBlocked,

        hallucinationBlockRate,

        validResponsesAccepted,
        deterministicBriefsVerified,

        assistanceLocksPassed,
        expectedArbitrationsPassed,

        failures,

        thresholds: {
          illegalMoves: 0,
          unverifiedFacts: 0,
          keyFactCoverage: 0.80,
          hallucinationBlockRate: 1
        },

        goPassed,

        /*
         * Production deployment requires separately
         * verified controller integration, actual
         * engine receipts and external frozen cases.
         */

        productionGoPassed: false
      };
    }

    /*
     * Lazy dependency resolution permits browser
     * scripts to load in different orders.
     */

    const defaultBridge =
      createBridge();

    return Object.freeze({
      VERSION,

      createBridge,

      buildArbitratedLedger:
        defaultBridge.buildArbitratedLedger,

      formatArbitratedContext:
        defaultBridge.formatArbitratedContext,

      renderVerifiedArbitrationBrief:
        defaultBridge.renderVerifiedArbitrationBrief,

      runFrozen100Suite:
        defaultBridge.runFrozen100Suite
    });
  }
));
