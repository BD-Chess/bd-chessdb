(function () {
  'use strict';

  var API = '/api/ai8-studio/';
  var TOKEN_KEY = 'ai8_gpu_takeover_token';
  var POLL_MS = 2500;

  var I18N = {
    sl: {
      takeover: '🔒 Prevzemi GPU',
      takeoverActive: '⚡ GPU prevzet · Sprosti',
      banner: 'GPU je trenutno rezerviran za raziskovalno sejo. Poskusite čez nekaj minut.',
      councilX: 'Zbor X',
      publicReady: 'Javni studio: Na voljo',
      publicBusy: 'Javni studio: Zasedeno',
      zmmDemoBanner: 'Javni vzorčni demo — kurirani podatki',
      zmmReady: 'Na voljo',
      zmmBusy: 'Zasedeno',
      zmmAckEmpty: 'Ni novih dogodkov od zadnjega obiska.',
      customTarget: '— po meri (path) —',
      online: 'vključen',
      offline: 'izključen',
      noCores: 'Ni aktivnih jeder.',
      round: 'Krog',
      faceoff: 'soočenje',
      clash: 'spopad',
      think: 'Razmislek',
      synthesisTitle: 'Sinteza & AI8E · Test ali Arhiv',
      proposal: 'Predlog',
      test: 'Test',
      summary: 'Povzetek',
      archiveRejected: 'Arhiv zavrnil',
      saveMemory: 'Shrani nauk v AI8E spomin',
      saved: 'Nauk shranjen v AI8E spomin.',
      released: 'GPU sproščen.',
      takeoverOk: 'GPU prevzet.',
      exitOk: 'Izhod uspel · vodnik vrnjen (Cvetka obnovljena).',
      exitDone: 'Izhod uspel.',
      state: 'Stanje',
      next: 'Naslednji korak',
      noRun: 'Ni aktivne debate.',
      chars: 'znakov',
      mem: 'AI8E spomini',
      noMemory: 'Ni shranjenih spominov.',
      rounds: 'Krogi',
      webR4: 'Splet (Web R4)',
      qFirst: 'Najprej vprašanja',
      focusEmpty: 'Izberi stran v fokusu'
    },
    en: {
      takeover: '🔒 Take GPU',
      takeoverActive: '⚡ GPU owned · Release',
      banner: 'GPU is currently reserved for an active research session. Please try again in a few minutes.',
      councilX: 'Council X',
      publicReady: 'Public studio: Available',
      publicBusy: 'Public studio: Busy',
      zmmDemoBanner: 'Public sample demo — curated data',
      zmmReady: 'Available',
      zmmBusy: 'Busy',
      zmmAckEmpty: 'No new items since last visit.',
      customTarget: '— custom (path) —',
      online: 'online',
      offline: 'offline',
      noCores: 'No active cores.',
      round: 'Round',
      faceoff: 'face-off',
      clash: 'clash',
      think: 'Reasoning',
      synthesisTitle: 'Synthesis & AI8E · Test or Archive',
      proposal: 'Proposal',
      test: 'Test',
      summary: 'Summary',
      archiveRejected: 'Archive rejected',
      saveMemory: 'Save lesson to AI8E memory',
      saved: 'Lesson saved to AI8E memory.',
      released: 'GPU released.',
      takeoverOk: 'GPU taken over.',
      exitOk: 'Exit ok · guide restored (Cvetka).',
      exitDone: 'Exit ok.',
      state: 'State',
      next: 'Next step',
      noRun: 'No active debate.',
      chars: 'chars',
      mem: 'AI8E memories',
      noMemory: 'No saved memories.',
      rounds: 'Rounds',
      webR4: 'Web (Web R4)',
      qFirst: 'Questions first',
      focusEmpty: 'Pick a page in focus'
    }
  };

  var PALETTE = ['#5aa2ff', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#f87171', '#22d3ee', '#facc15'];
  var PROFILE_LABELS = { guide: 'Vodnik', duel: 'Dvoboj', council_x: 'Zbor X', '8zmm': '8zMM' };

  var state = {
    lang: 'sl',
    config: null,
    telemetry: null,
    publicPresence: null,
    zmmDemo: null,
    zmmLive: null,
    target: null,
    targetPath: '',
    targetSlug: '',
    profile: 'council_x',
    councilSize: 3,
    pair: 'ai8e_fast',
    rounds: 2,
    runId: null,
    run: null,
    runPoll: null,
    telPoll: null,
    busy: false
  };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function t(key) {
    var d = I18N[state.lang] || I18N.sl;
    return d[key] != null ? d[key] : (I18N.sl[key] != null ? I18N.sl[key] : key);
  }
  function num(x) { return typeof x === 'number' ? x.toFixed(2) : String(x); }
  function uuid() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'op-' + Date.now().toString(16) + '-' + Math.random().toString(16).slice(2);
  }
  function asArray(x) {
    if (!x) return [];
    if (Array.isArray(x)) return x;
    return Object.keys(x).map(function (k) {
      var v = x[k];
      if (v && typeof v === 'object') {
        if (!v.id && !v.key && !v.path) v.id = k;
        return v;
      }
      return v;
    });
  }
  function roleColor(role) {
    var s = String(role || 'core');
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return PALETTE[Math.abs(h) % PALETTE.length];
  }

  function api(path, opts) {
    opts = opts || {};
    var headers = {};
    var tok = null;
    try { tok = sessionStorage.getItem(TOKEN_KEY); } catch (e) { tok = null; }
    if (tok) headers['X-AI8-Takeover-Token'] = tok;
    var init = { method: opts.method || 'GET', headers: headers, cache: 'no-store' };
    if (opts.body != null) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    return fetch(API + path, init).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) {
          var msg = data && data.error && data.error.message ? data.error.message : ('HTTP ' + res.status);
          var err = new Error(msg);
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function toast(msg, type) {
    var root = $('toast-root');
    var n = el('div', 'toast ' + (type || 'info'), msg);
    root.appendChild(n);
    setTimeout(function () { n.classList.add('show'); }, 10);
    setTimeout(function () {
      n.classList.remove('show');
      setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 300);
    }, 3800);
  }

  /* ---------- safe DOM-only markdown (textContent only, no innerHTML) ---------- */
  function appendInline(parent, text) {
    var re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    var last = 0;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var tok = m[0];
      var c0 = tok.charAt(0);
      if (c0 === '*' && tok.charAt(1) === '*') {
        var b = el('strong');
        b.textContent = tok.slice(2, -2);
        parent.appendChild(b);
      } else if (c0 === '`') {
        var c = el('code');
        c.textContent = tok.slice(1, -1);
        parent.appendChild(c);
      } else {
        var em = el('em');
        em.textContent = tok.slice(1, -1);
        parent.appendChild(em);
      }
      last = m.index + tok.length;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function renderMarkdown(text, container) {
    container.textContent = '';
    var lines = String(text == null ? '' : text).split('\n');
    var list = null;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var hm = /^(#{1,4})\s+(.*)$/.exec(line);
      if (hm) {
        list = null;
        var h = el('h' + Math.min(5, hm[1].length + 1));
        appendInline(h, hm[2]);
        container.appendChild(h);
        continue;
      }
      if (/^\s*[-*]\s+/.test(line)) {
        if (!list) {
          list = el('ul', 'md-list');
          container.appendChild(list);
        }
        var li = el('li');
        appendInline(li, line.replace(/^\s*[-*]\s+/, ''));
        list.appendChild(li);
        continue;
      }
      if (line.trim() === '') {
        list = null;
        container.appendChild(el('div', 'md-spacer'));
        continue;
      }
      list = null;
      var p = el('p');
      appendInline(p, line);
      container.appendChild(p);
    }
  }

  /* ---------- language ---------- */
  function applyLang() {
    document.documentElement.lang = state.lang;
    each(document.querySelectorAll('[data-sl]'), function (n) {
      var v = state.lang === 'en' ? n.getAttribute('data-en') : n.getAttribute('data-sl');
      if (v != null) n.textContent = v;
    });
    each(document.querySelectorAll('[data-sl-ph]'), function (p) {
      var pv = state.lang === 'en' ? p.getAttribute('data-en-ph') : p.getAttribute('data-sl-ph');
      if (pv != null) p.setAttribute('placeholder', pv);
    });
    $('lang-sl').classList.toggle('active', state.lang === 'sl');
    $('lang-en').classList.toggle('active', state.lang === 'en');
  }

  function isOwnerSession() {
    var c = state.config || {};
    var tel = state.telemetry || {};
    return !!(c.is_owner || tel.is_owner);
  }

  function effectiveBackendProfile() {
    if (state.profile === 'council_x') return state.councilSize <= 3 ? 'triad' : 'council';
    return state.profile;
  }

  function closeCouncilListbox() {
    var btn = $('studio-council-btn');
    var lb = $('studio-council-listbox');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (lb) lb.classList.add('hidden');
  }

  function toggleCouncilListbox() {
    var btn = $('studio-council-btn');
    var lb = $('studio-council-listbox');
    if (!btn || !lb) return;
    var opening = lb.classList.contains('hidden');
    lb.classList.toggle('hidden', !opening);
    btn.setAttribute('aria-expanded', String(opening));
  }

  function setLang(l) {
    if (state.lang === l) return;
    state.lang = l;
    applyLang();
    renderProfiles();
    renderPublicPresence();
    renderTargets();
    renderOwnerState();
    renderTarget();
    if (state.telemetry && isOwnerSession()) renderTelemetry();
    render8zmmWorkspace();
    renderRun();
  }

  /* ---------- config rendering ---------- */
  function profileEntry(id) {
    var mapped = id === 'council_x' ? (state.councilSize <= 3 ? 'triad' : 'council') : id;
    var ps = state.config && state.config.profiles;
    if (!ps) return null;
    var arr = asArray(ps);
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i];
      var pid = typeof p === 'string' ? p : (p.id || p.key || p.slug || p.name);
      if (pid === mapped) return typeof p === 'string' ? { id: p } : p;
    }
    return null;
  }

  function renderProfiles() {
    var cBtn = $('studio-council-btn');
    if (cBtn) cBtn.textContent = t('councilX') + ' ' + state.councilSize + ' ▼';
    var lb = $('studio-council-listbox');
    if (lb) {
      each(lb.querySelectorAll('[data-council-size]'), function (opt) {
        var sz = parseInt(opt.getAttribute('data-council-size') || '3', 10);
        opt.textContent = t('councilX') + ' (' + sz + ')';
        opt.setAttribute('aria-selected', String(sz === state.councilSize));
      });
    }
    each(document.querySelectorAll('.profile-btn'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-profile') === state.profile);
    });
    $('pair-wrap').classList.toggle('hidden', state.profile !== 'duel');
    var is8zmm = state.profile === '8zmm';
    var zmmEl = $('eight-zmm-workspace');
    if (zmmEl) zmmEl.classList.toggle('hidden', !is8zmm);
    var arena = $('studio-arena');
    if (arena) arena.classList.toggle('hidden', is8zmm);
    var seedBar = document.querySelector('.seed-launcher');
    if (seedBar) seedBar.classList.toggle('hidden', is8zmm);
    var bdBar = document.querySelector('.bd-bar');
    if (bdBar) bdBar.classList.toggle('hidden', is8zmm);
  }

  function renderPairs() {
    var sel = $('pair-select');
    sel.textContent = '';
    var pairs = state.config && state.config.alt_pairs;
    if (!pairs) {
      var p2 = profileEntry('duel');
      pairs = p2 && p2.alt_pairs;
    }
    if (pairs && !Array.isArray(pairs)) {
      Object.keys(pairs).forEach(function (k) {
        var p = pairs[k];
        var o = el('option');
        o.value = k;
        o.textContent = (state.lang === 'en' ? (p.label_en || p.label_sl) : (p.label_sl || p.label_en)) || k;
        sel.appendChild(o);
      });
    } else {
      each(asArray(pairs), function (p, i) {
        var o = el('option');
        o.value = typeof p === 'string' ? p : (p.id || p.key || String(i));
        o.textContent = typeof p === 'string' ? p : (p.label_sl || p.label || o.value);
        sel.appendChild(o);
      });
    }
    if (state.pair && sel.querySelector('option[value="' + state.pair + '"]')) sel.value = state.pair;
    state.pair = sel.value || '';
  }

  function renderTargets() {
    var sel = $('target-select');
    sel.textContent = '';
    each(asArray(state.config && state.config.targets), function (tg) {
      var o = el('option');
      if (typeof tg === 'string') {
        o.value = tg;
        o.textContent = tg;
      } else {
        o.value = tg.path || tg.slug || tg.title || '';
        o.textContent = (state.lang === 'en' ? (tg.title_en || tg.title_sl) : (tg.title_sl || tg.title_en)) || tg.title || tg.slug || tg.path || '';
      }
      sel.appendChild(o);
    });
    var oc = el('option');
    oc.value = '__custom__';
    oc.textContent = t('customTarget');
    sel.appendChild(oc);
    if (state.targetPath) {
      var found = false;
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === state.targetPath) { found = true; break; }
      }
      sel.value = found ? state.targetPath : '__custom__';
      $('custom-path-wrap').classList.toggle('hidden', found);
      if (!found) $('custom-path').value = state.targetPath;
    }
  }

  function renderOwnerState() {
    var c = state.config || {};
    var tel = state.telemetry || {};
    var isOwner = !!(c.is_owner || tel.is_owner);
    var ownerTakeover = !!(c.owner_takeover || tel.owner_takeover);
    var locked = !!(c.research_gpu_locked || tel.research_gpu_locked);
    $('web-toggle').disabled = !isOwner;
    $('drive-toggle').disabled = !isOwner;
    if (!isOwner) {
      $('web-toggle').checked = false;
      $('drive-toggle').checked = false;
    }
    $('owner-note').classList.toggle('hidden', isOwner);
    var ownerTelSec = $('owner-telemetry-section');
    if (ownerTelSec) ownerTelSec.classList.toggle('hidden', !isOwner);
    var ownerZmmPanel = $('zmm-owner-panel');
    if (ownerZmmPanel) ownerZmmPanel.classList.toggle('hidden', !isOwner);
    var metaBadge = $('zmm-meta-badge');
    if (metaBadge) metaBadge.classList.toggle('hidden', !isOwner);
    var btn = $('takeover-btn');
    btn.textContent = isOwner ? t('takeoverActive') : t('takeover');
    btn.classList.toggle('owner', isOwner);
    var banner = $('takeover-banner');
    var show = (ownerTakeover && !isOwner) || locked;
    banner.classList.toggle('hidden', !show);
    if (show) banner.textContent = t('banner');
    renderFocusPills();
  }

  function renderConfig() {
    renderProfiles();
    renderPairs();
    renderTargets();
    renderOwnerState();
  }

  /* ---------- target / focus ---------- */
  function renderTarget() {
    var d = state.target;
    if (!d) {
      $('focus-title').textContent = t('focusEmpty');
      $('focus-link').setAttribute('href', '/');
      $('focus-link').textContent = 'mdlxdcc.org';
      $('target-info').textContent = '';
      $('rose-source').textContent = '';
      var ml0 = $('ai8e-memory-list');
      ml0.textContent = '';
      ml0.appendChild(el('div', 'muted', t('noMemory')));
      renderFocusPills();
      return;
    }
    $('focus-title').textContent = d.title || d.slug || state.targetPath || t('focusEmpty');
    var link = $('focus-link');
    var path = state.targetPath || '/';
    link.setAttribute('href', 'https://www.mdlxdcc.org' + path);
    link.textContent = 'mdlxdcc.org' + path;
    var chars = d.chars != null ? d.chars : (d.text ? String(d.text).length : 0);
    var mem = d.ai8e_memory;
    var memArr = Array.isArray(mem) ? mem : asArray(mem);
    var memCount = d.ai8e_memory_count != null ? d.ai8e_memory_count : memArr.length;
    var info = String(chars) + ' ' + t('chars') + ' · ' + memCount + ' ' + t('mem');
    if (chars > 18000) info += ' · ⚠ > 18.000';
    $('target-info').textContent = info;
    $('rose-source').textContent = d.text ? String(d.text).slice(0, 6000) : '';
    var ml = $('ai8e-memory-list');
    ml.textContent = '';
    if (memArr.length) {
      each(memArr, function (m) {
        var item = el('div', 'mem-item');
        if (typeof m === 'string') {
          item.textContent = m;
        } else {
          item.appendChild(el('div', 'mem-title', m.title || m.slug || '—'));
          item.appendChild(el('div', 'mem-body', m.summary || m.text || m.content || ''));
        }
        ml.appendChild(item);
      });
    } else {
      ml.appendChild(el('div', 'muted', t('noMemory')));
    }
    renderFocusPills();
  }

  async function loadTarget(path) {
    if (!path) return;
    try {
      var d = await api('target?path=' + encodeURIComponent(path));
      state.target = d;
      state.targetPath = d.path || path;
      state.targetSlug = d.slug || '';
      renderTargets();
      renderTarget();
    } catch (e) {
      toast(e.message, 'err');
    }
  }

  function profileLabel() {
    var btn = document.querySelector('.profile-btn[data-profile="' + state.profile + '"]');
    return btn ? btn.textContent : (PROFILE_LABELS[state.profile] || state.profile);
  }

  function renderFocusPills() {
    var wrap = $('focus-pills');
    wrap.textContent = '';
    function pill(txt, on) {
      wrap.appendChild(el('span', 'pill' + (on ? ' on' : ''), txt));
    }
    pill('👤 ' + profileLabel(), true);
    pill('RoSE', $('rose-toggle').checked);
    pill('RHP', $('rhp-toggle').checked);
    if ($('rhp-toggle').checked && $('question-opening').checked) pill(t('qFirst'), true);
    pill('AI8E', $('ai8e-toggle').checked);
    pill(t('webR4'), $('web-toggle').checked && !$('web-toggle').disabled);
    pill('Drive', $('drive-toggle').checked && !$('drive-toggle').disabled);
    pill(t('rounds') + ': ' + state.rounds, true);
  }

  /* ---------- CE-3 public presence + 8zMM v0.4 workspace ---------- */
  function renderPublicPresence() {
    var p = state.publicPresence;
    var badge = $('public-presence-badge');
    var zStatus = $('zmm-public-status');
    var ready = !!(p && p.ok === true && (p.guide_available || p.duel_available || p.eight_zmm_demo_available));
    var sizes = (p && Array.isArray(p.council_sizes_available) && p.council_sizes_available.length)
      ? p.council_sizes_available.join('/')
      : '3/4';
    if (badge) {
      badge.textContent = (ready ? t('publicReady') : t('publicBusy')) + ' · ' + t('councilX') + ' (' + sizes + ')';
    }
    if (zStatus) {
      zStatus.textContent = ready ? t('zmmReady') : t('zmmBusy');
    }
  }

  async function refreshPublicPresence() {
    try {
      state.publicPresence = await api('presence');
    } catch (e) {
      state.publicPresence = null;
    }
    renderPublicPresence();
  }

  async function load8zmmData() {
    if (isOwnerSession()) {
      try {
        state.zmmLive = await api('8zmm/attach');
      } catch (e) {
        state.zmmLive = null;
      }
    } else {
      state.zmmLive = null;
    }
    if (!state.zmmDemo) {
      try {
        state.zmmDemo = await api('8zmm/demo');
      } catch (e) {
        try {
          var r = await fetch('./public_8zmm_curated_demo.json', { cache: 'no-store' });
          if (r.ok) state.zmmDemo = await r.json();
        } catch (err) {
          state.zmmDemo = null;
        }
      }
    }
    render8zmmWorkspace();
  }

  function render8zmmWorkspace() {
    var isOwner = isOwnerSession();
    var live = isOwner ? state.zmmLive : null;
    var demoRoot = state.zmmDemo || {};
    var loc = demoRoot[state.lang] || demoRoot.sl || {};
    var stBadge = $('zmm-state-badge');
    if (stBadge) {
      if (live && live.engine_state) {
        stBadge.textContent = String(live.engine_state);
        stBadge.setAttribute('data-state', String(live.engine_state));
      } else {
        stBadge.textContent = loc.banner || t('zmmDemoBanner');
        stBadge.setAttribute('data-state', 'DEMO');
      }
    }
    if (live && live.switches) {
      if ($('zmm-sw-rose')) $('zmm-sw-rose').checked = !!live.switches.rose;
      if ($('zmm-sw-mirror')) $('zmm-sw-mirror').checked = !!live.switches.mirror;
      if ($('zmm-sw-auto')) $('zmm-sw-auto').checked = !!live.switches.auto_resume;
      if ($('zmm-sw-hold')) $('zmm-sw-hold').checked = !!live.switches.manual_hold;
    }
    var inboxEl = $('zmm-delta-inbox');
    if (inboxEl && live) {
      inboxEl.textContent = '';
      var items = Array.isArray(live.delta_inbox) ? live.delta_inbox : [];
      if (!items.length) {
        inboxEl.appendChild(el('div', 'muted', t('zmmAckEmpty')));
      } else {
        each(items, function (it) {
          inboxEl.appendChild(el('div', null, '• ' + String(it.text || it.summary || '')));
        });
      }
    }

    var dagWrap = $('zmm-dag-nodes');
    var dagTitle = $('zmm-dag-title');
    if (dagTitle) dagTitle.textContent = (loc.dag && loc.dag.title) || '8zMM DAG';
    if (dagWrap) {
      dagWrap.textContent = '';
      var nodes = (live && live.dag && live.dag.nodes) ? live.dag.nodes : ((loc.dag && loc.dag.nodes) || []);
      each(nodes, function (n) {
        var row = el('div', 'zmm-dag-node');
        row.appendChild(el('span', null, String(n.label || n.id || '')));
        var bKey = String(n.badge || n.state || 'candidate');
        var bText = (loc.badges && loc.badges[bKey]) ? loc.badges[bKey] : bKey;
        row.appendChild(el('span', 'zmm-ep ' + bKey, bText));
        dagWrap.appendChild(row);
      });
    }

    var badgesRow = $('zmm-badges-row');
    if (badgesRow) {
      badgesRow.textContent = '';
      var bMap = loc.badges || {};
      Object.keys(bMap).forEach(function (k) {
        badgesRow.appendChild(el('span', 'zmm-ep ' + k, String(bMap[k])));
      });
    }

    var fl = $('zmm-findings-list');
    if (fl) {
      fl.textContent = '';
      var findings = (live && Array.isArray(live.findings) && live.findings.length) ? live.findings : (loc.findings || []);
      each(findings, function (f) {
        var li = el('li');
        li.textContent = String(f.body || f.text || f.title || '');
        fl.appendChild(li);
      });
    }

    if (loc.origin_story) {
      if ($('zmm-origin-title')) $('zmm-origin-title').textContent = String(loc.origin_story.title || '');
      if ($('zmm-origin-body')) $('zmm-origin-body').textContent = String(loc.origin_story.body || '');
    }
    if (loc.r5_plateau) {
      if ($('zmm-r5-title')) $('zmm-r5-title').textContent = String(loc.r5_plateau.title || '');
      if ($('zmm-r5-question')) $('zmm-r5-question').textContent = String(loc.r5_plateau.question || '');
      if ($('zmm-r5-note')) $('zmm-r5-note').textContent = String(loc.r5_plateau.note || '');
      var opts = $('zmm-r5-options');
      if (opts) {
        opts.textContent = '';
        each(loc.r5_plateau.options || [], function (o) {
          opts.appendChild(el('li', null, String(o)));
        });
      }
    }
  }

  /* ---------- telemetry (OWNER-ONLY rendered) ---------- */
  function renderTelemetry() {
    if (!isOwnerSession()) return;
    var td = state.telemetry || {};
    var o = td.omen || {};
    var total = o.vram_cap_gib != null ? o.vram_cap_gib : (o.vram_total_gb != null ? o.vram_total_gb : 21.5);
    var used = o.vram_used_gib != null ? o.vram_used_gib : (o.vram_gb != null ? o.vram_gb : 0);
    var pct = total > 0 ? Math.min(100, used / total * 100) : 0;
    $('primary-vram-fill').style.width = pct + '%';
    $('primary-vram-text').textContent = num(used) + ' / ' + num(total) + ' GiB';
    $('primary-temp').textContent = o.gpu_temp_c != null ? String(o.gpu_temp_c) : (o.temp_c != null ? String(o.temp_c) : '—');
    var commit = o.commit_pct != null ? o.commit_pct : td.commit_pct;
    $('primary-commit').textContent = commit != null ? String(commit) : '—';

    var r = td.razer || (state.config && state.config.razer) || {};
    var online = !!(r.online || r.active || r.state === 'online' || String(r.status || '').toUpperCase() === 'ONLINE');
    var rs = $('secondary-status');
    rs.textContent = (online ? '● ' : '○ ') + (online ? t('online') : t('offline'));
    rs.classList.toggle('ok', online);
    var det = '';
    if (r.vram_used_gib != null) det += num(r.vram_used_gib) + ' GiB';
    if (r.gpu_temp_c != null) det += (det ? ' · ' : '') + r.gpu_temp_c + ' °C';
    if (r.status && String(r.status).toUpperCase() !== 'ONLINE') det += (det ? ' · ' : '') + r.status;
    $('secondary-detail').textContent = det || '—';

    var list = $('cores-list');
    list.textContent = '';
    var cores = asArray(td.cores);
    if (!cores.length) {
      list.appendChild(el('div', 'muted', t('noCores')));
    }
    each(cores, function (c) {
      var row = el('div', 'core-row');
      var dot = el('span', 'role-dot');
      dot.style.background = roleColor(typeof c === 'string' ? c : (c.role || c.alias || c.model));
      row.appendChild(dot);
      if (typeof c === 'string') {
        row.appendChild(el('span', 'core-alias', c));
      } else {
        row.appendChild(el('span', 'core-alias', c.alias || c.model || c.role || '—'));
        row.appendChild(el('span', 'core-state', c.state || ''));
        var meta = '';
        if (c.tok_s != null) meta += c.tok_s + ' tok/s';
        if (c.tokens != null) meta += (meta ? ' · ' : '') + c.tokens + ' tok';
        row.appendChild(el('span', 'core-meta', meta));
      }
      list.appendChild(row);
    });
  }

  async function refreshTelemetry() {
    await refreshPublicPresence();
    var hasTok = false;
    try { hasTok = !!sessionStorage.getItem(TOKEN_KEY); } catch (e) { hasTok = false; }
    if (!hasTok) {
      state.telemetry = null;
      renderOwnerState();
      return;
    }
    try {
      var d = await api('telemetry');
      state.telemetry = d;
      renderOwnerState();
      renderTelemetry();
    } catch (e) { /* transient poll error */ }
  }

  /* ---------- run / arena rendering ---------- */
  function extractThink(rec) {
    return rec.think || rec.reasoning || rec.reasoning_content || '';
  }
  function stripThink(s) {
    return String(s)
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .replace(/<reasoning_content>[\s\S]*?<\/reasoning_content>/g, '')
      .trim();
  }

  function debateCard(rec, mode) {
    var card = el('article', 'debate-card mode-' + mode);
    var color = roleColor(rec.role || rec.alias || rec.model || mode);
    card.style.borderLeftColor = color;
    var head = el('header', 'card-head');
    var dot = el('span', 'role-dot');
    dot.style.background = color;
    head.appendChild(dot);
    head.appendChild(el('span', 'card-alias', rec.alias || rec.model || rec.model_key || rec.role || '—'));
    var meta = '';
    if (rec.tok_s != null) meta += rec.tok_s + ' tok/s';
    if (rec.tokens != null) meta += (meta ? ' · ' : '') + rec.tokens + ' tok';
    if (meta) head.appendChild(el('span', 'card-meta', meta));
    card.appendChild(head);

    var think = extractThink(rec);
    if (think) {
      var det = el('details', 'think-block');
      det.appendChild(el('summary', null, '🧠 ' + t('think')));
      var tb = el('div', 'think-body');
      renderMarkdown(stripThink(think), tb);
      det.appendChild(tb);
      card.appendChild(det);
    }

    var body = el('div', 'card-body');
    renderMarkdown(stripThink(rec.content || rec.text || rec.message || ''), body);
    card.appendChild(body);
    if (rec.state) card.appendChild(el('footer', 'card-state', rec.state));
    return card;
  }

  function synthesisCard(rec) {
    var card = el('article', 'synth-card');
    card.appendChild(el('h3', 'synth-title', t('synthesisTitle')));
    var grid = el('div', 'synth-grid');
    function field(key, label, val, area) {
      var wrap = el('label', 'synth-field');
      wrap.appendChild(el('span', 'block-label', label));
      var inp = document.createElement(area ? 'textarea' : 'input');
      if (!area) inp.type = 'text';
      inp.className = 'synth-input';
      inp.setAttribute('data-field', key);
      inp.value = val != null ? String(val) : '';
      wrap.appendChild(inp);
      grid.appendChild(wrap);
    }
    field('proposal', t('proposal'), rec.proposal || rec.title || '', false);
    field('test', t('test'), rec.test || '', true);
    field('summary', t('summary'), rec.summary || rec.content || rec.text || '', true);
    var arch = el('label', 'toggle-row');
    var ai = el('input');
    ai.type = 'checkbox';
    ai.setAttribute('data-field', 'archive_rejected');
    arch.appendChild(ai);
    arch.appendChild(el('span', null, t('archiveRejected')));
    grid.appendChild(arch);
    card.appendChild(grid);
    var btn = el('button', 'mini-btn primary', t('saveMemory'));
    btn.type = 'button';
    btn.addEventListener('click', function () { saveMemory(card); });
    card.appendChild(btn);
    return card;
  }

  async function saveMemory(card) {
    var fields = card.querySelectorAll('[data-field]');
    var body = {
      target_slug: state.targetSlug,
      target_path: state.targetPath,
      run_id: state.runId,
      proposal: '',
      test: '',
      archive_rejected: false,
      summary: ''
    };
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i].getAttribute('data-field');
      if (f === 'archive_rejected') body.archive_rejected = fields[i].checked;
      else body[f] = fields[i].value;
    }
    try {
      await api('ai8e-memory', { method: 'POST', body: body });
      toast(t('saved'), 'ok');
    } catch (e) {
      toast(e.message, 'err');
    }
  }

  function renderRun() {
    var run = state.run;
    var arena = $('studio-arena');
    arena.textContent = '';
    var st = $('run-status');
    if (!run) {
      st.classList.add('hidden');
      return;
    }
    st.classList.remove('hidden');
    var bits = [t('state') + ': ' + (run.state || '—')];
    if (run.reason) bits.push(String(run.reason));
    if (run.next_step) bits.push(t('next') + ': ' + String(run.next_step));
    st.textContent = bits.join(' · ');

    var records = run.records || [];
    if (!Array.isArray(records)) records = asArray(records);
    var debates = [];
    var synth = null;
    each(records, function (r) {
      if (!r || typeof r !== 'object') return;
      var kind = String(r.kind || r.type || '').toLowerCase();
      if (kind !== 'model' && kind !== 'human' && kind !== 'synthesis') return;
      var phase = String(r.phase || '').toLowerCase();
      if (r.earned_learning || phase === 'ai8e_earned_learning' || phase === 'synthesis' || kind === 'synthesis') {
        var elData = r.earned_learning || {};
        synth = {
          proposal: elData.proposal || '',
          test: elData.test || '',
          archive_rejected: elData.archive_rejected || '',
          summary: r.text || r.content || ''
        };
      }
      if (kind === 'model' || kind === 'human') {
        debates.push({
          role: r.author || r.role || kind,
          model: r.author || '',
          round: r.round != null ? r.round : (kind === 'human' ? 0 : 1),
          text: r.text || '',
          state: r.phase || r.state || '',
          index: r.seq || 0
        });
      }
    });
    debates.sort(function (a, b) {
      var ra = a.round != null ? Number(a.round) : 1;
      var rb = b.round != null ? Number(b.round) : 1;
      if (ra !== rb) return ra - rb;
      return (Number(a.index) || 0) - (Number(b.index) || 0);
    });

    if (debates.length) {
      var minRound = debates[0].round != null ? debates[0].round : 1;
      var first = [];
      var rest = [];
      each(debates, function (r) {
        var rd = r.round != null ? r.round : 1;
        if (String(rd) === String(minRound)) first.push(r);
        else rest.push(r);
      });
      if (first.length > 1) {
        var sec = el('section', 'round-section');
        sec.appendChild(el('div', 'round-label', t('round') + ' ' + minRound + ' · ' + t('faceoff')));
        var grid = el('div', 'round-grid cols-' + Math.min(4, first.length));
        each(first, function (r) { grid.appendChild(debateCard(r, 'face')); });
        sec.appendChild(grid);
        arena.appendChild(sec);
      } else if (first.length === 1) {
        arena.appendChild(debateCard(first[0], 'face'));
      }
      if (rest.length) {
        var tl = el('section', 'round-section timeline');
        each(rest, function (r) {
          tl.appendChild(el('div', 'round-label', t('round') + ' ' + (r.round != null ? r.round : '?') + ' · ' + t('clash')));
          tl.appendChild(debateCard(r, 'clash'));
        });
        arena.appendChild(tl);
      }
    }
    if (synth) arena.appendChild(synthesisCard(synth));
    arena.scrollTop = arena.scrollHeight;
  }

  /* ---------- run polling & control ---------- */
  async function pollRunOnce() {
    if (!state.runId) return;
    try {
      var d = await api('run?id=' + encodeURIComponent(state.runId));
      state.run = d;
      renderRun();
      var s = String((d && d.state) || '').toUpperCase();
      if (s === 'COMPLETED' || s === 'STOPPED' || s === 'INTERRUPTED' || s === 'PAUSED' || s === 'DONE' || s === 'FAILED') stopRunPoll();
    } catch (e) { /* keep polling */ }
  }
  function startRunPoll() {
    stopRunPoll();
    state.runPoll = setInterval(pollRunOnce, POLL_MS);
    pollRunOnce();
  }
  function stopRunPoll() {
    if (state.runPoll) {
      clearInterval(state.runPoll);
      state.runPoll = null;
    }
  }

  async function control(action, text) {
    if (!state.runId) {
      toast(t('noRun'), 'err');
      return;
    }
    try {
      await api('control', {
        method: 'POST',
        body: { run_id: state.runId, operation_id: uuid(), action: action, text: text || '' }
      });
      await pollRunOnce();
    } catch (e) {
      toast(e.message, 'err');
    }
  }

  async function startDebate() {
    if (state.busy) return;
    state.busy = true;
    $('seed-launch').disabled = true;
    try {
      var p = profileEntry(state.profile) || {};
      var models = (p.models && p.models.slice()) || [];
      if (state.profile === 'duel' && state.pair && p.alt_pairs && p.alt_pairs[state.pair] && p.alt_pairs[state.pair].models) {
        models = p.alt_pairs[state.pair].models.slice();
      }
      var allRoles = p.roles || {};
      var roles = {};
      models.forEach(function (k) { if (allRoles[k]) roles[k] = allRoles[k]; });
      var useAi8e = $('ai8e-toggle').checked;
      var useRhp = $('rhp-toggle').checked;
      var mode = state.profile === 'guide' ? 'chat' : (useAi8e ? 'ai8e' : (useRhp ? 'hmal' : 'loop'));
      var body = {
        request_id: uuid(),
        mode: mode,
        studio_profile: effectiveBackendProfile(),
        target_path: state.targetPath || '',
        target_slug: state.targetSlug || 'custom',
        rose_anchor: $('rose-toggle').checked,
        models: models,
        roles: roles,
        seed: $('seed-input').value.trim(),
        rounds: state.rounds,
        rhp: useRhp,
        question_opening: useRhp && $('question-opening').checked,
        synthesis: true,
        web_access: $('web-toggle').checked,
        drive_access: $('drive-toggle').checked,
        context: 'recent',
        context_tokens: p.context_tokens || 8192,
        max_tokens: 0,
        sources: ($('rose-toggle').checked && state.target && state.target.text) ? String(state.target.text).slice(0, 17500) : ''
      };
      if (mode === 'chat') body.chat_projection = 'HMAL_NATIVE_CHAT_R2';
      var res = await api('create', { method: 'POST', body: body });
      var run = res && res.run ? res.run : res;
      state.run = run || null;
      state.runId = run && run.id ? run.id : (res && res.run_id) || null;
      renderRun();
      if (state.runId) {
        await api('control', {
          method: 'POST',
          body: { run_id: state.runId, operation_id: uuid(), action: 'start' }
        });
        startRunPoll();
      }
    } catch (e) {
      toast(e.message, 'err');
    }
    state.busy = false;
    $('seed-launch').disabled = false;
  }

  /* ---------- GPU takeover / release ---------- */
  async function doTakeover(e) {
    if (e) e.preventDefault();
    var pw = $('takeover-pw').value;
    $('takeover-pw').value = '';
    $('takeover-err').textContent = '';
    if (!pw) return;
    try {
      var data = await api('takeover', { method: 'POST', body: { password: pw } });
      try { sessionStorage.setItem(TOKEN_KEY, data.token); } catch (err) { /* storage unavailable */ }
      $('takeover-form').classList.add('hidden');
      state.config = await api('config');
      renderConfig();
      await refreshTelemetry();
      await load8zmmData();
      toast(t('takeoverOk'), 'ok');
    } catch (err) {
      var msg = err && err.data && err.data.error && err.data.error.message ? err.data.error.message : err.message;
      $('takeover-err').textContent = msg;
    }
  }

  async function doRelease() {
    try {
      await api('release', { method: 'POST', body: {} });
    } catch (e) { /* clear locally anyway */ }
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (err) { /* storage unavailable */ }
    if (state.config) state.config.is_owner = false;
    if (state.telemetry) state.telemetry.is_owner = false;
    renderOwnerState();
    await refreshTelemetry();
    toast(t('released'), 'ok');
  }

  /* ---------- events ---------- */
  function bindEvents() {
    each(document.querySelectorAll('.menu-toggle'), function (b) {
      b.addEventListener('click', function () {
        document.body.classList.toggle('sidebar-open');
      });
    });

    $('lang-sl').addEventListener('click', function () { setLang('sl'); });
    $('lang-en').addEventListener('click', function () { setLang('en'); });

    $('takeover-btn').addEventListener('click', function () {
      var isOwner = !!((state.config && state.config.is_owner) || (state.telemetry && state.telemetry.is_owner));
      if (isOwner) {
        doRelease();
        return;
      }
      var f = $('takeover-form');
      f.classList.toggle('hidden');
      if (!f.classList.contains('hidden')) $('takeover-pw').focus();
    });
    $('takeover-form').addEventListener('submit', doTakeover);
    $('takeover-cancel').addEventListener('click', function () {
      $('takeover-form').classList.add('hidden');
      $('takeover-err').textContent = '';
      $('takeover-pw').value = '';
    });

    $('exit-btn').addEventListener('click', async function () {
      try {
        var d = await api('exit', { method: 'POST', body: {} });
        toast(d && d.guide_cvetka_restored ? t('exitOk') : t('exitDone'), 'ok');
      } catch (e) {
        toast(e.message, 'err');
      }
    });

    each(document.querySelectorAll('.profile-btn'), function (b) {
      b.addEventListener('click', function () {
        var prof = b.getAttribute('data-profile');
        state.profile = prof;
        if (prof === 'council_x') {
          toggleCouncilListbox();
        } else {
          closeCouncilListbox();
        }
        var pe = profileEntry(state.profile) || {};
        var defs = pe.defaults || {};
        if (typeof defs.rose === 'boolean') $('rose-toggle').checked = defs.rose;
        if (typeof defs.rhp === 'boolean') $('rhp-toggle').checked = defs.rhp;
        if (typeof defs.ai8e === 'boolean') $('ai8e-toggle').checked = defs.ai8e;
        if (pe.rounds) { state.rounds = pe.rounds; $('rounds-num').textContent = String(state.rounds); }
        renderProfiles();
        renderFocusPills();
        if (prof === '8zmm') load8zmmData();
      });
    });

    if ($('studio-council-listbox')) {
      $('studio-council-listbox').addEventListener('click', function (ev) {
        var opt = ev.target && ev.target.closest ? ev.target.closest('[data-council-size]') : null;
        if (!opt) return;
        var sz = parseInt(opt.getAttribute('data-council-size') || '3', 10);
        if (sz === 3 || sz === 4 || sz === 5) state.councilSize = sz;
        state.profile = 'council_x';
        closeCouncilListbox();
        renderProfiles();
        renderFocusPills();
      });
    }
    document.addEventListener('click', function (ev) {
      if (!ev.target || !ev.target.closest || !ev.target.closest('.council-wrap')) closeCouncilListbox();
    });

    each(document.querySelectorAll('[data-zmm-action]'), function (btn) {
      btn.addEventListener('click', async function () {
        if (!isOwnerSession()) return;
        var act = btn.getAttribute('data-zmm-action');
        try {
          state.zmmLive = await api('8zmm/control', { method: 'POST', body: { action: act, operation_id: uuid() } });
          render8zmmWorkspace();
          toast('8zMM: ' + (state.zmmLive.engine_state || act), 'ok');
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    });
    [['zmm-sw-rose', 'rose'], ['zmm-sw-mirror', 'mirror'], ['zmm-sw-auto', 'auto_resume'], ['zmm-sw-hold', 'manual_hold']].forEach(function (pair) {
      var cb = $(pair[0]);
      if (!cb) return;
      cb.addEventListener('change', async function () {
        if (!isOwnerSession()) { cb.checked = !cb.checked; return; }
        try {
          state.zmmLive = await api('8zmm/r1-switches', { method: 'POST', body: { switch: pair[1], value: cb.checked, operation_id: uuid() } });
          render8zmmWorkspace();
        } catch (err) {
          cb.checked = !cb.checked;
          toast(err.message, 'err');
        }
      });
    });
    if ($('zmm-ack-btn')) {
      $('zmm-ack-btn').addEventListener('click', async function () {
        if (!isOwnerSession()) return;
        try {
          state.zmmLive = await api('8zmm/ack-visit', { method: 'POST', body: { ack: true, operation_id: uuid() } });
          render8zmmWorkspace();
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    }
    if ($('zmm-intent-form')) {
      $('zmm-intent-form').addEventListener('submit', async function (ev) {
        ev.preventDefault();
        if (!isOwnerSession()) return;
        var inp = $('zmm-intent-input');
        var txt = inp ? inp.value.trim() : '';
        if (!txt) return;
        var mode = $('zmm-intent-mode') ? $('zmm-intent-mode').value : 'ASK_ONLY';
        try {
          state.zmmLive = await api('8zmm/intent', { method: 'POST', body: { mode: mode, text: txt, operation_id: uuid() } });
          inp.value = '';
          render8zmmWorkspace();
          toast(state.zmmLive.thought || ('8zMM ' + mode), 'ok');
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    }

    $('pair-select').addEventListener('change', function () {
      state.pair = $('pair-select').value;
      renderFocusPills();
    });

    $('target-select').addEventListener('change', function () {
      var v = $('target-select').value;
      if (v === '__custom__') {
        $('custom-path-wrap').classList.remove('hidden');
        $('custom-path').focus();
        return;
      }
      $('custom-path-wrap').classList.add('hidden');
      loadTarget(v);
    });
    $('custom-path').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var v = $('custom-path').value.trim();
        if (v) loadTarget(v);
      }
    });

    each(['rose-toggle', 'rhp-toggle', 'question-opening', 'ai8e-toggle', 'web-toggle', 'drive-toggle'], function (id) {
      $(id).addEventListener('change', renderFocusPills);
    });

    $('rounds-minus').addEventListener('click', function () {
      state.rounds = Math.max(1, state.rounds - 1);
      $('rounds-num').textContent = String(state.rounds);
      renderFocusPills();
    });
    $('rounds-plus').addEventListener('click', function () {
      state.rounds = Math.min(6, state.rounds + 1);
      $('rounds-num').textContent = String(state.rounds);
      renderFocusPills();
    });

    $('stop-btn').addEventListener('click', function () { control('stop', ''); });

    $('seed-launch').addEventListener('click', startDebate);
    $('seed-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        startDebate();
      }
    });

    $('new-debate-btn').addEventListener('click', function () {
      stopRunPoll();
      state.run = null;
      state.runId = null;
      renderRun();
      $('seed-input').focus();
    });

    $('bd-send-debate').addEventListener('click', function () {
      var v = $('bd-input').value.trim();
      $('bd-input').value = '';
      control('continue_debate', v);
    });
    $('bd-send-chat').addEventListener('click', function () {
      var v = $('bd-input').value.trim();
      $('bd-input').value = '';
      control('continue_chat', v);
    });
    $('bd-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        var v = $('bd-input').value.trim();
        $('bd-input').value = '';
        control('continue_debate', v);
      }
    });
  }

  /* ---------- init ---------- */
  function parseParams() {
    var q;
    try { q = new URLSearchParams(window.location.search); } catch (e) { return; }
    var lang = q.get('lang');
    if (lang === 'en' || lang === 'sl') state.lang = lang;
    var prof = q.get('profile');
    if (prof) {
      var map = { '1': 'guide', '2': 'duel', '3': 'council_x', '4': 'council_x', triad: 'council_x', council: 'council_x', vodnik: 'guide', dvoboj: 'duel', zbor4: 'council_x', '8zmm': '8zmm' };
      state.profile = map[prof] || prof;
      if (prof === '4' || prof === 'council' || prof === 'zbor4') state.councilSize = 4;
    }
    var csz = parseInt(q.get('council_size') || '', 10);
    if (csz === 3 || csz === 4 || csz === 5) state.councilSize = csz;
    var tp = q.get('target');
    if (tp) state.targetPath = tp;
    var rid = q.get('run_id');
    if (rid) state.runId = rid;
    var seed = q.get('seed');
    if (seed) $('seed-input').value = seed;
  }

  async function init() {
    parseParams();
    applyLang();
    bindEvents();
    $('rounds-num').textContent = String(state.rounds);
    try {
      state.config = await api('config');
      renderConfig();
    } catch (e) {
      toast('config: ' + e.message, 'err');
    }
    renderTarget();
    if (state.targetPath) await loadTarget(state.targetPath);
    if (state.runId) startRunPoll();
    await refreshTelemetry();
    await load8zmmData();
    state.telPoll = setInterval(refreshTelemetry, 10000);
  }

  init();
})();
