import { checkSpoilerLeak, buildCleanExternalPrompt } from './socratic-engine.js';

const LS_MODE = 'mdlxdcc-guide-engine'; // 'cvetka' | 'local'
const TAKEOVER_TOKEN_KEY = 'ai8_gpu_takeover_token';

export const CVETKA_DEFAULTS = {
  id: 'cvetka',
  display: 'AI8-Cvetka',
  model: 'AI8-Cvetka-R1-27B-R2',
  proxyPath: '/.netlify/functions/game-guide',
  healthPath: '/api/ai8-guide/health',
  studioBase: '/api/ai8-studio',
  timeoutMs: 28000,
  probeTimeoutMs: 5000,
};

function lsGet(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, String(v)); } catch {}
}
function getTakeoverToken() {
  try { return sessionStorage.getItem(TAKEOVER_TOKEN_KEY) || ''; } catch { return ''; }
}
function setTakeoverToken(tok) {
  try {
    if (tok) sessionStorage.setItem(TAKEOVER_TOKEN_KEY, tok);
    else sessionStorage.removeItem(TAKEOVER_TOKEN_KEY);
  } catch {}
}

export function resolveCvetkaConfig() {
  const savedMode = lsGet(LS_MODE) === 'local' ? 'local' : 'cvetka';
  return {
    preferredMode: savedMode,
    endpoint: CVETKA_DEFAULTS.proxyPath,
    model: CVETKA_DEFAULTS.model,
  };
}

export function createCvetkaAdapter(initialConfig = {}) {
  const cfg = { ...resolveCvetkaConfig(), ...initialConfig };
  const state = {
    mode: cfg.preferredMode, // 'cvetka' | 'local'
    endpoint: cfg.endpoint || CVETKA_DEFAULTS.proxyPath,
    model: cfg.model || CVETKA_DEFAULTS.model,
    selectedProvider: 'cvetka', // STRICTLY SINGLE LLM: 'cvetka' (public) | 'gpt' (cloud-unlock) | 'claude' (cloud-unlock)
    ownerAuthenticated: false,
    gpuTakenOver: Boolean(getTakeoverToken()),
    ownerAuthUrl: CVETKA_DEFAULTS.proxyPath,
    studioBase: CVETKA_DEFAULTS.studioBase,
    online: false,
    lastLatencyMs: null,
    liveTurns: 0,
    interceptedSpoilers: 0,
    fallbacks: 0,
  };

  function getStatus(lang = 'sl') {
    const ownerCloud = state.ownerAuthenticated && (state.selectedProvider === 'gpt' || state.selectedProvider === 'claude');
    const activeLive = ownerCloud || (!state.gpuTakenOver && state.mode === 'cvetka' && state.online);
    const providerTag = state.selectedProvider === 'gpt' ? 'GPT' : state.selectedProvider === 'claude' ? 'Claude' : 'AI8-Cvetka';
    return {
      activeEngine: ownerCloud ? state.selectedProvider : (activeLive ? 'cvetka' : 'local'),
      selectedProvider: state.selectedProvider,
      ownerAuthenticated: state.ownerAuthenticated,
      gpuTakenOver: state.gpuTakenOver,
      requestedMode: state.mode,
      online: state.online && !state.gpuTakenOver,
      endpoint: state.endpoint,
      model: state.model,
      liveTurns: state.liveTurns,
      interceptedSpoilers: state.interceptedSpoilers,
      fallbacks: state.fallbacks,
      badgeText: ownerCloud
        ? (lang === 'en' ? `🔐 ${providerTag} · single LLM` : `🔐 ${providerTag} · enojni LLM`)
        : state.gpuTakenOver
          ? (lang === 'en' ? '🧭 Local Socratic Engine (GPU leased to BD)' : '🧭 Lokalni Sokratov motor (GPU prevzet za BD)')
          : activeLive
            ? (lang === 'en' ? '🌸 AI8-Cvetka (live)' : '🌸 AI8-Cvetka (v živo)')
            : (lang === 'en' ? '🧭 Local Socratic Engine (offline)' : '🧭 Lokalni Sokratov motor (offline)'),
      toggleText: activeLive
        ? (lang === 'en' ? 'Switch to offline engine' : 'Preklopi na lokalni motor')
        : (lang === 'en' ? 'Connect AI8-Cvetka' : 'Poveži AI8-Cvetka'),
    };
  }

  function setSingleProvider(provider) {
    if (provider === 'cvetka') {
      state.selectedProvider = 'cvetka';
      return true;
    }
    if (!state.ownerAuthenticated) return false;
    if (provider === 'gpt' || provider === 'claude') {
      state.selectedProvider = provider;
      return true;
    }
    return false;
  }

  async function loginOwner(password, authUrl = state.ownerAuthUrl) {
    // Zero passwords or hashes ever stored in client files; verified server-side via timingSafeEqual(SHA-256(GAME_CLOUD_UNLOCK_SHA256)).
    try {
      const res = await fetch(authUrl, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'cloud_unlock', password }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) return { ok: false, status: res.status };
      const data = await res.json().catch(() => ({}));
      state.ownerAuthenticated = Boolean(data?.cloud_unlocked === true || data?.unlocked === true || data?.ok === true);
      return { ok: state.ownerAuthenticated };
    } catch {
      return { ok: false, reason: 'AUTH_UNREACHABLE' };
    }
  }

  async function requestGpuTakeover(action, password, studioBase = state.studioBase) {
    // Same-origin Netlify proxy /api/ai8-studio -> OMEN hmal_takeover.py (zero hardcoded IP).
    try {
      if (action === 'release') {
        const tok = getTakeoverToken();
        await fetch(`${studioBase}/release`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(tok ? { 'X-AI8-Takeover-Token': tok } : {}) },
          body: '{}',
          signal: AbortSignal.timeout(12000),
        });
        setTakeoverToken('');
        state.gpuTakenOver = false;
        await probe();
        return { ok: true, gpuTakenOver: false, online: state.online };
      }
      const res = await fetch(`${studioBase}/takeover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 423 || data?.locked_test === true) {
        return { ok: false, lockedTest: true };
      }
      if (res.ok && data?.token) {
        setTakeoverToken(data.token);
        state.gpuTakenOver = true;
        state.online = false;
        return { ok: true, gpuTakenOver: true };
      }
      return { ok: false, status: res.status };
    } catch {
      return { ok: false, reason: 'LEASE_UNREACHABLE' };
    }
  }

  function setEndpoint(url) {
    const clean = String(url || '').trim();
    if (clean.startsWith('/')) state.endpoint = clean;
  }

  function setMode(mode) {
    state.mode = mode === 'cvetka' ? 'cvetka' : 'local';
    lsSet(LS_MODE, state.mode);
    if (state.mode === 'local') state.online = false;
  }

  async function probe() {
    const t0 = performance.now();
    try {
      const [guideRes, healthRes] = await Promise.all([
        fetch(state.endpoint, { method: 'GET', credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(CVETKA_DEFAULTS.probeTimeoutMs) }).catch(() => null),
        fetch(CVETKA_DEFAULTS.healthPath, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(CVETKA_DEFAULTS.probeTimeoutMs) }).catch(() => null),
      ]);
      state.lastLatencyMs = Math.round(performance.now() - t0);
      if (guideRes?.ok) {
        const gd = await guideRes.json().catch(() => ({}));
        state.ownerAuthenticated = Boolean(gd?.cloud_unlocked || gd?.owner);
      }
      if (healthRes?.ok) {
        const hd = await healthRes.json().catch(() => ({}));
        const hasTok = Boolean(getTakeoverToken());
        if (!hd?.owner_takeover && hasTok) setTakeoverToken('');
        state.gpuTakenOver = Boolean(hd?.owner_takeover && !hasTok);
        state.online = Boolean(hd?.ok && hd?.gpu_ready && !hd?.gpu_maintenance && !state.gpuTakenOver);
        return { ok: state.online, status: healthRes.status, latencyMs: state.lastLatencyMs };
      }
      state.online = Boolean(guideRes?.ok);
      return { ok: state.online, status: guideRes?.status || 0, latencyMs: state.lastLatencyMs };
    } catch (err) {
      state.online = false;
      return { ok: false, reason: err?.name || 'UNREACHABLE' };
    }
  }

  /**
   * Calls live single-LLM backend (public AI8-Cvetka OR unlocked GPT/Claude) via same-origin Netlify proxy
   * and ALWAYS enforces the deterministic 0-spoiler check from socratic-engine.js.
   */
  async function generateReply({ scenario, session, playerText, deterministicResult, lang = 'sl', level = 'ss' }) {
    const useCloud = state.ownerAuthenticated && (state.selectedProvider === 'gpt' || state.selectedProvider === 'claude');
    if (!useCloud && (state.gpuTakenOver || state.mode !== 'cvetka' || !state.online)) {
      return { source: 'local', reply: deterministicResult.reply, intercepted: false };
    }

    // Never call live LLM to override an explicit confirmed reveal or hint-only deterministic step
    if (deterministicResult.comparison || deterministicResult.hint || session.revealed) {
      return { source: 'local', reply: deterministicResult.reply, intercepted: false };
    }

    const systemPrompt = [
      buildCleanExternalPrompt(scenario, lang, level),
      lang === 'en'
        ? 'RUNTIME GUARD: Reply concisely (2-4 sentences). NEVER reveal the historical solution, inventor method, or forbidden terms before explicit confirmed reveal. Ask one sharp Socratic follow-up question.'
        : 'IZVAJALNA VAROVALKA: Odgovori jedrnato (2-4 stavki). NIKOLI ne izdaš zgodovinske rešitve, metode izumitelja ali prepovedanih pojmov pred izrecno potrjenim razkritjem. Postavi eno ostro Sokratovo podvprašanje.',
    ].join('\n\n');

    const recentHistory = (session.messages || [])
      .slice(-6)
      .map(m => ({ role: m.role === 'player' ? 'user' : 'assistant', content: String(m.text || '').slice(0, 1000) }));

    const activeProvider = useCloud ? state.selectedProvider : 'cvetka';
    const tok = getTakeoverToken();
    try {
      const res = await fetch(state.endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { 'X-AI8-Takeover-Token': tok } : {}),
        },
        body: JSON.stringify({
          operation: 'v2_chat',
          provider: activeProvider,
          slug: scenario.id,
          language: lang,
          level,
          message: playerText,
          system: systemPrompt,
          history: recentHistory,
        }),
        signal: AbortSignal.timeout(CVETKA_DEFAULTS.timeoutMs),
      });
      if (res.status === 423) {
        state.gpuTakenOver = true;
        state.online = false;
        throw new Error('OWNER_TAKEOVER');
      }
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const data = await res.json();
      const rawReply = String(data?.reply ?? data?.answer ?? data?.text ?? '').trim();
      if (!rawReply) throw new Error('EMPTY_LIVE_REPLY');

      // HARD 0-SPOILER INTERCEPTOR (deterministic root & phrase guard)
      const leak = checkSpoilerLeak(rawReply, scenario);
      if (leak.leaked) {
        state.interceptedSpoilers += 1;
        if (typeof session.spoilerChecksBlocked === 'number') session.spoilerChecksBlocked += 1;
        return {
          source: 'local_intercept',
          reply: deterministicResult.reply,
          intercepted: true,
          blockedHits: leak.hits,
        };
      }

      if (typeof session.spoilerChecksPassed === 'number') session.spoilerChecksPassed += 1;
      state.liveTurns += 1;
      return {
        source: activeProvider,
        reply: rawReply,
        intercepted: false,
      };
    } catch {
      if (!useCloud) state.online = false;
      state.fallbacks += 1;
      return {
        source: 'local_fallback',
        reply: deterministicResult.reply,
        intercepted: false,
      };
    }
  }

  return { state, getStatus, setEndpoint, setMode, setSingleProvider, loginOwner, requestGpuTakeover, probe, generateReply };
}
