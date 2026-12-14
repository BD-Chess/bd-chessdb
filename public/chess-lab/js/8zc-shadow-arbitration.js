/* public/chess-lab/js/8zc-shadow-arbitration.js
 *
 * ChessDCC / BD × AI Lab / MDL×DCC
 * R6 — Krog 2 — P2 Live Shadow Arbitration
 *
 * Additive, deterministic, dependency-free UMD observer.
 *
 * Integration contract verified against ChessArbitration main:
 * Blob SHA: c1d4ac50bb0c02f46c3d88695577bd7bdf448fea
 *
 * IMPORTANT:
 * - Never modifies the user's selected move.
 * - Never starts engines, network requests or timers.
 * - Never modifies supplied candidates or sensors.
 * - Never writes to localStorage or other persistent storage.
 * - Budgets represent hypothetical policy allocations.
 * - Shadow comparisons reuse already available candidates.
 * - Results are not evidence of equal-time engine strength.
 * - Invalid observations return null without affecting the UI.
 * - No production integration or deployment performed.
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
      function () {
        return require('./8zc-adaptive-arbitration.js');
      }
    );
  } else {
    root.ChessShadowArbitration = factory(root, null);
  }
}(
  typeof globalThis !== 'undefined' ? globalThis : this,
  function (root, loadArbitration) {
    'use strict';

    const VERSION = '1.0.0-shadow-r6';
    const DEFAULT_MAX_ENTRIES = 200;
    const DEFAULT_BUDGET_MS = 1000;
    const RECENT_ENTRIES_LIMIT = 10;
    const CP_LIMIT = 10000;

    const POLICIES = Object.freeze([
      'A0',
      'A2',
      'A3'
    ]);

    const finite = value =>
      typeof value === 'number' &&
      Number.isFinite(value);

    const clamp = (value, min, max) =>
      Math.max(min, Math.min(max, value));

    const clamp01 = value =>
      clamp(value, 0, 1);

    const clampCp = value =>
      clamp(value, -CP_LIMIT, CP_LIMIT);

    /*
     * Normalize raw DCC sensor values.
     *
     * Raw recovery and floor in ChessDCC 0.8 are measured
     * in centipawns, not normalized probabilities.
     *
     * They are deliberately omitted until their independent
     * normalization contract is established.
     *
     * ChessArbitration consequently applies its neutral
     * defaults of 0.5 for those two auxiliary sensors.
     */
    function normalizeDccSensors(dccSensors) {
      const s =
        dccSensors &&
        typeof dccSensors === 'object'
          ? dccSensors
          : {};

      let tunnel = 0;

      if (s.tunnel === true) {
        tunnel = 1;
      } else if (s.tunnel === false) {
        tunnel = 0;
      } else {
        try {
          const numeric = Number(s.tunnel);

          tunnel = Number.isNaN(numeric)
            ? 0
            : clamp01(numeric);
        } catch (_) {
          tunnel = 0;
        }
      }

      return {
        stability: finite(s.stability)
          ? clamp01(s.stability)
          : 0.5,

        volatility: finite(s.volatility)
          ? clamp01(s.volatility / 40)
          : 0.25,

        complexity: finite(s.complexity)
          ? clamp01(s.complexity)
          : 0.4,

        tunnel
      };
    }

    /*
     * Resolve lazily so browser script loading order
     * does not permanently disable the default observer.
     */
    function isArbitrationApi(api) {
      return Boolean(
        api &&
        typeof api.arbitrate === 'function' &&
        typeof api.classifyPosition === 'function'
      );
    }

    function resolveArbitration(explicit) {
      if (explicit !== undefined && explicit !== null) {
        return isArbitrationApi(explicit)
          ? explicit
          : null;
      }

      if (
        root &&
        isArbitrationApi(root.ChessArbitration)
      ) {
        return root.ChessArbitration;
      }

      if (typeof loadArbitration === 'function') {
        try {
          const api = loadArbitration();

          return isArbitrationApi(api)
            ? api
            : null;
        } catch (_) {
          return null;
        }
      }

      return null;
    }

    /*
     * Copy only fields belonging to the existing
     * ChessArbitration candidate contract.
     *
     * cp, WDL and verified TB outcomes must already use
     * the root side-to-move perspective.
     *
     * No perspective conversion is guessed here.
     */
    function copyCandidate(candidate) {
      if (
        !candidate ||
        typeof candidate !== 'object' ||
        typeof candidate.move !== 'string' ||
        candidate.move.length === 0
      ) {
        throw new TypeError('invalid candidate');
      }

      const result = {
        move: candidate.move
      };

      if (candidate.cp !== undefined) {
        result.cp = candidate.cp;
      }

      if (candidate.tbOutcome !== undefined) {
        result.tbOutcome = candidate.tbOutcome;
      }

      if (candidate.wdl !== undefined) {
        const wdl = candidate.wdl;

        if (Array.isArray(wdl)) {
          result.wdl = wdl.slice();
        } else if (wdl && typeof wdl === 'object') {
          result.wdl = {
            win: wdl.win,
            draw: wdl.draw,
            loss: wdl.loss
          };
        } else {
          result.wdl = wdl;
        }
      }

      if (candidate.stability !== undefined) {
        result.stability =
          candidate.stability === null
            ? null
            : finite(candidate.stability)
              ? clamp01(candidate.stability)
              : 0.5;
      }

      return result;
    }

    function copyCandidates(list) {
      if (!Array.isArray(list)) {
        throw new TypeError('candidate array required');
      }

      return list.map(copyCandidate);
    }

    /*
     * SF gap is the difference between the two best
     * available primary centipawn scores.
     *
     * A single candidate does not prove a forced move.
     * Missing or incomparable scores remain unknown.
     */
    function computeSfGapCp(primaryCandidates) {
      if (
        primaryCandidates.length < 2 ||
        !primaryCandidates.every(
          candidate => finite(candidate.cp)
        )
      ) {
        return null;
      }

      let best = -Infinity;
      let second = -Infinity;

      for (const candidate of primaryCandidates) {
        const cp = clampCp(candidate.cp);

        if (cp > best) {
          second = best;
          best = cp;
        } else if (cp > second) {
          second = cp;
        }
      }

      return finite(second)
        ? Math.max(0, best - second)
        : null;
    }

    /*
     * Maximum absolute SF/CDB disagreement among
     * candidates evaluated by both sources.
     *
     * Compare identical moves, not unrelated top moves.
     *
     * No common centipawn-scored candidate means unknown,
     * rather than falsely reporting zero disagreement.
     *
     * This is a retrospective shadow feature. It must not
     * be interpreted as a free pre-search live sensor.
     */
    function computeEngineDisagreementCp(
      primaryCandidates,
      secondaryCandidates
    ) {
      const secondaryByMove = new Map();

      for (const candidate of secondaryCandidates) {
        if (finite(candidate.cp)) {
          secondaryByMove.set(
            candidate.move,
            clampCp(candidate.cp)
          );
        }
      }

      let maximum = null;

      for (const candidate of primaryCandidates) {
        if (
          !finite(candidate.cp) ||
          !secondaryByMove.has(candidate.move)
        ) {
          continue;
        }

        const difference = Math.abs(
          clampCp(candidate.cp) -
          secondaryByMove.get(candidate.move)
        );

        maximum = maximum === null
          ? difference
          : Math.max(maximum, difference);
      }

      return maximum;
    }

    /*
     * Optional position metadata may originate from
     * the existing ChessDCC controller.
     *
     * Explicit, valid metadata takes precedence.
     *
     * Do not infer legalMoveCount or tablebase status
     * from the number of sampled engine candidates.
     */
    function buildPosition(
      input,
      primaryCandidates,
      secondaryCandidates
    ) {
      const supplied =
        input.position &&
        typeof input.position === 'object'
          ? input.position
          : {};

      const position = {
        fen: input.fen,

        sfGapCp:
          finite(supplied.sfGapCp) &&
          supplied.sfGapCp >= 0
            ? supplied.sfGapCp
            : computeSfGapCp(primaryCandidates),

        engineDisagreementCp:
          finite(supplied.engineDisagreementCp)
            ? Math.abs(supplied.engineDisagreementCp)
            : computeEngineDisagreementCp(
                primaryCandidates,
                secondaryCandidates
              )
      };

      if (
        supplied.phase === 'opening' ||
        supplied.phase === 'middlegame' ||
        supplied.phase === 'endgame'
      ) {
        position.phase = supplied.phase;
      }

      if (
        Number.isSafeInteger(supplied.legalMoveCount) &&
        supplied.legalMoveCount >= 0
      ) {
        position.legalMoveCount =
          supplied.legalMoveCount;
      }

      if (typeof supplied.tablebase === 'boolean') {
        position.tablebase = supplied.tablebase;
      }

      return position;
    }

    function copyEntry(entry) {
      return Object.assign({}, entry);
    }

    function validResult(result) {
      return Boolean(
        result &&
        typeof result.selectedMove === 'string' &&
        result.selectedMove.length > 0 &&
        typeof result.reason === 'string' &&
        result.budgetAllocation &&
        Number.isSafeInteger(
          result.budgetAllocation.secondaryMs
        ) &&
        result.budgetAllocation.secondaryMs >= 0
      );
    }

    /*
     * Independent observer factory.
     *
     * Each observer owns its own bounded ring buffer.
     * Insertion and eviction are O(1).
     *
     * Invalid observations are not added to the ledger.
     *
     * Ledger order is oldest to newest.
     */
    function createObserver(deps = {}) {
      if (!deps || typeof deps !== 'object') {
        throw new TypeError('observer dependencies required');
      }

      const maxEntries =
        deps.maxEntries === undefined
          ? DEFAULT_MAX_ENTRIES
          : deps.maxEntries;

      if (
        !Number.isSafeInteger(maxEntries) ||
        maxEntries < 1 ||
        maxEntries > 0xffffffff
      ) {
        throw new RangeError(
          'maxEntries must be a positive array-compatible integer'
        );
      }

      const injectedArbitration = deps.arbitration;

      let ring = [];
      let head = 0;
      let count = 0;

      function append(entry) {
        if (count < maxEntries) {
          const index = (head + count) % maxEntries;

          ring[index] = entry;
          count++;
        } else {
          ring[head] = entry;
          head = (head + 1) % maxEntries;
        }
      }

      function entryAt(index) {
        return ring[(head + index) % maxEntries];
      }

      /*
       * Observe already available engine results.
       *
       * Required:
       *   fen
       *   primaryCandidates
       *
       * Optional:
       *   secondaryCandidates
       *   dccSensors
       *   totalBudgetMs
       *   position
       *   legalMoves
       *
       * Returns a detached diagnostic ledger entry,
       * or null if observation could not be completed.
       *
       * It does not return an authoritative selectedMove.
       */
      function observePosition(input) {
        try {
          if (
            !input ||
            typeof input !== 'object' ||
            typeof input.fen !== 'string' ||
            input.fen.trim().length === 0 ||
            !Array.isArray(input.primaryCandidates) ||
            input.primaryCandidates.length === 0
          ) {
            return null;
          }

          const arbitration = resolveArbitration(
            injectedArbitration
          );

          if (!arbitration) {
            return null;
          }

          const totalBudgetMs =
            input.totalBudgetMs === undefined
              ? DEFAULT_BUDGET_MS
              : input.totalBudgetMs;

          if (
            !Number.isSafeInteger(totalBudgetMs) ||
            totalBudgetMs < 0
          ) {
            return null;
          }

          let primaryCandidates = copyCandidates(
            input.primaryCandidates
          );

          let secondaryCandidates = copyCandidates(
            input.secondaryCandidates == null
              ? []
              : input.secondaryCandidates
          );

          let legalMoves;

          if (input.legalMoves !== undefined) {
            if (
              !Array.isArray(input.legalMoves) ||
              !input.legalMoves.every(
                move =>
                  typeof move === 'string' &&
                  move.length > 0
              )
            ) {
              return null;
            }

            legalMoves = input.legalMoves.slice();

            const legal = new Set(legalMoves);

            primaryCandidates =
              primaryCandidates.filter(
                candidate => legal.has(candidate.move)
              );

            secondaryCandidates =
              secondaryCandidates.filter(
                candidate => legal.has(candidate.move)
              );
          }

          if (primaryCandidates.length === 0) {
            return null;
          }

          const dccSensors = normalizeDccSensors(
            input.dccSensors
          );

          const position = buildPosition(
            input,
            primaryCandidates,
            secondaryCandidates
          );

          const classification =
            arbitration.classifyPosition(
              Object.assign({}, position),
              Object.assign({}, dccSensors)
            );

          if (
            !classification ||
            typeof classification.type !== 'string' ||
            classification.type.length === 0
          ) {
            return null;
          }

          const results = Object.create(null);

          for (const policy of POLICIES) {
            /*
             * Fresh copies for every policy prevent
             * cross-policy mutation or state leakage.
             */
            const primary = copyCandidates(
              primaryCandidates
            );

            const secondary = copyCandidates(
              secondaryCandidates
            );

            /*
             * Compatibility bridge:
             *
             * Existing main implementation consumes
             * "primary" and "secondary".
             *
             * Public observer specification uses
             * "primaryCandidates" and "secondaryCandidates".
             *
             * Provide both aliases with identical contents.
             */
            const arbitrationInput = {
              position: Object.assign({}, position),

              dccSensors: Object.assign({}, dccSensors),

              primary,
              secondary,

              primaryCandidates: primary,
              secondaryCandidates: secondary,

              totalBudgetMs,
              policy
            };

            if (legalMoves !== undefined) {
              arbitrationInput.legalMoves =
                legalMoves.slice();
            }

            const result = arbitration.arbitrate(
              arbitrationInput
            );

            if (
              !validResult(result) ||
              result.budgetAllocation.secondaryMs >
                totalBudgetMs
            ) {
              return null;
            }

            /*
             * Retain only the scalar values needed
             * by this observer.
             */
            results[policy] = {
              selectedMove: result.selectedMove,

              secondaryMs:
                result.budgetAllocation.secondaryMs,

              reason: result.reason
            };
          }

          const a0 = results.A0;
          const a2 = results.A2;
          const a3 = results.A3;

          const entry = {
            fen: input.fen,

            positionClass: classification.type,

            A0_move: a0.selectedMove,

            A2_move: a2.selectedMove,

            A3_move: a3.selectedMove,

            disagreementA3vsA0:
              a3.selectedMove !== a0.selectedMove,

            /*
             * Hypothetical activation, independent of
             * whether CDB coverage is available.
             *
             * No secondary engine is actually started.
             */
            secondaryTriggeredA3:
              a3.secondaryMs > 0,

            secondaryBudgetMs:
              a3.secondaryMs,

            /*
             * At least one available secondary candidate
             * after optional root legality filtering.
             *
             * This is not a claim of full CDB coverage.
             */
            hasCdbCoverage:
              secondaryCandidates.length > 0,

            reasonA3:
              a3.reason
          };

          /*
           * Atomic observation:
           * append only after all three policies succeed.
           */
          append(entry);

          return copyEntry(entry);
        } catch (_) {
          /*
           * Shadow diagnostics must never interrupt
           * normal ChessDCC analysis or gameplay.
           */
          return null;
        }
      }

      /*
       * Export the complete retained ledger.
       *
       * Detached snapshot, oldest to newest.
       * Suitable for JSON.stringify().
       */
      function exportLedger() {
        const entries = new Array(count);

        for (let i = 0; i < count; i++) {
          entries[i] = copyEntry(entryAt(i));
        }

        return entries;
      }

      /*
       * Statistics cover the currently retained window,
       * not historical observations already evicted.
       *
       * Rates are fractions in [0,1], not percentages.
       *
       * recentEntries contains up to 10 latest records,
       * ordered oldest to newest.
       */
      function getSummary() {
        const histogram = new Map();

        let triggers = 0;
        let disagreements = 0;
        let covered = 0;

        for (let i = 0; i < count; i++) {
          const entry = entryAt(i);
          const type = entry.positionClass;

          histogram.set(
            type,
            (histogram.get(type) || 0) + 1
          );

          if (entry.secondaryTriggeredA3) {
            triggers++;
          }

          if (entry.disagreementA3vsA0) {
            disagreements++;
          }

          if (entry.hasCdbCoverage) {
            covered++;
          }
        }

        const classHistogram =
          Object.fromEntries(histogram);

        const recentEntries = [];

        const firstRecent = Math.max(
          0,
          count - RECENT_ENTRIES_LIMIT
        );

        for (let i = firstRecent; i < count; i++) {
          recentEntries.push(copyEntry(entryAt(i)));
        }

        return {
          count,
          maxEntries,
          classHistogram,

          a3TriggerRate:
            count === 0 ? 0 : triggers / count,

          a3VsA0DisagreementRate:
            count === 0 ? 0 : disagreements / count,

          cdbCoverageRate:
            count === 0 ? 0 : covered / count,

          recentEntries
        };
      }

      function reset() {
        ring = [];
        head = 0;
        count = 0;
      }

      return Object.freeze({
        VERSION,
        normalizeDccSensors,
        observePosition,
        getSummary,
        exportLedger,
        reset
      });
    }

    /*
     * Browser singleton plus independent observer factory.
     */
    const defaultObserver = createObserver();

    return Object.freeze({
      VERSION,

      DEFAULT_MAX_ENTRIES,
      DEFAULT_BUDGET_MS,
      RECENT_ENTRIES_LIMIT,

      POLICIES,

      normalizeDccSensors,
      createObserver,

      defaultObserver,

      observePosition:
        defaultObserver.observePosition,

      getSummary:
        defaultObserver.getSummary,

      exportLedger:
        defaultObserver.exportLedger,

      reset:
        defaultObserver.reset
    });
  }
));
