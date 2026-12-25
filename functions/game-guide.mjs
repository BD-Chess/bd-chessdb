import { authenticate, env } from './lib/mdlxdcc-guide/access.mjs';
import { createBudget } from './lib/mdlxdcc-guide/cost.mjs';
import { providerRound, appendAssistant, appendTool } from './lib/mdlxdcc-guide/provider.mjs';
import {
  V2_SLUGS, validateBody, loadGame, validateGame, createSession, gameTools, instructions,
  cvetkaInstructions, freeResearchInstructions, unsafeReply, sealedKeyLeak, technical,
  invitation, playerQuestion, answerText, hintRequested, skipRequested
} from './lib/game-guide/runtime.mjs';
import { fetchWebContext } from './lib/game-guide/web-search.mjs';
import { sealContinuation, openContinuation } from './lib/game-guide/continuation.mjs';
import { createLogStore, readerAllowed, sessionID, privateText, costRecorder, logReadResponse, usageSummary, stopReason } from './lib/game-guide/log.mjs';
import { diagnosticEvent } from './lib/game-guide/diagnostics.mjs';
import { createGameProviderClient, gameProviderKey, gameProviderModel } from './lib/game-guide/provider.mjs';
import {
  cloudUnlockConfigured, verifyCloudUnlockPassword, cloudUnlockCookie,
  cloudUnlockLogoutCookie, hasCloudUnlock
} from './lib/game-guide/cloud-unlock.mjs';

const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (value, status = 200, extra = {}) => Response.json(value, { status, headers: { ...headers, ...extra } });
const fail = (code, status) => json({ ok: false, error: { code } }, status);

const CVETKA_MODEL = 'AI8-Cvetka-R1-27B-R2';
const SAFE_SOCRATIC_FALLBACK = 'Zanimiva smer razmišljanja! Poskusi jo še malo izostriti z opremo, ki je omenjena v odprtem besedilu na desni: kako bi to delovalo v praksi? Če želiš, lahko prosiš za »namig« ali napišeš »razkrij«.';

function defaultCvetkaUpstream() {
  return String(env('GAMS_GUIDE_UPSTREAM_URL') || 'https://193.77.159.220/public-gams-guide').replace(/\/+$/, '');
}

async function callCvetkaGameChat({ upstream, fetcher, req, slug, language, system, message, history, maxTokens = 650, signal }) {
  const fwdIp = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || '';
  const takeoverToken = (req.headers.get('x-ai8-takeover-token') || '').slice(0, 128);
  const res = await fetcher(`${upstream}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(fwdIp ? { 'X-Forwarded-For': fwdIp } : {}),
      ...(takeoverToken ? { 'X-AI8-Takeover-Token': takeoverToken } : {}),
    },
    body: JSON.stringify({
      mode: 'game_guide',
      game_slug: slug,
      language: language === 'en' ? 'en' : 'sl',
      game_system: system,
      message,
      history: (Array.isArray(history) ? history : []).slice(-8).map(m => ({ role: m.role, content: String(m.content || '').slice(0, 2000) })),
      max_tokens: maxTokens,
    }),
    signal: signal ?? AbortSignal.timeout(42000),
  });
  if (res.status === 423) throw Object.assign(Error('OWNER_TAKEOVER'), { code: 'OWNER_TAKEOVER', status: 423 });
  if (res.status === 429) throw Object.assign(Error('RATE_LIMITED'), { code: 'RATE_LIMITED', status: 429 });
  if (!res.ok) {
    let code = 'CVETKA_OFFLINE';
    try {
      const errData = await res.json();
      if (errData?.gpu_maintenance || errData?.error?.code === 'GPU_MAINTENANCE') code = 'GPU_MAINTENANCE';
      else if (errData?.error?.code === 'GPU_BUSY') code = 'GPU_BUSY';
    } catch {}
    throw Object.assign(Error(code), { code, status: 503 });
  }
  const data = await res.json();
  if (!data?.ok || typeof data.answer !== 'string' || !data.answer.trim()) {
    throw Object.assign(Error('CVETKA_OFFLINE'), { code: 'CVETKA_OFFLINE', status: 503 });
  }
  return { answer: data.answer.trim(), model: typeof data.model === 'string' && data.model ? data.model : CVETKA_MODEL };
}

function shouldAutoAdvanceCvetka(session, message) {
  if (session.active() || !session.next()) return false;
  if (session.needsAdvance()) return true;
  if (session.opened.size === 1 && /za[čc]n|izziv|prvi|naprej|start|begin|igraj/i.test(message)) return true;
  if (session.mode === 'ZGODBA' && /naprej|nadaljuj|naslednj|kaj\s+pa|potem|continue|next/i.test(message)) return true;
  return false;
}

export function makeHandler({
  accessFactory = authenticate,
  budgetFactory = createBudget,
  gameFactory = loadGame,
  clientFactory = createGameProviderClient,
  round = providerRound,
  configured,
  publicEnabled = () => env('GAME_GUIDE_PUBLIC') === '1',
  timeoutMs = 50000,
  logStore = createLogStore(),
  readToken,
  continuationSecret = () => env('MDLXDCC_GUIDE_SESSION_SECRET'),
  cloudUnlockHash = () => env('GAME_CLOUD_UNLOCK_SHA256'),
  ownerUnlockHash = () => env('GAME_OWNER_UNLOCK_SHA256'),
  ulfriUnlockHash = () => env('GAME_ULFRI_UNLOCK_SHA256'),
  cvetkaUpstream = defaultCvetkaUpstream,
  cvetkaFetcher = fetch,
  webFetcher = fetch,
} = {}) {
  return async (req, context = {}) => {
    if (context.site?.name && context.site.name !== 'mdlxdcc') return fail('SITE_UNAVAILABLE', 404);
    if (!['GET', 'POST', 'DELETE'].includes(req.method)) return fail('METHOD_NOT_ALLOWED', 405);
    if ((req.headers.get('origin') && req.headers.get('origin') !== new URL(req.url).origin) || req.headers.get('sec-fetch-site') === 'cross-site') return fail('ORIGIN_NOT_ALLOWED', 403);
    const query = new URL(req.url).searchParams;
    const readingLog = req.method === 'GET' && (query.has('log') || query.has('logs'));
    // A reader token is accepted only on these two GET routes, never for play/deletion.
    if (readingLog) {
      let owner = false;
      try { owner = (await accessFactory(req))?.role === 'owner'; } catch {}
      if (!owner && !readerAllowed(req, readToken)) return fail('AUTH_REQUIRED', 401);
      try {
        if (query.get('logs') === 'recent' && !query.has('log')) return json({ ok: true, sessions: (await logStore.recent()).sessions });
        const since = query.get('since') ?? '0';
        if (!sessionID(query.get('log')) || !/^\d{1,15}$/.test(since) || !Number.isSafeInteger(Number(since))) return fail('INVALID_LOG_QUERY', 400);
        return logReadResponse(await logStore.read(query.get('log'), Number(since)));
      } catch { return fail('STORAGE_UNAVAILABLE', 503); }
    }

    let actor = null;
    let authInfraError = false;
    try { actor = await accessFactory(req); }
    catch (e) { if (e?.code !== 'AUTH_REQUIRED') authInfraError = true; }

    const upstreamUrl = typeof cvetkaUpstream === 'function' ? cvetkaUpstream() : String(cvetkaUpstream || '');
    const cvetkaAvailable = Boolean(configured?.cvetka ?? upstreamUrl);
    const providers = {
      cvetka: { available: cvetkaAvailable, public: true, model: CVETKA_MODEL, display: 'AI8-Cvetka' },
      ...Object.fromEntries(['claude', 'gpt'].map(provider => {
        const key = gameProviderKey(provider);
        return [provider, { available: Boolean(configured?.[provider] ?? key.apiKey), key_source: key.key_source }];
      })),
    };

    const secretVal = continuationSecret();
    const unlockCookieValid = hasCloudUnlock(req, secretVal);
    const isOwner = actor?.role === 'owner';
    const isVisitorAllowed = actor?.role === 'visitor' && publicEnabled();
    const cloudUnlocked = Boolean(isOwner || unlockCookieValid || isVisitorAllowed);

    // Deletion remains available for signed-in former players while public play is closed.
    if (req.method === 'DELETE') {
      if (authInfraError) return fail('AUTH_UNAVAILABLE', 503);
      if (!actor || !['owner', 'visitor'].includes(actor.role)) return fail('AUTH_REQUIRED', 401);
      if (!sessionID(query.get('log'))) return fail('INVALID_LOG_QUERY', 400);
      try { await logStore.remove(actor, query.get('log')); return json({ ok: true, deleted: true }); }
      catch { return fail('STORAGE_UNAVAILABLE', 503); }
    }

    // Public passwordless GET returns default AI8-Cvetka + cloud unlock status for all /game/* pages.
    if (req.method === 'GET') {
      return json({
        ok: true,
        owner: isOwner,
        cloud_unlocked: cloudUnlocked,
        cloud_unlock_configured: cloudUnlockConfigured(cloudUnlockHash(), secretVal, ownerUnlockHash(), ulfriUnlockHash()),
        public_cvetka: true,
        providers,
        default_provider: 'cvetka',
        version: 'game-guide-p0-r4.0-cvetka',
      });
    }

    if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return fail('INVALID_JSON', 415);
    if (Number(req.headers.get('content-length') || 0) > 240000) return fail('MESSAGE_TOO_LONG', 413);
    let rawText, body;
    try {
      rawText = await req.text();
      if (rawText.length > 240000) return fail('MESSAGE_TOO_LONG', 413);
      body = JSON.parse(rawText);
      if (!body || typeof body !== 'object') throw Error('INVALID_JSON');
    } catch { return fail('INVALID_MESSAGE', 400); }

    // Separate server-verified cloud unlock for single-LLM Claude & GPT (owner permanent key OR revocable guest keys; never stores/logs password).
    if (body.operation === 'cloud_unlock') {
      const expectedHex = cloudUnlockHash();
      const ownerHex = ownerUnlockHash();
      const ulfriHex = ulfriUnlockHash();
      if (!cloudUnlockConfigured(expectedHex, secretVal, ownerHex, ulfriHex)) return fail('AUTH_UNAVAILABLE', 503);
      if (!verifyCloudUnlockPassword(body.password, expectedHex, ownerHex, ulfriHex)) return fail('INVALID_PASSWORD', 401);
      return json(
        { ok: true, cloud_unlocked: true, unlocked: true, providers },
        200,
        { 'Set-Cookie': cloudUnlockCookie(secretVal) }
      );
    }

    if (body.operation === 'cloud_logout') {
      return json(
        { ok: true, cloud_unlocked: false, unlocked: false },
        200,
        { 'Set-Cookie': cloudUnlockLogoutCookie() }
      );
    }

    // V2 episode player endpoint (/game/play.html): single public AI8-Cvetka OR unlocked single Claude/GPT.
    if (body.operation === 'v2_chat') {
      const v2Provider = body.provider ?? 'cvetka';
      const v2Slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
      const v2Msg = typeof body.message === 'string' ? body.message.trim() : '';
      const v2Sys = typeof body.system === 'string' ? body.system.trim() : '';
      const v2Lang = body.language === 'en' ? 'en' : 'sl';
      if (!['cvetka', 'claude', 'gpt'].includes(v2Provider) || !V2_SLUGS.has(v2Slug) || !v2Msg || v2Msg.length > 3500 || !v2Sys || v2Sys.length > 18000) {
        return fail('INVALID_MESSAGE', 400);
      }
      const v2Hist = (Array.isArray(body.history) ? body.history : [])
        .filter(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string')
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
      const v2Web = Boolean(body.web_search === true && cloudUnlocked);

      if (v2Provider === 'cvetka') {
        if (!providers.cvetka.available) return fail('CVETKA_OFFLINE', 503);
        try {
          const webCtx = v2Web ? await fetchWebContext(v2Msg, { fetcher: webFetcher, timeoutMs: 5500 }) : '';
          const effSys = webCtx ? `${v2Sys}\n\n${webCtx}` : v2Sys;
          const out = await callCvetkaGameChat({
            upstream: upstreamUrl, fetcher: cvetkaFetcher, req, slug: v2Slug,
            language: v2Lang, system: effSys, message: v2Msg, history: v2Hist, maxTokens: 900,
          });
          return json({ ok: true, provider: 'cvetka', model: out.model, reply: out.answer, web_used: Boolean(webCtx) });
        } catch (e) {
          return fail(e?.code || 'CVETKA_OFFLINE', e?.status || 503);
        }
      }

      if (!cloudUnlocked) return fail('CLOUD_LOCKED', 401);
      if (!providers[v2Provider].available) return fail('AI_UNAVAILABLE', 503);
      const model = gameProviderModel(v2Provider);
      if (!(v2Provider === 'claude' ? /^claude-[a-z0-9.-]+$/ : /^gpt-[a-z0-9.-]+$/).test(model)) return fail('MODEL_UNAVAILABLE', 503);
      try {
        const client = await clientFactory(v2Provider);
        const input = [...v2Hist, { role: 'user', content: v2Msg }];
        if (v2Provider === 'claude' && input[0].role !== 'user') input.unshift({ role: 'user', content: 'Prejšnji pogovor.' });
        const noOpBudget = { reserve: async () => null, settle: async () => {} };
        const effectiveBudget = isOwner || unlockCookieValid ? noOpBudget : budgetFactory(actor, v2Provider, model);
        const { response, text } = await round({
          provider: v2Provider, model, client, system: v2Sys, input, tools: [],
          budget: effectiveBudget, signal: AbortSignal.timeout(Math.min(timeoutMs, 42000)),
          tourComment: true, webSearch: v2Web, maxTokens: 2000, onText: () => {},
        });
        if (!response || !text?.trim()) return fail('ANSWER_UNAVAILABLE', 503);
        return json({ ok: true, provider: v2Provider, model, reply: text.trim(), web_used: v2Web });
      } catch (e) {
        const code = ['MONTHLY_LIMIT', 'RATE_LIMITED', 'UNPRICED_MODEL'].includes(e?.code) ? e.code : 'ANSWER_UNAVAILABLE';
        return fail(code, code === 'RATE_LIMITED' || code === 'MONTHLY_LIMIT' ? 429 : 503);
      }
    }

    // Standard deep-story play (continuation or new turn).
    let request, continuation, effectiveActor;
    if (body.continuation) {
      if (isOwner) effectiveActor = actor;
      else if (unlockCookieValid) effectiveActor = { id: 'cloud-unlock', role: 'cloud_guest', email: '' };
      else if (isVisitorAllowed) effectiveActor = actor;
      else return fail(authInfraError ? 'AUTH_UNAVAILABLE' : 'CLOUD_LOCKED', authInfraError ? 503 : 401);
      try {
        continuation = openContinuation(body.continuation, effectiveActor, secretVal);
        request = validateBody(continuation.request);
        if (!Array.isArray(body.receipts) || body.receipts.length !== continuation.pending.filter(p => p.result.action).length) throw Error('INVALID_RECEIPTS');
      } catch { return fail('INVALID_MESSAGE', 400); }
    } else {
      try { request = validateBody(body); }
      catch { return fail('INVALID_MESSAGE', 400); }
      if (request.provider === 'cvetka') {
        effectiveActor = actor || { id: 'public-cvetka', role: 'public', email: '' };
      } else if (isOwner) {
        effectiveActor = actor;
      } else if (unlockCookieValid) {
        effectiveActor = { id: 'cloud-unlock', role: 'cloud_guest', email: '' };
      } else if (isVisitorAllowed) {
        effectiveActor = actor;
      } else {
        if (authInfraError) return fail('AUTH_UNAVAILABLE', 503);
        return fail(actor ? 'GAME_NOT_OPEN' : 'CLOUD_LOCKED', actor ? 403 : 401);
      }
    }

    if (request.development && effectiveActor.role !== 'owner') return fail('DEVELOPMENT_OWNER_ONLY', 403);
    if (request.operation === 'event') {
      try {
        const game = validateGame(await gameFactory(request.slug, { signal: AbortSignal.timeout(10000) }), request.slug);
        if (request.client_actions.some(a => a.name === 'open_step' && !game.steps.some(s => s.id === a.id))) return fail('INVALID_MESSAGE', 400);
        const canLog = effectiveActor.role === 'owner' || (effectiveActor.role === 'visitor' && request.log_consent === true);
        const log = canLog ? await logStore.start(effectiveActor, request) : null;
        if (log) await logStore.append(log, request.client_actions.map(a => ({ kind: a.name, payload: a })));
        return json({ ok: true, game_session_id: log?.id ?? null, logging: Boolean(log) });
      } catch { return fail('LOG_UNAVAILABLE', 503); }
    }
    // A stale client cannot acknowledge tools; refuse before provider calls or UI effects.
    if (request.protocol !== 'game-guide-tools-v1') return fail('REFRESH_REQUIRED', 409);

    const effectiveWebSearch = Boolean(request.web_search && cloudUnlocked);

    // FREE RESEARCH / OBEY MODE (zero professor lecturing, optional live web search, works for Cvetka / Claude / GPT)
    if (request.free_mode) {
      if (request.provider === 'cvetka' && !providers.cvetka.available) return fail('CVETKA_OFFLINE', 503);
      if (request.provider !== 'cvetka' && !providers[request.provider]?.available) return fail('AI_UNAVAILABLE', 503);
      const model = request.provider === 'cvetka' ? CVETKA_MODEL : gameProviderModel(request.provider);
      if (request.provider !== 'cvetka' && !(request.provider === 'claude' ? /^claude-[a-z0-9.-]+$/ : /^gpt-[a-z0-9.-]+$/).test(model)) {
        return fail('MODEL_UNAVAILABLE', 503);
      }
      const abort = new AbortController();
      const onAbort = () => abort.abort();
      req.signal.addEventListener('abort', onAbort, { once: true }); if (req.signal.aborted) abort.abort();
      const timer = setTimeout(onAbort, Math.max(1, timeoutMs)), encoder = new TextEncoder();
      let ended = false;
      const cleanup = () => { clearTimeout(timer); req.signal.removeEventListener('abort', onAbort); };
      const bounded = async promise => {
        if (abort.signal.aborted) throw Error('TIMEOUT');
        let listener;
        const stopped = new Promise((_, reject) => { listener = () => reject(Error('TIMEOUT')); abort.signal.addEventListener('abort', listener, { once: true }); });
        try { return await Promise.race([promise, stopped]); }
        finally { abort.signal.removeEventListener('abort', listener); }
      };
      const stream = new ReadableStream({
        async start(controller) {
          const send = (type, data = {}) => { if (!ended && !abort.signal.aborted) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`)); };
          try {
            send('session', { game_session_id: null, logging: false });
            send('status', { stage: 'reading' });
            const game = validateGame(await bounded(gameFactory(request.slug, { signal: abort.signal })), request.slug);
            const session = createSession(game, request);

            // Obey explicit step-opening commands directly without gating or lecturing.
            if (/^(?:prosim[ ,]*)?(?:odpri|poka[žz]i)\s+vse(?:\s+korake)?[.!]?$/iu.test(request.message)) {
              for (const step of game.steps) {
                if (!session.opened.has(step.id)) {
                  session.opened.add(step.id);
                  send('action', { name: 'open_step', id: step.id });
                }
              }
            } else if (/^(?:prosim[ ,]*)?(?:odpri\s+naslednj\w*\s+korak|naslednji\s+korak|odpri\s+razkritje|razkrij)[.!]?$/iu.test(request.message)) {
              const nxt = game.steps.find(s => !session.opened.has(s.id));
              if (nxt) {
                session.opened.add(nxt.id);
                send('action', { name: 'open_step', id: nxt.id });
              }
            }

            if (request.provider === 'cvetka') {
              let webContext = '';
              if (effectiveWebSearch) {
                send('status', { stage: 'searching' });
                webContext = await bounded(fetchWebContext(request.message, { fetcher: webFetcher, timeoutMs: 5500 }));
              }
              send('status', { stage: 'thinking' });
              const sysPrompt = freeResearchInstructions(game, request, session, { webEnabled: effectiveWebSearch, webContext });
              const out = await bounded(callCvetkaGameChat({
                upstream: upstreamUrl, fetcher: cvetkaFetcher, req, slug: request.slug,
                language: 'sl', system: sysPrompt, message: request.message,
                history: request.history, maxTokens: 1600, signal: abort.signal,
              }));
              send('delta', { text: out.answer });
              send('state', { learning: session.learning });
              send('done', { provider: 'cvetka', model: out.model, free_mode: true, web_search: effectiveWebSearch });
              return;
            }

            const client = await bounded(clientFactory(request.provider));
            const input = [...request.history, { role: 'user', content: request.message }];
            if (request.provider === 'claude' && input[0].role !== 'user') input.unshift({ role: 'user', content: 'Prejšnji pogovor.' });
            const budgetActor = effectiveActor.role === 'cloud_guest' ? { ...effectiveActor, role: 'owner' } : effectiveActor;
            const budget = budgetFactory(budgetActor, request.provider, model);

            send('status', { stage: effectiveWebSearch ? 'searching' : 'thinking' });
            let streamedAny = false;
            const onText = chunk => { if (chunk) { streamedAny = true; send('delta', { text: chunk }); } };
            let out;
            try {
              const sysPrompt = freeResearchInstructions(game, request, session, { webEnabled: effectiveWebSearch });
              out = await bounded(round({
                provider: request.provider, model, client, system: sysPrompt, input, tools: [],
                budget, signal: abort.signal, tourComment: true, webSearch: effectiveWebSearch, maxTokens: 2400, onText,
              }));
            } catch (err) {
              // Automatic fallback to server-side web retrieval if native provider web_search tool is rejected.
              if (effectiveWebSearch && !streamedAny && !abort.signal.aborted) {
                const webContext = await bounded(fetchWebContext(request.message, { fetcher: webFetcher, timeoutMs: 5500 }));
                const sysPrompt = freeResearchInstructions(game, request, session, { webEnabled: true, webContext });
                out = await bounded(round({
                  provider: request.provider, model, client, system: sysPrompt, input, tools: [],
                  budget, signal: abort.signal, tourComment: true, webSearch: false, maxTokens: 2400, onText,
                }));
              } else {
                throw err;
              }
            }
            if (!streamedAny && out?.text?.trim()) send('delta', { text: out.text.trim() });
            if (out?.response?.status === 'incomplete' || out?.response?.stop_reason === 'max_tokens') send('notice', { code: 'ANSWER_TRUNCATED' });
            send('state', { learning: session.learning });
            send('done', { provider: request.provider, model, free_mode: true, web_search: effectiveWebSearch });
          } catch (e) {
            const safe = ['OWNER_TAKEOVER', 'GPU_MAINTENANCE', 'GPU_BUSY', 'CVETKA_OFFLINE', 'MONTHLY_LIMIT', 'RATE_LIMITED', 'UNPRICED_MODEL', 'INVALID_GAME', 'GAME_UNAVAILABLE'];
            const fallbackCode = request.provider === 'cvetka' ? 'CVETKA_OFFLINE' : 'ANSWER_UNAVAILABLE';
            const code = abort.signal.aborted ? 'TIMEOUT' : safe.includes(e?.code || e?.message) ? (e.code || e.message) : fallbackCode;
            if (!ended) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', code })}\n\n`));
          } finally { cleanup(); if (!ended) { ended = true; controller.close(); } }
        },
        cancel() { ended = true; abort.abort(); cleanup(); },
      });
      return new Response(stream, { status: 200, headers: { ...headers, 'Content-Type': 'text/event-stream; charset=utf-8' } });
    }

    // PUBLIC SINGLE-LLM AI8-CVETKA PATH (ZERO LOGIN, ZERO CLOUD COST, DETERMINISTIC SPOILER GATE)
    if (request.provider === 'cvetka') {
      if (!providers.cvetka.available) return fail('CVETKA_OFFLINE', 503);
      const abort = new AbortController();
      const onAbort = () => abort.abort();
      req.signal.addEventListener('abort', onAbort, { once: true }); if (req.signal.aborted) abort.abort();
      const timer = setTimeout(onAbort, Math.max(1, timeoutMs)), encoder = new TextEncoder();
      let ended = false;
      const cleanup = () => { clearTimeout(timer); req.signal.removeEventListener('abort', onAbort); };
      const bounded = async promise => {
        if (abort.signal.aborted) throw Error('TIMEOUT');
        let listener;
        const stopped = new Promise((_, reject) => { listener = () => reject(Error('TIMEOUT')); abort.signal.addEventListener('abort', listener, { once: true }); });
        try { return await Promise.race([promise, stopped]); }
        finally { abort.signal.removeEventListener('abort', listener); }
      };
      const stream = new ReadableStream({
        async start(controller) {
          const send = (type, data = {}) => { if (!ended && !abort.signal.aborted) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`)); };
          try {
            send('session', { game_session_id: null, logging: false });
            send('status', { stage: 'reading' });
            const game = validateGame(await bounded(gameFactory(request.slug, { signal: abort.signal })), request.slug);
            const session = createSession(game, request);
            session.recordAnswer();

            if (request.development && /^(?:prosim[ ,]*)?(?:pokaži vse|show all)(?: korake)?[.!]?$/iu.test(request.message)) {
              for (const step of game.steps) send('action', { name: 'open_step', id: step.id, owner_navigation: true });
              send('delta', { text: 'Odpiram vse korake v razvojnem načinu. Rezultati se ne beležijo.' });
              send('done', { provider: 'cvetka', model: null, development: true });
              return;
            }

            // Deterministic mode switch if player explicitly asks.
            if (/na[čc]in\s+zgodb|preklopi\s+na\s+zgodb/i.test(request.message) && session.mode !== 'ZGODBA') {
              const res = session.execute('set_mode', { mode: 'ZGODBA' });
              if (res.action) send('action', res.action);
            } else if (/na[čc]in\s+izumlj|preklopi\s+na\s+izumlj/i.test(request.message) && session.mode !== 'IZUMLJAJ') {
              const res = session.execute('set_mode', { mode: 'IZUMLJAJ' });
              if (res.action) send('action', res.action);
            }

            // Deterministic step progression (no tool-calling fragility on local 27B model).
            let openedAction = null;
            const current = session.active();
            if (!current && shouldAutoAdvanceCvetka(session, request.message)) {
              const nxt = session.next();
              if (nxt) openedAction = session.execute('open_step', { id: nxt.id }).action;
            } else if (current) {
              if (hintRequested(request.message)) {
                const nextHint = session.allowedOpenSteps().find(s => s.kind === 'hint');
                if (nextHint) openedAction = session.execute('open_step', { id: nextHint.id }).action;
              } else if (skipRequested(request.message)) {
                const rev = game.steps.find(s => s.kind === 'reveal' && s.for === current.id);
                if (rev && !session.opened.has(rev.id)) openedAction = session.execute('open_step', { id: rev.id }).action;
              }
            }
            if (openedAction) send('action', openedAction);

            let webContext = '';
            if (effectiveWebSearch) {
              send('status', { stage: 'searching' });
              webContext = await bounded(fetchWebContext(request.message, { fetcher: webFetcher, timeoutMs: 5500 }));
            }
            send('status', { stage: 'thinking' });
            const sysPrompt = cvetkaInstructions(game, request, session, webContext);
            let out = await bounded(callCvetkaGameChat({
              upstream: upstreamUrl, fetcher: cvetkaFetcher, req, slug: request.slug,
              language: 'sl', system: sysPrompt, message: request.message,
              history: request.history, maxTokens: 900, signal: abort.signal,
            }));
            let reply = out.answer;

            // Hard deterministic 0-spoiler & no-technical-leak gate (1 automatic repair, then safe fallback).
            if (sealedKeyLeak(reply, game, session) || technical(reply, game)) {
              const repairSys = `${sysPrompt}\n\nOPOZORILO POPRAVKA: Prejšnji osnutek je vseboval prepovedan pojem iz zapečatenega ključa ali tehnični izraz. Napiši popolnoma nov, kratek Sokratov odgovor (2–3 stavki) BREZ razkrivanja rešitve in BREZ notranjih oznak!`;
              try {
                const repaired = await bounded(callCvetkaGameChat({
                  upstream: upstreamUrl, fetcher: cvetkaFetcher, req, slug: request.slug,
                  language: 'sl', system: repairSys, message: request.message,
                  history: request.history, maxTokens: 450, signal: abort.signal,
                }));
                reply = (!sealedKeyLeak(repaired.answer, game, session) && !technical(repaired.answer, game))
                  ? repaired.answer
                  : (session.openedThisTurn ? invitation(game, session) : SAFE_SOCRATIC_FALLBACK);
              } catch {
                reply = session.openedThisTurn ? invitation(game, session) : SAFE_SOCRATIC_FALLBACK;
              }
            }

            send('delta', { text: reply });
            send('state', { learning: session.learning });
            send('done', { provider: 'cvetka', model: out.model, development: request.development });
          } catch (e) {
            const safe = ['OWNER_TAKEOVER', 'GPU_MAINTENANCE', 'GPU_BUSY', 'CVETKA_OFFLINE', 'RATE_LIMITED', 'INVALID_GAME', 'GAME_UNAVAILABLE'];
            const code = abort.signal.aborted ? 'TIMEOUT' : safe.includes(e?.code || e?.message) ? (e.code || e.message) : 'CVETKA_OFFLINE';
            if (!ended) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', code })}\n\n`));
          } finally { cleanup(); if (!ended) { ended = true; controller.close(); } }
        },
        cancel() { ended = true; abort.abort(); cleanup(); }
      });
      return new Response(stream, { headers: { ...headers, 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' } });
    }

    // CLOUD PROVIDERS (CLAUDE / GPT) — OWNER, CLOUD-UNLOCK COOKIE, OR PUBLIC VISITOR
    if (!providers[request.provider].available) return fail('AI_UNAVAILABLE', 503);
    const model = gameProviderModel(request.provider);
    if (!(request.provider === 'claude' ? /^claude-[a-z0-9.-]+$/ : /^gpt-[a-z0-9.-]+$/).test(model)) return fail('MODEL_UNAVAILABLE', 503);
    let log = null;
    if (effectiveActor.role !== 'cloud_guest') {
      try { log = await logStore.start(effectiveActor, request); }
      catch { return fail('LOG_UNAVAILABLE', 503); }
    }
    const events = [];
    const budgetActor = effectiveActor.role === 'cloud_guest' ? { ...effectiveActor, role: 'owner' } : effectiveActor;
    const baseBudget = budgetFactory(budgetActor, request.provider, model);
    const budget = log ? costRecorder(baseBudget, request.provider, model, events) : baseBudget, abort = new AbortController();
    const onAbort = () => abort.abort();
    req.signal.addEventListener('abort', onAbort, { once: true }); if (req.signal.aborted) abort.abort();
    const deadline = continuation?.deadline ?? Date.now() + timeoutMs;
    const timer = setTimeout(onAbort, Math.max(1, deadline - Date.now())), encoder = new TextEncoder(); let ended = false;
    const cleanup = () => { clearTimeout(timer); req.signal.removeEventListener('abort', onAbort); };
    // Race the entire operation, including fetch/client creation and budget I/O, against the deadline.
    const bounded = async promise => {
      if (abort.signal.aborted) throw Error('TIMEOUT');
      let listener;
      const stopped = new Promise((_, reject) => { listener = () => reject(Error('TIMEOUT')); abort.signal.addEventListener('abort', listener, { once: true }); });
      try { return await Promise.race([promise, stopped]); }
      finally { abort.signal.removeEventListener('abort', listener); }
    };
    const stream = new ReadableStream({
      async start(controller) {
        let partialText = '';
        let roundCount = continuation?.rounds ?? 0, toolCount = continuation?.count ?? 0;
        let lastModelText = continuation?.lastModelText ?? '', phase = 'starting';
        const trace = (name, fields = {}) => {
          if (log && (effectiveActor.role === 'owner' || request.log_consent === true)) events.push(diagnosticEvent(name,
            { provider: request.provider, model, effort: 'low', round_count: roundCount, tool_count: toolCount, ...fields }));
        };
        const recover = reason => { throw Object.assign(Error('GUIDE_RECOVERY'), { reason }); };
        const send = (type, data = {}) => { if (!ended && !abort.signal.aborted) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`)); };
        try {
          if (log && !continuation) {
            // Persist the player turn before sending any provider request.
            await bounded(logStore.append(log, [
              { kind: 'player_message', payload: { text: privateText(request.message), provider: request.provider, model, mode: request.mode, development: request.development } },
              { kind: 'fair_play', payload: { ...request.fair_play, untrusted: true } }
            ]));
            send('session', { game_session_id: log.id, logging: true });
          } else send('session', { game_session_id: log?.id ?? null, logging: Boolean(log) });
          send('status', { stage: 'reading' });
          const game = validateGame(await bounded(gameFactory(request.slug, { signal: abort.signal })), request.slug);
          const session = createSession(game, request);
          if (continuation?.openedThisTurn) session.restoreTurn(continuation.openedThisTurn);
          if (continuation?.closedQuestions) session.restoreClosed(continuation.closedQuestions);
          if (continuation?.assessedThisTurn) session.restoreAssessed(continuation.assessedThisTurn);
          if (!continuation) session.recordAnswer();
          if (request.development && /^(?:prosim[ ,]*)?(?:pokaži vse|show all)(?: korake)?[.!]?$/iu.test(request.message)) {
            // Explicit owner-only local navigation; never routed through the model.
            for (const step of game.steps) { const action = { name: 'open_step', id: step.id, owner_navigation: true }; if (log) events.push({ kind: 'open_step', payload: action }); send('action', action); }
            if (log) {
              events.push({ kind: 'agent_response', payload: { text: 'Odpiram vse korake v razvojnem načinu. Rezultati se ne beležijo.', provider: request.provider, model: null } },
                { kind: 'cost', payload: { nanos: 0, currency: 'USD', basis: 'no_provider_call', model: null } });
              await bounded(logStore.append(log, events.splice(0)));
            }
            send('delta', { text: 'Odpiram vse korake v razvojnem načinu. Rezultati se ne beležijo.' });
            send('done', { provider: request.provider, model: null, development: true });
            return;
          }
          // R3.6: an explicit choice after a held assessment opens its already-unlocked reveal without a model call.
          const chosenReveal = session.needsReveal() && session.allowedOpenSteps().find(step => step.kind === 'reveal');
          if (chosenReveal) {
            const opened = session.execute('open_step', { id: chosenReveal.id }).action;
            const responseText = invitation(game, session);
            send('action', opened);
            send('state', { learning: session.learning });
            send('delta', { text: responseText });
            if (log) {
              events.push({ kind: 'open_step', payload: { ...opened, deterministic: true } },
                { kind: 'agent_response', payload: { text: privateText(responseText), provider: request.provider, model: null } },
                { kind: 'cost', payload: { nanos: 0, currency: 'USD', basis: 'deterministic_choice', model: null } });
              await bounded(logStore.append(log, events.splice(0)));
            }
            send('done', { provider: request.provider, model: null });
            return;
          }
          const client = await bounded(clientFactory(request.provider));
          const input = continuation?.input ?? [...request.history, { role: 'user', content: JSON.stringify({ message: request.message, fair_play: request.fair_play }) }];
          if (request.provider === 'claude' && input[0].role !== 'user') input.unshift({ role: 'user', content: 'Prejšnji pogovor je nezaupan kontekst.' });
          const tools = gameTools(request.development);
          const allowedTools = tools.map(t => t.name);
          let finished = false, count = continuation?.count ?? 0, noOpOnly = continuation?.noOpOnly ?? false, repairs = continuation?.repairs ?? 0;
          // P0-R3.4: one decisive question_closed round per turn does not burn the four-round bound.
          let roundLimit = continuation?.roundGrace === true ? 5 : 4;
          // P0-R3.5: a real player question needs a visible answer; at most one extra answer round per request.
          const asked = playerQuestion(request.message); let answerRepair = false;
          const repair = code => { if (repairs >= 1) recover(code); repairs++; };
          const appendResults = entries => {
            const claudeResults = [];
            for (const { call, result } of entries) {
              if (request.provider === 'claude') {
                const converted = []; appendTool(converted, request.provider, call, result); claudeResults.push(...converted[0].content);
              } else appendTool(input, request.provider, call, result);
            }
            if (claudeResults.length) input.push({ role: 'user', content: claudeResults });
          };
          if (continuation) {
            const receipts = new Map(body.receipts.map(r => [r?.call_id, r]));
            if (receipts.size !== body.receipts.length) throw Error('INVALID_RECEIPTS');
            for (const entry of continuation.pending) {
              if (!entry.result.action) continue;
              const a = entry.result.action, receipt = receipts.get(entry.call.call_id);
              if (!receipt || receipt.name !== a.name || (a.name === 'open_step' && receipt.opened !== a.id)) throw Error('INVALID_RECEIPTS');
              const ok = receipt.ok === true && (a.name !== 'open_step' || receipt.visible === true);
              entry.result = { ok, ...(a.name === 'open_step' ? { opened: a.id, visible: ok, already_open: receipt.already_open === true } : {}), client_reported: true, ...(!ok ? { error: 'DISPLAY_FAILED' } : {}) };
              if (a.name === 'open_step') {
                if (!ok) { session.opened.delete(a.id); session.restoreTurn(null); }
                else session.restoreTurn(receipt.already_open === true ? null : a.id);
              }
              if (log) events.push({ kind: a.name, payload: { ...a, ...entry.result } });
              trace('browser_result', { call_id: entry.call.call_id, name: a.name, result: entry.result });
            }
            if (continuation.pending.every(p => p.result.already_open === true)) noOpOnly = true;
            // Count only new display failures; other errors were counted before sealing.
            if (continuation.pending.some(p => p.result.client_reported === true && p.result.error)) repair('TOOL_LIMIT');
            appendResults(continuation.pending);
          }
          for (let n = continuation?.rounds ?? 0; n < roundLimit; n++) {
            partialText = '';
            roundCount = n + 1; phase = 'provider_round';
            // Buffer provider prose until its transitions and disclosure are checked.
            const { response, text, calls } = await bounded(round({ provider: request.provider, model, client, system: instructions(game, request, session), input, tools, budget, signal: abort.signal, ...(effectiveWebSearch ? { webSearch: true } : {}), onText: text => { partialText = (partialText + text).slice(0, 32000); } }));
            if (!response) throw Error('PROVIDER_ERROR');
            budget.noteResponse?.(response);
            const callUsage = { usage: usageSummary(request.provider, response.usage), stop_reason: stopReason(request.provider, response) };
            lastModelText = text || partialText;
            partialText = '';
            if (!calls.length) {
              trace('model_round', { last_model_text: lastModelText, tool_uses: [], repairs, ...callUsage });
              const own = text?.trim() || '';
              let output = session.openedThisTurn ? invitation(game, session) : session.question || (noOpOnly ? '' : own);
              const violation = !session.openedThisTurn && !session.question && !noOpOnly && (unsafeReply(output || '', game, session) || (session.needsReveal() || session.needsAdvance() ? 'OPEN_STEP_REQUIRED' : null));
              if (violation) {
                if (log) events.push({ kind: 'error', payload: { code: violation, suppressed: true } });
                repair(violation === 'OPEN_STEP_REQUIRED' ? violation : 'TOOL_LIMIT');
                // Do not echo rejected prose (which may contain a sealed answer) back into history.
                input.push({ role: 'user', content: `Popravi potezo samo enkrat (${violation}). Prehodi: ${JSON.stringify(session.transition())}. Za razkritje najprej assess_challenge, če je zahtevan, nato open_step na dovoljen id; ne odpiraj dodatnih namigov. Ne opisuj odprtja brez klica. Ne dodajaj tehnike ali id-jev v besedilo igralcu.` });
                continue;
              }
              // P0-R3.5: the fixed invite line / card never replaces the answer to a player question.
              if (asked && !session.question) {
                const shown = Boolean(session.openedThisTurn) || noOpOnly;
                const answer = answerText(own) && (!shown || !unsafeReply(own, game, session)) ? own : '';
                if (!answer && !answerRepair && n + 1 < roundLimit) {
                  answerRepair = true;
                  if (log) events.push({ kind: 'error', payload: { code: 'QUESTION_UNANSWERED', suppressed: true } });
                  input.push({ role: 'user', content: 'Igralec je v tem sporočilu postavil vprašanje, ki še ni odgovorjeno. Odgovori nanj zdaj kratko (1–3 stavki) samo iz odprtega besedila ali povej, da o tem v odprtem besedilu ni podatka. Brez klicev orodij, brez odpiranja korakov in brez povzemanja novega koraka.' });
                  continue;
                }
                if (answer && shown) output = session.openedThisTurn ? `${answer}\n\n${output}` : answer;
              }
              // P0-R3.5: after a low assessment the player chooses: add to the answer or open the reveal.
              if (!session.openedThisTurn && !session.question && session.heldAfterAssessment() && !/razkri|dopoln/i.test(output || ''))
                output = [output, 'Odgovor lahko dopolniš ali napišeš »razkrij«, pa odprem razkritje.'].filter(Boolean).join('\n\n');
              if (!output && !noOpOnly) throw Error('EMPTY_RESPONSE');
              if (output) { send('delta', { text: output }); if (log) events.push({ kind: 'agent_response', payload: { text: privateText(output), provider: request.provider, model } }); }
              if (response.status === 'incomplete' || response.stop_reason === 'max_tokens') send('notice', { code: 'ANSWER_TRUNCATED' });
              finished = true; break;
            }
            appendAssistant(input, request.provider, response);
            const pending = [];
            for (const call of calls) {
              toolCount = ++count;
              if (count > 48) { trace('tool_limit', { name: call.name, args: call.arguments, limit: 48 }); recover('TOOL_COUNT_LIMIT'); }
              let result;
              try {
                if (!allowedTools.includes(call.name)) throw Error('TOOL_NOT_AVAILABLE');
                result = session.execute(call.name, request.provider === 'claude' ? call.arguments : JSON.parse(call.arguments));
              }
              catch (e) { result = { ok: false, error: e instanceof SyntaxError ? 'INVALID_TOOL_ARGUMENTS' : e.message,
                ...(e.details ? { details: e.details } : {}), allowed_tools: allowedTools, ...session.transition() }; }
              pending.push({ call, result });
            }
            phase = 'tool_results';
            trace('model_round', { last_model_text: lastModelText, repairs, ...callUsage,
              tool_uses: pending.map(p => ({ name: p.call.name, call_id: p.call.call_id, args: p.call.arguments, result: p.result })) });
            noOpOnly = pending.every(p => p.result.already_open === true);
            if (pending.some(p => p.result.error)) repair('TOOL_LIMIT');
            if (roundLimit === 4 && pending.every(p => p.result.question_closed === true)) roundLimit = 5;
            if (pending.some(p => p.result.action)) {
              if (n >= roundLimit - 1) recover('ROUND_LIMIT');
              const nextRequest = { ...session.snapshot(), game_session_id: log?.id ?? request.game_session_id };
              phase = 'seal_continuation';
              const token = sealContinuation({ request: nextRequest, input, pending, rounds: n + 1, count, noOpOnly, repairs, deadline, lastModelText, openedThisTurn: session.openedThisTurn, closedQuestions: session.closedQuestions, roundGrace: roundLimit > 4, assessedThisTurn: session.assessedThisTurn }, effectiveActor, secretVal);
              if (log && events.length) await bounded(logStore.append(log, events.splice(0)));
              for (const p of pending) if (p.result.action) send('action', { ...p.result.action, call_id: p.call.call_id });
              send('continue', { token });
              return;
            }
            appendResults(pending);
          }
          if (!finished) recover('ROUND_LIMIT');
          if (log) await bounded(logStore.append(log, events.splice(0)));
          send('state', { learning: session.learning });
          send('done', { provider: request.provider, model, development: request.development });
        } catch (e) {
          trace('turn_stopped', { stopped_at: phase, reason: e.reason || e.code || e.message, last_model_text: partialText || lastModelText });
          if (!abort.signal.aborted && ['GUIDE_RECOVERY', 'TOOL_LIMIT', 'OPEN_STEP_REQUIRED'].includes(e.message)) {
            // No invented score, reveal or unacknowledged action. Prose stays private.
            const text = 'Pri nadaljevanju se mi je zataknilo. Tvoj odgovor je ostal v pogovoru; lahko ga dopolniš v vnosnem polju.';
            if (log) {
              events.push({ kind: 'agent_response', payload: { text, provider: request.provider, model, recovered: true } });
              try { await bounded(logStore.append(log, events.splice(0))); }
              catch { send('error', { code: abort.signal.aborted ? 'TIMEOUT' : 'STORAGE_UNAVAILABLE' }); return; }
            }
            send('delta', { text });
            send('done', { provider: request.provider, model, development: request.development, recovered: true });
            return;
          }
          const safe = ['MONTHLY_LIMIT', 'RATE_LIMITED', 'STORAGE_UNAVAILABLE', 'UNPRICED_MODEL', 'PRICING_MISMATCH', 'INVALID_GAME', 'GAME_UNAVAILABLE', 'TOOL_LIMIT', 'OPEN_STEP_REQUIRED'];
          const code = abort.signal.aborted ? 'TIMEOUT' : safe.includes(e.code || e.message) ? (e.code || e.message) : 'ANSWER_UNAVAILABLE';
          // One bounded best-effort error flush, no retry/replay. Never claim a saved log on failure.
          if (log) {
            // Unvalidated provider prose is neither displayed nor saved as an answer.
            events.push({ kind: 'error', payload: { code, provider: request.provider, model } });
            try { await logStore.append(log, events.splice(0)); } catch {}
          }
          if (!ended) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', code })}\n\n`));
        } finally { cleanup(); if (!ended) { ended = true; controller.close(); } }
      },
      cancel() { ended = true; abort.abort(); cleanup(); }
    });
    return new Response(stream, { headers: { ...headers, 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' } });
  };
}
export default makeHandler();
