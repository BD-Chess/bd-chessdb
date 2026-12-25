/* 8Z-Audio Portal Controller — Theme, SL/EN Language, Nav Drawer, Hero Wave, Charts & Songs
 * CSP-clean external script, WCAG AA accessible, prefers-reduced-motion aware.
 */
(function () {
  'use strict';

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // ── 1. Theme Management (Dark / Light) ──
  function applyTheme(theme) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    const btn = document.getElementById('theme-btn');
    if (btn) {
      btn.textContent = t === 'light' ? '☀' : '☾';
      btn.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      btn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    }
    try { localStorage.setItem('8z-theme', t); } catch (_) {}
    window.dispatchEvent(new CustomEvent('ac-theme-change', { detail: { theme: t } }));
  }

  // ── 2. Language Management (EN / SL) ──
  function applyLang(lang) {
    const l = lang === 'sl' ? 'sl' : 'en';
    document.documentElement.dataset.lang = l;
    document.documentElement.lang = l;
    const btnEn = document.getElementById('lang-en');
    const btnSl = document.getElementById('lang-sl');
    if (btnEn) {
      btnEn.classList.toggle('active', l === 'en');
      btnEn.setAttribute('aria-pressed', l === 'en' ? 'true' : 'false');
    }
    if (btnSl) {
      btnSl.classList.toggle('active', l === 'sl');
      btnSl.setAttribute('aria-pressed', l === 'sl' ? 'true' : 'false');
    }
    try { localStorage.setItem('8z-lang', l); } catch (_) {}
    window.dispatchEvent(new CustomEvent('ac-lang-change', { detail: { lang: l } }));
  }

  // ── 3. Mobile Nav Drawer ──
  function initNav() {
    const toggle = document.getElementById('ac-menu-toggle');
    const links = document.getElementById('ac-nav-links');
    if (!toggle || !links) return;
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && links.classList.contains('open')) {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  // ── 4. Hero Decorative SVG Waveform (respects prefers-reduced-motion) ──
  function initHeroWave() {
    const svg = document.getElementById('wv-group');
    if (!svg) return;
    const W = 600, H = 340;
    const layers = [
      { amp: 120, freq: 0.012, phase: 0,   opacity: 0.14, stroke: '#22d3ee', width: 1 },
      { amp:  82, freq: 0.022, phase: 1.2, opacity: 0.24, stroke: '#22d3ee', width: 1.5 },
      { amp:  50, freq: 0.038, phase: 0.5, opacity: 0.42, stroke: '#22d3ee', width: 2 },
      { amp:  26, freq: 0.075, phase: 2.0, opacity: 0.36, stroke: '#fbbf24', width: 1.6 }
    ];
    const paths = layers.map(l => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      el.setAttribute('fill', 'none');
      el.setAttribute('stroke', l.stroke);
      el.setAttribute('stroke-width', String(l.width));
      el.setAttribute('opacity', String(l.opacity));
      svg.appendChild(el);
      return { el, ...l };
    });

    let t = 0;
    function renderFrame() {
      for (const p of paths) {
        const pts = [];
        for (let x = 0; x <= W; x += 6) {
          const y = H / 2
            + Math.sin(x * p.freq + p.phase + t) * p.amp
            + Math.sin(x * p.freq * 2.1 + t * 1.2 + p.phase) * p.amp * 0.28;
          pts.push((x === 0 ? 'M' : 'L') + x + ',' + y.toFixed(1));
        }
        p.el.setAttribute('d', pts.join(' '));
      }
    }
    renderFrame();
    if (!prefersReducedMotion()) {
      const step = () => {
        t += 0.012;
        renderFrame();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  // ── 5. Benchmark Bar Chart (toggle between avFLAC v1.2 & 5-Day v1.5) ──
  const BENCH_SERIES = {
    avflac: {
      maxAbs: 10.3,
      rows: [
        { label: 'Rammstein — Du Hast (div)',    diff: +9.2, win: true },
        { label: 'Rammstein — Du Hast (hard)',   diff: +6.9, win: true },
        { label: 'Rammstein — Du Hast (60s)',    diff: +6.8, win: true },
        { label: 'BD — Fractured (tonal)',       diff: +4.1, win: true },
        { label: 'LG — Die With A Smile',        diff: +3.3, win: true },
        { label: 'BD — Fractured (easiest)',     diff: +3.2, win: true },
        { label: 'BD — Awakening AI',            diff: +2.2, win: true },
        { label: 'BD — Where Do I Go',           diff: +1.5, win: true },
        { label: 'BD — Between the Strings',     diff: +1.4, win: true },
        { label: 'BD — Lacrimosa',               diff: +1.3, win: true },
        { label: 'Metallica — Lux Æt. trans.',   diff: +1.1, win: true },
        { label: 'PF — SOYCD (30s dyn)',         diff: +0.7, win: true },
        { label: 'BD — Echoes of the Shore',     diff: +0.7, win: true },
        { label: 'PF — SOYCD (10s tonal)',       diff: +0.4, win: true },
        { label: 'Metallica — Lux Æt. build',    diff: +0.1, win: true }
      ]
    },
    v15: {
      maxAbs: 10.3,
      rows: [
        { label: 'LG — Die With A Smile',        diff: +10.3, win: true },
        { label: 'PF — SOYCD (10s tonal)',       diff: +5.2,  win: true },
        { label: 'BD — Fractured (tonal)',       diff: +5.1,  win: true },
        { label: 'PF — SOYCD (30s dyn)',         diff: +3.0,  win: true },
        { label: 'BD — Fractured (easiest)',     diff: +2.9,  win: true },
        { label: 'BD — Awakening AI',            diff: +1.5,  win: true },
        { label: 'Metallica — Lux Æt. build',    diff: +0.03, win: true },
        { label: 'BD — Lacrimosa',               diff: -0.2,  win: false },
        { label: 'Metallica — Lux Æt. trans.',   diff: -0.2,  win: false },
        { label: 'BD — Between the Strings',     diff: -1.3,  win: false },
        { label: 'BD — Echoes of the Shore',     diff: -1.8,  win: false },
        { label: 'BD — Where Do I Go',           diff: -2.0,  win: false },
        { label: 'Rammstein — Du Hast (div)',    diff: -2.7,  win: false },
        { label: 'Rammstein — Du Hast (hard)',   diff: -5.7,  win: false },
        { label: 'Rammstein — Du Hast (60s)',    diff: -8.0,  win: false }
      ]
    }
  };

  function renderBenchChart(seriesKey) {
    const chart = document.getElementById('bar-chart');
    if (!chart) return;
    const data = BENCH_SERIES[seriesKey] || BENCH_SERIES.avflac;
    chart.innerHTML = '';
    for (const c of data.rows) {
      const pct = Math.max(8, (Math.abs(c.diff) / data.maxAbs) * 100).toFixed(1);
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML =
        '<div class="bar-label" title="' + c.label + '">' + c.label + '</div>' +
        '<div class="bar-track"><div class="bar-fill ' + (c.win ? 'green' : 'rose') +
        '" style="width:' + pct + '%">' + (c.diff > 0 ? '+' : '') + c.diff + '%</div></div>';
      chart.appendChild(row);
    }
    document.querySelectorAll('.chart-mode-btn').forEach(b => {
      const on = b.dataset.series === seriesKey;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // ── 6. Audio Corpus Player (user-triggered, accessible buttons) ──
  const SONGS = [
    { title: 'Fractured Harmony',   cls: 'tonal / easiest', clip: 'Clips/BD_FracturedHarmony_clip.wav',  full: 'Songs/BD_FracturedHarmony.mp3',  result: '+5.1% / +2.9% (v1.5)', win: true },
    { title: 'Where Do I Go',       cls: 'dcc_stress',      clip: 'Clips/BD_WhereDoIGo_clip.wav',        full: 'Songs/BD_WhereDoIGo.mp3',        result: '+1.5% (avFLAC) / −2.0% (v1.5)', win: true },
    { title: 'Awakening AI',        cls: 'tonal',           clip: 'Clips/BD_AwakeningAI_clip.wav',       full: 'Songs/BD_AwakeningAI.mp3',       result: '+2.2% (avFLAC) / +1.5% (v1.5)', win: true },
    { title: 'Echoes of the Shore', cls: 'dcc_stress',      clip: 'Clips/BD_EchoesOfTheShore_clip.wav',  full: 'Songs/BD_EchoesOfTheShore.mp3',  result: '+0.7% (avFLAC) / −1.8% (v1.5)', win: true },
    { title: 'Lacrimosa Requiem',   cls: 'diverse',         clip: 'Clips/BD_LacrimosaRequiem_clip.wav',  full: 'Songs/BD_LacrimosaRequiem.mp3',  result: '+1.3% (avFLAC) / −0.2% (v1.5)', win: true },
    { title: 'Between the Strings', cls: 'dcc_stress',      clip: 'Clips/BD_BetweenTheStrings_clip.wav', full: 'Songs/BD_BetweenTheStrings.mp3', result: '+1.4% (avFLAC) / −1.3% (v1.5)', win: true }
  ];

  function loadSong(idx, mode) {
    const s = SONGS[idx];
    const body = document.getElementById('player-body');
    if (!s || !body) return;
    const isSl = document.documentElement.dataset.lang === 'sl';
    const src = mode === 'clip' ? s.clip : s.full;
    const modeLabel = mode === 'clip'
      ? (isSl ? 'Testni izsek · WAV · 10–30 s' : 'Test Clip · WAV · 10–30 s')
      : (isSl ? 'Celotna skladba · MP3' : 'Full Song · MP3');

    body.innerHTML =
      '<div class="player-title">' + s.title + '</div>' +
      '<div class="player-meta">' +
        '<span>Bojan Dobrečevič / Producer.ai</span><span>·</span>' +
        '<span>' + modeLabel + '</span>' +
        '<span class="badge green">' + s.result + '</span>' +
        '<span class="badge">' + s.cls + '</span>' +
      '</div>' +
      '<div class="player-controls">' +
        '<audio id="active-audio" controls src="' + src + '"></audio>' +
        '<div class="mode-btns">' +
          '<button type="button" class="mode-btn ' + (mode === 'clip' ? 'on' : '') + '" data-song-idx="' + idx + '" data-song-mode="clip">▶ WAV Clip</button>' +
          '<button type="button" class="mode-btn ' + (mode === 'full' ? 'on' : '') + '" data-song-idx="' + idx + '" data-song-mode="full">♫ MP3 Full</button>' +
        '</div>' +
      '</div>';

    body.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => loadSong(Number(btn.dataset.songIdx), btn.dataset.songMode));
    });
    document.querySelectorAll('.song-card').forEach((card, i) => {
      card.classList.toggle('playing', i === idx);
    });
  }

  function initPortal() {
    let savedTheme = 'dark';
    let savedLang = 'en';
    try {
      savedTheme = localStorage.getItem('8z-theme') || 'dark';
      savedLang = localStorage.getItem('8z-lang') || 'en';
    } catch (_) {}
    applyTheme(savedTheme);
    applyLang(savedLang);

    const btnTheme = document.getElementById('theme-btn');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
      });
    }
    const btnEn = document.getElementById('lang-en');
    const btnSl = document.getElementById('lang-sl');
    if (btnEn) btnEn.addEventListener('click', () => applyLang('en'));
    if (btnSl) btnSl.addEventListener('click', () => applyLang('sl'));

    initNav();
    initHeroWave();
    renderBenchChart('avflac');

    document.querySelectorAll('.chart-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => renderBenchChart(btn.dataset.series));
    });

    document.querySelectorAll('.song-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        loadSong(Number(btn.dataset.songIdx), btn.dataset.songMode);
      });
    });

    // Scroll progress bar
    const scrollBar = document.getElementById('scroll-bar');
    if (scrollBar) {
      window.addEventListener('scroll', () => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        scrollBar.style.width = h > 0 ? ((window.scrollY / h) * 100).toFixed(1) + '%' : '0%';
      }, { passive: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortal);
  } else {
    initPortal();
  }
})();
