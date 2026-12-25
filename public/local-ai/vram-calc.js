"use strict";

/*
 * Consumer GPU VRAM, KV-Cache & MoE Offload Calculator
 * Deterministic physical memory & bandwidth-roofline estimator for local GGUF / MoE LLMs.
 * Zero inline styles, zero external dependencies — strict CSP (script-src 'self'; style-src 'self').
 */
(function () {
  const rootEl = document.getElementById("vram-calc-app");
  if (!rootEl) return;

  const GIB = 1024 * 1024 * 1024;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const GPUS = {
    rtx3080_8g: {
      id: "rtx3080_8g",
      labelSl: "RTX 3080 Laptop · 8 GB (varovalka ≤ 7,20 GiB)",
      labelEn: "RTX 3080 Laptop · 8 GB (guard ≤ 7.20 GiB)",
      vramGib: 8.0,
      guardGib: 7.2,
      bwGbs: 384,
      noteSl: "Potrošniški 8 GB prenosnik (Razer RTX 3080 · 8.192 MiB · 384 GB/s · meja ≤ 7,20 GiB).",
      noteEn: "Consumer 8 GB laptop GPU (Razer RTX 3080 · 8,192 MiB · 384 GB/s · guard ≤ 7.20 GiB)."
    },
    gpu_12g: {
      id: "gpu_12g",
      labelSl: "Potrošniški 12 GB GPU (varovalka ≤ 10,80 GiB)",
      labelEn: "Consumer 12 GB GPU (guard ≤ 10.80 GiB)",
      vramGib: 12.0,
      guardGib: 10.8,
      bwGbs: 504,
      noteSl: "Srednji 12 GB namizni/prenosni razred (504 GB/s · 90 % varovalka ≤ 10,80 GiB).",
      noteEn: "Mid-tier 12 GB desktop/laptop class (504 GB/s · 90% guard ≤ 10.80 GiB)."
    },
    gpu_16g: {
      id: "gpu_16g",
      labelSl: "Potrošniški 16 GB GPU (varovalka ≤ 14,40 GiB)",
      labelEn: "Consumer 16 GB GPU (guard ≤ 14.40 GiB)",
      vramGib: 16.0,
      guardGib: 14.4,
      bwGbs: 672,
      noteSl: "Višji 16 GB razred (672 GB/s · 90 % varovalka ≤ 14,40 GiB).",
      noteEn: "Upper 16 GB class (672 GB/s · 90% guard ≤ 14.40 GiB)."
    },
    rtx5090_24g: {
      id: "rtx5090_24g",
      labelSl: "RTX 5090 Laptop · 24 GB (trda varovalka ≤ 21,50 GiB)",
      labelEn: "RTX 5090 Laptop · 24 GB (hard guard ≤ 21.50 GiB)",
      vramGib: 24.46,
      guardGib: 21.5,
      bwGbs: 896,
      noteSl: "HP OMEN MAX 16 (24,46 GiB fizičnega VRAM · 896 GB/s · trda varovalka ≤ 21,50 GiB proti OOM/TDR).",
      noteEn: "HP OMEN MAX 16 (24.46 GiB physical VRAM · 896 GB/s · hard guard ≤ 21.50 GiB against OOM/TDR)."
    },
    custom: {
      id: "custom",
      labelSl: "Poljuben GPU (ročni vnos VRAM / pasovne širine)",
      labelEn: "Custom GPU (manual VRAM / bandwidth)",
      vramGib: 24.0,
      guardGib: 21.5,
      bwGbs: 768,
      noteSl: "Lastna konfiguracija GPU — privzeto priporočena varovalka ≤ 90 % fizičnega VRAM.",
      noteEn: "Custom GPU profile — recommended safety guard ≤ 90% of physical VRAM."
    }
  };

  const QUANTS = {
    bf16: {
      id: "bf16",
      labelSl: "BF16 / FP16 (16,00 bpw — surove uteži)",
      labelEn: "BF16 / FP16 (16.00 bpw — raw weights)",
      bpw: 16.0,
      effMult: 0.78
    },
    q8_0: {
      id: "q8_0",
      labelSl: "GGUF Q8_0 (8,50 bpw — skoraj brezizgubno)",
      labelEn: "GGUF Q8_0 (8.50 bpw — near-lossless)",
      bpw: 8.5,
      effMult: 0.76
    },
    q4_k_m: {
      id: "q4_k_m",
      labelSl: "GGUF Q4_K_M (4,85 bpw — uravnotežen 4-bit)",
      labelEn: "GGUF Q4_K_M (4.85 bpw — balanced 4-bit)",
      bpw: 4.85,
      effMult: 0.72
    },
    q4_0: {
      id: "q4_0",
      labelSl: "GGUF Q4_0 (4,50 bpw — QAT / CUDA mul_mat_id)",
      labelEn: "GGUF Q4_0 (4.50 bpw — QAT / CUDA mul_mat_id)",
      bpw: 4.5,
      effMult: 0.73
    },
    iq3_m: {
      id: "iq3_m",
      labelSl: "GGUF IQ3_M (3,65 bpw — kalibriran 3-bit)",
      labelEn: "GGUF IQ3_M (3.65 bpw — calibrated 3-bit)",
      bpw: 3.65,
      effMult: 0.64
    },
    iq2_m: {
      id: "iq2_m",
      labelSl: "GGUF IQ2_M (2,85 bpw — kompaktni 2-bit)",
      labelEn: "GGUF IQ2_M (2.85 bpw — compact 2-bit)",
      bpw: 2.85,
      effMult: 0.56
    },
    asym_1_5b: {
      id: "asym_1_5b",
      labelSl: "1,5-bit / ASYM MoE (2,15 bpw ef. — FP32 router + Q4 attn)",
      labelEn: "1.5-bit / ASYM MoE (2.15 bpw eff. — FP32 router + Q4 attn)",
      bpw: 2.15,
      effMult: 0.44
    }
  };

  const KV_TYPES = {
    fp16: { id: "fp16", labelSl: "FP16 (2,00 B/el · polna natančnost)", labelEn: "FP16 (2.00 B/elem · full precision)", bytes: 2.0 },
    q8_0: { id: "q8_0", labelSl: "Q8_0 (1,06 B/el · priporočeno)", labelEn: "Q8_0 (1.06 B/elem · recommended)", bytes: 1.0625 },
    q4_0: { id: "q4_0", labelSl: "Q4_0 (0,56 B/el · maks. prihranek)", labelEn: "Q4_0 (0.56 B/elem · max savings)", bytes: 0.5625 }
  };

  const PRESETS = {
    "qwen35-9b": {
      id: "qwen35-9b",
      nameSl: "AI8-Qwen3.5-9B Q4_K_M (Razer 8 GB)",
      nameEn: "AI8-Qwen3.5-9B Q4_K_M (Razer 8 GB)",
      gpu: "rtx3080_8g",
      quant: "q4_k_m",
      totalB: 9.0,
      activeB: 9.0,
      ctx: 8192,
      kv: "q8_0",
      layers: 36,
      kvHeads: 8,
      headDim: 128,
      swaFactor: 0.7,
      engine: "gguf",
      autoOffload: false,
      bnb3dRisk: false,
      enOnlySlCollapse: false,
      verifiedSl: "Verificirano (Faza B Razer · 2026-12-24): 5,22 GiB (5.226 MiB) mirni / 5,61 GiB (5.743 MiB) delovni VRAM na RTX 3080 8 GB, 40,55 tok/s (73,3 tok/s na RTX 5090), slepi R4 #1: 659,5/800 (82,44/100; SL 85,12 / EN 79,75), EOS 8/8.",
      verifiedEn: "Verified (Phase B Razer · 2026-12-24): 5.22 GiB (5,226 MiB) steady / 5.61 GiB (5,743 MiB) active VRAM on RTX 3080 8 GB, 40.55 tok/s (73.3 tok/s on RTX 5090), blind R4 #1: 659.5/800 (82.44/100; SL 85.12 / EN 79.75), EOS 8/8."
    },
    "gams3-moe-v3": {
      id: "gams3-moe-v3",
      nameSl: "AI8-GaMS3-MoE v3 (4×12B · 52,39 tok/s)",
      nameEn: "AI8-GaMS3-MoE v3 (4×12B · 52.39 tok/s)",
      gpu: "rtx5090_24g",
      quant: "q4_0",
      totalB: 37.3,
      activeB: 20.26,
      ctx: 8192,
      kv: "q8_0",
      layers: 48,
      kvHeads: 8,
      headDim: 256,
      swaFactor: 0.35,
      engine: "gguf",
      autoOffload: false,
      bnb3dRisk: true,
      enOnlySlCollapse: false,
      verifiedSl: "Verificirano (M2 CUDA mul_mat_id · 2026-12-22): 19,52 GiB uteži, vrh 20,84 GiB (≤ 21,50 GiB) na RTX 5090, Top-2 = 52,39 tok/s (TTFT 0,55 s) / Top-1 = 78,57 tok/s (TTFT 0,42 s), 4/4 pasti, 12/12 Skills JSON; pošten R4 HOLD na rubriki (55,6–63,8/100 proti Cvetka R2 95,0/100), EOS 12/12.",
      verifiedEn: "Verified (M2 CUDA mul_mat_id · 2026-12-22): 19.52 GiB weights, peak 20.84 GiB (≤ 21.50 GiB) on RTX 5090, Top-2 = 52.39 tok/s (TTFT 0.55 s) / Top-1 = 78.57 tok/s (TTFT 0.42 s), 4/4 traps, 12/12 Skills JSON; honest R4 HOLD on rubric (55.6–63.8/100 vs Cvetka R2 95.0/100), EOS 12/12."
    },
    "qwen3-4b-bf16": {
      id: "qwen3-4b-bf16",
      nameSl: "Qwen3-4B BF16 (8zAI-Mirror F2.5)",
      nameEn: "Qwen3-4B BF16 (8zAI-Mirror F2.5)",
      gpu: "rtx5090_24g",
      quant: "bf16",
      totalB: 4.0,
      activeB: 4.0,
      ctx: 8192,
      kv: "fp16",
      layers: 36,
      kvHeads: 8,
      headDim: 128,
      swaFactor: 1.0,
      engine: "gguf",
      autoOffload: false,
      bnb3dRisk: false,
      enOnlySlCollapse: false,
      verifiedSl: "Verificirano (8zAI-Mirror F2.5 · 2026-12-25 · N=360 slepih nalog): ~9,9–10,1 GiB VRAM na RTX 5090; Gate-4 Direct v05 dvigne PairPass 32,78 % → 73,33 % (+40,55 pp), 30 % proračun Hybrid_L1_L0 doseže 52,22 % PairPass pri R→W = 0/108 (0,00 %) in −32,0 % žetonov (AUROC 0,8787, R2.2 0-Float 3.600/3.600 PASS).",
      verifiedEn: "Verified (8zAI-Mirror F2.5 · 2026-12-25 · N=360 blind tasks): ~9.9–10.1 GiB VRAM on RTX 5090; Gate-4 Direct v05 lifts PairPass 32.78% → 73.33% (+40.55 pp), 30% budget Hybrid_L1_L0 achieves 52.22% PairPass with R→W = 0/108 (0.00%) and −32.0% tokens (AUROC 0.8787, R2.2 0-Float 3,600/3,600 PASS)."
    },
    "qwen4-35b-a3b": {
      id: "qwen4-35b-a3b",
      nameSl: "Qwen4-35B-A3B (1,5-bit · EN-only R4!)",
      nameEn: "Qwen4-35B-A3B (1.5-bit · EN-only R4!)",
      gpu: "rtx5090_24g",
      quant: "asym_1_5b",
      totalB: 35.0,
      activeB: 3.0,
      ctx: 16384,
      kv: "q8_0",
      layers: 40,
      kvHeads: 4,
      headDim: 128,
      swaFactor: 1.0,
      engine: "gguf",
      autoOffload: false,
      bnb3dRisk: true,
      enOnlySlCollapse: true,
      verifiedSl: "Poštena R4 opomba (8zAI · Dec 2026): Qwen4-35B-A3B pri ~1,5-bit/SLIM (9,53 GiB, ~85 tok/s, 78,45/100) deluje dobro v angleščini (EN), v slovenščini (SL) pa pri ekstremni 1,5-bitni kvantizaciji kolapsira! Za SL uporabi kalibrirane GGUF modele (AI8-Qwen3.5-9B, GaMS3-12B/27B ali Qwen4-35B-A3B UD-Q4_K_M pri 17,75 GiB).",
      verifiedEn: "Honest R4 note (8zAI · Dec 2026): Qwen4-35B-A3B at ~1.5-bit/SLIM (9.53 GiB, ~85 tok/s, 78.45/100) performs well in English (EN), but collapses in Slovenian (SL) under extreme 1.5-bit quantization! For SL, use calibrated GGUF models (AI8-Qwen3.5-9B, GaMS3-12B/27B, or Qwen4-35B-A3B UD-Q4_K_M at 17.75 GiB)."
    },
    "gemma4-26b-a4b": {
      id: "gemma4-26b-a4b",
      nameSl: "Gemma-4-26B-A4B (MoE · 3D BnB past!)",
      nameEn: "Gemma-4-26B-A4B (MoE · 3D BnB trap!)",
      gpu: "rtx5090_24g",
      quant: "q4_k_m",
      totalB: 25.23,
      activeB: 4.0,
      ctx: 16384,
      kv: "q8_0",
      layers: 30,
      kvHeads: 8,
      headDim: 256,
      swaFactor: 0.35,
      engine: "gguf",
      autoOffload: false,
      bnb3dRisk: true,
      enOnlySlCollapse: false,
      verifiedSl: "Verificirano (8zLLM + 8zAI): GGUF 13,45 GiB (100 % GPU ~15,7 GiB pri 16k ctx na RTX 5090; 6,18 GiB hibridni RAM-offload na RTX 3080 8 GB pri 4,62 tok/s). POZOR: PyTorch + BitsAndBytes 4-bit preskoči 3D nn.Parameter MoE eksperte → ~50–60 GiB BF16, 99 % Commit in nvlddmkm Event 153!",
      verifiedEn: "Verified (8zLLM + 8zAI): GGUF 13.45 GiB (100% GPU ~15.7 GiB at 16k ctx on RTX 5090; 6.18 GiB hybrid RAM offload on RTX 3080 8 GB at 4.62 tok/s). WARNING: PyTorch + BitsAndBytes 4-bit skips 3D nn.Parameter MoE experts → ~50–60 GiB BF16, 99% Commit and nvlddmkm Event 153!"
    }
  };

  const state = {
    presetId: "qwen35-9b",
    gpu: "rtx3080_8g",
    customVram: 24.0,
    customGuard: 21.5,
    customBw: 768,
    quant: "q4_k_m",
    totalB: 9.0,
    activeB: 9.0,
    ctx: 8192,
    kv: "q8_0",
    engine: "gguf",
    autoOffload: false,
    layers: 36,
    kvHeads: 8,
    headDim: 128,
    swaFactor: 0.7
  };

  function lang() {
    return document.documentElement.dataset.language === "en" ? "en" : "sl";
  }
  function isEn() { return lang() === "en"; }
  function loc() { return isEn() ? "en-GB" : "sl-SI"; }
  function fmt(n, digits) {
    return new Intl.NumberFormat(loc(), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(n);
  }

  function estimateGeometry(activeB) {
    const layers = Math.max(16, Math.min(80, Math.round(24 + 12 * Math.log2(Math.max(1, activeB / 2)))));
    const kvHeads = activeB <= 5 ? 4 : 8;
    const headDim = 128;
    return { layers, kvHeads, headDim, swaFactor: 1.0 };
  }

  function computeModel() {
    const gpuBase = GPUS[state.gpu] || GPUS.rtx5090_24g;
    const vramGib = state.gpu === "custom" ? Math.max(4, Math.min(192, Number(state.customVram) || 24)) : gpuBase.vramGib;
    const guardGib = state.gpu === "custom"
      ? Math.max(3, Math.min(vramGib, Number(state.customGuard) || +(vramGib * 0.9).toFixed(2)))
      : gpuBase.guardGib;
    const bwGbs = state.gpu === "custom" ? Math.max(64, Math.min(4000, Number(state.customBw) || 768)) : gpuBase.bwGbs;

    const q = QUANTS[state.quant] || QUANTS.q4_k_m;
    const kv = KV_TYPES[state.kv] || KV_TYPES.q8_0;
    const totalB = Math.max(0.5, Math.min(200, Number(state.totalB) || 9.0));
    const activeB = Math.max(0.5, Math.min(totalB, Number(state.activeB) || totalB));
    const ctx = Math.max(1024, Math.min(131072, Number(state.ctx) || 8192));
    const isMoE = activeB < totalB * 0.95;

    const geom = state.presetId && PRESETS[state.presetId]
      ? PRESETS[state.presetId]
      : estimateGeometry(activeB);

    // 3D nn.Parameter MoE trap in BitsAndBytes 4-bit:
    // Fused 3D expert tensors are skipped by BnB NF4 and stay in BF16 (~16 bpw)!
    const bnbMoETrapTriggered = state.engine === "bnb4_pytorch" && isMoE;
    let effectiveBpw = q.bpw;
    if (state.engine === "bnb4_pytorch") {
      if (isMoE) {
        // Dense/attention ~15% at 4.5 bpw, 85% fused 3D expert weights stuck in BF16 (16 bpw)
        effectiveBpw = 0.15 * 4.5 + 0.85 * 16.0;
      } else {
        // Dense NF4 + double quant ~4.65 bpw
        effectiveBpw = Math.min(q.bpw, 4.65);
      }
    }

    const weightsGib = (totalB * 1e9 * (effectiveBpw / 8)) / GIB;
    const kvBytesTotal = 2 * geom.layers * geom.kvHeads * geom.headDim * ctx * kv.bytes * geom.swaFactor;
    const kvGib = kvBytesTotal / GIB;
    const bufferGib = (state.engine === "bnb4_pytorch" ? 0.95 : 0.35) + 0.03 * Math.sqrt(activeB) + (ctx / 32768) * 0.25;

    const totalRequiredGib = weightsGib + kvGib + bufferGib;
    const safeLimitGib = Math.min(guardGib, vramGib * 0.9);

    let gpuWeightsGib = weightsGib;
    let ramOffloadGib = 0;
    if (state.autoOffload && !bnbMoETrapTriggered && totalRequiredGib > safeLimitGib) {
      const availForWeights = Math.max(0, safeLimitGib - kvGib - bufferGib);
      gpuWeightsGib = Math.min(weightsGib, availForWeights);
      ramOffloadGib = Math.max(0, weightsGib - gpuWeightsGib);
    }

    const gpuUsedGib = gpuWeightsGib + kvGib + bufferGib;
    const vramPct = (gpuUsedGib / vramGib) * 100;
    const headroomToGuardGib = guardGib - gpuUsedGib;
    const headroomToPhysGib = vramGib - gpuUsedGib;
    const offloadFrac = weightsGib > 0 ? ramOffloadGib / weightsGib : 0;

    // Traffic-light status:
    // RED if > hard guard OR > 90% physical VRAM OR BnB 3D MoE trap triggered
    // YELLOW if RAM offload > 0 OR tight margin (< 1.0 GiB to guard or >= 78% VRAM)
    // GREEN otherwise
    let status = "green";
    if (bnbMoETrapTriggered || gpuUsedGib > guardGib || vramPct > 90.0) {
      status = "red";
    } else if (ramOffloadGib > 0.01 || headroomToGuardGib < 1.0 || vramPct >= 78.0) {
      status = "yellow";
    }

    // Bandwidth-roofline tok/s model (decode, batch=1, average 50% context occupancy)
    const activeWeightsGb = (activeB * 1e9 * (effectiveBpw / 8)) / 1e9;
    const kvReadGb = kvGib * 1.073741824 * 0.5;
    const moePenalty = isMoE ? 0.84 : 1.0;
    const bnbPenalty = state.engine === "bnb4_pytorch" ? 0.42 : 1.0;
    const effGpuBw = bwGbs * q.effMult * moePenalty * bnbPenalty;
    const effRamBw = isMoE ? 38.0 : 48.0; // DDR5 + PCIe transfer ceiling for offloaded weights

    const gpuBytesPerTok = activeWeightsGb * (1 - offloadFrac) + kvReadGb;
    const ramBytesPerTok = activeWeightsGb * offloadFrac;
    const tGpu = gpuBytesPerTok / Math.max(1, effGpuBw);
    const tRam = ramBytesPerTok / effRamBw;
    const latencyFloor = 0.0028 + (isMoE ? 0.0018 : 0);
    const estTokS = status === "red" && !state.autoOffload && gpuUsedGib > vramGib
      ? 0
      : 1 / (tGpu + tRam + latencyFloor);

    const preset = state.presetId ? PRESETS[state.presetId] : null;
    const enOnlyWarn = (preset && preset.enOnlySlCollapse) || (state.quant === "asym_1_5b" && isMoE);

    return {
      gpuId: state.gpu,
      gpuLabel: isEn() ? gpuBase.labelEn : gpuBase.labelSl,
      vramGib,
      guardGib,
      bwGbs,
      quantId: state.quant,
      quantLabel: isEn() ? q.labelEn : q.labelSl,
      effectiveBpw,
      totalB,
      activeB,
      isMoE,
      ctx,
      kvId: state.kv,
      engine: state.engine,
      autoOffload: state.autoOffload,
      bnbMoETrapTriggered,
      enOnlyWarn,
      weightsGib,
      gpuWeightsGib,
      kvGib,
      bufferGib,
      ramOffloadGib,
      offloadFrac,
      totalRequiredGib,
      gpuUsedGib,
      vramPct,
      headroomToGuardGib,
      headroomToPhysGib,
      status,
      estTokS,
      preset
    };
  }

  function el(id) { return document.getElementById(id); }

  function renderSvgBar(res) {
    const svg = el("vram-bar-svg");
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const W = 800;
    const H = 56;
    const barY = 12;
    const barH = 26;
    const scaleMax = Math.max(res.vramGib, res.gpuUsedGib * 1.05);
    const px = (gib) => Math.max(0, Math.min(W, (gib / scaleMax) * W));

    const bg = document.createElementNS(SVG_NS, "rect");
    bg.setAttribute("x", "0");
    bg.setAttribute("y", String(barY));
    bg.setAttribute("width", String(W));
    bg.setAttribute("height", String(barH));
    bg.setAttribute("rx", "6");
    bg.setAttribute("class", "vbar-bg");
    svg.appendChild(bg);

    let cursor = 0;
    const segs = [
      { gib: res.gpuWeightsGib, cls: res.bnbMoETrapTriggered ? "vbar-danger" : "vbar-weights" },
      { gib: res.kvGib, cls: "vbar-kv" },
      { gib: res.bufferGib, cls: "vbar-buf" }
    ];
    for (const s of segs) {
      const w = px(cursor + s.gib) - px(cursor);
      if (w > 0.5) {
        const r = document.createElementNS(SVG_NS, "rect");
        r.setAttribute("x", px(cursor).toFixed(2));
        r.setAttribute("y", String(barY));
        r.setAttribute("width", w.toFixed(2));
        r.setAttribute("height", String(barH));
        r.setAttribute("class", s.cls);
        svg.appendChild(r);
      }
      cursor += s.gib;
    }

    // Physical VRAM limit line (if scaleMax > vramGib)
    const physX = px(res.vramGib);
    const physLine = document.createElementNS(SVG_NS, "line");
    physLine.setAttribute("x1", physX.toFixed(2));
    physLine.setAttribute("x2", physX.toFixed(2));
    physLine.setAttribute("y1", "4");
    physLine.setAttribute("y2", "44");
    physLine.setAttribute("class", "vbar-phys-line");
    svg.appendChild(physLine);

    // Hard Guard line (21.50 GiB on 5090 or 90% guard)
    const guardX = px(res.guardGib);
    const guardLine = document.createElementNS(SVG_NS, "line");
    guardLine.setAttribute("x1", guardX.toFixed(2));
    guardLine.setAttribute("x2", guardX.toFixed(2));
    guardLine.setAttribute("y1", "2");
    guardLine.setAttribute("y2", "46");
    guardLine.setAttribute("class", "vbar-guard-line");
    svg.appendChild(guardLine);

    const guardLbl = document.createElementNS(SVG_NS, "text");
    guardLbl.setAttribute("x", Math.min(W - 8, Math.max(8, guardX)).toFixed(2));
    guardLbl.setAttribute("y", "54");
    guardLbl.setAttribute("text-anchor", guardX > W * 0.78 ? "end" : "middle");
    guardLbl.setAttribute("class", "vbar-guard-text");
    guardLbl.textContent = (isEn() ? "Guard " : "Varovalka ") + fmt(res.guardGib, 2) + " GiB";
    svg.appendChild(guardLbl);

    svg.setAttribute(
      "aria-label",
      (isEn()
        ? `GPU VRAM bar: ${fmt(res.gpuUsedGib, 2)} GiB used of ${fmt(res.vramGib, 2)} GiB physical (guard ${fmt(res.guardGib, 2)} GiB)`
        : `Graf VRAM: ${fmt(res.gpuUsedGib, 2)} GiB porabe od ${fmt(res.vramGib, 2)} GiB fizičnega (varovalka ${fmt(res.guardGib, 2)} GiB)`)
    );
  }

  function buildExportPayload(res) {
    return {
      schema: "ai8-vram-moe-calc-v1",
      generated_at: new Date().toISOString(),
      preset: res.preset ? res.preset.id : "custom",
      gpu: {
        id: res.gpuId,
        vram_gib: Number(res.vramGib.toFixed(2)),
        hard_guard_gib: Number(res.guardGib.toFixed(2)),
        bandwidth_gbs: res.bwGbs
      },
      model: {
        total_params_b: Number(res.totalB.toFixed(2)),
        active_params_b: Number(res.activeB.toFixed(2)),
        architecture: res.isMoE ? "MoE" : "Dense",
        quantization: res.quantId,
        effective_bpw: Number(res.effectiveBpw.toFixed(2)),
        context_tokens: res.ctx,
        kv_quant: res.kvId,
        runtime_engine: res.engine,
        auto_offload_ram: res.autoOffload
      },
      breakdown_gib: {
        weights_total: Number(res.weightsGib.toFixed(2)),
        weights_gpu: Number(res.gpuWeightsGib.toFixed(2)),
        kv_cache: Number(res.kvGib.toFixed(2)),
        compute_buffer: Number(res.bufferGib.toFixed(2)),
        ram_offload: Number(res.ramOffloadGib.toFixed(2)),
        gpu_vram_used: Number(res.gpuUsedGib.toFixed(2)),
        headroom_to_guard: Number(res.headroomToGuardGib.toFixed(2))
      },
      verdict: {
        status: res.status.toUpperCase(),
        vram_utilization_pct: Number(res.vramPct.toFixed(1)),
        est_decode_tok_s: Number(res.estTokS.toFixed(1)),
        bnb_3d_moe_trap: res.bnbMoETrapTriggered,
        en_only_sl_collapse_warning: res.enOnlyWarn
      }
    };
  }

  function buildMarkdown(res) {
    const en = isEn();
    const statusText = res.status === "red"
      ? (en ? "RED — OOM / TDR RISK" : "RDEČE — TVEGANJE OOM / TDR")
      : res.status === "yellow"
        ? (en ? "YELLOW — TIGHT / RAM OFFLOAD" : "RUMENO — TESNO / OFFLOAD V RAM")
        : (en ? "GREEN — SAFE 100% GPU" : "ZELENO — VARNO 100 % GPU");
    const lines = [
      en ? "# AI8 Local-AI VRAM, KV-Cache & MoE Report" : "# AI8 Local-AI poročilo: VRAM, KV-predpomnilnik & MoE",
      "",
      `- **${en ? "Status" : "Stanje"}:** ${statusText} (${fmt(res.gpuUsedGib, 2)} / ${fmt(res.vramGib, 2)} GiB · ${fmt(res.vramPct, 1)} % · ${en ? "Guard" : "Varovalka"} ≤ ${fmt(res.guardGib, 2)} GiB)`,
      `- **GPU:** ${res.gpuLabel} (${res.bwGbs} GB/s)`,
      `- **${en ? "Model" : "Model"}:** ${fmt(res.totalB, 2)}B ${en ? "total" : "skupaj"} / ${fmt(res.activeB, 2)}B ${en ? "active" : "aktivnih"} (${res.isMoE ? "MoE" : "Dense"}) · ${res.quantLabel} (${fmt(res.effectiveBpw, 2)} bpw)`,
      `- **${en ? "Context & KV" : "Kontekst in KV"}:** ${res.ctx.toLocaleString("en-US")} tok · KV \`${res.kvId}\` · ${en ? "Engine" : "Pogon"} \`${res.engine}\``,
      "",
      en ? "| Component | GiB |" : "| Komponenta | GiB |",
      "|---|---:|",
      `| ${en ? "Weights on GPU" : "Uteži na GPU"} | ${fmt(res.gpuWeightsGib, 2)} |`,
      `| KV-Cache | ${fmt(res.kvGib, 2)} |`,
      `| ${en ? "Compute & workspace buffer" : "Delovni medpomnilnik"} | ${fmt(res.bufferGib, 2)} |`,
      `| **${en ? "Total GPU VRAM" : "Skupaj GPU VRAM"}** | **${fmt(res.gpuUsedGib, 2)}** |`,
      `| ${en ? "Offload to System RAM" : "Preliv v sistemski RAM"} | ${fmt(res.ramOffloadGib, 2)} |`,
      `| ${en ? "Headroom to Hard Guard" : "Rezerva do varovalke"} | ${fmt(res.headroomToGuardGib, 2)} |`,
      "",
      `- **${en ? "Estimated decode speed" : "Ocena hitrosti dekodiranja"}:** ${res.estTokS > 0 ? fmt(res.estTokS, 1) + " tok/s" : "OOM (0 tok/s)"}`
    ];
    if (res.isMoE) {
      lines.push(`- **3D \`nn.Parameter\` MoE ${en ? "Warning" : "Opozorilo"}:** ${en ? "BitsAndBytes 4-bit skips 3D expert tensors (~50–60 GiB BF16 load, 99% Commit, nvlddmkm Event 153). Use native GGUF or enforce allocated ≤ 21.5 GiB post-load guard." : "BitsAndBytes 4-bit preskoči 3D ekspertne tenzorje (~50–60 GiB BF16, 99 % Commit, nvlddmkm Event 153). Uporabi nativni GGUF ali trdo preverbo allocated ≤ 21,5 GiB."}`);
    }
    if (res.enOnlyWarn) {
      lines.push(`- **R4 EN/SL:** ${en ? "1.5-bit MoE works in EN but collapses in SL — use calibrated GGUF models for Slovenian." : "1,5-bitni MoE deluje v EN, v SL pa kolapsira — za slovenščino uporabi kalibrirane GGUF modele."}`);
    }
    return lines.join("\n");
  }

  let lastExportMode = "json";

  function syncSelectLabels() {
    const gpuSel = el("vc-gpu");
    if (gpuSel) {
      for (const opt of gpuSel.options) {
        const g = GPUS[opt.value];
        if (g) opt.textContent = isEn() ? g.labelEn : g.labelSl;
      }
    }
    const qSel = el("vc-quant");
    if (qSel) {
      for (const opt of qSel.options) {
        const q = QUANTS[opt.value];
        if (q) opt.textContent = isEn() ? q.labelEn : q.labelSl;
      }
    }
    const kvSel = el("vc-kv");
    if (kvSel) {
      for (const opt of kvSel.options) {
        const k = KV_TYPES[opt.value];
        if (k) opt.textContent = isEn() ? k.labelEn : k.labelSl;
      }
    }
    const engSel = el("vc-engine");
    if (engSel && engSel.options.length >= 2) {
      engSel.options[0].textContent = isEn() ? "GGUF / llama.cpp (Native GPU Inference)" : "GGUF / llama.cpp (nativni GPU pogon)";
      engSel.options[1].textContent = isEn() ? "PyTorch + BitsAndBytes 4-bit (3D MoE Trap Check)" : "PyTorch + BitsAndBytes 4-bit (preverba 3D MoE pasti)";
    }
  }

  function render() {
    syncSelectLabels();
    const res = computeModel();
    const en = isEn();

    // Update custom GPU panel visibility
    const customBox = el("vc-custom-gpu");
    if (customBox) customBox.hidden = state.gpu !== "custom";

    // Update preset button aria-pressed
    for (const btn of rootEl.querySelectorAll("[data-vc-preset]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.vcPreset === state.presetId));
    }

    // Status banner
    const banner = el("vc-status-banner");
    const badge = el("vc-status-badge");
    const headline = el("vc-status-headline");
    const detail = el("vc-status-detail");
    if (banner) {
      banner.dataset.status = res.status;
    }
    if (badge && headline && detail) {
      if (res.status === "red") {
        badge.textContent = en ? "RED · OOM / TDR RISK" : "RDEČE · TVEGANJE OOM / TDR";
        if (res.bnbMoETrapTriggered) {
          headline.textContent = en
            ? `3D nn.Parameter MoE Trap! ~${fmt(res.weightsGib, 1)} GiB BF16 load exceeds ${fmt(res.guardGib, 2)} GiB guard`
            : `Past 3D nn.Parameter MoE! ~${fmt(res.weightsGib, 1)} GiB BF16 preseže varovalko ${fmt(res.guardGib, 2)} GiB`;
          detail.textContent = en
            ? "BitsAndBytes 4-bit skips fused 3D nn.Parameter experts, triggering ~99% Windows Commit and NVIDIA nvlddmkm Event 153 (TDR). Switch to native GGUF or explicit 2D quantization."
            : "BitsAndBytes 4-bit preskoči zlite 3D nn.Parameter eksperte, kar povzroči ~99 % Windows Commit in NVIDIA nvlddmkm Event 153 (TDR). Preklopi na nativni GGUF ali eksplicitno 2D kvantizacijo.";
        } else {
          headline.textContent = en
            ? `Exceeds safe guard (${fmt(res.gpuUsedGib, 2)} GiB > ${fmt(res.guardGib, 2)} GiB · ${fmt(res.vramPct, 1)}% VRAM)`
            : `Presega varno varovalko (${fmt(res.gpuUsedGib, 2)} GiB > ${fmt(res.guardGib, 2)} GiB · ${fmt(res.vramPct, 1)} % VRAM)`;
          detail.textContent = en
            ? `Exceeds > ${fmt(res.guardGib, 2)} GiB guard or > 90% physical VRAM — high risk of OOM / driver TDR! Lower quantization, use q8_0/q4_0 KV cache, shorten context, or enable System RAM offload.`
            : `Presega varovalko > ${fmt(res.guardGib, 2)} GiB ali > 90 % fizičnega VRAM — visoko tveganje za OOM / TDR! Znižaj kvantizacijo, uporabi KV q8_0/q4_0, skrajšaj kontekst ali vklopi preliv v sistemski RAM.`;
        }
      } else if (res.status === "yellow") {
        badge.textContent = res.ramOffloadGib > 0
          ? (en ? "YELLOW · RAM OFFLOAD" : "RUMENO · OFFLOAD V RAM")
          : (en ? "YELLOW · TIGHT MARGIN" : "RUMENO · TESNA REZERVA");
        headline.textContent = res.ramOffloadGib > 0
          ? (en
              ? `Fits guard (${fmt(res.gpuUsedGib, 2)} GiB GPU) with ${fmt(res.ramOffloadGib, 2)} GiB offloaded to System RAM`
              : `Znotraj varovalke (${fmt(res.gpuUsedGib, 2)} GiB GPU) ob prelivu ${fmt(res.ramOffloadGib, 2)} GiB v sistemski RAM`)
          : (en
              ? `Within guard (${fmt(res.gpuUsedGib, 2)} / ${fmt(res.guardGib, 2)} GiB · +${fmt(res.headroomToGuardGib, 2)} GiB headroom)`
              : `Pod varovalko (${fmt(res.gpuUsedGib, 2)} / ${fmt(res.guardGib, 2)} GiB · +${fmt(res.headroomToGuardGib, 2)} GiB rezerve)`);
        detail.textContent = res.ramOffloadGib > 0
          ? (en
              ? `${fmt(res.offloadFrac * 100, 1)}% of weights spill to DDR5/PCIe — stable VRAM, but decode speed drops to ~${fmt(res.estTokS, 1)} tok/s.`
              : `${fmt(res.offloadFrac * 100, 1)} % uteži teče prek sistemskega RAM-a/PCIe — VRAM je varen, hitrost dekodiranja pa pade na ~${fmt(res.estTokS, 1)} tok/s.`)
          : (en
              ? "Safe under hard VRAM guard, but margin is narrow (< 1.0 GiB or ≥ 78% VRAM). Close browser GPU tabs or keep KV quantized."
              : "Varno pod trdo varovalko VRAM, a je rezerva tesna (< 1,0 GiB ali ≥ 78 % VRAM). Zapri nepotrebne GPU procese in ohrani kvantiziran KV.");
      } else {
        badge.textContent = en ? "GREEN · SAFE 100% GPU" : "ZELENO · VARNO 100 % GPU";
        headline.textContent = en
          ? `100% GPU resident (${fmt(res.gpuUsedGib, 2)} / ${fmt(res.vramGib, 2)} GiB · ${fmt(res.vramPct, 1)}%)`
          : `100 % na GPU (${fmt(res.gpuUsedGib, 2)} / ${fmt(res.vramGib, 2)} GiB · ${fmt(res.vramPct, 1)} %)`;
        detail.textContent = en
          ? `+${fmt(res.headroomToGuardGib, 2)} GiB headroom below the ${fmt(res.guardGib, 2)} GiB guard. Zero RAM spill, full memory-bandwidth speed.`
          : `+${fmt(res.headroomToGuardGib, 2)} GiB proste rezerve pod varovalko ${fmt(res.guardGib, 2)} GiB. Nič preliva v RAM, polna pasovna širina GPU.`;
      }
    }

    // Readout KPIs
    el("vc-out-total").textContent = fmt(res.gpuUsedGib, 2) + " GiB";
    el("vc-out-total-sub").textContent = `${fmt(res.vramPct, 1)} % · ${en ? "guard" : "varovalka"} ≤ ${fmt(res.guardGib, 2)} GiB`;
    el("vc-out-weights").textContent = fmt(res.gpuWeightsGib, 2) + " GiB";
    el("vc-out-weights-sub").textContent = `${fmt(res.effectiveBpw, 2)} bpw · ${res.isMoE ? "MoE (" + fmt(res.activeB, 1) + "B act)" : "Dense"}`;
    el("vc-out-kv").textContent = fmt(res.kvGib, 2) + " GiB";
    el("vc-out-kv-sub").textContent = `${(res.ctx / 1024).toFixed(0)}k ctx · KV ${res.kvId}`;
    el("vc-out-buf").textContent = fmt(res.bufferGib, 2) + " GiB";
    el("vc-out-ram").textContent = fmt(res.ramOffloadGib, 2) + " GiB";
    el("vc-out-ram-sub").textContent = res.ramOffloadGib > 0
      ? `${fmt(res.offloadFrac * 100, 1)} % ${en ? "offloaded" : "v RAM"}`
      : (en ? "0% RAM spill" : "0 % preliva");
    el("vc-out-toks").textContent = res.estTokS > 0 ? `~${fmt(res.estTokS, 1)} tok/s` : "OOM";
    el("vc-out-toks-sub").textContent = res.estTokS > 0
      ? `${res.bwGbs} GB/s ${en ? "roofline" : "pas. širina"}`
      : (en ? "Exceeds physical VRAM" : "Presega fizični VRAM");

    // Preset verified note
    const verBox = el("vc-verified-note");
    if (verBox) {
      if (res.preset) {
        verBox.hidden = false;
        verBox.textContent = en ? res.preset.verifiedEn : res.preset.verifiedSl;
      } else {
        verBox.hidden = true;
      }
    }

    // 3D nn.Parameter MoE warning box (always visible on MoE models, highlighted extra if BnB selected)
    const moeWarn = el("vc-moe-bnb-warn");
    if (moeWarn) {
      moeWarn.hidden = !res.isMoE;
      moeWarn.dataset.severe = String(res.bnbMoETrapTriggered);
    }

    // EN-only / SL collapse warning box
    const enWarn = el("vc-en-only-warn");
    if (enWarn) {
      enWarn.hidden = !res.enOnlyWarn;
    }

    renderSvgBar(res);

    // Keep preview synced if open
    const preview = el("vc-export-preview");
    if (preview && !preview.hidden) {
      const pre = el("vc-export-code");
      if (pre) {
        pre.textContent = lastExportMode === "md"
          ? buildMarkdown(res)
          : JSON.stringify(buildExportPayload(res), null, 2);
      }
    }
  }

  function applyPreset(id) {
    const p = PRESETS[id];
    if (!p) return;
    state.presetId = p.id;
    state.gpu = p.gpu;
    state.quant = p.quant;
    state.totalB = p.totalB;
    state.activeB = p.activeB;
    state.ctx = p.ctx;
    state.kv = p.kv;
    state.engine = p.engine;
    state.autoOffload = p.autoOffload;
    state.layers = p.layers;
    state.kvHeads = p.kvHeads;
    state.headDim = p.headDim;
    state.swaFactor = p.swaFactor;
    syncInputsFromState();
    render();
  }

  function syncInputsFromState() {
    el("vc-gpu").value = state.gpu;
    el("vc-quant").value = state.quant;
    el("vc-total-b").value = String(state.totalB);
    el("vc-active-b").value = String(state.activeB);
    el("vc-ctx").value = String(state.ctx);
    el("vc-kv").value = state.kv;
    el("vc-engine").value = state.engine;
    el("vc-offload").checked = state.autoOffload;
    el("vc-custom-vram").value = String(state.customVram);
    el("vc-custom-guard").value = String(state.customGuard);
    el("vc-custom-bw").value = String(state.customBw);
  }

  function markCustomFromUser(keepGeom) {
    if (!keepGeom) {
      state.presetId = "";
    }
    if (state.activeB > state.totalB) {
      state.activeB = state.totalB;
      el("vc-active-b").value = String(state.activeB);
    }
  }

  function triggerDownload(filename, mime, content) {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (_) {}
  }

  function showExport(mode) {
    lastExportMode = mode;
    const res = computeModel();
    const content = mode === "md"
      ? buildMarkdown(res)
      : JSON.stringify(buildExportPayload(res), null, 2);
    const filename = mode === "md" ? "ai8-vram-report.md" : "ai8-vram-report.json";
    const mime = mode === "md" ? "text/markdown;charset=utf-8" : "application/json;charset=utf-8";

    const preview = el("vc-export-preview");
    const pre = el("vc-export-code");
    const status = el("vc-export-status");
    if (preview) preview.hidden = false;
    if (pre) pre.textContent = content;
    if (status) {
      status.textContent = isEn()
        ? `Exported ${filename} (${content.length} bytes).`
        : `Izvoženo ${filename} (${content.length} B).`;
    }
    triggerDownload(filename, mime, content);
  }

  // Event bindings
  for (const btn of rootEl.querySelectorAll("[data-vc-preset]")) {
    btn.addEventListener("click", () => applyPreset(btn.dataset.vcPreset));
  }

  el("vc-gpu").addEventListener("change", (ev) => {
    state.gpu = ev.target.value;
    render();
  });
  el("vc-custom-vram").addEventListener("input", (ev) => {
    const v = Number(ev.target.value);
    if (Number.isFinite(v) && v >= 4) {
      state.customVram = v;
      state.customGuard = Number((v * 0.9).toFixed(2));
      el("vc-custom-guard").value = String(state.customGuard);
      render();
    }
  });
  el("vc-custom-guard").addEventListener("input", (ev) => {
    const v = Number(ev.target.value);
    if (Number.isFinite(v) && v >= 2) {
      state.customGuard = v;
      render();
    }
  });
  el("vc-custom-bw").addEventListener("input", (ev) => {
    const v = Number(ev.target.value);
    if (Number.isFinite(v) && v >= 64) {
      state.customBw = v;
      render();
    }
  });

  el("vc-quant").addEventListener("change", (ev) => {
    state.quant = ev.target.value;
    render();
  });
  el("vc-total-b").addEventListener("input", (ev) => {
    const v = Number(ev.target.value);
    if (Number.isFinite(v) && v > 0) {
      state.totalB = v;
      markCustomFromUser(false);
      render();
    }
  });
  el("vc-active-b").addEventListener("input", (ev) => {
    const v = Number(ev.target.value);
    if (Number.isFinite(v) && v > 0) {
      state.activeB = Math.min(state.totalB, v);
      markCustomFromUser(false);
      render();
    }
  });
  el("vc-ctx").addEventListener("change", (ev) => {
    state.ctx = Number(ev.target.value) || 8192;
    render();
  });
  el("vc-kv").addEventListener("change", (ev) => {
    state.kv = ev.target.value;
    render();
  });
  el("vc-engine").addEventListener("change", (ev) => {
    state.engine = ev.target.value;
    render();
  });
  el("vc-offload").addEventListener("change", (ev) => {
    state.autoOffload = ev.target.checked;
    render();
  });

  el("vc-export-json").addEventListener("click", () => showExport("json"));
  el("vc-export-md").addEventListener("click", () => showExport("md"));
  el("vc-copy-export").addEventListener("click", () => {
    const pre = el("vc-export-code");
    const status = el("vc-export-status");
    if (!pre || !pre.textContent) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pre.textContent).then(() => {
        if (status) status.textContent = isEn() ? "Copied to clipboard." : "Kopirano v odložišče.";
      }).catch(() => {
        if (status) status.textContent = isEn() ? "Copy unavailable; select text below." : "Kopiranje ni uspelo; označi besedilo spodaj.";
      });
    }
  });

  document.addEventListener("ai8:langchange", render);

  // Deep-link preset support (?preset=...)
  try {
    const params = new URLSearchParams(location.search);
    const reqPreset = params.get("preset");
    if (reqPreset && PRESETS[reqPreset]) {
      applyPreset(reqPreset);
    } else {
      applyPreset("qwen35-9b");
    }
  } catch (_) {
    applyPreset("qwen35-9b");
  }
})();
