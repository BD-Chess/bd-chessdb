(function (root) {
  'use strict';

  /**
   * ChessBest Gemini Integration v2.0.0
   *
   * Evidence Ledger + Hard Board-Truth Gate.
   *
   * Preserves the existing ChessGemini.create API,
   * DOM identifiers, request endpoint and assistance lock.
   *
   * No storage, channel, game-state or review-file changes.
   *
   * The evidence module is loaded automatically when needed,
   * so the existing index.html script order remains usable.
   *
   * Release acceptance:
   * - Run the supplied Node tests and browser integration tests.
   * - Include 8zc-evidence-mentor.js in the PWA precache manifest.
   * - Update the normal asset/cache revision during deployment.
   *
   * Production deployment and browser acceptance are not
   * performed by this source file.
   */

  const VERSION = '2.0.0';
  const MESSAGE_LIMIT = 4000;
  const REQUEST_LIMIT = 45000;
  const CONTEXT_LIMIT = 2800;
  const HISTORY_LIMIT = 8;
  const REQUEST_TIMEOUT_MS = 55000;
  const MODULE_TIMEOUT_MS = 4000;

  const scriptUrl =
    typeof document !== 'undefined'
      ? document.currentScript?.src
      : null;

  let mentorLoading = null;

  function getMentor() {
    const mentor = root.ChessEvidenceMentor;

    if (
      mentor &&
      typeof mentor.buildEvidenceLedger === 'function' &&
      typeof mentor.formatLedgerContext === 'function' &&
      typeof mentor.verifyMentorResponse === 'function' &&
      typeof mentor.buildDeterministicBrief === 'function'
    ) {
      return mentor;
    }

    return null;
  }

  function loadMentor() {
    const existing = getMentor();

    if (existing) {
      return Promise.resolve(existing);
    }

    if (mentorLoading) {
      return mentorLoading;
    }

    mentorLoading = new Promise(resolve => {
      if (typeof document === 'undefined') {
        resolve(null);
        return;
      }

      let url;

      try {
        url = new URL(
          '8zc-evidence-mentor.js',
          scriptUrl || new URL('js/', document.baseURI)
        );

        if (url.origin !== root.location.origin) {
          resolve(null);
          return;
        }

        url.searchParams.set('v', '20261213-evidence-r1');
      } catch (_) {
        resolve(null);
        return;
      }

      const script = document.createElement('script');

      script.src = url.href;
      script.async = true;

      let settled = false;
      let timer;

      function finish(success) {
        if (settled) {
          return;
        }

        settled = true;

        clearTimeout(timer);

        script.onload = null;
        script.onerror = null;

        const mentor = success ? getMentor() : null;

        if (!mentor) {
          script.remove();
        }

        resolve(mentor);
      }

      script.onload = () => finish(true);
      script.onerror = () => finish(false);

      timer = setTimeout(
        () => finish(false),
        MODULE_TIMEOUT_MS
      );

      try {
        (document.head || document.documentElement)
          .appendChild(script);
      } catch (_) {
        finish(false);
      }
    }).finally(() => {
      mentorLoading = null;
    });

    return mentorLoading;
  }

  function boundedText(value, limit) {
    const text = typeof value === 'string' ? value : '';

    if (text.length <= limit) {
      return text;
    }

    let result = text.slice(0, Math.max(0, limit));

    if (/[\uD800-\uDBFF]$/.test(result)) {
      result = result.slice(0, -1);
    }

    return result;
  }

  function emergencyBrief(snapshot) {
    if (snapshot?.assistanceLocked) {
      return 'Assistance is disabled for this game.';
    }

    if (!Array.isArray(snapshot?.legalMoves)) {
      return 'Current legal-move evidence is unavailable.';
    }

    const moves = snapshot.legalMoves
      .filter(move =>
        typeof move?.uci === 'string' &&
        /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move.uci) &&
        typeof move.san === 'string'
      )
      .slice(0, 12)
      .map(move => move.san);

    return [
      'Local board snapshot',
      'Legal moves: ' + snapshot.legalMoves.length,
      moves.length
        ? 'Legal alternatives, not ranked: ' + moves.join(', ')
        : 'No legal moves are available.',
      'Engine-based mentor verification is unavailable.'
    ].join('\n');
  }

  function makeBrief(mentor, ledger, snapshot) {
    if (!mentor) {
      return emergencyBrief(snapshot);
    }

    try {
      return mentor.buildDeterministicBrief(ledger, snapshot);
    } catch (_) {
      return emergencyBrief(snapshot);
    }
  }

  function makePrompt(question, mentor, ledger) {
    if (!mentor || !ledger) {
      return boundedText(question, MESSAGE_LIMIT);
    }

    /*
     * Reserve at least 1,000 characters for the question.
     * Never cut an evidence entry or closing delimiter.
     */

    const contextBudget = Math.min(
      CONTEXT_LIMIT,
      MESSAGE_LIMIT - Math.min(question.length, 1000) - 2
    );

    const context = mentor.formatLedgerContext(
      ledger,
      contextBudget
    );

    if (!context) {
      throw new Error('Evidence context could not be prepared.');
    }

    const questionBudget =
      MESSAGE_LIMIT - context.length - 2;

    const boundedQuestion = boundedText(
      question,
      questionBudget
    );

    const result = boundedQuestion + '\n\n' + context;

    if (result.length > MESSAGE_LIMIT) {
      throw new Error('Evidence message exceeds server limit.');
    }

    return result;
  }

  function serializeRequest(message, snapshot, history) {
    const retainedHistory = history
      .slice(-HISTORY_LIMIT)
      .map(entry => ({
        role: entry.role,
        text: boundedText(entry.text, 3000)
      }));

    let payload = JSON.stringify({
      message,
      snapshot,
      history: retainedHistory
    });

    /*
     * Preserve the complete captured snapshot.
     * Remove oldest chat history rather than silently
     * truncating the board evidence.
     */

    while (
      payload.length > REQUEST_LIMIT &&
      retainedHistory.length
    ) {
      retainedHistory.splice(
        0,
        Math.min(2, retainedHistory.length)
      );

      payload = JSON.stringify({
        message,
        snapshot,
        history: retainedHistory
      });
    }

    if (payload.length > REQUEST_LIMIT) {
      throw new Error(
        'The current evidence snapshot exceeds the server ' +
        'request limit. Local analysis is shown instead.'
      );
    }

    return payload;
  }

  root.ChessGemini = {
    VERSION,

    create({ snapshot, currentFen }) {
      const $ = id => document.getElementById(id);

      const panel = $('geminiPanel');
      const log = $('geminiMessages');
      const sendButton = $('geminiSend');
      const questionInput = $('geminiQuestion');
      const statusElement = $('geminiStatus');
      const toggleButton = $('btnGemini');
      const closeButton = $('geminiClose');
      const clearButton = $('geminiClear');
      const form = $('geminiForm');

      const requiredElements = [
        panel,
        log,
        sendButton,
        questionInput,
        statusElement,
        toggleButton,
        closeButton,
        clearButton,
        form
      ];

      if (requiredElements.some(element => !element)) {
        console.warn(
          'ChessGemini: required panel elements are unavailable.'
        );

        return {
          open() {},
          close() {}
        };
      }

      if (
        typeof snapshot !== 'function' ||
        typeof currentFen !== 'function'
      ) {
        throw new TypeError(
          'ChessGemini.create requires snapshot and currentFen.'
        );
      }

      let history = [];
      let pending = false;
      let generation = 0;
      let controller = null;

      function addGateLabel(item, gate) {
        const label = document.createElement('strong');

        label.className = 'gemini-board-truth';

        label.dataset.status =
          gate?.passed === true ? 'verified' : 'flagged';

        label.textContent = gate?.passed === true
          ? '✓ Board-Truth: VERIFIED'
          : '⚠ Board-Truth: FLAGGED';

        label.style.display = 'block';
        label.style.margin = '0.35em 0';
        label.style.color = gate?.passed === true
          ? '#22c55e'
          : '#f59e0b';

        item.appendChild(label);

        if (gate?.gateNote) {
          const note = document.createElement('small');

          note.className = 'gemini-board-truth-note';
          note.textContent = gate.gateNote;
          note.style.display = 'block';

          item.appendChild(note);
        }
      }

      function addEvidenceDetails(item, ledger, gate) {
        if (!ledger || !Array.isArray(ledger.claims)) {
          return;
        }

        const details = document.createElement('details');

        details.className = 'gemini-evidence-ledger';
        details.style.marginTop = '0.65em';

        const heading = document.createElement('summary');

        heading.textContent =
          'Evidence Ledger · ' +
          ledger.claims.length +
          ' entries';

        details.appendChild(heading);

        const provenance = document.createElement('small');

        provenance.style.display = 'block';

        provenance.textContent = [
          'Snapshot: ' + (ledger.capturedAt || 'unknown'),
          'FEN: ' + (ledger.fen || 'unknown'),
          'Scores: ' + (
            ledger.scorePOV ||
            'source-native evaluation'
          ),
          'Evidence IDs are local to this snapshot.'
        ].join('\n');

        provenance.style.whiteSpace = 'pre-wrap';

        details.appendChild(provenance);

        const cited = new Set(
          (gate?.verifiedClaims || [])
            .map(claim => claim.evidence_id)
        );

        const list = document.createElement('ul');

        list.className = 'gemini-evidence-list';
        list.style.paddingLeft = '1.35em';
        list.style.maxHeight = '22em';
        list.style.overflowY = 'auto';

        for (const claim of ledger.claims) {
          const row = document.createElement('li');

          row.dataset.evidenceId = claim.evidence_id;

          const id = document.createElement('strong');

          id.textContent =
            '[' + claim.evidence_id + '] ';

          row.appendChild(id);

          const description = document.createElement('span');

          description.textContent = claim.summary;

          row.appendChild(description);

          if (cited.has(claim.evidence_id)) {
            const marker = document.createElement('small');

            marker.textContent = ' · cited';
            marker.style.fontWeight = 'bold';

            row.appendChild(marker);
          }

          list.appendChild(row);
        }

        details.appendChild(list);

        if (ledger.rejectedCandidates?.length) {
          const rejected = document.createElement('small');

          rejected.textContent =
            'Excluded non-root/illegal analysis candidates: ' +
            ledger.rejectedCandidates.length;

          details.appendChild(rejected);
        }

        if (gate?.illegalMoves?.length) {
          const warning = document.createElement('small');

          warning.style.display = 'block';

          warning.textContent =
            'Rejected move notation: ' +
            gate.illegalMoves.join(', ');

          details.appendChild(warning);
        }

        if (gate?.unknownEvidenceIds?.length) {
          const warning = document.createElement('small');

          warning.style.display = 'block';

          warning.textContent =
            'Rejected evidence references: ' +
            gate.unknownEvidenceIds.join(', ');

          details.appendChild(warning);
        }

        item.appendChild(details);
      }

      function message(role, text, meta = '', options = {}) {
        const item = document.createElement('article');

        item.className = 'gemini-message ' + role;

        const label = document.createElement('strong');

        label.textContent = options.deterministic
          ? 'ChessDCC · Local evidence'
          : role === 'user'
            ? 'You'
            : role === 'model'
              ? 'Gemini'
              : 'Connection';

        item.appendChild(label);

        if (options.gate) {
          addGateLabel(item, options.gate);
        }

        const body = document.createElement('div');

        body.className = 'gemini-message-text';
        body.textContent = String(text || '');

        body.style.whiteSpace = 'pre-wrap';
        body.style.overflowWrap = 'anywhere';

        item.appendChild(body);

        if (meta) {
          const detail = document.createElement('small');

          detail.textContent = meta;

          item.appendChild(detail);
        }

        if (options.ledger) {
          addEvidenceDetails(
            item,
            options.ledger,
            options.gate
          );
        }

        log.appendChild(item);
        log.scrollTop = log.scrollHeight;

        return item;
      }

      function busy(value) {
        pending = Boolean(value);

        sendButton.disabled = pending;
        questionInput.disabled = pending;

        statusElement.textContent = pending
          ? 'Gemini is reading this position…'
          : '';
      }

      function open() {
        panel.hidden = false;

        toggleButton.setAttribute(
          'aria-expanded',
          'true'
        );

        questionInput.focus();
      }

      function close() {
        panel.hidden = true;

        toggleButton.setAttribute(
          'aria-expanded',
          'false'
        );

        toggleButton.focus();
      }

      function assistanceAllowedNow() {
        try {
          const latest = snapshot();

          return (
            latest &&
            latest.assistanceLocked !== true
          );
        } catch (_) {
          return false;
        }
      }

      function positionMeta(captured) {
        const side = captured.sideToMove === 'w'
          ? 'White'
          : captured.sideToMove === 'b'
            ? 'Black'
            : 'Unknown side';

        const moveNumber =
          captured.fen.split(' ')[5] || '?';

        return side + ' to move · move ' + moveNumber;
      }

      function answerMeta(captured, data = {}) {
        const parts = [positionMeta(captured)];

        const time = new Date(captured.capturedAt);

        if (Number.isFinite(time.getTime())) {
          parts.push(time.toLocaleTimeString());
        }

        try {
          if (currentFen() !== captured.fen) {
            parts.push(
              'board has moved since this question'
            );
          }
        } catch (_) {
          parts.push('current board could not be compared');
        }

        if (data.truncated) {
          parts.push('answer shortened');
        }

        return parts.join(' · ');
      }

      function fallback(
        reason,
        mentor,
        ledger,
        captured,
        options = {}
      ) {
        if (!assistanceAllowedNow()) {
          message(
            'system',
            'Assistance is disabled for this game.'
          );

          return;
        }

        const brief = makeBrief(
          mentor,
          ledger,
          captured
        );

        message(
          'system',
          reason + '\n\n' + brief,
          answerMeta(captured),
          {
            deterministic: true,
            ledger,
            gate: options.gate || null
          }
        );
      }

      async function send(text) {
        if (
          pending ||
          typeof text !== 'string' ||
          !text.trim()
        ) {
          return;
        }

        let captured;

        try {
          /*
           * Freeze the request logically through a detached
           * snapshot copy. Later board changes cannot mutate
           * the evidence used by this request.
           */

          captured = JSON.parse(
            JSON.stringify(snapshot())
          );
        } catch (_) {
          message(
            'system',
            'The current board snapshot could not be captured.'
          );

          return;
        }

        if (
          !captured ||
          typeof captured.fen !== 'string' ||
          captured.fen.split(' ').length !== 6
        ) {
          message(
            'system',
            'The current board position is unavailable.'
          );

          return;
        }

        if (captured.assistanceLocked) {
          message(
            'system',
            'Assistance is disabled for this game.'
          );

          return;
        }

        const epoch = generation;

        const question = boundedText(
          text.trim(),
          MESSAGE_LIMIT
        );

        message(
          'user',
          question,
          positionMeta(captured)
        );

        questionInput.value = '';
        busy(true);

        const requestController = new AbortController();

        controller = requestController;

        let timer = null;
        let mentor = null;
        let ledger = null;

        try {
          mentor = await loadMentor();

          if (
            epoch !== generation ||
            requestController.signal.aborted
          ) {
            return;
          }

          if (!assistanceAllowedNow()) {
            message(
              'system',
              'Assistance is disabled for this game.'
            );

            return;
          }

          /*
           * Fail closed if the evidence module is missing.
           * Do not spend provider quota on an answer that
           * cannot be checked.
           */

          if (!mentor) {
            fallback(
              'The Evidence Mentor module is unavailable. ' +
              'Gemini advice has not been requested.',
              null,
              null,
              captured,
              {
                gate: {
                  passed: false,
                  status: 'flagged',
                  gateNote: 'Board-Truth verifier unavailable.',
                  illegalMoves: [],
                  unknownEvidenceIds: [],
                  verifiedClaims: []
                }
              }
            );

            return;
          }

          ledger = mentor.buildEvidenceLedger(captured);

          if (!ledger.legalMovesAvailable) {
            fallback(
              'The captured legal-move evidence is incomplete.',
              mentor,
              ledger,
              captured,
              {
                gate: {
                  passed: false,
                  status: 'flagged',
                  gateNote: 'Incomplete legal-move snapshot.',
                  illegalMoves: [],
                  unknownEvidenceIds: [],
                  verifiedClaims: []
                }
              }
            );

            return;
          }

          const outboundMessage = makePrompt(
            question,
            mentor,
            ledger
          );

          /*
           * Only verified prior answers from the same
           * position are retained for the provider.
           * Evidence IDs are request-local, so prior IDs
           * are removed from conversational history.
           */

          const positionHistory = history
            .filter(entry => entry.fen === captured.fen)
            .map(entry => ({
              role: entry.role,
              text: entry.text
            }));

          const payload = serializeRequest(
            outboundMessage,
            captured,
            positionHistory
          );

          timer = setTimeout(
            () => requestController.abort(),
            REQUEST_TIMEOUT_MS
          );

          const response = await fetch(
            '/.netlify/functions/chess-lab-gemini',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              credentials: 'same-origin',
              cache: 'no-store',
              body: payload,
              signal: requestController.signal
            }
          );

          let data;

          try {
            data = await response.json();
          } catch (_) {
            throw new Error(
              response.status === 429
                ? (
                  'Too many requests to the chess assistant. ' +
                  'Please try again later.'
                )
                : (
                  'The chess assistant connection ' +
                  'is unavailable.'
                )
            );
          }

          if (
            epoch !== generation ||
            requestController.signal.aborted
          ) {
            return;
          }

          if (!assistanceAllowedNow()) {
            message(
              'system',
              'Assistance is disabled for this game.'
            );

            return;
          }

          if (!response.ok || !data?.ok) {
            const error = new Error(
              typeof data?.error?.message === 'string'
                ? boundedText(data.error.message, 1000)
                : 'Gemini could not answer this question.'
            );

            error.code =
              data?.error?.code ||
              'PROVIDER_ERROR';

            error.httpStatus = response.status;

            throw error;
          }

          if (
            typeof data.text !== 'string' ||
            !data.text.trim()
          ) {
            throw new Error(
              'Gemini returned an empty answer.'
            );
          }

          /*
           * The existing backend returns fen and snapshotAt.
           * Reject a mismatched response instead of checking
           * it against unrelated board evidence.
           */

          if (
            (data.fen && data.fen !== captured.fen) ||
            (
              data.snapshotAt &&
              data.snapshotAt !== captured.capturedAt
            )
          ) {
            fallback(
              'The server response belongs to another snapshot.',
              mentor,
              ledger,
              captured,
              {
                gate: {
                  passed: false,
                  status: 'flagged',
                  gateNote: 'Server/snapshot provenance mismatch.',
                  illegalMoves: [],
                  unknownEvidenceIds: [],
                  verifiedClaims: []
                }
              }
            );

            return;
          }

          const gate = mentor.verifyMentorResponse(
            data.text,
            ledger,
            captured
          );

          if (
            epoch !== generation ||
            !assistanceAllowedNow()
          ) {
            return;
          }

          /*
           * A truncated model response may contain an
           * incomplete move or evidence reference.
           */

          if (data.truncated) {
            fallback(
              'Gemini returned an incomplete answer. ' +
              'The partial answer has been withheld.',
              mentor,
              ledger,
              captured,
              {
                gate: {
                  ...gate,
                  passed: false,
                  status: 'flagged',
                  gateNote:
                    'Provider output was truncated. ' +
                    gate.gateNote
                }
              }
            );

            return;
          }

          if (gate.passed !== true) {
            message(
              'model',
              gate.safeText,
              answerMeta(captured, data),
              {
                gate,
                ledger,
                deterministic: true
              }
            );

            /*
             * Never feed rejected model output back into
             * subsequent provider requests.
             */

            return;
          }

          message(
            'model',
            gate.safeText,
            answerMeta(captured, data),
            {
              gate,
              ledger
            }
          );

          const positionPrefix =
            '[Position: ' + captured.fen + '] ';

          const verifiedHistoryText = gate.safeText.replace(
            /\[[^\]\r\n]*\bE[0-9]+\b[^\]\r\n]*\]/gi,
            '[prior evidence]'
          );

          history.push(
            {
              role: 'user',
              fen: captured.fen,
              text: positionPrefix + question
            },
            {
              role: 'model',
              fen: captured.fen,
              text:
                positionPrefix +
                verifiedHistoryText
            }
          );

          history = history.slice(-HISTORY_LIMIT);

        } catch (error) {
          if (epoch !== generation) {
            return;
          }

          const reason =
            error?.name === 'AbortError'
              ? (
                'Gemini took too long to reply. ' +
                'Your game is unchanged.'
              )
              : (
                typeof error?.message === 'string'
                  ? boundedText(error.message, 1000)
                  : 'Gemini connection failed.'
              );

          fallback(
            reason,
            mentor,
            ledger,
            captured
          );

        } finally {
          if (timer !== null) {
            clearTimeout(timer);
          }

          if (controller === requestController) {
            controller = null;
          }

          if (epoch === generation) {
            busy(false);

            if (!panel.hidden) {
              questionInput.focus();
            }
          }
        }
      }

      toggleButton.onclick = () =>
        panel.hidden ? open() : close();

      closeButton.onclick = close;

      clearButton.onclick = () => {
        generation++;

        if (controller) {
          controller.abort();
          controller = null;
        }

        history = [];

        log.replaceChildren();

        busy(false);

        questionInput.focus();
      };

      form.onsubmit = event => {
        event.preventDefault();
        void send(questionInput.value);
      };

      questionInput.onkeydown = event => {
        if (
          event.key === 'Enter' &&
          !event.shiftKey &&
          !event.isComposing
        ) {
          event.preventDefault();

          void send(event.target.value);
        }
      };

      panel.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
      });

      panel.querySelectorAll('[data-question]')
        .forEach(button => {
          button.onclick = () => {
            void send(button.dataset.question);
          };
        });

      message(
        'model',
        'Ask about the current position, compare ChessDB ' +
        'and DCC, or explore a practical plan.\n\n' +
        'Evidence Mentor checks recognized move notation ' +
        'against the captured legal moves and validates ' +
        'evidence references before showing AI advice.\n\n' +
        'VERIFIED describes those checks, not a proof of ' +
        'every strategic statement. If Gemini is unavailable ' +
        'or fails verification, local evidence is shown instead.'
      );

      /*
       * No provider request is made here.
       * Preload only the same-origin static verifier.
       */

      void loadMentor();

      return {
        open,
        close
      };
    }
  };

})(typeof window !== 'undefined' ? window : globalThis);
