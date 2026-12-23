import { safeMarkdown } from './markdown.mjs';
import { gameGuideError } from './errors.mjs';
// Only the escaped markdown subset can produce panel markup.
const STUDIO_API_BASE = '/api/ai8-studio';
const GUIDE_HEALTH_URL = '/api/ai8-guide/health';
const TAKEOVER_TOKEN_KEY = 'ai8_gpu_takeover_token';

function getTakeoverToken() {
  try { return sessionStorage.getItem(TAKEOVER_TOKEN_KEY) || ''; } catch { return ''; }
}
function setTakeoverToken(tok) {
  try {
    if (tok) sessionStorage.setItem(TAKEOVER_TOKEN_KEY, tok);
    else sessionStorage.removeItem(TAKEOVER_TOKEN_KEY);
  } catch {}
}

export async function mountGameGuide() {
  const match = location.pathname.match(/^\/game\/(dayton1903|faraday1831|navierstokes1845|tesla1888|_fixture)\/(?:index\.html)?$/);
  if (!match || document.getElementById('game-guide')) return;
  const slug = match[1], page = document.querySelector('[data-game-page]') || document.querySelector('main');
  if (!page) return;
  const english = document.documentElement.lang.toLowerCase().startsWith('en');
  const readText = english ? {
    title: 'Read without an agent', next: 'Next step', all: 'Open all',
    warning: 'Reading without an agent reveals all solutions — the “Invent with AI” game loses its true purpose. Continue?',
    yes: 'Continue', no: 'Cancel', active: 'Reading without an agent · progress stays in this tab. No logging.',
    collapse: 'Minimize panel', expand: 'Expand panel', start: 'Let’s start the game', description: 'Read the steps yourself. Continuing can reveal solutions.',
    cloudUnlockBtn: '🔐 GPT / Claude', cloudLockBtn: '🔓 Lock GPT/Claude',
    takeoverBtn: '🔒 Take GPU', takeoverActiveBtn: '⚡ Return GPU',
    freeOffBtn: '⚡ Free R&D: OFF', freeOnBtn: '⚡ Free R&D: ON',
    webOffBtn: '🌐 Web: OFF', webOnBtn: '🌐 Web: ON',
    hubLink: '← All episodes',
    cvetkaReady: 'AI8-Cvetka (single local LLM · no login). Progress stays in this browser tab.',
    cvetkaBusyTakeover: 'OMEN GPU is reserved for a research session. Reading without an agent (or unlocked Claude/GPT) remains available.',
    cvetkaOffline: 'AI8-Cvetka is temporarily unreachable — reading without an agent remains available.'
  } : {
    title: 'Branje brez agenta', next: 'Naslednji korak', all: 'Odpri vse',
    warning: 'Branje brez agenta razkrije vse rešitve — igra ‘Izumljaj z AI’ s tem izgubi svoj pravi pomen. Nadaljuj?',
    yes: 'Nadaljuj', no: 'Prekliči', active: 'Branje brez agenta · napredek ostane v tem zavihku. Brez beleženja.',
    collapse: 'Zmanjšaj panel', expand: 'Razširi panel', start: 'Začniva igro', description: 'Samostojno prebiraj korake. Nadaljevanje lahko razkrije rešitve.',
    cloudUnlockBtn: '🔐 GPT / Claude', cloudLockBtn: '🔓 Zakleni GPT/Claude',
    takeoverBtn: '🔒 Prevzemi GPU', takeoverActiveBtn: '⚡ Vrni GPU',
    freeOffBtn: '⚡ Svobodni način: OFF', freeOnBtn: '⚡ Svobodni način: ON',
    webOffBtn: '🌐 Internet: OFF', webOnBtn: '🌐 Internet: ON',
    hubLink: '← Vse epizode',
    cvetkaReady: 'AI8-Cvetka (enojni lokalni LLM · brez prijave). Napredek ostane v tem zavihku.',
    cvetkaBusyTakeover: 'OMEN GPU je trenutno rezerviran za raziskovalno sejo — branje brez agenta (ali odklenjena Claude/GPT) deluje normalno.',
    cvetkaOffline: 'AI8-Cvetka trenutno ni dosegljiva — branje brez agenta deluje brez napake.'
  };
  const panel = document.createElement('aside'); panel.id = 'game-guide'; panel.setAttribute('aria-label', 'Vodnik igre');
  panel.innerHTML = `<header class="gg-head"><div><small>PRED IZUMOM</small><strong>Vodnik igre</strong><a class="gg-hub-link" href="/game/">${readText.hubLink}</a></div><div class="gg-providers" aria-label="Enojni model"><button type="button" data-provider="cvetka" aria-pressed="true">AI8-Cvetka</button><button type="button" data-provider="claude" aria-pressed="false" hidden>Claude</button><button type="button" data-provider="gpt" aria-pressed="false" hidden>GPT</button></div></header>
    <button id="gg-collapse" type="button" aria-expanded="true" aria-controls="gg-body">${readText.collapse}</button><div id="gg-body">
    <div class="gg-ops-bar" role="group" aria-label="Odklep in GPU">
      <button id="gg-cloud-btn" type="button">${readText.cloudUnlockBtn}</button>
      <button id="gg-takeover-btn" type="button">${readText.takeoverBtn}</button>
    </div>
    <div class="gg-ops-bar gg-power-bar" role="group" aria-label="Svobodni način in internet">
      <button id="gg-free-btn" type="button" aria-pressed="false">${readText.freeOffBtn}</button>
      <button id="gg-web-btn" type="button" aria-pressed="false">${readText.webOffBtn}</button>
    </div>
    <form id="gg-cloud-form" class="gg-inline-form" hidden>
      <input id="gg-cloud-pw" name="password" type="password" autocomplete="off" maxlength="256" placeholder="${english ? 'Game password for Claude / GPT' : 'Geslo igre za Claude / GPT'}" required>
      <button id="gg-cloud-submit" type="submit">${english ? 'Unlock' : 'Odkleni'}</button>
      <button id="gg-cloud-cancel" type="button" aria-label="${english ? 'Close' : 'Zapri'}">×</button>
      <p id="gg-cloud-err" class="gg-inline-err" hidden role="alert"></p>
    </form>
    <form id="gg-takeover-form" class="gg-inline-form" hidden>
      <input id="gg-takeover-pw" name="password" type="password" autocomplete="current-password" maxlength="256" placeholder="${english ? 'Owner GPU takeover password' : 'Lastniško geslo za prevzem GPU'}" required>
      <button id="gg-takeover-submit" type="submit">${english ? 'Take GPU' : 'Prevzemi'}</button>
      <button id="gg-takeover-cancel" type="button" aria-label="${english ? 'Close' : 'Zapri'}">×</button>
      <p id="gg-takeover-err" class="gg-inline-err" hidden role="alert"></p>
    </form>
    <section id="gg-read" class="gg-read" hidden aria-label="${readText.title}"><strong>${readText.title}</strong><p class="gg-read-description">${readText.description}</p><div class="gg-read-buttons"><button id="gg-read-next" type="button" disabled>${readText.next}</button><button id="gg-read-all" type="button" disabled>${readText.all}</button></div><div id="gg-read-confirm" hidden role="group" aria-labelledby="gg-read-warning"><p id="gg-read-warning">${readText.warning}</p><button id="gg-read-yes" type="button">${readText.yes}</button><button id="gg-read-no" type="button">${readText.no}</button></div></section>
    <div class="gg-controls"><label>Način <select id="gg-mode"><option value="ZGODBA">Zgodba</option><option value="IZUMLJAJ">Izumljaj z njim</option></select></label><label id="gg-development-wrap" hidden><input id="gg-development" type="checkbox" checked> Razvoj · brez rezultatov</label></div>
    <div id="gg-dev-tools" hidden><select id="gg-jump" aria-label="Skok na korak"></select><button id="gg-all" type="button">Pokaži vse</button></div>
    <div class="gg-controls gg-log-controls"><label id="gg-consent-wrap" hidden><input id="gg-consent" type="checkbox"> Dovolim zasebno beleženje poteka (privzeto ne).</label><span id="gg-log-info"></span><button id="gg-export" type="button">Izvozi potek (.md)</button><button id="gg-delete" type="button">Izbriši moj zapis</button></div>
    <details id="gg-login-details" hidden><summary>Prijava lastnika</summary><form id="gg-login"><label>E-pošta<input name="email" type="email" autocomplete="username" required></label><label>Geslo<input name="password" type="password" autocomplete="current-password" required maxlength="256"></label><button>Prijava</button></form></details>
    <div id="gg-messages" role="log" aria-label="Pogovor z vodnikom"><div class="gg-welcome"><span>✦</span><h2>Stopi v čas <br>pred izumom.</h2><p>Poslušaj zgodbo ali razmišljaj z izumiteljem. Korake odpirava skupaj z AI8-Cvetko.</p></div></div>
    <div id="gg-status" role="status">Preverjam vodnika …</div>
    <div id="gg-start-area"><button id="gg-start" type="button" data-gg-action="start" hidden disabled>${readText.start}</button></div>
    <form id="gg-compose"><label class="gg-sr" for="gg-input">Tvoje sporočilo</label><div class="gg-input-wrap"><textarea id="gg-input" rows="2" maxlength="4000" placeholder="Napiši vodniku … (npr. »začniva«)" required></textarea><button id="gg-send" aria-label="Pošlji" disabled>↑</button></div><p class="gg-fine">Enojni lokalni LLM AI8-Cvetka · brez prijave. Signali tipkanja niso dokaz pomoči.</p></form></div>`;
  document.body.append(panel); page.classList.add('gg-page');
  const $ = id => panel.querySelector('#' + id), input = $('gg-input'), status = $('gg-status');
  let game, owner = false, cloudUnlocked = false, development = false, mode = 'IZUMLJAJ', provider = 'cvetka', busy = false, allowed = true, history = [], transcript = [], opened = new Set(), results = {}, learning = { asked: [], cards: {} };
  let freeMode = false, webSearch = false;
  const freeKey = `ai8.game.free.v1:${slug}`;
  const webKey = `ai8.game.web.v1:${slug}`;
  try { freeMode = sessionStorage.getItem(freeKey) === '1'; } catch {}
  try { webSearch = sessionStorage.getItem(webKey) === '1'; } catch {}
  let providerInfo = { cvetka: { available: true }, claude: { available: false }, gpt: { available: false } };
  let gpuHealth = { ok: true, gpu_ready: true, owner_takeover: false, gpu_maintenance: false };
  let gameSession = null, logConsent = false, eventQueue = Promise.resolve(), eventPending = 0;
  let agentAvailable = true, readActive = false, readConfirmed = false, pendingRead = null, readOpened = new Set();
  let signals = { paste_events: 0, paste_length: 0, typing_ms: 0, blur_ms: 0 }, lastKey = 0, away = null;
  const key = () => `ai8.game.v1:${slug}:${development ? 'development' : 'play'}`;
  const readKey = `ai8.game.read.v1:${slug}`;
  const startKey = `ai8.game.start.v1:${slug}`, startBlocks = [...page.querySelectorAll('[data-gg-start]')];
  let started = false, accessReady = false;
  try { started = sessionStorage.getItem(startKey) === '1'; } catch {}
  function markStarted() {
    started = true;
    try { sessionStorage.setItem(startKey, '1'); } catch {}
    updateReadControls();
  }
  function providerDisplayName(p) {
    if (p === 'claude') return 'Claude';
    if (p === 'gpt') return 'GPT';
    return 'AI8-Cvetka';
  }
  function updateTakeoverUI() {
    const owned = Boolean(getTakeoverToken());
    const btn = $('gg-takeover-btn');
    if (btn) {
      btn.textContent = owned ? readText.takeoverActiveBtn : readText.takeoverBtn;
      btn.classList.toggle('is-active', owned);
    }
  }
  function updatePowerUI() {
    const fBtn = $('gg-free-btn');
    const wBtn = $('gg-web-btn');
    if (fBtn) {
      fBtn.textContent = freeMode ? readText.freeOnBtn : readText.freeOffBtn;
      fBtn.classList.toggle('is-active', freeMode);
      fBtn.setAttribute('aria-pressed', String(freeMode));
    }
    const webActive = Boolean(webSearch && cloudUnlocked);
    if (wBtn) {
      wBtn.textContent = webActive ? readText.webOnBtn : readText.webOffBtn;
      wBtn.classList.toggle('is-active', webActive);
      wBtn.setAttribute('aria-pressed', String(webActive));
    }
  }
  function updateProviderButtons() {
    const cBtn = panel.querySelector('[data-provider="cvetka"]');
    const clBtn = panel.querySelector('[data-provider="claude"]');
    const gBtn = panel.querySelector('[data-provider="gpt"]');
    if (cBtn) cBtn.disabled = !providerInfo.cvetka?.available;
    if (clBtn) {
      clBtn.hidden = !cloudUnlocked;
      clBtn.disabled = !cloudUnlocked || !providerInfo.claude?.available;
    }
    if (gBtn) {
      gBtn.hidden = !cloudUnlocked;
      gBtn.disabled = !cloudUnlocked || !providerInfo.gpt?.available;
    }
    if (!cloudUnlocked && (provider === 'claude' || provider === 'gpt')) provider = 'cvetka';
    panel.querySelectorAll('[data-provider]').forEach(b => b.setAttribute('aria-pressed', String(provider === b.dataset.provider)));
    const cloudBtn = $('gg-cloud-btn');
    if (cloudBtn) {
      cloudBtn.textContent = cloudUnlocked ? readText.cloudLockBtn : readText.cloudUnlockBtn;
      cloudBtn.classList.toggle('is-active', cloudUnlocked);
    }
    const curAvail = provider === 'cvetka' ? Boolean(providerInfo.cvetka?.available) : Boolean(cloudUnlocked && providerInfo[provider]?.available);
    agentAvailable = Boolean(providerInfo.cvetka?.available || (cloudUnlocked && (providerInfo.claude?.available || providerInfo.gpt?.available)));
    $('gg-send').disabled = busy || eventPending > 0 || !curAvail;
    updatePowerUI();
  }
  function updateStartControls() {
    const fallback = readActive || !allowed || !agentAvailable;
    panel.dataset.compact = String(fallback);
    const button = $('gg-start');
    const target = fallback ? panel.querySelector('.gg-read-buttons') : $('gg-start-area');
    if (button.parentNode !== target) target.prepend(button);
    button.hidden = started || !game || !accessReady;
    button.disabled = busy || eventPending > 0 || !game || !accessReady;
    button.textContent = fallback ? readText.next : readText.start;
    $('gg-read-next').hidden = fallback && !started;
    for (const block of startBlocks) {
      block.hidden = started || !game || !accessReady;
      for (const trigger of block.querySelectorAll('[data-gg-action="start"]')) {
        trigger.disabled = button.disabled;
        trigger.textContent = button.textContent;
      }
    }
  }
  function updateReadControls() {
    $('gg-read').hidden = !game || (owner && allowed && agentAvailable && !readActive);
    const finished = !game || game.steps.every(s => readOpened.has(s.id));
    for (const id of ['gg-read-next', 'gg-read-all']) $(id).disabled = finished || busy || eventPending > 0;
    panel.dataset.reading = String(readActive);
    updateStartControls();
  }
  function showReading() {
    for (const s of game.steps) {
      const node = document.getElementById(s.id);
      if (node?.matches('section.g-step') && node.dataset.kind === s.kind) node.hidden = !readOpened.has(s.id);
    }
    status.textContent = readText.active;
    updateReadControls();
  }
  function restoreReading() {
    readOpened = new Set([game.steps[0].id]); readActive = false; readConfirmed = false;
    try {
      const data = JSON.parse(sessionStorage.getItem(readKey) || 'null');
      if (data?.confirmed === true) {
        readConfirmed = true; readActive = true;
        for (const id of Array.isArray(data.opened) ? data.opened : []) if (game.steps.some(s => s.id === id)) readOpened.add(id);
      }
    } catch {}
    if (readActive) { markStarted(); showReading(); }
    updateReadControls();
  }
  function readSteps(which) {
    if (!game || busy || eventPending || $('gg-read').hidden) return;
    if (!readConfirmed) { pendingRead = which; $('gg-read-confirm').hidden = false; $('gg-read-yes').focus(); return; }
    if (!readActive) for (const s of game.steps) {
      const node = document.getElementById(s.id);
      if (node?.matches('section.g-step') && node.dataset.kind === s.kind && !node.hidden) readOpened.add(s.id);
    }
    readActive = true;
    markStarted();
    const next = game.steps.find(s => !readOpened.has(s.id));
    for (const s of which === 'all' ? game.steps : next ? [next] : []) readOpened.add(s.id);
    try { sessionStorage.setItem(readKey, JSON.stringify({ confirmed: true, opened: [...readOpened] })); } catch {}
    showReading();
    if (next) document.getElementById(next.id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
  $('gg-read-next').addEventListener('click', () => readSteps('next'));
  $('gg-read-all').addEventListener('click', () => readSteps('all'));
  $('gg-read-yes').addEventListener('click', () => {
    if (!pendingRead || busy || eventPending) return;
    readConfirmed = true; const which = pendingRead; pendingRead = null; $('gg-read-confirm').hidden = true; readSteps(which);
    $('gg-read-next').focus();
  });
  $('gg-read-no').addEventListener('click', () => { pendingRead = null; $('gg-read-confirm').hidden = true; $('gg-read-next').focus(); });
  function startGame() {
    if (started || !accessReady || !game || busy || eventPending) return;
    markStarted();
    if (readActive || !allowed || !agentAvailable) { readSteps('next'); return; }
    const message = mode === 'IZUMLJAJ'
      ? 'Začniva igro v načinu Izumljaj. Odpri naslednji korak na strani, povabi me k branju in počakaj na moj odgovor.'
      : 'Začniva igro v načinu Zgodba. Odpri naslednji korak na strani, povabi me k branju in počakaj.';
    sendMessage(message);
  }
  $('gg-start').addEventListener('click', startGame);
  for (const block of startBlocks) for (const trigger of block.querySelectorAll('[data-gg-action="start"]')) trigger.addEventListener('click', startGame);
  $('gg-collapse').addEventListener('click', () => {
    $('gg-body').hidden = !$('gg-body').hidden;
    $('gg-collapse').setAttribute('aria-expanded', String(!$('gg-body').hidden));
    $('gg-collapse').textContent = $('gg-body').hidden ? readText.expand : readText.collapse;
    panel.dataset.collapsed = String($('gg-body').hidden);
  });
  const render = (item, role, text) => {
    item.dataset.raw = text;
    if (role === 'assistant') item.innerHTML = safeMarkdown(text); else item.textContent = text;
    item.querySelector('.gg-choice-actions')?.remove();
    if (role === 'assistant' && !freeMode && /dopolni[šs]|razkrij/i.test(text)) {
      const actions = document.createElement('div'); actions.className = 'gg-choice-actions';
      const add = document.createElement('button'); add.type = 'button'; add.textContent = 'Dopolni';
      add.addEventListener('click', () => { input.focus(); input.select(); });
      const reveal = document.createElement('button'); reveal.type = 'button'; reveal.textContent = 'Razkrij';
      reveal.addEventListener('click', () => sendMessage('Razkrij.'));
      actions.append(add, reveal); item.append(actions);
    }
  };
  const say = (role, text) => { const item = document.createElement('div'); item.className = 'gg-message'; item.dataset.role = role; render(item, role, text); $('gg-messages').append(item); $('gg-messages').scrollTop = $('gg-messages').scrollHeight; return item; };
  function compactTranscript(items) {
    const cards = items.filter(m => m.role === 'assistant' && game.steps.some(s => s.id === m.step && s.kind === 'reveal')).slice(-10);
    const keep = new Set(cards);
    for (let i = items.length - 1; i >= 0 && keep.size < 40; i--) keep.add(items[i]);
    return items.filter(m => keep.has(m)).slice(-40);
  }
  const save = () => { try { sessionStorage.setItem(key(), JSON.stringify({ mode, opened: [...opened], game_session_id: gameSession, transcript: compactTranscript(transcript), asked: learning.asked, ...(!development ? { results, learning } : {}) })); } catch {} };
  function restore() {
    opened = new Set([game.steps[0].id]); results = {}; mode = 'IZUMLJAJ'; gameSession = null; transcript = []; history = []; learning = { asked: [], cards: {} };
    try {
      const data = JSON.parse(sessionStorage.getItem(key()) || 'null');
      if (data) {
        if (/^[0-9a-f-]{36}$/i.test(data.game_session_id || '')) gameSession = data.game_session_id;
        if (['ZGODBA', 'IZUMLJAJ'].includes(data.mode)) mode = data.mode;
        transcript = (Array.isArray(data.transcript) ? data.transcript : []).filter(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string').slice(-40).map(m => ({ role: m.role, content: m.content.slice(0, 3500), ...(game.steps.some(s => s.id === m.step && s.kind === 'reveal') ? { step: m.step } : {}) }));
        history = transcript.slice(-12);
        learning = !development && data.learning ? data.learning : { asked: Array.isArray(data.asked) ? data.asked : [], cards: {} };
        for (const id of Array.isArray(data.opened) ? data.opened : []) if (game.steps.some(s => s.id === id)) opened.add(id);
        if (!development && data.results && typeof data.results === 'object') for (const s of game.steps.filter(s => s.kind === 'challenge')) if (['samostojno', 's_pomocjo', 'preskoceno'].includes(data.results[s.id])) results[s.id] = data.results[s.id];
      }
    } catch {}
    if (development) for (const m of transcript) {
      const reveal = game.steps.find(s => s.id === m.step && s.kind === 'reveal');
      const line = m.content.split('\n').find(line => /^(?:Kartica [AB] ·|Ta korak še ni zadet)/.test(line));
      if (reveal && line) learning.cards[reveal.for] = { card: line.startsWith('Kartica A') ? 'A' : line.startsWith('Kartica B') ? 'B' : 'skip', line };
    }
    for (const s of game.steps) { const node = document.getElementById(s.id); if (node?.matches('section.g-step')) node.hidden = !opened.has(s.id) || (!development && mode === 'ZGODBA' && ['challenge', 'hint'].includes(s.kind)); }
    $('gg-mode').value = mode; save();
    $('gg-messages').querySelectorAll('.gg-message').forEach(node => node.remove());
    for (const m of transcript) say(m.role, m.content);
    updateJump();
    if (opened.size > 1) markStarted();
  }
  function updateJump() {
    $('gg-jump').replaceChildren(...game.steps.map(s => { const option = document.createElement('option'); option.value = s.id; option.textContent = opened.has(s.id) || !['hint', 'reveal'].includes(s.kind) ? `${s.id} · ${s.title}` : `${s.id} · ${s.kind === 'hint' ? 'Namig' : 'Razkritje'}`; return option; }));
  }
  function open(id, scroll = true) {
    const s = game.steps.find(s => s.id === id), node = document.getElementById(id);
    if (!s || !node?.matches('section.g-step') || node.dataset.kind !== s.kind) return false;
    if (!development && mode === 'ZGODBA' && ['challenge', 'hint'].includes(s.kind)) return false;
    if (opened.has(id) && !node.hidden) return true;
    node.hidden = false; opened.add(id); save(); updateJump();
    if (scroll) node.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    const title = node.querySelector('h1,h2,h3,h4') || node;
    title.setAttribute('data-gg-opened', ''); setTimeout(() => title.removeAttribute('data-gg-opened'), 2200);
    return true;
  }
  function action(a) {
    if (a.name === 'open_step') return open(a.id);
    if (a.name === 'set_mode' && ['ZGODBA', 'IZUMLJAJ'].includes(a.mode)) {
      mode = a.mode; $('gg-mode').value = mode;
      for (const s of game.steps) { const node = document.getElementById(s.id); if (node?.matches('section.g-step')) node.hidden = !opened.has(s.id) || (mode === 'ZGODBA' && ['challenge','hint'].includes(s.kind)); }
      save(); return true;
    }
    if (a.name === 'mark_result' && !development && game.steps.some(s => s.id === a.step && s.kind === 'challenge') && ['samostojno', 's_pomocjo', 'preskoceno'].includes(a.label)) { results[a.step] = a.label; save(); return true; }
    return false;
  }
  function actionReceipt(a) {
    const already = a.name === 'open_step' && opened.has(a.id) && !document.getElementById(a.id)?.hidden;
    const ok = action(a), node = a.name === 'open_step' ? document.getElementById(a.id) : null;
    return { call_id: a.call_id, name: a.name, ok, ...(node ? { opened: a.id, visible: ok && node.checkVisibility(), already_open: already } : a.name === 'open_step' ? { opened: a.id, visible: false, already_open: false } : {}) };
  }
  function focusChanged() {
    const isAway = document.hidden || !document.hasFocus();
    if (isAway && away === null) away = performance.now();
    if (!isAway && away !== null) { signals.blur_ms += Math.round(performance.now() - away); away = null; }
    lastKey = 0;
  }
  window.addEventListener('blur', focusChanged); window.addEventListener('focus', focusChanged); document.addEventListener('visibilitychange', focusChanged);
  input.addEventListener('paste', event => { signals.paste_events++; signals.paste_length += event.clipboardData?.getData('text/plain').length || 0; });
  input.addEventListener('keydown', () => { const now = performance.now(); if (lastKey) signals.typing_ms += Math.round(Math.min(now - lastKey, 2000)); lastKey = now; });
  const endpoint = '/.netlify/functions/game-guide';
  const logBody = () => ({ slug, provider, mode, development, game_session_id: gameSession, log_consent: logConsent, protocol: 'game-guide-tools-v1' });
  const rememberSession = data => { gameSession = data.game_session_id || null; save(); };
  function logAction(client_action) {
    if (readActive || !allowed || (!owner && !logConsent)) return Promise.resolve();
    eventPending++;
    for (const id of ['gg-mode', 'gg-development', 'gg-consent', 'gg-send']) $(id).disabled = true;
    eventQueue = eventQueue.then(async () => {
      const r = await fetch(endpoint, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...logBody(), operation: 'event', message: 'UI event', client_actions: Array.isArray(client_action) ? client_action : [client_action] }), signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw Error('LOG_UNAVAILABLE'); rememberSession(await r.json());
    }).catch(() => { status.textContent = 'Zapisa dejanja ni bilo mogoče potrditi.'; }).finally(() => {
      eventPending--;
      if (!eventPending && !busy) for (const id of ['gg-mode', 'gg-development', 'gg-consent']) $(id).disabled = false;
      updateProviderButtons();
      updateReadControls();
    });
    return eventQueue;
  }
  $('gg-consent').addEventListener('change', async () => {
    logConsent = $('gg-consent').checked;
    if (!logConsent && gameSession) await deleteLog();
  });
  async function deleteLog() {
    if (busy || eventPending) return;
    await eventQueue;
    if (!gameSession) { status.textContent = 'V tej seji ni strežniškega zapisa.'; return; }
    const id = gameSession;
    try {
      const r = await fetch(`${endpoint}?log=${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin', signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw Error(); gameSession = null; save();
      status.textContent = owner ? 'Zapis izbrisan. Naslednja igra dobi nov ID.' : 'Zapis izbrisan.';
    } catch { status.textContent = 'Brisanje ni potrjeno. Poskusi znova.'; }
  }
  $('gg-delete').addEventListener('click', async () => {
    if (busy || eventPending) return;
    if (!owner) { logConsent = false; $('gg-consent').checked = false; }
    await deleteLog();
  });
  $('gg-export').addEventListener('click', async () => {
    if (busy || eventPending) return;
    await eventQueue;
    try {
      let text = `# Potek igre: ${slug}\n\n`;
      if (owner && gameSession) {
        let since = 0;
        for (let page = 0; page < 200; page++) {
          const r = await fetch(`${endpoint}?log=${encodeURIComponent(gameSession)}&since=${since}`, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(15000) });
          if (!r.ok) throw Error();
          const rows = (await r.text()).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
          for (const row of rows) text += `## ${row.seq} · ${row.kind}\n\n${row.at}\n\n${JSON.stringify(row.payload, null, 2).replace(/`/g, '\\`')}\n\n`;
          if (rows.length < 20) break;
          const next = rows.at(-1).seq; if (next <= since || page === 199) throw Error(); since = next;
        }
      } else {
        text += 'Lokalni prepis trenutnega panela.\n\n';
        for (const item of panel.querySelectorAll('.gg-message')) text += `## ${item.dataset.role}\n\n${item.textContent}\n\n`;
      }
      const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = `game-${slug}-${gameSession || 'local'}.md`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Potek izvožen.';
    } catch { status.textContent = 'Izvoz ni uspel. Poskusi znova.'; }
  });
  async function probeGpuHealth() {
    try {
      const r = await fetch(GUIDE_HEALTH_URL, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
      if (!r.ok) { gpuHealth = { ok: false, gpu_ready: false, owner_takeover: false, gpu_maintenance: false }; return; }
      const d = await r.json();
      gpuHealth = {
        ok: Boolean(d?.ok),
        gpu_ready: Boolean(d?.gpu_ready),
        owner_takeover: Boolean(d?.owner_takeover),
        gpu_maintenance: Boolean(d?.gpu_maintenance),
      };
      if (!gpuHealth.owner_takeover && getTakeoverToken()) setTakeoverToken('');
    } catch {
      gpuHealth = { ok: false, gpu_ready: false, owner_takeover: false, gpu_maintenance: false };
    }
    updateTakeoverUI();
  }
  function refreshStatusLine() {
    if (readActive) { showReading(); return; }
    if (development) { status.textContent = 'Razvoj lastnika · rezultati se ne beležijo.'; return; }
    if (provider === 'cvetka') {
      if (gpuHealth.owner_takeover && !getTakeoverToken()) { status.textContent = readText.cvetkaBusyTakeover; return; }
      if (gpuHealth.gpu_maintenance) { status.textContent = gameGuideError('GPU_MAINTENANCE', english); return; }
      if (!gpuHealth.gpu_ready && !gpuHealth.ok) { status.textContent = readText.cvetkaOffline; return; }
      status.textContent = readText.cvetkaReady;
      return;
    }
    status.textContent = english
      ? `${providerDisplayName(provider)} (single LLM unlocked). Progress stays in this browser tab.`
      : `${providerDisplayName(provider)} (enojni model odklenjen). Napredek ostane v tem zavihku.`;
  }
  async function probe() {
    const [response] = await Promise.all([
      fetch(endpoint, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(12000) }),
      probeGpuHealth(),
    ]);
    const data = await response.json();
    allowed = response.ok; accessReady = true;
    if (!response.ok) {
      owner = false; cloudUnlocked = false; agentAvailable = false;
      $('gg-login-details').hidden = false;
      updateProviderButtons(); updateReadControls();
      status.textContent = data.error?.code === 'GAME_NOT_OPEN' ? 'Igra je za zdaj odprta samo lastniku (BD).' : 'Vodnik trenutno ni dosegljiv.';
      if (readActive) showReading();
      return;
    }
    owner = data.owner === true;
    cloudUnlocked = Boolean(data.cloud_unlocked || owner);
    if (cloudUnlocked) {
      try { if (sessionStorage.getItem(webKey) === null) webSearch = true; } catch { webSearch = true; }
    }
    development = owner;
    providerInfo = data.providers || providerInfo;
    $('gg-development').checked = development;
    $('gg-login-details').hidden = true;
    $('gg-consent-wrap').hidden = true;
    $('gg-log-info').textContent = owner ? 'Lastnikov potek se zasebno beleži; učne ocene v razvoju ne.' : 'Brez beleženja na strežniku · napredek ostane v tem zavihku.';
    $('gg-development-wrap').hidden = !owner; $('gg-dev-tools').hidden = !development;
    if (!cloudUnlocked) provider = 'cvetka';
    else if (!providerInfo[provider]?.available) provider = 'cvetka';
    updateProviderButtons();
    updateTakeoverUI();
    restore();
    refreshStatusLine();
    updateReadControls();
  }
  // Cloud single-LLM unlock (Claude / GPT via separate server-side GAME_CLOUD_UNLOCK_SHA256)
  $('gg-cloud-btn').addEventListener('click', async () => {
    const form = $('gg-cloud-form'), errEl = $('gg-cloud-err');
    if (cloudUnlocked && !owner) {
      try {
        await fetch(endpoint, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'cloud_logout' }), signal: AbortSignal.timeout(10000) });
      } catch {}
      cloudUnlocked = false; provider = 'cvetka';
      updateProviderButtons(); refreshStatusLine();
      return;
    }
    $('gg-takeover-form').hidden = true;
    form.hidden = !form.hidden;
    errEl.hidden = true;
    if (!form.hidden) $('gg-cloud-pw').focus();
  });
  $('gg-cloud-cancel').addEventListener('click', () => {
    $('gg-cloud-form').hidden = true; $('gg-cloud-err').hidden = true; $('gg-cloud-pw').value = '';
  });
  $('gg-cloud-form').addEventListener('submit', async event => {
    event.preventDefault();
    const pwEl = $('gg-cloud-pw'), errEl = $('gg-cloud-err'), btn = $('gg-cloud-submit');
    const pw = pwEl.value; pwEl.value = ''; errEl.hidden = true;
    if (!pw) return;
    btn.disabled = true;
    try {
      const r = await fetch(endpoint, {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'cloud_unlock', password: pw }), signal: AbortSignal.timeout(15000)
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d?.cloud_unlocked) {
        cloudUnlocked = true;
        webSearch = true;
        try { sessionStorage.setItem(webKey, '1'); } catch {}
        if (d.providers) providerInfo = d.providers;
        $('gg-cloud-form').hidden = true;
        updateProviderButtons();
        status.textContent = english
          ? 'Claude, GPT & 🌐 Web unlocked. Click ⚡ Free R&D for direct mode without game lecturing.'
          : 'Claude, GPT in 🌐 Internet odklenjeni. Za neposreden pogovor brez profesorskih omejitev klikni ⚡ Svobodni način.';
      } else {
        errEl.textContent = gameGuideError(d?.error?.code || 'INVALID_PASSWORD', english);
        errEl.hidden = false;
      }
    } catch {
      errEl.textContent = english ? 'Connection failed.' : 'Povezava ni uspela.';
      errEl.hidden = false;
    } finally { btn.disabled = false; }
  });
  $('gg-free-btn').addEventListener('click', () => {
    if (busy) return;
    freeMode = !freeMode;
    try { sessionStorage.setItem(freeKey, freeMode ? '1' : '0'); } catch {}
    updatePowerUI();
    status.textContent = freeMode
      ? (english ? '⚡ Free R&D mode ON — direct answers, real physics, no lecturing.' : '⚡ Svobodni način ON — neposredni odgovori in raziskovanje brez pridiganja.')
      : (english ? 'Game guide mode restored.' : 'Vrnjen običajni vodeni način igre.');
  });
  $('gg-web-btn').addEventListener('click', () => {
    if (busy) return;
    if (!cloudUnlocked) {
      $('gg-takeover-form').hidden = true;
      $('gg-cloud-form').hidden = false;
      $('gg-cloud-err').hidden = true;
      $('gg-cloud-pw').focus();
      status.textContent = english ? 'Unlock with password to enable live internet search.' : 'Za živo uporabo interneta vpiši svoje geslo.';
      return;
    }
    webSearch = !webSearch;
    try { sessionStorage.setItem(webKey, webSearch ? '1' : '0'); } catch {}
    updatePowerUI();
    status.textContent = webSearch
      ? (english ? '🌐 Live internet search ON.' : '🌐 Živo iskanje po internetu ON.')
      : (english ? '🌐 Live internet search OFF.' : '🌐 Iskanje po internetu OFF.');
  });
  // Owner GPU Takeover / Release (same-origin Netlify proxy /api/ai8-studio, zero hardcoded IP)
  $('gg-takeover-btn').addEventListener('click', async () => {
    const form = $('gg-takeover-form'), errEl = $('gg-takeover-err');
    const tok = getTakeoverToken();
    if (tok) {
      try {
        await fetch(`${STUDIO_API_BASE}/release`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AI8-Takeover-Token': tok },
          body: '{}',
          signal: AbortSignal.timeout(12000),
        });
      } catch {}
      setTakeoverToken('');
      await probeGpuHealth();
      refreshStatusLine();
      return;
    }
    $('gg-cloud-form').hidden = true;
    form.hidden = !form.hidden;
    errEl.hidden = true;
    if (!form.hidden) $('gg-takeover-pw').focus();
  });
  $('gg-takeover-cancel').addEventListener('click', () => {
    $('gg-takeover-form').hidden = true; $('gg-takeover-err').hidden = true; $('gg-takeover-pw').value = '';
  });
  $('gg-takeover-form').addEventListener('submit', async event => {
    event.preventDefault();
    const pwEl = $('gg-takeover-pw'), errEl = $('gg-takeover-err'), btn = $('gg-takeover-submit');
    const pw = pwEl.value; pwEl.value = ''; errEl.hidden = true;
    if (!pw) return;
    btn.disabled = true;
    try {
      const r = await fetch(`${STUDIO_API_BASE}/takeover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
        signal: AbortSignal.timeout(15000),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d?.token) {
        setTakeoverToken(d.token);
        $('gg-takeover-form').hidden = true;
        await probeGpuHealth();
        status.textContent = english ? 'GPU taken over by BD. Click Return GPU when finished.' : 'GPU prevzet za BD. Ko končaš, klikni Vrni GPU.';
      } else {
        errEl.textContent = d?.error?.message || (english ? 'Invalid password or GPU locked by an active test.' : 'Geslo ni pravilno ali je GPU zaklenjen zaradi aktivnega testa.');
        errEl.hidden = false;
      }
    } catch {
      errEl.textContent = english ? 'Connection failed.' : 'Povezava ni uspela.';
      errEl.hidden = false;
    } finally { btn.disabled = false; }
  });
  $('gg-login').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget, button = form.querySelector('button'); button.disabled = true;
    try {
      const r = await fetch('/.netlify/functions/mdlxdcc-guide-auth', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'login', email: form.elements.email.value, password: form.elements.password.value }), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw Error('Prijava ni uspela.'); await probe();
    } catch { status.textContent = 'Prijava ni uspela ali dostop ni na voljo.'; }
    finally { form.elements.password.value = ''; button.disabled = false; }
  });
  panel.querySelectorAll('[data-provider]').forEach(button => button.addEventListener('click', () => {
    if (busy || button.disabled || button.hidden) return;
    provider = button.dataset.provider;
    updateProviderButtons();
    refreshStatusLine();
  }));
  $('gg-mode').addEventListener('change', () => { if (busy || !game) { $('gg-mode').value = mode; return; } mode = $('gg-mode').value; save(); restore(); logAction({ name: 'set_mode', mode }); });
  $('gg-development').addEventListener('change', () => {
    if (!owner || busy || eventPending || !game) { $('gg-development').checked = development; return; }
    development = $('gg-development').checked; history = []; $('gg-dev-tools').hidden = !development; restore();
    status.textContent = development ? 'Razvoj lastnika · brez rezultatov.' : 'Igralni način · učne oznake samo v tej seji.';
  });
  $('gg-jump').addEventListener('change', () => { if (development && !busy && !eventPending && open($('gg-jump').value)) logAction({ name: 'open_step', id: $('gg-jump').value }); });
  $('gg-all').addEventListener('click', () => { if (development && !busy && !eventPending) { const actions = []; for (const s of game.steps) if (open(s.id, false)) actions.push({ name: 'open_step', id: s.id }); if (actions.length) logAction(actions); } });
  async function sendMessage(message) {
    if (readActive || !message || busy || eventPending || !allowed || !agentAvailable || !game) return;
    markStarted();
    busy = true; $('gg-send').disabled = true; $('gg-mode').disabled = true; $('gg-development').disabled = true; $('gg-consent').disabled = true;
    updateReadControls();
    const now = performance.now(), fair_play = { ...signals, blur_ms: signals.blur_ms + (away === null ? 0 : Math.round(now - away)) };
    signals = { paste_events: 0, paste_length: 0, typing_ms: 0, blur_ms: 0 }; lastKey = 0; if (away !== null) away = now;
    say('user', message); const answer = say('assistant', ''); input.value = '';
    const webOn = Boolean(webSearch && cloudUnlocked);
    status.textContent = webOn ? `🌐 ${providerDisplayName(provider)} išče po internetu …` : `${providerDisplayName(provider)} razmišlja …`;
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 55000); let done = false, reader;
    try {
      await eventQueue;
      let nextBody = { ...logBody(), message, opened: [...opened], learning, history: history.map(m => ({ ...m, content: m.content.slice(0, 3500) })), fair_play, free_mode: freeMode, web_search: webOn };
      let answerText = '', lastOpened = null;
      const tk = getTakeoverToken();
      const reqHeaders = { 'Content-Type': 'application/json', ...(tk ? { 'X-AI8-Takeover-Token': tk } : {}) };
      for (let hop = 0; hop < 4 && !done; hop++) {
        let continuation = null; const receipts = [];
        const response = await fetch(endpoint, { method: 'POST', credentials: 'same-origin', headers: reqHeaders, signal: abort.signal, body: JSON.stringify(nextBody) });
        if (!response.ok) { const d = await response.json().catch(() => ({})); throw Error(d.error?.code || 'ANSWER_UNAVAILABLE'); }
        if (!response.headers.get('content-type')?.includes('text/event-stream')) throw Error('INVALID_STREAM');
        reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
        function consume(frame) {
          const data = frame.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n'); if (!data) return;
          const item = JSON.parse(data);
          if (item.type === 'session') rememberSession(item);
          if (item.type === 'delta') { answerText += item.text; render(answer, 'assistant', answerText); $('gg-messages').scrollTop = $('gg-messages').scrollHeight; }
          if (item.type === 'action') {
            const receipt = actionReceipt(item);
            if (item.name === 'open_step' && receipt.ok && !receipt.already_open) lastOpened = item.id;
            if (item.call_id) receipts.push(receipt);
            else if (!receipt.ok) throw Error('INVALID_ACTION');
          }
          if (item.type === 'continue') continuation = item.token;
          if (item.type === 'state') learning = item.learning;
          if (item.type === 'notice') status.textContent = 'Odgovor je dosegel omejitev dolžine.';
          if (item.type === 'error') throw Error(item.code);
          if (item.type === 'done') done = true;
        }
        while (true) {
          const chunk = await reader.read(); if (chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true }).replace(/\r\n/g, '\n');
          let index; while ((index = buffer.indexOf('\n\n')) !== -1) { consume(buffer.slice(0, index)); buffer = buffer.slice(index + 2); }
          if (buffer.length > 240000) throw Error('INVALID_STREAM');
        }
        if (buffer.trim()) throw Error('INCOMPLETE_STREAM');
        if (continuation && !done) nextBody = { continuation, receipts };
        else if (!done) throw Error('INCOMPLETE_STREAM');
      }
      if (!done) throw Error('INCOMPLETE_STREAM');
      agentAvailable = true;
      const turn = [{ role: 'user', content: message }, ...(answer.dataset.raw ? [{ role: 'assistant', content: answer.dataset.raw, ...(lastOpened ? { step: lastOpened } : {}) }] : [])];
      if (!answer.dataset.raw) answer.remove();
      transcript.push(...turn); transcript = compactTranscript(transcript); history = transcript.slice(-12); save();
      status.textContent = development ? 'Razvoj · brez beleženja rezultatov.' : `${providerDisplayName(provider)} · Na vrsti si ti.`;
    } catch (e) {
      if (['AUTH_REQUIRED', 'GAME_NOT_OPEN', 'REFRESH_REQUIRED'].includes(e.message)) agentAvailable = false;
      if (e.message === 'CLOUD_LOCKED') { cloudUnlocked = false; provider = 'cvetka'; updateProviderButtons(); }
      abort.abort(); if (reader) try { await reader.cancel(); } catch {}
      if (!answer.dataset.raw) answer.remove();
      status.textContent = gameGuideError(e.message, english); input.value = message;
    } finally { clearTimeout(timer); busy = false; $('gg-mode').disabled = false; $('gg-development').disabled = false; $('gg-consent').disabled = false; updateProviderButtons(); updateReadControls(); }
  }
  $('gg-compose').addEventListener('submit', event => { event.preventDefault(); sendMessage(input.value.trim()); });
  input.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); $('gg-compose').requestSubmit(); } });
  // Static story metadata is public; agent access must never gate local reading.
  try {
    const r = await fetch(`/game/${slug}/game.json`, { signal: AbortSignal.timeout(10000), redirect: 'error' });
    if (!r.ok) throw Error('GAME_UNAVAILABLE'); game = await r.json();
    if (game.schema !== 'ai8.game.v1' || game.slug !== slug || !Array.isArray(game.steps) || !game.steps.length) throw Error('INVALID_GAME');
    $('gg-jump').replaceChildren(...game.steps.map(s => { const option = document.createElement('option'); option.value = s.id; option.textContent = `${s.id} · ${s.title}`; return option; }));
    restore(); restoreReading();
  } catch { game = null; status.textContent = 'Vsebina igre trenutno ni dosegljiva.'; return; }
  try { await probe(); } catch { allowed = false; agentAvailable = false; accessReady = true; $('gg-login-details').hidden = true; status.textContent = readText.cvetkaOffline; $('gg-send').disabled = true; updateReadControls(); if (readActive) showReading(); }
}
if (typeof document !== 'undefined') mountGameGuide();
