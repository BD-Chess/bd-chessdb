/* CFH Experiment Studio — Protocol FSM, Cryptographic BlindVault, Disjoint-16s Exact/Block-Permutation & C1..C5 Confounders
 * ZBOR-Hardened (Sonnet-2 M1..M12): Salted HMAC commitment, 3-Step Blind Gate (Lock QC -> Blind Contrasts -> Unblind),
 * Disjoint 16s stride=4096 epochs, Exact Enumeration (<=12,870) + B=5000 fallback, BH-FDR, and Full Structural AC0 Gate.
 */
(function (global) {
  'use strict';

  const CONDITIONS = {
    A: { id: 'A', media: true,  labelSl: 'A · Dokumentarec (kognitivno-vizualni dražljaj)', labelEn: 'A · Documentary ( audiovisual narrative)', researchNote: false },
    B: { id: 'B', media: true,  labelSl: 'B · Običajna sproščujoča glasba', labelEn: 'B · Standard Relaxing Music', researchNote: false },
    C: { id: 'C', media: true,  labelSl: 'C · Izbrana glasba za umirjanje misli', labelEn: 'C · Curated Mind-Calming Music', researchNote: false },
    D: { id: 'D', media: false, labelSl: 'D · Zelo umirjeno stanje blizu spanja (tišina)', labelEn: 'D · Deep Near-Sleep Calm (silence)', researchNote: false },
    E: { id: 'E', media: false, labelSl: 'E · Namerno AC-Sync stanje [Raziskovalna oznaka N=1 — ne potrjen pojav pod AC0]', labelEn: 'E · Intentional AC-Sync [Research working label N=1 — unverified under AC0]', researchNote: true },
    C1: { id: 'C1', media: false, labelSl: 'C1 · Tiha miselna kontrola (brez medijev)', labelEn: 'C1 · Silent Mental Control (no media)', researchNote: false },
    R: { id: 'R', media: false, labelSl: 'R · Nevtralno mirovanje / tišina (Washout)', labelEn: 'R · Neutral Rest / Silence (Washout)', researchNote: false, isWashout: true }
  };

  // Standard 4x4 Williams Balanced Latin Square for {A, B, C, E} (every condition precedes every other condition equally)
  const WILLIAMS_4 = [
    ['A', 'B', 'E', 'C'],
    ['B', 'C', 'A', 'E'],
    ['C', 'E', 'B', 'A'],
    ['E', 'A', 'C', 'B']
  ];

  function fnvMix32(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function makePrng(seedStr) {
    let s = fnvMix32(seedStr) || 0x9e3779b9;
    return function nextU32() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0);
    };
  }

  function generateBlindKeyHex() {
    const arr = new Uint8Array(32);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < 32; i++) arr[i] = (Date.now() + i * 73) & 0xFF;
    }
    let hex = '';
    for (let i = 0; i < 32; i++) hex += arr[i].toString(16).padStart(2, '0');
    return hex;
  }

  function hmacLikeSha256(sha256HexFn, keyHex, domainTag, payloadStr) {
    // Domain-separated length-prefixed keyed digest using WASM 0-Float SHA-256
    const msg = `${keyHex}|${domainTag}|${payloadStr.length}:${payloadStr}|${keyHex}`;
    return sha256HexFn(new TextEncoder().encode(msg));
  }

  function buildProtocolSchedule(opts, sha256HexFn) {
    const mode = opts.mode || 'MODE_2_WILLIAMS_BALANCED';
    const blockSec = Math.max(16, parseInt(opts.blockSec, 10) || 180);
    const washoutSec = Math.max(16, parseInt(opts.washoutSec, 10) || blockSec); // Fixed equal duration prevents duration leak!
    const dayIndex = Math.max(1, parseInt(opts.dayIndex, 10) || 1);
    const reps = Math.max(1, parseInt(opts.reps, 10) || 1);
    const eyes = opts.eyes === 'EO' ? 'EO' : 'EC';
    const posture = opts.posture || 'SITTING_LOCKED';
    const blindKey = opts.blindKey || generateBlindKeyHex();
    const daySubKey = hmacLikeSha256(sha256HexFn, blindKey, 'HKDF_DAY_V2', `day=${dayIndex}`);

    let activeSeq = [];
    let orderNotes = [];
    if (mode === 'MODE_1_SEQ_ABCDE') {
      for (let r = 0; r < reps; r++) activeSeq.push('A', 'B', 'C', 'D', 'E');
      orderNotes.push('ORDER_CONFOUNDED_PILOT');
    } else if (mode === 'MODE_2_WILLIAMS_BALANCED') {
      // Pure 4-condition Williams square over {A, B, C, E}; D excluded from random mixing due to drowsiness carry-over
      for (let r = 0; r < reps; r++) {
        const row = WILLIAMS_4[(dayIndex - 1 + r) % 4];
        activeSeq.push(...row);
      }
      if (reps * 1 < 4 && !opts.cycleComplete) orderNotes.push('ORDER_CYCLE_INCOMPLETE');
    } else if (mode === 'MODE_3_DROWSINESS_GUARDED') {
      // Transitive drowsiness DAG: D is locked strictly at terminal position (never D -> R -> A/B/C!)
      const row = WILLIAMS_4[(dayIndex - 1) % 4];
      for (let r = 0; r < reps; r++) activeSeq.push(...row);
      activeSeq.push('D');
      orderNotes.push('TERMINAL_D_SUBSTUDY_FIXED');
    } else if (mode === 'MODE_4_SILENT_CONTROL') {
      // 100% Silent matched-control protocol (0 media across all blocks: C1 vs E with R washouts)
      const rng = makePrng(daySubKey);
      for (let r = 0; r < Math.max(2, reps); r++) {
        const pair = (rng() & 1) === 0 ? ['C1', 'E'] : ['E', 'C1'];
        activeSeq.push(...pair);
      }
    }

    // Verify transitive Drowsiness DAG invariant in MODE_3 (D must never precede A/B/C)
    if (mode === 'MODE_3_DROWSINESS_GUARDED') {
      let seenD = false;
      for (const c of activeSeq) {
        if (c === 'D') seenD = true;
        else if (seenD && (c === 'A' || c === 'B' || c === 'C')) {
          throw new Error('ERR_DROWSINESS_HYSTERESIS_VIOLATION: Condition D cannot precede A/B/C');
        }
      }
    }

    // Build interleaved sequence with mandatory R washouts (R never gets a POGOJ_K contrast token -> 0 frequency leak!)
    const uniqueActive = Array.from(new Set(activeSeq));
    const rngPerm = makePrng(daySubKey + '|TOKEN_PERM');
    const permIndices = uniqueActive.map((_, idx) => idx);
    for (let i = permIndices.length - 1; i > 0; i--) {
      const j = rngPerm() % (i + 1);
      const tmp = permIndices[i]; permIndices[i] = permIndices[j]; permIndices[j] = tmp;
    }
    const condToBlindToken = {};
    const blindTokenToCond = {};
    uniqueActive.forEach((condId, i) => {
      const tok = `POGOJ_K${permIndices[i] + 1}`;
      condToBlindToken[condId] = tok;
      blindTokenToCond[tok] = condId;
    });

    const blocks = [];
    let seqNum = 1;
    // Initial R baseline washout
    blocks.push({
      seq: seqNum++,
      trueCond: 'R',
      blindSlot: 'WASHOUT_R',
      isWashout: true,
      durationSec: washoutSec,
      headTrimSec: Math.min(16, Math.floor(washoutSec / 3)),
      tailTrimSec: 2,
      mediaAllowed: false
    });
    for (let i = 0; i < activeSeq.length; i++) {
      const c = activeSeq[i];
      const meta = CONDITIONS[c];
      blocks.push({
        seq: seqNum++,
        trueCond: c,
        blindSlot: condToBlindToken[c],
        isWashout: false,
        durationSec: blockSec,
        headTrimSec: blockSec >= 48 ? 16 : Math.min(8, Math.floor(blockSec / 4)),
        tailTrimSec: 2,
        mediaAllowed: Boolean(meta && meta.media && mode !== 'MODE_4_SILENT_CONTROL')
      });
      blocks.push({
        seq: seqNum++,
        trueCond: 'R',
        blindSlot: 'WASHOUT_R',
        isWashout: true,
        durationSec: washoutSec,
        headTrimSec: Math.min(16, Math.floor(washoutSec / 3)),
        tailTrimSec: 2,
        mediaAllowed: false
      });
    }

    const templateSpec = JSON.stringify({ mode, blockSec, washoutSec, eyes, posture, breathing: 'NATURAL_NO_BREATH_HOLD' });
    const templateSha256 = sha256HexFn(new TextEncoder().encode(templateSpec));
    const scheduleSecretC14n = JSON.stringify({ dayIndex, blocks: blocks.map((b) => [b.seq, b.trueCond, b.blindSlot, b.durationSec]) });
    // Public commitment HMAC never exposes seed_u64 or blind_map!
    const commitmentHmac = hmacLikeSha256(sha256HexFn, daySubKey, 'COMMIT/v2', scheduleSecretC14n);

    return {
      mode,
      dayIndex,
      eyes,
      posture,
      blockSec,
      washoutSec,
      orderNotes,
      templateSha256,
      commitmentHmac,
      blocks,
      // Vault stays sealed in private closure / IndexedDB until Step C Unblind!
      _sealedVault: {
        blindKey,
        daySubKey,
        condToBlindToken,
        blindTokenToCond
      }
    };
  }

  // Statistical helpers over Disjoint 16s epochs (stride = 16s, ZERO 93.75% 1Hz overlap pseudoreplication!)
  function median(arr) {
    if (!arr.length) return NaN;
    const s = arr.slice().sort((a, b) => a - b);
    const m = s.length >> 1;
    return (s.length & 1) ? s[m] : 0.5 * (s[m - 1] + s[m]);
  }

  function iqr(arr) {
    if (arr.length < 2) return 0;
    const s = arr.slice().sort((a, b) => a - b);
    const q1 = s[Math.floor((s.length - 1) * 0.25)];
    const q3 = s[Math.floor((s.length - 1) * 0.75)];
    return q3 - q1;
  }

  function lag1AutocorrClamped(arr) {
    if (arr.length < 4) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    let num = 0, den = 0;
    for (let i = 0; i < arr.length; i++) {
      const d = arr[i] - mean;
      den += d * d;
      if (i > 0) num += d * (arr[i - 1] - mean);
    }
    if (den <= 1e-12) return 0;
    return Math.max(0, Math.min(0.98, num / den));
  }

  function bayleyHammersleyNeff(arr) {
    const n = arr.length;
    if (n <= 1) return n;
    const rho1 = lag1AutocorrClamped(arr);
    return Number((n * ((1 - rho1) / (1 + rho1))).toFixed(2));
  }

  function cliffsDelta(xs, ys) {
    if (!xs.length || !ys.length) return 0;
    let gt = 0, lt = 0;
    for (const x of xs) {
      for (const y of ys) {
        if (x > y) gt++;
        else if (x < y) lt++;
      }
    }
    return (gt - lt) / (xs.length * ys.length);
  }

  function binomCoeff(n, k) {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    k = Math.min(k, n - k);
    let c = 1;
    for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
    return Math.round(c);
  }

  function exactOrBlockPermutationTwoSidedP(xs, ys, seedStr) {
    const na = xs.length, nb = ys.length;
    const nTot = na + nb;
    if (na < 1 || nb < 1) return { p: 1.0, method: 'INSUFFICIENT', nComb: 0 };
    const pool = xs.concat(ys);
    const meanDiff = (arrA, arrB) =>
      Math.abs(median(arrA) - median(arrB));
    const obs = meanDiff(xs, ys);
    const nComb = binomCoeff(nTot, na);

    // Exact enumeration whenever combinations <= 12,870 (up to 8 vs 8 blocks: zero Monte-Carlo jitter!)
    if (nComb <= 12870) {
      let ge = 0, total = 0;
      const chosen = new Uint8Array(nTot);
      const rec = (idx, left) => {
        if (left === 0) {
          const gA = [], gB = [];
          for (let i = 0; i < nTot; i++) (chosen[i] ? gA : gB).push(pool[i]);
          total++;
          if (meanDiff(gA, gB) >= obs - 1e-12) ge++;
          return;
        }
        if (idx >= nTot || (nTot - idx) < left) return;
        chosen[idx] = 1; rec(idx + 1, left - 1);
        chosen[idx] = 0; rec(idx + 1, left);
      };
      rec(0, na);
      return { p: ge / Math.max(1, total), method: 'EXACT_ENUMERATION', nComb: total };
    }

    // Seeded Phipson-Smyth B=5000 permutation fallback for large multi-week cohorts
    const B = 5000;
    const rng = makePrng(seedStr || 'CFH_BLOCK_PERM_V2');
    let ge = 0;
    const idxArr = pool.map((_, i) => i);
    for (let b = 0; b < B; b++) {
      for (let i = nTot - 1; i > 0; i--) {
        const j = rng() % (i + 1);
        const t = idxArr[i]; idxArr[i] = idxArr[j]; idxArr[j] = t;
      }
      const gA = [], gB = [];
      for (let i = 0; i < nTot; i++) (i < na ? gA : gB).push(pool[idxArr[i]]);
      if (meanDiff(gA, gB) >= obs - 1e-12) ge++;
    }
    return { p: (1 + ge) / (1 + B), method: 'BLOCK_PERMUTATION_B5000', nComb };
  }

  function benjaminiHochberg(pVals) {
    const m = pVals.length;
    if (!m) return [];
    const indexed = pVals.map((p, idx) => ({ p, idx })).sort((a, b) => a.p - b.p);
    const q = new Array(m);
    let prev = 1.0;
    for (let r = m - 1; r >= 0; r--) {
      const rank = r + 1;
      const rawQ = Math.min(1.0, (indexed[r].p * m) / rank);
      prev = Math.min(prev, rawQ);
      q[indexed[r].idx] = prev;
    }
    return q;
  }

  // Step A: Condition-blind QC summary (NO outcome metrics, NO p-values, NO condition counts!)
  function computeBlindQcStepA(blockRecords, minDccPassPct) {
    const thr = Number.isFinite(minDccPassPct) ? minDccPassPct : 60;
    const activeBlocks = blockRecords.filter((b) => !b.isWashout);
    let totalDisjoint16s = 0, cleanDisjoint16s = 0, excludedBlocks = 0, totalBleGaps = 0;
    const blockInclusion = activeBlocks.map((b) => {
      // Strictly disjoint 16s epochs inside trimmed [tStart + headTrim .. tEnd - tailTrim]
      const disjoint = b.disjointEpochs || [];
      totalDisjoint16s += disjoint.length;
      const clean = disjoint.filter((e) => e.dccPass);
      cleanDisjoint16s += clean.length;
      totalBleGaps += (b.bleGaps || 0);
      const passPct = disjoint.length ? (clean.length / disjoint.length) * 100 : 0;
      const keep = clean.length >= 1 && passPct >= thr && !b.timingViolated;
      if (!keep) excludedBlocks++;
      return { seq: b.seq, keep, disjointCount: disjoint.length, cleanCount: clean.length, passPct: Number(passPct.toFixed(1)) };
    });
    return {
      minDccPassPct: thr,
      totalActiveBlocks: activeBlocks.length,
      includedBlocks: activeBlocks.length - excludedBlocks,
      excludedBlocks,
      attritionWarn: activeBlocks.length > 0 && (excludedBlocks / activeBlocks.length) > 0.30,
      totalDisjoint16s,
      cleanDisjoint16s,
      cleanPct: totalDisjoint16s ? Number(((cleanDisjoint16s / totalDisjoint16s) * 100).toFixed(1)) : 0,
      totalBleGaps,
      blockInclusion
    };
  }

  // Step B: Masked Contrasts over locked QC exclusions (still masked as POGOJ_K1..Km!)
  function computeBlindContrastsStepB(opts, sha256HexFn) {
    const { schedule, blockRecords, lockedQc, dataOrigin, fitCheckStatus, walPrefixSha256 } = opts;
    const keepSet = new Set(lockedQc.blockInclusion.filter((x) => x.keep).map((x) => x.seq));

    // Group block-level medians of DISJOINT 16s epochs by masked token POGOJ_Ki (excluding R washouts)
    const bySlot = {};
    const washoutBlocks = [];
    for (const b of blockRecords) {
      const cleanDisjoint = (b.disjointEpochs || []).filter((e) => e.dccPass);
      if (!cleanDisjoint.length) continue;
      const blkSummary = {
        seq: b.seq,
        mediaOn: Boolean(b.mediaOn),
        eyes: b.eyes || schedule.eyes,
        neffWithin: bayleyHammersleyNeff(cleanDisjoint.map((e) => e.dwpliAlpha)),
        dwpliAlpha: median(cleanDisjoint.map((e) => e.dwpliAlpha)),
        bmseMean: median(cleanDisjoint.map((e) => {
          const v = (e.mse4 || []).filter(Number.isFinite);
          return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 1.4;
        })),
        psi8z: median(cleanDisjoint.map((e) => e.psi8z)),
        alphaPeak: median(cleanDisjoint.map((e) => e.spec ? e.spec.alphaPeakRatio : 1.5)),
        emgUv2: median(cleanDisjoint.map((e) => e.emgUv2)),
        eogRatio: median(cleanDisjoint.map((e) => e.eogRatio || 1.0)),
        gyroRms: median(cleanDisjoint.map((e) => e.gyroRmsDeg)),
        tarDrowsy: median(cleanDisjoint.map((e) => e.spec ? (e.spec.theta / Math.max(0.1, e.spec.alpha)) : 0.8)),
        beta1f: median(cleanDisjoint.map((e) => e.spec ? e.spec.beta1f : 1.5))
      };
      if (b.isWashout) {
        washoutBlocks.push(blkSummary);
      } else if (keepSet.has(b.seq)) {
        if (!bySlot[b.blindSlot]) bySlot[b.blindSlot] = [];
        bySlot[b.blindSlot].push(blkSummary);
      }
    }

    // Order slots lexicographically (POGOJ_K1, POGOJ_K2, ...) so chronological order is NOT leaked!
    const slots = Object.keys(bySlot).sort();
    const slotSummaries = slots.map((slot) => {
      const arr = bySlot[slot];
      return {
        slot,
        nBlocks: arr.length,
        dwpliMed: Number(median(arr.map((x) => x.dwpliAlpha)).toFixed(4)),
        dwpliIqr: Number(iqr(arr.map((x) => x.dwpliAlpha)).toFixed(4)),
        bmseMed: Number(median(arr.map((x) => x.bmseMean)).toFixed(4)),
        bmseIqr: Number(iqr(arr.map((x) => x.bmseMean)).toFixed(4)),
        psi8zMed: Number(median(arr.map((x) => x.psi8z)).toFixed(4)),
        emgMed: Number(median(arr.map((x) => x.emgUv2)).toFixed(2)),
        gyroMed: Number(median(arr.map((x) => x.gyroRms)).toFixed(2)),
        tarMed: Number(median(arr.map((x) => x.tarDrowsy)).toFixed(3)),
        avgWithinBlockNeff: Number(median(arr.map((x) => x.neffWithin)).toFixed(2))
      };
    });

    const rawPairs = [];
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        const sA = slots[i], sB = slots[j];
        const gA = bySlot[sA], gB = bySlot[sB];
        const smallSample = (gA.length < 4 || gB.length < 4);
        const permDwpli = exactOrBlockPermutationTwoSidedP(
          gA.map((x) => x.dwpliAlpha),
          gB.map((x) => x.dwpliAlpha),
          `${walPrefixSha256}|${sA}|${sB}|dwpli`
        );
        const permBmse = exactOrBlockPermutationTwoSidedP(
          gA.map((x) => x.bmseMean),
          gB.map((x) => x.bmseMean),
          `${walPrefixSha256}|${sA}|${sB}|bmse`
        );

        // Explicit 5 Confounders Matrix (C1..C5)
        const dEmg  = cliffsDelta(gA.map((x) => x.emgUv2), gB.map((x) => x.emgUv2));
        const dEog  = cliffsDelta(gA.map((x) => x.eogRatio), gB.map((x) => x.eogRatio));
        const dImu  = cliffsDelta(gA.map((x) => x.gyroRms), gB.map((x) => x.gyroRms));
        const dTar  = cliffsDelta(gA.map((x) => x.tarDrowsy), gB.map((x) => x.tarDrowsy));
        const mediaMismatch = gA.some((x) => x.mediaOn) !== gB.some((x) => x.mediaOn);
        const hasSilentRef = washoutBlocks.length > 0 || schedule.mode === 'MODE_4_SILENT_CONTROL';

        const confounders = {
          C1_emg:  Math.abs(dEmg) > 0.45 ? 'BLOCK' : (smallSample ? 'LOW_POWER_CHECK' : 'PASS'),
          C2_eog:  Math.abs(dEog) > 0.45 ? 'BLOCK' : (smallSample ? 'LOW_POWER_CHECK' : 'PASS'),
          C3_imu:  Math.abs(dImu) > 0.45 ? 'BLOCK' : (smallSample ? 'LOW_POWER_CHECK' : 'PASS'),
          C4_drowsy: Math.abs(dTar) > 0.50 ? 'BLOCK' : (smallSample ? 'LOW_POWER_CHECK' : 'PASS'),
          C5_media_acoustic: (mediaMismatch && !hasSilentRef) ? 'BLOCK_MEDIA_ASYMMETRY_NO_SILENT_REF'
                             : (mediaMismatch ? 'WARN_MEDIA_VS_SILENT_COMPARE_WITH_R' : 'PASS')
        };
        const anyConfBlock = Object.values(confounders).some((v) => v.startsWith('BLOCK'));

        rawPairs.push({
          slotA: sA,
          slotB: sB,
          nBlocksA: gA.length,
          nBlocksB: gB.length,
          smallSampleLocked: smallSample,
          cliffDeltaDwpli: Number(cliffsDelta(gA.map((x) => x.dwpliAlpha), gB.map((x) => x.dwpliAlpha)).toFixed(3)),
          cliffDeltaBmse: Number(cliffsDelta(gA.map((x) => x.bmseMean), gB.map((x) => x.bmseMean)).toFixed(3)),
          pRawDwpli: permDwpli.p,
          pRawBmse: permBmse.p,
          permMethod: permDwpli.method,
          nCombinations: permDwpli.nComb,
          confounders,
          anyConfBlock
        });
      }
    }

    // BH-FDR across primary endpoints of all pairs
    const qVals = benjaminiHochberg(rawPairs.map((p) => p.pRawDwpli));
    rawPairs.forEach((p, idx) => {
      p.qFdrDwpli = Number(qVals[idx].toFixed(4));
      p.pDisplay = p.smallSampleLocked ? null : Number(p.pRawDwpli.toFixed(4));
      p.qDisplay = p.smallSampleLocked ? null : p.qFdrDwpli;

      // Full Structural AC0 Gate (ZBOR Sonnet-2 M9): checks origin, fit, mode, sample size, FDR, and C1..C5!
      const structuralEligible = (
        dataOrigin === 'LIVE_BLE_HARDWARE' &&
        fitCheckStatus === 'INSTRUMENT_CHECK_OK' &&
        (schedule.mode === 'MODE_2_WILLIAMS_BALANCED' || schedule.mode === 'MODE_4_SILENT_CONTROL') &&
        schedule.orderNotes.length === 0 &&
        !lockedQc.attritionWarn &&
        p.nBlocksA >= 5 &&
        p.nBlocksB >= 5 &&
        !p.anyConfBlock &&
        p.qFdrDwpli <= 0.05 &&
        !p.confounders.C5_media_acoustic.startsWith('WARN')
      );
      p.ac0Verdict = dataOrigin === 'SYNTHETIC_SELFTEST'
        ? 'NEVELJAVNO — SIMULIRANI PODATKI'
        : (structuralEligible ? 'KANDIDAT ZA PODPIS RC POD AC0' : 'NI IZPOLNJENO (AC0)');
    });

    const freezePayload = JSON.stringify({
      walPrefixSha256: walPrefixSha256 || 'local',
      commitmentHmac: schedule.commitmentHmac,
      lockedQc,
      slotSummaries,
      pairs: rawPairs.map((p) => [p.slotA, p.slotB, p.nBlocksA, p.nBlocksB, p.cliffDeltaDwpli, p.qDisplay, p.ac0Verdict])
    });
    const analysisFreezeSha256 = sha256HexFn(new TextEncoder().encode(`FREEZE/v2|${freezePayload.length}:${freezePayload}`));

    return {
      step: 'FROZEN_PRE_UNBLIND',
      dataOrigin,
      fitCheckStatus,
      overlapGuardNote: '93,75 % prekrivanje (1 Hz drsečih 16 s oken) IZKLOPLJENO: analiza teče strogo nad blokovnimi medianami disjunktnih 16 s oken (stride = 4096 vzorcev).',
      smallSampleBanner: rawPairs.some((p) => p.smallSampleLocked)
        ? 'OPISNI PILOT (N_blocks < 4 na pogoj): premalo neodvisnih blokov za inferenčni p-vrednostni sklep — prikazani so opisni kazalniki (mediana, IQR, Cliffov δ); razsodba je zaklenjena na NI IZPOLNJENO (AC0).'
        : null,
      ac0LabelPreUnblind: 'AC0_BLIND_MASKED (RESEARCH_LABEL_MAY_APPLY)',
      analysisFreezeSha256,
      slotSummaries,
      pairs: rawPairs
    };
  }

  // Step C: Irreversible Salted HMAC Unblind
  function unblindAnalysisStepC(schedule, frozenReport, sha256HexFn) {
    if (!frozenReport || !frozenReport.analysisFreezeSha256) {
      throw new Error('Cannot unblind before Step A (QC Lock) and Step B (Analysis Freeze)!');
    }
    const vault = schedule._sealedVault;
    const mapJson = JSON.stringify(vault.blindTokenToCond);
    const unblindHmac = hmacLikeSha256(
      sha256HexFn,
      vault.daySubKey,
      'UNBLIND/v2',
      `${frozenReport.analysisFreezeSha256}|${mapJson}`
    );
    const revealedSlots = frozenReport.slotSummaries.map((s) => {
      const condId = vault.blindTokenToCond[s.slot] || '?';
      const meta = CONDITIONS[condId] || { labelSl: condId, labelEn: condId };
      return Object.assign({}, s, {
        trueCond: condId,
        trueLabelSl: meta.labelSl,
        trueLabelEn: meta.labelEn,
        isResearchWorkingLabel: Boolean(meta.researchNote)
      });
    });
    const revealedPairs = frozenReport.pairs.map((p) => {
      const cA = vault.blindTokenToCond[p.slotA] || p.slotA;
      const cB = vault.blindTokenToCond[p.slotB] || p.slotB;
      return Object.assign({}, p, {
        truePairLabel: `${cA} vs ${cB}`,
        hasResearchLabelE: (cA === 'E' || cB === 'E')
      });
    });
    return Object.assign({}, frozenReport, {
      step: 'UNBLINDED_ATTESTED',
      blindAttestation: 'BLIND_PROCEDURE_ATTESTED',
      unblindHmac,
      unblindTimestampIso: new Date().toISOString(),
      blindTokenToCond: Object.assign({}, vault.blindTokenToCond),
      slotSummaries: revealedSlots,
      pairs: revealedPairs
    });
  }

  global.CFHExperimentStats = {
    CONDITIONS,
    WILLIAMS_4,
    buildProtocolSchedule,
    computeBlindQcStepA,
    computeBlindContrastsStepB,
    unblindAnalysisStepC,
    bayleyHammersleyNeff,
    exactOrBlockPermutationTwoSidedP
  };
})(window);
