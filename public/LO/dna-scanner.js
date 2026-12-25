/* 8zDNA Biological FASTA/FASTQ Palindrome & Repeat MDL Scanner
 * 100% client-side, deterministic, 0-float integer motif search,
 * exact Altschul-Erickson dinucleotide-preserving Eulerian Markov shuffle control.
 * BD x AI Lab (WH-45, 2026-12-25)
 */
(function (global) {
  'use strict';

  var BASES = ['A', 'C', 'G', 'T'];
  var DINUCS = [
    'AA', 'AC', 'AG', 'AT',
    'CA', 'CC', 'CG', 'CT',
    'GA', 'GC', 'GG', 'GT',
    'TA', 'TC', 'TG', 'TT'
  ];
  var SEED_LEN = 6;
  var HASH_SIZE = 4096; /* 4^6 */
  var HASH_MASK = 4095;
  var MAX_ANALYZE_BP = 4000;

  /* ---------- Deterministic PRNG (Mulberry32, integer bitwise) ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0);
    };
  }

  function randInt(rng, maxExclusive) {
    if (maxExclusive <= 1) return 0;
    return (rng() % maxExclusive) >>> 0;
  }

  function hashSeq32(seq) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < seq.length; i++) {
      h ^= seq[i];
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  /* ---------- Deterministic Preset Sequence Builders ---------- */
  function generateMarkov1Seq(len, seed) {
    /* Realistic genomic dinucleotide transition CDF (integer scaled / 1000, GC ~44%, mild CpG depletion) */
    var trans = [
      /* from A: A, C, G, T */ [310, 520, 740, 1000],
      /* from C: A, C, G, T */ [340, 620, 710, 1000],
      /* from G: A, C, G, T */ [290, 560, 810, 1000],
      /* from T: A, C, G, T */ [260, 480, 730, 1000]
    ];
    var rng = mulberry32(seed);
    var out = new Array(len);
    var cur = randInt(rng, 4);
    out[0] = BASES[cur];
    for (var i = 1; i < len; i++) {
      var r = randInt(rng, 1000);
      var row = trans[cur];
      var nxt = 3;
      if (r < row[0]) nxt = 0;
      else if (r < row[1]) nxt = 1;
      else if (r < row[2]) nxt = 2;
      cur = nxt;
      out[i] = BASES[cur];
    }
    return out.join('');
  }

  function formatFasta(header, seq) {
    var lines = ['>' + header];
    for (var i = 0; i < seq.length; i += 60) {
      lines.push(seq.slice(i, i + 60));
    }
    return lines.join('\n');
  }

  function buildPresets() {
    /* 1. CRISPR-like direct repeats + internal stem-loop + unique spacers */
    var crisprRepeat = 'GTTTTAGAGCTATGCTGTTTTGAATGGT'; /* 28 bp */
    var sp = [
      'CGAATGCTTAGGCATTCGGACCTGATAGCAAT',
      'TTAGGCCATGCAATGCTGACCTGGTTCAACGT',
      'AGCTGTCATAGGCCTTAAGCGATCGTTAGCCA',
      'GGCTAATCGGATGCTTAGCATGGCTTAACCGT',
      'CATGCTAGGCATTACGTAGGCCTGAATTGACC',
      'TGCATAGGCCTAGTCATGCCAATCGTTAGCTG'
    ];
    var crisprSeq = 'ATGCTTAGGCAT' + crisprRepeat + sp[0] + crisprRepeat + sp[1] +
      crisprRepeat + sp[2] + crisprRepeat + sp[3] + crisprRepeat + sp[4] +
      crisprRepeat + sp[5] + crisprRepeat + 'GGCTTAAC';

    /* 2. Hairpin Palindromes / Inverted Repeats + restriction palindromes */
    var bg1 = generateMarkov1Seq(26, 0x101);
    var bg2 = generateMarkov1Seq(28, 0x202);
    var bg3 = generateMarkov1Seq(24, 0x303);
    var bg4 = generateMarkov1Seq(26, 0x404);
    var bg5 = generateMarkov1Seq(26, 0x505);
    /* Arm1 (14 bp): CGGATCCGATAGTC -> RC: GACTATCGGATCCG */
    var hp1 = 'CGGATCCGATAGTC' + 'TTAA' + 'GACTATCGGATCCG';
    /* Arm2 (12 bp): AGCTGCTAGCTA -> RC: TAGCTAGCAGCT */
    var hp2 = 'AGCTGCTAGCTA' + 'CCGTT' + 'TAGCTAGCAGCT';
    /* Contiguous 12-bp palindrome: GAATTCAAGCTTAAGCTTGAATTC (24 bp!) */
    var pal1 = 'GAATTCAAGCTTAAGCTTGAATTC';
    /* Arm3 (14 bp): TGCATGCATGCTAG -> RC: CTAGCATGCATGCA */
    var hp3 = 'TGCATGCATGCTAG' + 'AACCGG' + 'CTAGCATGCATGCA';
    /* Arm4 (12 bp): GGTACCATGCTA -> RC: TAGCATGGTACC */
    var hp4 = 'GGTACCATGCTA' + 'TTTAA' + 'TAGCATGGTACC';
    /* Arm5 (12 bp): CCATGGTAGCTA -> RC: TAGCTACCATGG */
    var hp5 = 'CCATGGTAGCTA' + 'ACGT' + 'TAGCTACCATGG';
    var hairpinSeq = bg1 + hp1 + bg2 + pal1 + bg3 + hp2 + bg4 + hp3 + bg5 + hp4 + 'GAATTC' + hp5 + 'AAGCTT' + generateMarkov1Seq(24, 0x606);

    /* 3. Tandem Microsatellites & Minisatellite (FLO-like repeat blocks) */
    var mBg1 = generateMarkov1Seq(42, 0x707);
    var mBg2 = generateMarkov1Seq(36, 0x808);
    var mBg3 = generateMarkov1Seq(38, 0x909);
    var mBg4 = generateMarkov1Seq(44, 0xA0A);
    var cagTract = new Array(16).join('CAG'); /* 15x CAG = 45 bp */
    var gataTract = new Array(13).join('GATA'); /* 12x GATA = 48 bp */
    var floUnit = 'ACTGGTACCGATGCAACT'; /* 18 bp minisatellite unit */
    var floTract = floUnit + floUnit + floUnit + floUnit + floUnit + floUnit; /* 108 bp */
    var microsatSeq = mBg1 + cagTract + mBg2 + gataTract + mBg3 + floTract + mBg4;

    /* 4. Pure Dinucleotide Random Control (no planted repeats/palindromes) */
    var nullSeq = generateMarkov1Seq(420, 0x20261225);

    return {
      crispr: {
        id: 'crispr',
        nameSl: 'CRISPR-like Ponovitve',
        nameEn: 'CRISPR-like Repeats',
        descSl: '7 kopij 28-bp direktne ponovitve z edinstvenimi vmesniki (408 bp). Pričakovan močan MDL prihranek in visok Z-score.',
        descEn: '7 copies of a 28-bp direct repeat separated by unique spacers (408 bp). Expected strong MDL savings and high Z-score.',
        fasta: formatFasta('8zDNA_Preset_1 | CRISPR_Direct_Repeat_Array | 408bp', crisprSeq)
      },
      hairpin: {
        id: 'hairpin',
        nameSl: 'Lasnični Palindromi',
        nameEn: 'Hairpin Palindromes',
        descSl: 'Obratni komplementi (12–14 bp lasnični stebli) + točni neprekinjeni palindromi (GAATTC, AAGCTT, 342 bp). Testira revcomp kazalce.',
        descEn: 'Inverted-repeat hairpins (12–14 bp stems) + exact contiguous palindromes (GAATTC, AAGCTT, 342 bp). Tests reverse-complement pointers.',
        fasta: formatFasta('8zDNA_Preset_2 | Hairpin_Inverted_Repeats_Palindromes | 342bp', hairpinSeq)
      },
      microsat: {
        id: 'microsat',
        nameSl: 'Tandemski Mikrosateliti',
        nameEn: 'Tandem Microsatellites',
        descSl: 'Tandemski bloki (CAG)15, (GATA)12 in 18-bp FLO-podoben minisatelit (361 bp). Testira tandemsko ponavljanje.',
        descEn: 'Tandem tracts (CAG)15, (GATA)12 and an 18-bp FLO-like minisatellite (361 bp). Tests tandem repeat compression.',
        fasta: formatFasta('8zDNA_Preset_3 | Tandem_Microsatellites_FLO_like | 361bp', microsatSeq)
      },
      null_ctrl: {
        id: 'null_ctrl',
        nameSl: 'Dinukleotidna Naključna Kontrola',
        nameEn: 'Dinucleotide Random Control',
        descSl: 'Čista 1. redna Markov-1 naključna sekvenca (420 bp, GC ~44 %) brez vstavljenih motivov. Nična kontrola MORA preprečiti lažen alarm.',
        descEn: 'Pure 1st-order Markov-1 random sequence (420 bp, GC ~44%) with zero planted motifs. Null control MUST prevent a false alarm.',
        fasta: formatFasta('8zDNA_Preset_4 | Pure_Markov1_Dinucleotide_Null_Control | 420bp', nullSeq)
      }
    };
  }

  var PRESETS = buildPresets();

  /* ---------- FASTA / FASTQ / RAW Parser (0-Float integer encoding) ---------- */
  function parseInput(rawText) {
    var text = String(rawText || '').replace(/\r\n?/g, '\n').trim();
    if (!text) {
      return {
        format: 'EMPTY', header: '', recordCount: 0,
        rawLen: 0, cleanLen: 0, windowLen: 0, truncated: false,
        ambiguousCount: 0, uConverted: 0, meanPhred: null,
        seq: new Uint8Array(0), gcCount: 0,
        baseCounts: new Int32Array(4), dinucCounts: new Int32Array(16)
      };
    }

    var lines = text.split('\n');
    var firstNonEmpty = '';
    for (var fi = 0; fi < lines.length; fi++) {
      var trimmed = lines[fi].trim();
      if (trimmed) { firstNonEmpty = trimmed; break; }
    }

    var format = 'RAW';
    var header = 'Pasted_Sequence';
    var recordCount = 1;
    var seqChunks = [];
    var phredSum = 0;
    var phredCount = 0;

    if (firstNonEmpty.charAt(0) === '>') {
      format = 'FASTA';
      recordCount = 0;
      for (var i = 0; i < lines.length; i++) {
        var ln = lines[i].trim();
        if (!ln) continue;
        if (ln.charAt(0) === '>') {
          if (recordCount === 0) header = ln.slice(1).trim() || 'FASTA_Record_1';
          recordCount++;
        } else {
          seqChunks.push(ln);
        }
      }
    } else if (firstNonEmpty.charAt(0) === '@') {
      format = 'FASTQ';
      recordCount = 0;
      var nonEmpty = [];
      for (var q = 0; q < lines.length; q++) {
        var ql = lines[q].trim();
        if (ql) nonEmpty.push(ql);
      }
      for (var idx = 0; idx < nonEmpty.length; idx += 4) {
        if (nonEmpty[idx].charAt(0) === '@') {
          if (recordCount === 0) header = nonEmpty[idx].slice(1).trim() || 'FASTQ_Read_1';
          recordCount++;
          if (idx + 1 < nonEmpty.length) seqChunks.push(nonEmpty[idx + 1]);
          if (idx + 3 < nonEmpty.length) {
            var qstr = nonEmpty[idx + 3];
            for (var qi = 0; qi < qstr.length; qi++) {
              var qval = qstr.charCodeAt(qi) - 33;
              if (qval >= 0 && qval <= 93) {
                phredSum += qval;
                phredCount++;
              }
            }
          }
        }
      }
    } else {
      for (var r = 0; r < lines.length; r++) {
        var rl = lines[r].trim();
        if (rl) seqChunks.push(rl);
      }
    }

    var joined = seqChunks.join('');
    var tmp = new Uint8Array(joined.length);
    var cleanLen = 0;
    var ambiguousCount = 0;
    var uConverted = 0;
    var rawAlphaCount = 0;

    for (var k = 0; k < joined.length; k++) {
      var ch = joined.charCodeAt(k);
      if (ch >= 97 && ch <= 122) ch -= 32; /* uppercase ASCII */
      if (ch === 65) { tmp[cleanLen++] = 0; rawAlphaCount++; } /* A */
      else if (ch === 67) { tmp[cleanLen++] = 1; rawAlphaCount++; } /* C */
      else if (ch === 71) { tmp[cleanLen++] = 2; rawAlphaCount++; } /* G */
      else if (ch === 84) { tmp[cleanLen++] = 3; rawAlphaCount++; } /* T */
      else if (ch === 85) { tmp[cleanLen++] = 3; uConverted++; rawAlphaCount++; } /* U -> T */
      else if (ch >= 65 && ch <= 90) { ambiguousCount++; rawAlphaCount++; }
    }

    var truncated = cleanLen > MAX_ANALYZE_BP;
    var windowLen = truncated ? MAX_ANALYZE_BP : cleanLen;
    var seq = tmp.subarray(0, windowLen);
    var copySeq = new Uint8Array(windowLen);
    copySeq.set(seq);

    var baseCounts = new Int32Array(4);
    for (var b = 0; b < windowLen; b++) baseCounts[copySeq[b]]++;
    var dinucCounts = countDinucleotides(copySeq);

    return {
      format: format,
      header: header,
      recordCount: recordCount,
      rawLen: rawAlphaCount,
      cleanLen: cleanLen,
      windowLen: windowLen,
      truncated: truncated,
      ambiguousCount: ambiguousCount,
      uConverted: uConverted,
      meanPhred: phredCount > 0 ? (phredSum / phredCount) : null,
      seq: copySeq,
      gcCount: baseCounts[1] + baseCounts[2],
      baseCounts: baseCounts,
      dinucCounts: dinucCounts
    };
  }

  function decodeSlice(seq, start, len) {
    var out = '';
    var end = Math.min(seq.length, start + len);
    for (var i = start; i < end; i++) out += BASES[seq[i]];
    return out;
  }

  function countDinucleotides(seq) {
    var counts = new Int32Array(16);
    for (var i = 0; i < seq.length - 1; i++) {
      counts[(seq[i] << 2) | seq[i + 1]]++;
    }
    return counts;
  }

  function dinucEqual(a, b) {
    for (var i = 0; i < 16; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function dinucMaxDiff(a, b) {
    var m = 0;
    for (var i = 0; i < 16; i++) {
      var d = a[i] - b[i];
      if (d < 0) d = -d;
      if (d > m) m = d;
    }
    return m;
  }

  /* ---------- Exact Altschul-Erickson (1985) Dinucleotide Shuffle ---------- */
  function shuffleDinucleotideExact(seq, rng) {
    var n = seq.length;
    if (n < 3) return new Uint8Array(seq);

    var start = seq[0];
    var end = seq[n - 1];
    var adj = [[], [], [], []];
    for (var i = 0; i < n - 1; i++) {
      adj[seq[i]].push(seq[i + 1]);
    }

    var active = [];
    for (var u = 0; u < 4; u++) {
      if (adj[u].length > 0 && u !== end) active.push(u);
    }

    /* Precompute non-self edge indices for each active vertex u != end */
    var nonSelfIdx = [[], [], [], []];
    for (var ai = 0; ai < active.length; ai++) {
      var vtx = active[ai];
      var list = adj[vtx];
      for (var ei = 0; ei < list.length; ei++) {
        if (list[ei] !== vtx) nonSelfIdx[vtx].push(ei);
      }
    }

    var chosenIdx = new Int32Array(4);
    chosenIdx.fill(-1);
    var lastTarget = new Int32Array(4);
    lastTarget.fill(-1);

    /* Step 1: Uniformly sample a cycle-free last-edge arborescence rooted at end */
    var foundTree = false;
    for (var attempt = 0; attempt < 512; attempt++) {
      var ok = true;
      for (var a = 0; a < active.length; a++) {
        var uNode = active[a];
        var cand = nonSelfIdx[uNode];
        if (cand.length === 0) { ok = false; break; }
        var pickPos = cand[randInt(rng, cand.length)];
        chosenIdx[uNode] = pickPos;
        lastTarget[uNode] = adj[uNode][pickPos];
      }
      if (!ok) break;

      /* Verify every active vertex reaches end in <= 4 steps (no cycles) */
      var allReach = true;
      for (var b = 0; b < active.length; b++) {
        var cur = active[b];
        var steps = 0;
        while (cur !== end && steps < 4) {
          cur = lastTarget[cur];
          steps++;
        }
        if (cur !== end) { allReach = false; break; }
      }
      if (allReach) {
        foundTree = true;
        break;
      }
    }

    /* Guaranteed deterministic reverse-BFS spanning arborescence fallback */
    if (!foundTree) {
      var reached = [false, false, false, false];
      reached[end] = true;
      var queue = [end];
      while (queue.length > 0) {
        var dst = queue.shift();
        for (var src = 0; src < 4; src++) {
          if (reached[src] || adj[src].length === 0) continue;
          for (var e = 0; e < adj[src].length; e++) {
            if (adj[src][e] === dst) {
              chosenIdx[src] = e;
              lastTarget[src] = dst;
              reached[src] = true;
              queue.push(src);
              break;
            }
          }
        }
      }
    }

    /* Step 2: Move last-edge to end of adj[u], Fisher-Yates shuffle remaining edges */
    for (var node = 0; node < 4; node++) {
      var edges = adj[node];
      var m = edges.length;
      if (m <= 1) continue;
      var shuffleEnd = m;
      if (node !== end && chosenIdx[node] >= 0) {
        var lastIdx = chosenIdx[node];
        var tmp = edges[lastIdx];
        edges[lastIdx] = edges[m - 1];
        edges[m - 1] = tmp;
        shuffleEnd = m - 1;
      }
      for (var j = shuffleEnd - 1; j > 0; j--) {
        var r = randInt(rng, j + 1);
        var sw = edges[j];
        edges[j] = edges[r];
        edges[r] = sw;
      }
    }

    /* Step 3: Walk exact Eulerian trail from start to end */
    var out = new Uint8Array(n);
    var cursor = new Int32Array(4);
    var pos = start;
    out[0] = pos;
    for (var s = 1; s < n; s++) {
      pos = adj[pos][cursor[pos]++];
      out[s] = pos;
    }
    return out;
  }

  /* ---------- Exact 0-Float Integer Motif Search (L >= 6) ---------- */
  function revCompCode6(code) {
    /* Pure integer reverse complement of 6-mer (12 bits) */
    var rc = 0;
    var c = code;
    for (var i = 0; i < SEED_LEN; i++) {
      rc = (rc << 2) | ((c & 3) ^ 3);
      c >>= 2;
    }
    return rc;
  }

  function findMotifsExact(seq, minLen, maxLoop) {
    var n = seq.length;
    var Lmin = minLen < 6 ? 6 : (minLen > 16 ? 16 : (minLen | 0));
    var loopMax = maxLoop > 0 ? (maxLoop | 0) : 80;
    var motifs = [];

    if (n < Lmin) {
      return {
        motifs: motifs,
        counts: { palindrome: 0, inverted: 0, tandem: 0, direct: 0, total: 0 }
      };
    }

    /* 1. Exact Contiguous Self-Reverse-Complement Palindromes (even length >= Lmin) */
    var minHalf = (Lmin + 1) >> 1;
    for (var center = 0; center < n - 1; center++) {
      var l = center;
      var r = center + 1;
      while (l >= 0 && r < n && seq[l] === (seq[r] ^ 3)) {
        l--;
        r++;
      }
      var halfLen = center - l;
      var fullLen = halfLen << 1;
      if (fullLen >= Lmin && halfLen >= minHalf) {
        var pStart = l + 1;
        motifs.push({
          kind: 'palindrome',
          pos1: pStart,
          pos2: pStart + halfLen,
          len: fullLen,
          armLen: halfLen,
          loop: 0,
          dist: 0,
          seq: decodeSlice(seq, pStart, fullLen)
        });
      }
    }

    /* Build integer 6-mer index (Int32Array linked list, 0 floats) */
    var head = new Int32Array(HASH_SIZE);
    head.fill(-1);
    var next = new Int32Array(n);
    next.fill(-1);
    var codes = new Int32Array(n);

    var code = 0;
    for (var i = 0; i < n; i++) {
      code = ((code << 2) | seq[i]) & HASH_MASK;
      if (i >= SEED_LEN - 1) {
        var pos = i - SEED_LEN + 1;
        codes[pos] = code;
        next[pos] = head[code];
        head[code] = pos;
      }
    }

    var palCount = motifs.length;
    var invCount = 0;
    var tanCount = 0;
    var dirCount = 0;

    /* 2. Exact Inverted Repeats / Hairpins (armLen >= Lmin, 1 <= loop <= loopMax) */
    var maxPos = n - SEED_LEN;
    for (var p = 0; p <= maxPos; p++) {
      var rcCode = revCompCode6(codes[p]);
      var q = head[rcCode];
      var guard = 0;
      while (q !== -1 && guard < 128) {
        guard++;
        if (q >= p + SEED_LEN) {
          /* Check outer maximality on anti-diagonal */
          var outerExt = (p > 0 && (q + SEED_LEN) < n && seq[p - 1] === (seq[q + SEED_LEN] ^ 3));
          if (!outerExt) {
            var ext = SEED_LEN;
            while (true) {
              var a = p + ext;
              var b = q + SEED_LEN - 1 - ext;
              if (a >= b) break;
              if (seq[a] !== (seq[b] ^ 3)) break;
              ext++;
            }
            if (ext >= Lmin) {
              var leftEnd = p + ext;
              var rightStart = q + SEED_LEN - ext;
              var loop = rightStart - leftEnd;
              if (loop >= 1 && loop <= loopMax) {
                invCount++;
                motifs.push({
                  kind: 'inverted',
                  pos1: p,
                  pos2: rightStart,
                  len: ext,
                  armLen: ext,
                  loop: loop,
                  dist: rightStart - p,
                  seq: decodeSlice(seq, p, ext)
                });
              }
            }
          }
        }
        q = next[q];
      }
    }

    /* 3. Exact Direct & Tandem Repeats (len >= Lmin) */
    for (var p2 = 0; p2 <= maxPos; p2++) {
      var q2 = head[codes[p2]];
      var guard2 = 0;
      while (q2 !== -1 && guard2 < 128) {
        guard2++;
        if (q2 > p2) {
          var leftExt = (p2 > 0 && seq[p2 - 1] === seq[q2 - 1]);
          if (!leftExt) {
            var ext2 = SEED_LEN;
            while ((q2 + ext2) < n && seq[p2 + ext2] === seq[q2 + ext2]) {
              ext2++;
            }
            if (ext2 >= Lmin) {
              var dist = q2 - p2;
              var isTandem = (dist <= ext2);
              if (isTandem) tanCount++;
              else dirCount++;
              motifs.push({
                kind: isTandem ? 'tandem' : 'direct',
                pos1: p2,
                pos2: q2,
                len: ext2,
                armLen: ext2,
                loop: 0,
                dist: dist,
                seq: decodeSlice(seq, p2, Math.min(ext2, 36))
              });
            }
          }
        }
        q2 = next[q2];
      }
    }

    /* Deterministic sort: longest & most informative first */
    motifs.sort(function (a, b) {
      if (b.len !== a.len) return b.len - a.len;
      if (a.pos1 !== b.pos1) return a.pos1 - b.pos1;
      return a.pos2 - b.pos2;
    });

    return {
      motifs: motifs,
      counts: {
        palindrome: palCount,
        inverted: invCount,
        tandem: tanCount,
        direct: dirCount,
        total: palCount + invCount + tanCount + dirCount
      }
    };
  }

  /* ---------- Exact Causal MDL Bit-Cost Model (Kraft-valid) ---------- */
  function eliasGammaBits(k) {
    var v = k < 1 ? 1 : (k | 0);
    var msb = 0;
    var t = v;
    while (t > 1) { t >>= 1; msb++; }
    return (msb << 1) + 1;
  }

  function computeMDLCost(seq, minLen) {
    var n = seq.length;
    var Lmin = minLen < 6 ? 6 : (minLen > 16 ? 16 : (minLen | 0));
    if (n === 0) {
      return {
        rawBits: 0, markov1Bits: 0, kmerBits: 0, mdlBits: 0,
        structSavingsBits: 0, totalSavingsBits: 0,
        dirPtrCount: 0, rcPtrCount: 0, coveredBp: 0,
        rawBpb: 0, markov1Bpb: 0, mdlBpb: 0
      };
    }

    var rawBits = 2 * n;

    /* 1. Online Krichevsky-Trofimov (alpha=0.5) Order-1 Markov sequential codelength */
    var mCounts = new Int32Array(16);
    var mTotals = new Int32Array(4);
    var markov1Bits = 2.0; /* seq[0] */
    for (var i = 1; i < n; i++) {
      var prev = seq[i - 1];
      var cur = seq[i];
      var idx = (prev << 2) | cur;
      var p = (mCounts[idx] + 0.5) / (mTotals[prev] + 2.0);
      markov1Bits -= Math.log2(p);
      mCounts[idx]++;
      mTotals[prev]++;
    }

    /* 2. Causal Context-Mixed k-mer (Forward + Reverse-Complement) + Repeat/Palindrome Pointers
          Strictly Kraft-valid lossless codelength:
          - 3 causal base experts: Markov-1 KT, Forward (k-1)-mer KT, RevComp (k-1)-mer KT
          - Stationary Kraft-exact flag prior: P(ptr)=1/16 (4.000 b), P(lit)=15/16 (0.0931 b)
          - Mode selector between pure k-mer+RC stream and k-mer+RC+Pointers stream (+1 bit header) */
    var ctxOrder = Math.min(5, Lmin - 1); /* 5-mer context predicts 6th base */
    var ctxMask = (1 << (ctxOrder * 2)) - 1;
    var ctxStates = 1 << (ctxOrder * 2);

    var kM1Counts = new Int32Array(16);
    var kM1Totals = new Int32Array(4);
    var fwdCounts = new Int32Array(ctxStates * 4);
    var fwdTotals = new Int32Array(ctxStates);
    var rcCounts = new Int32Array(ctxStates * 4);
    var rcTotals = new Int32Array(ctxStates);

    /* Online Bayesian log-weights for [Markov-1, Forward k-mer, RevComp k-mer] */
    var lw0 = 0.0, lw1 = -1.2, lw2 = -1.2;
    var kmerOnlyBits = 2.0; /* seq[0] */
    var baseLogLoss = new Float64Array(n);
    baseLogLoss[0] = 2.0;

    function revCompContext(startIdx, len) {
      var c = 0;
      for (var t = startIdx + len - 1; t >= startIdx; t--) {
        c = (c << 2) | (seq[t] ^ 3);
      }
      return c & ctxMask;
    }

    var rollCtx = seq[0];
    for (var pIdx = 1; pIdx < n; pIdx++) {
      var bPrev = seq[pIdx - 1];
      var bCur = seq[pIdx];
      var pM1 = (kM1Counts[(bPrev << 2) | bCur] + 0.5) / (kM1Totals[bPrev] + 2.0);
      var pFwd = pM1;
      var pRc = pM1;

      if (pIdx >= ctxOrder) {
        var cState = rollCtx & ctxMask;
        var fTot = fwdTotals[cState];
        if (fTot > 0) {
          pFwd = (fwdCounts[(cState << 2) | bCur] + 0.25) / (fTot + 1.0);
        }
        var rTot = rcTotals[cState];
        if (rTot > 0) {
          pRc = (rcCounts[(cState << 2) | bCur] + 0.25) / (rTot + 1.0);
        }
      }

      var maxLw = lw0 > lw1 ? (lw0 > lw2 ? lw0 : lw2) : (lw1 > lw2 ? lw1 : lw2);
      var e0 = Math.exp(lw0 - maxLw);
      var e1 = Math.exp(lw1 - maxLw);
      var e2 = Math.exp(lw2 - maxLw);
      var eSum = e0 + e1 + e2;
      var pMix = (e0 * pM1 + e1 * pFwd + e2 * pRc) / eSum;
      var bitsHere = -Math.log2(pMix);
      baseLogLoss[pIdx] = bitsHere;
      kmerOnlyBits += bitsHere;

      /* Update causal expert weights & context tables after observing bCur */
      lw0 = 0.992 * lw0 + Math.log(pM1);
      lw1 = 0.992 * lw1 + Math.log(pFwd);
      lw2 = 0.992 * lw2 + Math.log(pRc);

      kM1Counts[(bPrev << 2) | bCur]++;
      kM1Totals[bPrev]++;

      if (pIdx >= ctxOrder) {
        var cSt = rollCtx & ctxMask;
        fwdCounts[(cSt << 2) | bCur]++;
        fwdTotals[cSt]++;
        /* Reverse-complement of observed (ctxOrder+1)-mer seq[pIdx-ctxOrder..pIdx]:
           prefix = rc(seq[pIdx-ctxOrder+1..pIdx]), next = comp(seq[pIdx-ctxOrder]) */
        var rcSt = revCompContext(pIdx - ctxOrder + 1, ctxOrder);
        var rcSym = seq[pIdx - ctxOrder] ^ 3;
        rcCounts[(rcSt << 2) | rcSym]++;
        rcTotals[rcSt]++;
      }

      rollCtx = ((rollCtx << 2) | bCur) & ctxMask;
    }

    /* 3. Causal Direct + RevComp Back-Pointer Stream (stationary Kraft-valid flags) */
    var FLAG_PTR_BITS = 4.0; /* -log2(1/16) */
    var FLAG_LIT_BITS = -Math.log2(15.0 / 16.0); /* 0.093109 bits */

    var head = new Int32Array(HASH_SIZE);
    head.fill(-1);
    var next = new Int32Array(n);
    next.fill(-1);
    var codes = new Int32Array(n);
    codes.fill(-1);

    var roll6 = 0;
    for (var c = 0; c < n; c++) {
      roll6 = ((roll6 << 2) | seq[c]) & HASH_MASK;
      if (c >= SEED_LEN - 1) codes[c - SEED_LEN + 1] = roll6;
    }

    var ptrStreamBits = baseLogLoss[0] + FLAG_LIT_BITS;
    var indexedUpTo = -1;
    var dirPtrCount = 0;
    var rcPtrCount = 0;
    var coveredBp = 0;
    var pos = 1;

    function indexPositionsBefore(limitExclusive) {
      while (indexedUpTo + 1 < limitExclusive && indexedUpTo + 1 <= n - SEED_LEN) {
        indexedUpTo++;
        var cd = codes[indexedUpTo];
        next[indexedUpTo] = head[cd];
        head[cd] = indexedUpTo;
      }
    }

    while (pos < n) {
      indexPositionsBefore(pos);

      var bestLen = 0;
      var bestType = 0; /* 1 = direct, 2 = revcomp */

      if (pos <= n - Lmin) {
        var curCode = codes[pos];

        /* Causal direct matches */
        var j = head[curCode];
        var steps = 0;
        while (j !== -1 && steps < 64) {
          steps++;
          var ext = SEED_LEN;
          while ((pos + ext) < n && seq[j + ext] === seq[pos + ext]) ext++;
          if (ext > bestLen) {
            bestLen = ext;
            bestType = 1;
          }
          j = next[j];
        }

        /* Causal non-overlapping revcomp matches */
        var rcCode = revCompCode6(curCode);
        var q = head[rcCode];
        steps = 0;
        while (q !== -1 && steps < 64) {
          steps++;
          if (q + SEED_LEN <= pos) {
            var rExt = SEED_LEN;
            while ((pos + rExt) < n) {
              var bIdx = q + SEED_LEN - 1 - rExt;
              if (bIdx < 0) break;
              if (seq[pos + rExt] !== (seq[bIdx] ^ 3)) break;
              rExt++;
            }
            if (rExt > bestLen) {
              bestLen = rExt;
              bestType = 2;
            }
          }
          q = next[q];
        }
      }

      var usePtr = false;
      var ptrCost = 0;
      if (bestLen >= Lmin && pos >= 2) {
        var offsetSpace = bestType === 1 ? pos : Math.max(1, pos - bestLen + 1);
        ptrCost = FLAG_PTR_BITS + 1.0 + Math.log2(Math.max(1, offsetSpace)) +
          eliasGammaBits(bestLen - Lmin + 1);

        var litSpanCost = 0;
        for (var k = 0; k < bestLen; k++) {
          litSpanCost += baseLogLoss[pos + k] + FLAG_LIT_BITS;
        }
        if (ptrCost < litSpanCost) {
          usePtr = true;
        }
      }

      if (usePtr) {
        ptrStreamBits += ptrCost;
        if (bestType === 1) dirPtrCount++;
        else rcPtrCount++;
        coveredBp += bestLen;
        pos += bestLen;
      } else {
        ptrStreamBits += baseLogLoss[pos] + FLAG_LIT_BITS;
        pos++;
      }
    }

    /* Mode competition (+1 bit selector between k-mer-only and k-mer+pointers) */
    var mdlBits = Math.min(kmerOnlyBits, ptrStreamBits) + 1.0;
    var structSavingsBits = markov1Bits - mdlBits;
    var totalSavingsBits = rawBits - mdlBits;

    return {
      rawBits: rawBits,
      markov1Bits: markov1Bits,
      kmerBits: kmerOnlyBits,
      mdlBits: mdlBits,
      structSavingsBits: structSavingsBits,
      totalSavingsBits: totalSavingsBits,
      dirPtrCount: dirPtrCount,
      rcPtrCount: rcPtrCount,
      coveredBp: coveredBp,
      rawBpb: rawBits / n,
      markov1Bpb: markov1Bits / n,
      mdlBpb: mdlBits / n
    };
  }

  /* ---------- Full Analysis Pipeline with N Surrogates ---------- */
  function analyzeSequence(rawText, options) {
    var opts = options || {};
    var minLen = opts.minLen ? Math.max(6, Math.min(14, opts.minLen | 0)) : 6;
    var numSurrogates = opts.numSurrogates ? Math.max(10, Math.min(50, opts.numSurrogates | 0)) : 20;
    var maxLoop = opts.maxLoop ? Math.max(10, Math.min(200, opts.maxLoop | 0)) : 80;

    var parsed = parseInput(rawText);
    var seq = parsed.seq;
    var n = seq.length;
    if (n < 12) {
      return {
        ok: false,
        errorCode: 'TOO_SHORT',
        parsed: parsed
      };
    }

    var motifRes = findMotifsExact(seq, minLen, maxLoop);
    var realMDL = computeMDLCost(seq, minLen);

    /* Deterministic seed tied to exact sequence content */
    var seed = (0x8D4A2026 ^ hashSeq32(seq) ^ (minLen * 2654435761)) >>> 0;
    var rng = mulberry32(seed);

    var nullSavings = new Array(numSurrogates);
    var nullMdlBpb = new Array(numSurrogates);
    var dinucExactCount = 0;
    var maxDinucDelta = 0;
    var sampleSurrogateDinuc = null;
    var geCount = 0;

    for (var s = 0; s < numSurrogates; s++) {
      var shuf = shuffleDinucleotideExact(seq, rng);
      var shufDinuc = countDinucleotides(shuf);
      var diff = dinucMaxDiff(parsed.dinucCounts, shufDinuc);
      if (diff > maxDinucDelta) maxDinucDelta = diff;
      if (diff === 0 && shuf[0] === seq[0] && shuf[n - 1] === seq[n - 1]) {
        dinucExactCount++;
      }
      if (s === 0) sampleSurrogateDinuc = shufDinuc;

      var sMDL = computeMDLCost(shuf, minLen);
      nullSavings[s] = sMDL.structSavingsBits;
      nullMdlBpb[s] = sMDL.mdlBpb;
      if (sMDL.structSavingsBits >= realMDL.structSavingsBits - 1e-9) {
        geCount++;
      }
    }

    var meanNull = 0;
    for (var m = 0; m < numSurrogates; m++) meanNull += nullSavings[m];
    meanNull /= numSurrogates;

    var sumSq = 0;
    for (var v = 0; v < numSurrogates; v++) {
      var d = nullSavings[v] - meanNull;
      sumSq += d * d;
    }
    var stdNull = numSurrogates > 1 ? Math.sqrt(sumSq / (numSurrogates - 1)) : 0;

    var zScore = 0;
    var zeroNullVariance = false;
    if (stdNull > 1e-9) {
      zScore = (realMDL.structSavingsBits - meanNull) / stdNull;
    } else {
      zeroNullVariance = true;
      var delta0 = realMDL.structSavingsBits - meanNull;
      zScore = Math.abs(delta0) < 1e-6 ? 0 : (delta0 / 0.5);
    }

    /* Phipson & Smyth (2010) exact permutation empirical p-value */
    var pValue = (geCount + 1) / (numSurrogates + 1);

    var verdict = 'NULL';
    if (realMDL.structSavingsBits > 0 && zScore >= 2.0 && pValue <= 0.05) {
      verdict = 'PASS';
    } else if (realMDL.structSavingsBits > 0 && (zScore >= 1.5 || pValue <= 0.10)) {
      verdict = 'WARN';
    }

    /* Compute local GC window profile (24 bins) for backbone heatmap */
    var bins = Math.min(32, Math.max(8, Math.floor(n / 12)));
    var gcBins = new Array(bins);
    for (var bi = 0; bi < bins; bi++) {
      var bs = Math.floor((bi * n) / bins);
      var be = Math.floor(((bi + 1) * n) / bins);
      var gc = 0;
      for (var bp = bs; bp < be; bp++) {
        if (seq[bp] === 1 || seq[bp] === 2) gc++;
      }
      gcBins[bi] = be > bs ? (gc / (be - bs)) : 0.5;
    }

    return {
      ok: true,
      seed: seed,
      params: { minLen: minLen, numSurrogates: numSurrogates, maxLoop: maxLoop },
      parsed: parsed,
      motifs: motifRes.motifs,
      motifCounts: motifRes.counts,
      mdl: realMDL,
      nullControl: {
        numSurrogates: numSurrogates,
        savings: nullSavings,
        mdlBpb: nullMdlBpb,
        meanSavings: meanNull,
        stdSavings: stdNull,
        zeroVariance: zeroNullVariance,
        zScore: zScore,
        pValue: pValue,
        geCount: geCount,
        dinucExactCount: dinucExactCount,
        maxDinucDelta: maxDinucDelta,
        origDinuc: Array.from(parsed.dinucCounts),
        sampleSurrogateDinuc: sampleSurrogateDinuc ? Array.from(sampleSurrogateDinuc) : []
      },
      gcBins: gcBins,
      verdict: verdict
    };
  }

  /* ---------- Bilingual UI Helpers ---------- */
  var LANG_KEY = 'mdlxdcc-lang';
  var THEME_KEY = 'mdlxdcc-theme';

  function getLang() {
    var l = document.documentElement.getAttribute('data-lang');
    return (l === 'en' || l === 'sl') ? l : 'sl';
  }

  function applyLang(l) {
    var lang = (l === 'en') ? 'en' : 'sl';
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang);
    var titleAttr = document.documentElement.getAttribute('data-title-' + lang);
    if (titleAttr) document.title = titleAttr;
    var btns = document.querySelectorAll('[data-set-lang]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-set-lang') === lang ? 'true' : 'false');
    }
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    if (lastResult) renderResult(lastResult);
  }

  function applyTheme(t) {
    var theme = (t === 'light') ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    var btns = document.querySelectorAll('[data-toggle-theme]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    if (lastResult) renderResult(lastResult);
  }

  function initSharedChrome() {
    /* Language init */
    var initLang = 'sl';
    try {
      var ql = new URLSearchParams(location.search).get('lang');
      var sl = localStorage.getItem(LANG_KEY);
      if (ql === 'sl' || ql === 'en') initLang = ql;
      else if (sl === 'sl' || sl === 'en') initLang = sl;
    } catch (e) {}
    applyLang(initLang);

    /* Theme init (consistent dark default matching portal unless user saved preference) */
    var initTheme = 'dark';
    try {
      var st = localStorage.getItem(THEME_KEY);
      if (st === 'light' || st === 'dark') initTheme = st;
    } catch (e) {}
    applyTheme(initTheme);

    document.addEventListener('click', function (ev) {
      var lb = ev.target && ev.target.closest ? ev.target.closest('[data-set-lang]') : null;
      if (lb) {
        ev.preventDefault();
        applyLang(lb.getAttribute('data-set-lang'));
        return;
      }
      var tb = ev.target && ev.target.closest ? ev.target.closest('[data-toggle-theme]') : null;
      if (tb) {
        ev.preventDefault();
        var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyTheme(cur);
      }
    });

    /* Scroll progress bar */
    var spb = document.getElementById('spb');
    if (spb) {
      window.addEventListener('scroll', function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        spb.style.width = h > 0 ? ((window.scrollY / h) * 100) + '%' : '0%';
      }, { passive: true });
    }
  }

  /* ---------- Interactive Scanner UI State & Rendering ---------- */
  var lastResult = null;
  var activeFilter = 'all';
  var activePresetId = 'hairpin';

  function tr(sl, en) {
    return getLang() === 'en' ? en : sl;
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }

  function kindLabel(kind) {
    if (kind === 'palindrome') return tr('Palindrom', 'Palindrome');
    if (kind === 'inverted') return tr('Lasnica (IR)', 'Hairpin (IR)');
    if (kind === 'tandem') return tr('Tandemska', 'Tandem');
    return tr('Direktna', 'Direct');
  }

  function kindBadgeClass(kind) {
    if (kind === 'palindrome') return 'rose';
    if (kind === 'inverted') return 'gold';
    if (kind === 'tandem') return 'green';
    return 'cyan';
  }

  function renderArcSVG(res) {
    var host = document.getElementById('arc-svg-host');
    if (!host) return;
    var n = res.parsed.windowLen;
    var W = 920;
    var H = 260;
    var padX = 28;
    var plotW = W - padX * 2;
    var midY = 132;
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';

    var cDirect = isLight ? '#0369a1' : '#38bdf8';
    var cTandem = isLight ? '#047857' : '#34d399';
    var cInvert = isLight ? '#b45309' : '#fbbf24';
    var cPal = isLight ? '#be123c' : '#fb7185';
    var cAxis = isLight ? '#475569' : '#94a3b8';
    var cBgStrip = isLight ? '#e2e8f0' : '#132138';

    function xOf(bp) {
      return padX + (bp / Math.max(1, n)) * plotW;
    }

    /* Filter motifs for visualization (top 65 arcs to stay crisp and fast) */
    var vis = [];
    for (var i = 0; i < res.motifs.length && vis.length < 65; i++) {
      var m = res.motifs[i];
      if (activeFilter === 'pal' && m.kind !== 'palindrome' && m.kind !== 'inverted') continue;
      if (activeFilter === 'rep' && m.kind !== 'direct' && m.kind !== 'tandem') continue;
      vis.push({ motif: m, idx: i });
    }

    var parts = [];
    parts.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      escHtml(tr('Diagram lokov ponovitev in palindromov vzdolž sekvence DNA', 'Arc diagram of DNA repeats and palindromes along sequence')) + '">');

    /* Labels for upper / lower half */
    parts.push('<text x="' + padX + '" y="16" fill="' + cAxis + '" font-family="ui-monospace,monospace" font-size="11">' +
      escHtml(tr('▲ Direktne & tandemske ponovitve', '▲ Direct & tandem repeats')) + '</text>');
    parts.push('<text x="' + padX + '" y="' + (H - 8) + '" fill="' + cAxis + '" font-family="ui-monospace,monospace" font-size="11">' +
      escHtml(tr('▼ Obratni komplementi (lasnice) & palindromi', '▼ Inverted repeats (hairpins) & palindromes')) + '</text>');

    /* GC-content strip along backbone */
    var bins = res.gcBins.length;
    var binW = plotW / bins;
    parts.push('<rect x="' + padX + '" y="' + (midY - 4) + '" width="' + plotW + '" height="8" rx="3" fill="' + cBgStrip + '"/>');
    for (var b = 0; b < bins; b++) {
      var gc = res.gcBins[b];
      var op = (0.15 + gc * 0.55).toFixed(2);
      parts.push('<rect x="' + (padX + b * binW).toFixed(1) + '" y="' + (midY - 3) + '" width="' + Math.max(1, binW - 0.5).toFixed(1) + '" height="6" fill="' + cTandem + '" fill-opacity="' + op + '"/>');
    }

    /* Coordinate ticks */
    var tickCount = 5;
    for (var t = 0; t <= tickCount; t++) {
      var bpTick = Math.round((t * n) / tickCount);
      var tx = xOf(bpTick);
      parts.push('<line x1="' + tx.toFixed(1) + '" y1="' + (midY - 7) + '" x2="' + tx.toFixed(1) + '" y2="' + (midY + 7) + '" stroke="' + cAxis + '" stroke-width="1"/>');
      parts.push('<text x="' + tx.toFixed(1) + '" y="' + (midY + 20) + '" text-anchor="middle" fill="' + cAxis + '" font-family="ui-monospace,monospace" font-size="10">' + bpTick + '</text>');
    }

    /* Render arcs in reverse priority order (shorter/background first, longest/strongest on top) */
    for (var k = vis.length - 1; k >= 0; k--) {
      var item = vis[k];
      var mo = item.motif;
      var x1 = xOf(mo.pos1 + mo.armLen * 0.5);
      var x2 = xOf(mo.pos2 + mo.armLen * 0.5);
      var span = Math.abs(x2 - x1);
      var sw = Math.min(3.5, 1.1 + (mo.len - 6) * 0.14).toFixed(2);

      if (mo.kind === 'palindrome') {
        var px = xOf(mo.pos1 + mo.len * 0.5);
        var r = Math.min(26, 8 + mo.len * 0.8);
        parts.push('<path data-motif-idx="' + item.idx + '" tabindex="0" role="button" aria-label="' +
          escHtml(kindLabel(mo.kind) + ' ' + mo.len + ' bp @ ' + (mo.pos1 + 1)) + '" ' +
          'd="M ' + (px - 6).toFixed(1) + ' ' + (midY + 5) + ' Q ' + px.toFixed(1) + ' ' + (midY + 14 + r).toFixed(1) + ' ' + (px + 6).toFixed(1) + ' ' + (midY + 5) + ' Z" ' +
          'fill="transparent" pointer-events="all" stroke="' + cPal + '" stroke-width="' + sw + '" stroke-opacity="0.92" style="cursor:pointer"/>');
      } else if (mo.kind === 'inverted') {
        var hDown = Math.min(102, 22 + Math.sqrt(span) * 3.8);
        var cxI = (x1 + x2) * 0.5;
        parts.push('<path data-motif-idx="' + item.idx + '" tabindex="0" role="button" aria-label="' +
          escHtml(kindLabel(mo.kind) + ' ' + mo.len + ' bp @ ' + (mo.pos1 + 1) + '-' + (mo.pos2 + 1)) + '" ' +
          'd="M ' + x1.toFixed(1) + ' ' + (midY + 5) + ' Q ' + cxI.toFixed(1) + ' ' + (midY + 5 + hDown).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (midY + 5) + '" ' +
          'fill="none" pointer-events="stroke" stroke="' + cInvert + '" stroke-width="' + sw + '" stroke-opacity="0.84" style="cursor:pointer"/>');
      } else {
        var hUp = Math.min(104, 22 + Math.sqrt(span) * 3.8);
        var cxU = (x1 + x2) * 0.5;
        var strokeCol = mo.kind === 'tandem' ? cTandem : cDirect;
        parts.push('<path data-motif-idx="' + item.idx + '" tabindex="0" role="button" aria-label="' +
          escHtml(kindLabel(mo.kind) + ' ' + mo.len + ' bp @ ' + (mo.pos1 + 1) + '-' + (mo.pos2 + 1)) + '" ' +
          'd="M ' + x1.toFixed(1) + ' ' + (midY - 5) + ' Q ' + cxU.toFixed(1) + ' ' + (midY - 5 - hUp).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (midY - 5) + '" ' +
          'fill="none" pointer-events="stroke" stroke="' + strokeCol + '" stroke-width="' + sw + '" stroke-opacity="0.76" style="cursor:pointer"/>');
      }
    }

    if (vis.length === 0) {
      parts.push('<text x="' + (W / 2) + '" y="' + (midY - 36) + '" text-anchor="middle" fill="' + cAxis + '" font-family="ui-monospace,monospace" font-size="13">' +
        escHtml(tr('V tem filtru ni zadetkov dolžine ≥ ' + res.params.minLen + ' bp.', 'No hits ≥ ' + res.params.minLen + ' bp in this filter.')) + '</text>');
    }

    parts.push('</svg>');
    host.innerHTML = parts.join('');
  }

  function renderNullSVG(res) {
    var host = document.getElementById('null-svg-host');
    if (!host) return;
    var nc = res.nullControl;
    var realVal = res.mdl.structSavingsBits;
    var vals = nc.savings;

    var minV = Math.min(realVal, nc.meanSavings - 2.2 * nc.stdSavings, 0);
    var maxV = Math.max(realVal, nc.meanSavings + 2.2 * nc.stdSavings, 10);
    for (var i = 0; i < vals.length; i++) {
      if (vals[i] < minV) minV = vals[i];
      if (vals[i] > maxV) maxV = vals[i];
    }
    var range = Math.max(10, maxV - minV);
    minV -= range * 0.08;
    maxV += range * 0.12;
    range = maxV - minV;

    var W = 920;
    var H = 148;
    var padL = 36;
    var padR = 36;
    var plotW = W - padL - padR;
    var axisY = 104;
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    var cAxis = isLight ? '#475569' : '#94a3b8';
    var cBand = isLight ? 'rgba(71,85,105,0.14)' : 'rgba(148,163,184,0.16)';
    var cDot = isLight ? '#475569' : '#94a3b8';
    var cReal = res.verdict === 'PASS' ? (isLight ? '#047857' : '#34d399') :
      (res.verdict === 'WARN' ? (isLight ? '#b45309' : '#fbbf24') : (isLight ? '#0369a1' : '#38bdf8'));

    function xOf(v) {
      return padL + ((v - minV) / range) * plotW;
    }

    var bandL = xOf(nc.meanSavings - 2 * nc.stdSavings);
    var bandR = xOf(nc.meanSavings + 2 * nc.stdSavings);
    var meanX = xOf(nc.meanSavings);
    var realX = xOf(realVal);

    var parts = [];
    parts.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      escHtml(tr('Primerjava MDL prihranka realne sekvence proti 20 dinukleotidnim surogatom', 'Comparison of real sequence MDL savings against 20 dinucleotide surrogates')) + '">');

    /* Shaded null +-2 sigma band */
    parts.push('<rect x="' + Math.max(padL, bandL).toFixed(1) + '" y="26" width="' +
      Math.max(4, Math.min(W - padR, bandR) - Math.max(padL, bandL)).toFixed(1) +
      '" height="78" rx="4" fill="' + cBand + '"/>');

    /* Mean line */
    parts.push('<line x1="' + meanX.toFixed(1) + '" y1="26" x2="' + meanX.toFixed(1) + '" y2="' + axisY + '" stroke="' + cAxis + '" stroke-dasharray="4 3" stroke-width="1.5"/>');
    parts.push('<text x="' + meanX.toFixed(1) + '" y="18" text-anchor="middle" fill="' + cAxis + '" font-family="ui-monospace,monospace" font-size="11">' +
      escHtml('Null μ=' + nc.meanSavings.toFixed(1) + ' b') + '</text>');

    /* Axis */
    parts.push('<line x1="' + padL + '" y1="' + axisY + '" x2="' + (W - padR) + '" y2="' + axisY + '" stroke="' + cAxis + '" stroke-width="1.2"/>');
    for (var ti = 0; ti <= 4; ti++) {
      var tv = minV + (ti * range) / 4;
      var tx = xOf(tv);
      parts.push('<line x1="' + tx.toFixed(1) + '" y1="' + axisY + '" x2="' + tx.toFixed(1) + '" y2="' + (axisY + 6) + '" stroke="' + cAxis + '"/>');
      parts.push('<text x="' + tx.toFixed(1) + '" y="' + (axisY + 21) + '" text-anchor="middle" fill="' + cAxis + '" font-family="ui-monospace,monospace" font-size="10">' + tv.toFixed(0) + ' b</text>');
    }
    parts.push('<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle" fill="' + cAxis + '" font-family="ui-monospace,monospace" font-size="10">' +
      escHtml(tr('Strukturni MDL prihranek nad Markov-1 (biti)', 'Structural MDL savings above Markov-1 (bits)')) + '</text>');

    /* Surrogate swarm dots (deterministic y jitter from index) */
    for (var j = 0; j < vals.length; j++) {
      var sx = xOf(vals[j]);
      var sy = 56 + ((j * 17) % 34);
      parts.push('<circle cx="' + sx.toFixed(1) + '" cy="' + sy + '" r="4.5" fill="' + cDot + '" fill-opacity="0.82"/>');
    }

    /* Real sequence vertical marker */
    parts.push('<line x1="' + realX.toFixed(1) + '" y1="24" x2="' + realX.toFixed(1) + '" y2="' + axisY + '" stroke="' + cReal + '" stroke-width="3"/>');
    parts.push('<circle cx="' + realX.toFixed(1) + '" cy="40" r="6.5" fill="' + cReal + '"/>');
    var lblAnchor = realX > W * 0.72 ? 'end' : (realX < W * 0.28 ? 'start' : 'middle');
    var lblX = lblAnchor === 'end' ? realX - 10 : (lblAnchor === 'start' ? realX + 10 : realX);
    parts.push('<text x="' + lblX.toFixed(1) + '" y="44" text-anchor="' + lblAnchor + '" fill="' + cReal + '" font-family="ui-monospace,monospace" font-size="12" font-weight="700">' +
      escHtml(tr('REAL: ', 'REAL: ') + realVal.toFixed(1) + ' b (Z=' + nc.zScore.toFixed(2) + ')') + '</text>');

    parts.push('</svg>');
    host.innerHTML = parts.join('');
  }

  function renderResult(res) {
    lastResult = res;
    var outBox = document.getElementById('scanner-output');
    if (!outBox) return;

    if (!res.ok) {
      outBox.innerHTML = '<div class="verdict-banner" data-verdict="WARN"><div class="verdict-title">' +
        escHtml(tr('Vnesi vsaj 12 čistih baz ACGT/U za analizo.', 'Enter at least 12 clean ACGT/U bases to analyze.')) +
        '</div></div>';
      return;
    }

    var p = res.parsed;
    var m = res.mdl;
    var nc = res.nullControl;
    var gcPct = (p.gcCount * 100 / p.windowLen).toFixed(1);

    /* Verdict copy */
    var vTitle = '';
    var vDesc = '';
    if (res.verdict === 'PASS') {
      vTitle = tr('STRUKTURA POTRJENA NAD DINUKLEOTIDNO KONTROLO', 'STRUCTURE CONFIRMED ABOVE DINUCLEOTIDE NULL');
      vDesc = tr(
        'Realna sekvenca prihrani ' + m.structSavingsBits.toFixed(1) + ' bitov nad Markov-1 (surogati: μ = ' + nc.meanSavings.toFixed(1) + ' ± ' + nc.stdSavings.toFixed(1) + ' b, Z = ' + nc.zScore.toFixed(2) + ', empirična p = ' + nc.pValue.toFixed(3) + '). Ponovitve/palindromi presegajo naključno dinukleotidno ozadje.',
        'Real sequence saves ' + m.structSavingsBits.toFixed(1) + ' bits above Markov-1 (surrogates: μ = ' + nc.meanSavings.toFixed(1) + ' ± ' + nc.stdSavings.toFixed(1) + ' b, Z = ' + nc.zScore.toFixed(2) + ', empirical p = ' + nc.pValue.toFixed(3) + '). Repeat/palindrome structure exceeds dinucleotide composition.'
      );
    } else if (res.verdict === 'WARN') {
      vTitle = tr('MEJNI STRUKTURNI SIGNAL (POTREBNA VEČJA KONTROLA)', 'BORDERLINE STRUCTURAL SIGNAL (NEEDS LARGER CONTROL)');
      vDesc = tr(
        'Prihranek ' + m.structSavingsBits.toFixed(1) + ' bitov je zmerno nad surogati (Z = ' + nc.zScore.toFixed(2) + ', p = ' + nc.pValue.toFixed(3) + '), vendar ne dosega strogega praga Z ≥ 2,0 in p ≤ 0,05.',
        'Savings of ' + m.structSavingsBits.toFixed(1) + ' bits sit moderately above surrogates (Z = ' + nc.zScore.toFixed(2) + ', p = ' + nc.pValue.toFixed(3) + '), below the strict Z ≥ 2.0 and p ≤ 0.05 gate.'
      );
    } else {
      vTitle = tr('BREZ LAŽNEGA ALARMA — SKLADNO Z DINUKLEOTIDNO NIČNO KONTROLO', 'NO FALSE ALARM — CONSISTENT WITH DINUCLEOTIDE NULL');
      vDesc = tr(
        'Realni MDL prihranek (' + m.structSavingsBits.toFixed(1) + ' b) se ne razlikuje pomembno od ' + nc.numSurrogates + ' dinukleotidno ohranjenih surogatov (μ = ' + nc.meanSavings.toFixed(1) + ' ± ' + nc.stdSavings.toFixed(1) + ' b, Z = ' + nc.zScore.toFixed(2) + ', p = ' + nc.pValue.toFixed(3) + '). Zaznani kratki motivi so pojasnjeni že s sestavo parov baz.',
        'Real MDL savings (' + m.structSavingsBits.toFixed(1) + ' b) do not significantly exceed ' + nc.numSurrogates + ' dinucleotide-preserving surrogates (μ = ' + nc.meanSavings.toFixed(1) + ' ± ' + nc.stdSavings.toFixed(1) + ' b, Z = ' + nc.zScore.toFixed(2) + ', p = ' + nc.pValue.toFixed(3) + '). Observed short motifs are explained by dinucleotide composition alone.'
      );
    }

    var vBanner = document.getElementById('verdict-banner');
    if (vBanner) {
      vBanner.setAttribute('data-verdict', res.verdict);
      vBanner.innerHTML = '<div><div class="verdict-title">' + escHtml(vTitle) + '</div><p class="verdict-desc">' + escHtml(vDesc) + '</p></div>' +
        '<span class="badge ' + (res.verdict === 'PASS' ? 'green' : (res.verdict === 'WARN' ? 'gold' : 'cyan')) + '" id="verdict-badge">' + escHtml(res.verdict) + ' · Z=' + nc.zScore.toFixed(2) + '</span>';
    }

    var metaEl = document.getElementById('seq-meta-summary');
    if (metaEl) {
      var phredTxt = p.meanPhred !== null ? (' · Phred Q̄=' + p.meanPhred.toFixed(1)) : '';
      var truncTxt = p.truncated ? tr(' (analizirano okno 1..' + p.windowLen + ' bp od ' + p.cleanLen + ' bp)', ' (analyzed window 1..' + p.windowLen + ' bp of ' + p.cleanLen + ' bp)') : '';
      metaEl.textContent = p.format + ' · ' + p.header + ' · ' + p.windowLen + ' bp' + truncTxt + ' · GC ' + gcPct + '%' +
        (p.ambiguousCount ? ' · N/ambig: ' + p.ambiguousCount : '') +
        (p.uConverted ? ' · RNA U→T: ' + p.uConverted : '') + phredTxt;
    }

    /* KPI cards */
    var kpiHost = document.getElementById('scanner-kpis');
    if (kpiHost) {
      var savPct = (m.totalSavingsBits * 100 / Math.max(1, m.rawBits)).toFixed(1);
      kpiHost.innerHTML = [
        { k: tr('8zDNA MDL cena', '8zDNA MDL Cost'), v: m.mdlBpb.toFixed(3) + ' bpb', s: m.mdlBits.toFixed(1) + ' b vs ' + m.rawBits + ' b raw (-' + savPct + '%)' },
        { k: tr('Strukturni prihranek Δ', 'Structural Δ vs M1'), v: (m.structSavingsBits >= 0 ? '+' : '') + m.structSavingsBits.toFixed(1) + ' b', s: 'Markov-1: ' + m.markov1Bpb.toFixed(3) + ' bpb' },
        { k: tr('Nična Z-ocena (N=' + nc.numSurrogates + ')', 'Null Z-Score (N=' + nc.numSurrogates + ')'), v: (nc.zScore >= 0 ? '+' : '') + nc.zScore.toFixed(2), s: tr('Empirična p = ', 'Empirical p = ') + nc.pValue.toFixed(3) + ' (min ' + (1 / (nc.numSurrogates + 1)).toFixed(3) + ')' },
        { k: tr('Palindromi & lasnice', 'Palindromes & Hairpins'), v: String(res.motifCounts.palindrome + res.motifCounts.inverted), s: res.motifCounts.palindrome + ' pal · ' + res.motifCounts.inverted + ' IR · ' + m.rcPtrCount + ' RC ptr' },
        { k: tr('Direktne & tandemske', 'Direct & Tandem'), v: String(res.motifCounts.direct + res.motifCounts.tandem), s: res.motifCounts.tandem + ' tan · ' + res.motifCounts.direct + ' dir · ' + m.dirPtrCount + ' ptr' },
        { k: tr('Dinukleotidna kontrola', 'Dinucleotide Invariant'), v: nc.dinucExactCount + '/' + nc.numSurrogates + ' OK', s: '16/16 parov · max |Δ| = ' + nc.maxDinucDelta }
      ].map(function (c) {
        return '<div class="kpi-card"><div class="kpi-k">' + escHtml(c.k) + '</div><div class="kpi-v">' + escHtml(c.v) + '</div><div class="kpi-s">' + escHtml(c.s) + '</div></div>';
      }).join('');
    }

    renderArcSVG(res);
    renderNullSVG(res);

    /* Dinucleotide exact preservation verification table */
    var dinucGrid = document.getElementById('dinuc-grid');
    if (dinucGrid) {
      dinucGrid.innerHTML = DINUCS.map(function (dn, idx) {
        var o = nc.origDinuc[idx];
        var s0 = nc.sampleSurrogateDinuc[idx];
        return '<div class="dinuc-cell"><span><strong>' + dn + '</strong></span><span>' + o + ' = ' + s0 + '</span></div>';
      }).join('');
    }

    /* Motif table (top 60 matching activeFilter) */
    var tbody = document.getElementById('motif-tbody');
    if (tbody) {
      var rows = [];
      for (var r = 0; r < res.motifs.length && rows.length < 60; r++) {
        var mo = res.motifs[r];
        if (activeFilter === 'pal' && mo.kind !== 'palindrome' && mo.kind !== 'inverted') continue;
        if (activeFilter === 'rep' && mo.kind !== 'direct' && mo.kind !== 'tandem') continue;
        var extra = mo.kind === 'inverted' ? ('loop ' + mo.loop + ' bp') :
          (mo.kind === 'palindrome' ? 'loop 0 bp' : ('Δ ' + mo.dist + ' bp'));
        rows.push('<tr>' +
          '<td><span class="badge ' + kindBadgeClass(mo.kind) + '">' + escHtml(kindLabel(mo.kind)) + '</span></td>' +
          '<td class="r">' + (mo.pos1 + 1) + '</td>' +
          '<td class="r">' + (mo.pos2 + 1) + '</td>' +
          '<td class="r">' + mo.len + ' bp</td>' +
          '<td class="r">' + escHtml(extra) + '</td>' +
          '<td><code>' + escHtml(mo.seq) + (mo.len > mo.seq.length ? '…' : '') + '</code></td>' +
          '</tr>');
      }
      if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="note">' + escHtml(tr('Ni najdenih motivov v izbranem filtru.', 'No motifs found in the active filter.')) + '</td></tr>';
      } else {
        tbody.innerHTML = rows.join('');
      }
    }

    var inspect = document.getElementById('motif-inspect');
    if (inspect) {
      inspect.textContent = tr(
        'Klikni ali izberi s tipkovnico kateri koli lok na diagramu za natančne koordinate in sekvenco motiva.',
        'Click or focus any arc on the diagram to inspect exact coordinates and motif sequence.'
      );
    }
  }

  function showMotifDetail(idx) {
    if (!lastResult || !lastResult.motifs[idx]) return;
    var m = lastResult.motifs[idx];
    var inspect = document.getElementById('motif-inspect');
    if (!inspect) return;
    inspect.textContent = '[' + kindLabel(m.kind) + '] pos1=' + (m.pos1 + 1) + '..' + (m.pos1 + m.armLen) +
      ' | pos2=' + (m.pos2 + 1) + '..' + (m.pos2 + m.armLen) +
      ' | len=' + m.len + ' bp' +
      (m.kind === 'inverted' ? (' | loop=' + m.loop + ' bp') : (m.dist ? (' | dist=' + m.dist + ' bp') : '')) +
      ' | 5\'-' + m.seq + '-3\'';
  }

  function buildExportObject(res) {
    return {
      tool: '8zDNA Biological FASTA/FASTQ Palindrome & Repeat MDL Scanner',
      version: 'WH-45-2026-12-25',
      deterministic_seed: res.seed,
      params: res.params,
      sequence: {
        format: res.parsed.format,
        header: res.parsed.header,
        record_count: res.parsed.recordCount,
        clean_bp: res.parsed.cleanLen,
        analyzed_window_bp: res.parsed.windowLen,
        truncated: res.parsed.truncated,
        gc_percent: Number((res.parsed.gcCount * 100 / Math.max(1, res.parsed.windowLen)).toFixed(3)),
        ambiguous_count: res.parsed.ambiguousCount,
        mean_phred: res.parsed.meanPhred !== null ? Number(res.parsed.meanPhred.toFixed(2)) : null
      },
      mdl: {
        raw_2bit_bits: res.mdl.rawBits,
        markov1_kt_bits: Number(res.mdl.markov1Bits.toFixed(4)),
        hybrid_mdl_bits: Number(res.mdl.mdlBits.toFixed(4)),
        structural_savings_bits: Number(res.mdl.structSavingsBits.toFixed(4)),
        total_savings_bits: Number(res.mdl.totalSavingsBits.toFixed(4)),
        mdl_bpb: Number(res.mdl.mdlBpb.toFixed(4)),
        direct_pointers: res.mdl.dirPtrCount,
        revcomp_pointers: res.mdl.rcPtrCount,
        covered_bp: res.mdl.coveredBp
      },
      null_control_altschul_erickson: {
        surrogates_n: res.nullControl.numSurrogates,
        dinucleotide_exact_preserved: res.nullControl.dinucExactCount + '/' + res.nullControl.numSurrogates,
        max_dinuc_delta: res.nullControl.maxDinucDelta,
        null_mean_savings_bits: Number(res.nullControl.meanSavings.toFixed(4)),
        null_std_savings_bits: Number(res.nullControl.stdSavings.toFixed(4)),
        z_score: Number(res.nullControl.zScore.toFixed(4)),
        empirical_p_value: Number(res.nullControl.pValue.toFixed(4)),
        verdict: res.verdict,
        dinuc_16_counts_original: Object.fromEntries(DINUCS.map(function (d, i) { return [d, res.nullControl.origDinuc[i]]; })),
        dinuc_16_counts_surrogate_0: Object.fromEntries(DINUCS.map(function (d, i) { return [d, res.nullControl.sampleSurrogateDinuc[i]]; }))
      },
      motif_counts: res.motifCounts,
      top_motifs: res.motifs.slice(0, 100)
    };
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function runFromUI() {
    var ta = document.getElementById('fasta-input');
    var minEl = document.getElementById('ctrl-minlen');
    var surEl = document.getElementById('ctrl-surrogates');
    if (!ta) return null;
    var minLen = minEl ? parseInt(minEl.value, 10) || 6 : 6;
    var numSur = surEl ? parseInt(surEl.value, 10) || 20 : 20;
    var res = analyzeSequence(ta.value, { minLen: minLen, numSurrogates: numSur });
    renderResult(res);
    return res;
  }

  function loadPreset(presetId) {
    var p = PRESETS[presetId];
    if (!p) return;
    activePresetId = presetId;
    var ta = document.getElementById('fasta-input');
    if (ta) ta.value = p.fasta;
    var descEl = document.getElementById('preset-desc');
    if (descEl) {
      descEl.innerHTML = '<span class="l-sl">' + escHtml(p.descSl) + '</span><span class="l-en">' + escHtml(p.descEn) + '</span>';
    }
    var pBtns = document.querySelectorAll('[data-preset]');
    for (var i = 0; i < pBtns.length; i++) {
      pBtns[i].setAttribute('aria-pressed', pBtns[i].getAttribute('data-preset') === presetId ? 'true' : 'false');
    }
    runFromUI();
  }

  function initScannerUI() {
    var ta = document.getElementById('fasta-input');
    if (!ta) return;

    var presetBtns = document.querySelectorAll('[data-preset]');
    for (var i = 0; i < presetBtns.length; i++) {
      presetBtns[i].addEventListener('click', function () {
        loadPreset(this.getAttribute('data-preset'));
      });
    }

    var runBtn = document.getElementById('btn-run-scan');
    if (runBtn) runBtn.addEventListener('click', runFromUI);

    var minEl = document.getElementById('ctrl-minlen');
    var surEl = document.getElementById('ctrl-surrogates');
    if (minEl) minEl.addEventListener('change', runFromUI);
    if (surEl) surEl.addEventListener('change', runFromUI);

    var filterBtns = document.querySelectorAll('[data-motif-filter]');
    for (var f = 0; f < filterBtns.length; f++) {
      filterBtns[f].addEventListener('click', function () {
        activeFilter = this.getAttribute('data-motif-filter') || 'all';
        for (var j = 0; j < filterBtns.length; j++) {
          filterBtns[j].setAttribute('aria-pressed', filterBtns[j] === this ? 'true' : 'false');
        }
        if (lastResult) renderResult(lastResult);
      });
    }

    var arcHost = document.getElementById('arc-svg-host');
    if (arcHost) {
      arcHost.addEventListener('click', function (ev) {
        var el = ev.target && ev.target.closest ? ev.target.closest('[data-motif-idx]') : null;
        if (el) showMotifDetail(parseInt(el.getAttribute('data-motif-idx'), 10));
      });
      arcHost.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          var el = ev.target && ev.target.closest ? ev.target.closest('[data-motif-idx]') : null;
          if (el) {
            ev.preventDefault();
            showMotifDetail(parseInt(el.getAttribute('data-motif-idx'), 10));
          }
        }
      });
    }

    var statusEl = document.getElementById('export-status');
    var jsonBtn = document.getElementById('btn-export-json');
    if (jsonBtn) {
      jsonBtn.addEventListener('click', function () {
        if (!lastResult || !lastResult.ok) return;
        var payload = JSON.stringify(buildExportObject(lastResult), null, 2);
        downloadFile('8zDNA_scan_' + activePresetId + '.json', payload, 'application/json;charset=utf-8');
        if (statusEl) statusEl.textContent = tr('JSON izvožen (' + payload.length + ' B).', 'JSON exported (' + payload.length + ' B).');
      });
    }

    var csvBtn = document.getElementById('btn-export-csv');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        if (!lastResult || !lastResult.ok) return;
        var lines = ['kind,pos1_1based,pos2_1based,len_bp,loop_bp,dist_bp,sequence'];
        for (var c = 0; c < lastResult.motifs.length; c++) {
          var mo = lastResult.motifs[c];
          lines.push([mo.kind, mo.pos1 + 1, mo.pos2 + 1, mo.len, mo.loop, mo.dist, mo.seq].join(','));
        }
        var csv = lines.join('\n');
        downloadFile('8zDNA_motifs_' + activePresetId + '.csv', csv, 'text/csv;charset=utf-8');
        if (statusEl) statusEl.textContent = tr('CSV izvožen (' + lastResult.motifs.length + ' motivov).', 'CSV exported (' + lastResult.motifs.length + ' motifs).');
      });
    }

    /* Run default Hairpin preset on startup */
    loadPreset('hairpin');
  }

  /* ---------- Manifest Live Search & Category Filter ---------- */
  function initManifestFilter() {
    var search = document.getElementById('manifest-search');
    var tbody = document.getElementById('manifest-tbody');
    if (!search || !tbody) return;
    var activeCat = 'ALL';
    var catBtns = document.querySelectorAll('[data-manifest-cat]');
    var countEl = document.getElementById('manifest-count');

    function applyFilter() {
      var q = (search.value || '').trim().toLowerCase();
      var rows = tbody.querySelectorAll('tr');
      var shown = 0;
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var cat = r.getAttribute('data-cat') || '';
        var txt = (r.textContent || '').toLowerCase();
        var ok = (activeCat === 'ALL' || cat === activeCat) && (!q || txt.indexOf(q) !== -1);
        r.hidden = !ok;
        if (ok) shown++;
      }
      if (countEl) countEl.textContent = shown + ' / ' + rows.length;
    }

    search.addEventListener('input', applyFilter);
    for (var i = 0; i < catBtns.length; i++) {
      catBtns[i].addEventListener('click', function () {
        activeCat = this.getAttribute('data-manifest-cat') || 'ALL';
        for (var j = 0; j < catBtns.length; j++) {
          catBtns[j].setAttribute('aria-pressed', catBtns[j] === this ? 'true' : 'false');
        }
        applyFilter();
      });
    }
    applyFilter();
  }

  function boot() {
    initSharedChrome();
    initScannerUI();
    initManifestFilter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  global.AI8DNAScanner = {
    DINUCS: DINUCS,
    PRESETS: PRESETS,
    parseInput: parseInput,
    countDinucleotides: countDinucleotides,
    dinucEqual: dinucEqual,
    dinucMaxDiff: dinucMaxDiff,
    shuffleDinucleotideExact: shuffleDinucleotideExact,
    findMotifsExact: findMotifsExact,
    computeMDLCost: computeMDLCost,
    analyzeSequence: analyzeSequence,
    buildExportObject: buildExportObject,
    loadPreset: loadPreset,
    runFromUI: runFromUI,
    getLastResult: function () { return lastResult; }
  };
})(window);
