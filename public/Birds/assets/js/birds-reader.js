(() => {
  'use strict';
  const root = document.documentElement;
  const scaleKey = 'birds-reader-scale-v1';
  const themeKey = 'birds-reader-theme-v1';
  const posKey = 'birds-pos-index-v1';
  const label = document.querySelector('[data-reader-scale-label]');
  const themeBtn = document.querySelector('[data-reader-theme]');
  const floor = 0.76;
  const ceiling = 1.6;
  const safeGet = (k, f) => { try { return localStorage.getItem(k) ?? f; } catch (_) { return f; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };

  // Font scale [−] [100%] [+]
  let scale = Number(safeGet(scaleKey, '1'));
  if (!Number.isFinite(scale) || scale <= 0) scale = 1;
  const applyScale = () => {
    scale = Math.min(ceiling, Math.max(floor, Math.round(scale * 100) / 100));
    root.style.setProperty('--reader-scale', String(scale));
    if (label) label.textContent = `${Math.round(scale * 100)}%`;
    safeSet(scaleKey, String(scale));
  };
  document.querySelectorAll('[data-reader-scale]').forEach((b) => b.addEventListener('click', () => {
    const action = b.dataset.readerScale;
    scale = action === 'reset' ? 1 : scale + Number(action || 0);
    applyScale();
  }));
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const t = event.target;
    if (t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (event.key === '+' || event.key === '=') scale += 0.08;
    else if (event.key === '-') scale -= 0.08;
    else if (event.key === '0') scale = 1;
    else return;
    applyScale();
  });
  applyScale();

  // Dark / Light WCAG AA theme
  let theme = safeGet(themeKey, root.dataset.theme || 'dark') === 'light' ? 'light' : 'dark';
  const applyTheme = (t) => {
    theme = t === 'light' ? 'light' : 'dark';
    root.dataset.theme = theme;
    safeSet(themeKey, theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f7fb' : '#03050a');
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(theme === 'light'));
      themeBtn.textContent = theme === 'light' ? '☾ Dark' : '☀ Light';
    }
  };
  if (themeBtn) {
    themeBtn.addEventListener('click', () => applyTheme(theme === 'light' ? 'dark' : 'light'));
  }
  applyTheme(theme);

  // Reading progress & saved reading position
  const sections = [...document.querySelectorAll('section[id], article[id]')];
  let saveTimer = 0;
  const detectSection = () => {
    let best = '';
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= 180) best = s.id;
    }
    return best;
  };
  const savePosition = () => {
    const y = Math.round(window.scrollY);
    if (y < 80) return;
    safeSet(posKey, JSON.stringify({ y, section: detectSection(), ts: Date.now() }));
  };

  // Restore banner on load if previous position exists
  try {
    const raw = safeGet(posKey, '');
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && Number(saved.y) > 120) {
        const topbar = document.querySelector('.topbar');
        const bar = document.createElement('div');
        bar.className = 'resume-bar';
        bar.id = 'birds-resume-bar';
        bar.setAttribute('role', 'region');
        bar.setAttribute('aria-label', 'Resume reading');
        const secLabel = saved.section ? ` · #${saved.section}` : '';
        bar.innerHTML = `<span>Saved reading spot${secLabel}</span><div class="resume-bar-actions"><button type="button" data-resume-go>Nadaljuj branje / Resume</button><button type="button" class="resume-dismiss" data-resume-dismiss aria-label="Dismiss resume prompt">✕</button></div>`;
        if (topbar) topbar.after(bar);
        bar.querySelector('[data-resume-go]').addEventListener('click', () => {
          window.scrollTo({ top: Number(saved.y), behavior: 'smooth' });
          bar.hidden = true;
        });
        bar.querySelector('[data-resume-dismiss]').addEventListener('click', () => {
          bar.hidden = true;
        });
      }
    }
  } catch (_) {}

  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    root.style.setProperty('--reading-progress', p.toFixed(4));
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePosition, 220);
  };
  let frame = 0;
  const requestUpdate = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; updateProgress(); });
  };
  addEventListener('scroll', requestUpdate, { passive: true });
  addEventListener('resize', requestUpdate);
  addEventListener('pagehide', savePosition);
  updateProgress();

  document.querySelectorAll('[data-fallback-image]').forEach((box) => {
    const img = box.querySelector('img');
    if (!img) return;
    const loaded = () => { box.classList.remove('is-missing'); box.classList.add('has-artwork'); };
    const missing = () => { box.classList.remove('has-artwork'); box.classList.add('is-missing'); };
    img.addEventListener('load', loaded);
    img.addEventListener('error', missing);
    if (img.complete) (img.naturalWidth > 0 ? loaded : missing)();
  });
})();
