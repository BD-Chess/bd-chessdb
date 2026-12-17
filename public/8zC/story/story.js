(() => {
      'use strict';
      const root = document.documentElement;
      const article = document.querySelector('.article');
      const toc = document.getElementById('toc');
      const tocLinks = Array.from(document.querySelectorAll('.toc-list a'));
      const chapters = Array.from(document.querySelectorAll('.chapter'));
      const progress = document.getElementById('reading-progress');
      const themeButtons = [...document.querySelectorAll('[data-theme-choice]')];
      const down = document.getElementById('font-down');
      const up = document.getElementById('font-up');
      const reset = document.getElementById('font-reset');
      const langButtons = [...document.querySelectorAll('[data-select-language]')];
      const mast = document.querySelector('.masthead');
      const tableRegions = [...document.querySelectorAll('.table-scroll')];
      const status = document.getElementById('reading-status');
      const wide = window.matchMedia('(min-width: 1051px)');
      let fontPercent = 100;
      let language = root.dataset.language === 'en' ? 'en' : 'sl';
      const titles = {sl:'8zC — zgodba BD × AI Lab | MDL×DCC',en:'8zC — the BD × AI Lab story | MDL×DCC'};

      function syncTheme() {
        const light = root.dataset.theme === 'light';
        for (const button of themeButtons) button.setAttribute('aria-pressed', String(button.dataset.themeChoice === (light ? 'light' : 'dark')));
        document.querySelector('meta[name="theme-color"]').content = light ? '#f4f2e9' : '#101d1d';
      }
      for (const button of themeButtons) button.addEventListener('click', () => {
        const next = button.dataset.themeChoice;
        root.dataset.theme = next;
        try { localStorage.setItem('8zc-theme', next); } catch (_) {}
        syncTheme();
      });
      syncTheme();
      try { if (!localStorage.getItem('8zc-theme')) localStorage.setItem('8zc-theme', root.dataset.theme === 'light' ? 'light' : 'dark'); } catch (_) {}

      function setFont(percent, announce = false) {
        fontPercent = Math.max(80, Math.min(180, Math.round(percent / 10) * 10));
        root.style.setProperty('--font-percent', fontPercent + '%');
        reset.textContent = fontPercent + '%';
        down.disabled = fontPercent === 80;
        up.disabled = fontPercent === 180;
        try { localStorage.setItem('8zc-results-font-percent', String(fontPercent)); } catch (_) {}
        if (announce) status.textContent = language === 'en' ? 'Text size: ' + fontPercent + ' percent.' : 'Velikost besedila: ' + fontPercent + ' odstotkov.';
        scheduleUpdate();
      }
      try {
        const saved = localStorage.getItem('8zc-results-font-percent') || localStorage.getItem('8zc-story-font-percent');
        const legacy = localStorage.getItem('8zc-story-font');
        if (saved !== null && /^\d{2,3}$/.test(saved)) fontPercent = Number(saved);
        else if (legacy !== null && /^[0-4]$/.test(legacy)) fontPercent = [90,100,110,120,130][Number(legacy)];
      } catch (_) {}
      down.addEventListener('click', () => setFont(fontPercent - 10, true));
      up.addEventListener('click', () => setFont(fontPercent + 10, true));
      reset.addEventListener('click', () => setFont(100, true));

      function selectLanguage(lang, updateUrl = false) {
        language = lang === 'en' ? 'en' : 'sl';
        root.lang = language;
        root.dataset.language = language;
        document.title = titles[language];
        for (const button of langButtons) button.setAttribute('aria-pressed', String(button.dataset.selectLanguage === language));
        for (const element of document.querySelectorAll('[data-aria-en]')) {
          element.setAttribute('aria-label', language === 'en' ? element.dataset.ariaEn : element.dataset.ariaSl);
        }
        const words = article.innerText.trim().split(/\s+/u).length;
        document.getElementById('reading-time').textContent = language === 'en' ? 'About ' + Math.ceil(words / 210) + ' min read' : 'Približno ' + Math.ceil(words / 210) + ' min branja';
        for (const link of document.querySelectorAll('a[href]')) {
          const url = new URL(link.href, location.href);
          if (url.origin === location.origin && /^\/8zc(?:-results)?\/$/i.test(url.pathname)) {
            url.searchParams.set('lang', language);
            link.href = url.href;
          }
        }
        try { localStorage.setItem('8zc-language', language); } catch (_) {}
        if (updateUrl && location.protocol !== 'file:') {
          const url = new URL(location.href);
          url.searchParams.set('lang', language);
          history.replaceState(null, '', url);
        }
        scheduleUpdate();
      }
      langButtons.forEach(button => button.addEventListener('click', () => selectLanguage(button.dataset.selectLanguage, true)));

      function syncToc() { toc.open = wide.matches; }
      syncToc();
      if (wide.addEventListener) wide.addEventListener('change', syncToc);
      tocLinks.forEach(link => link.addEventListener('click', () => {
        if (!wide.matches) toc.open = false;
      }));

      let scheduled = false;
      function updateReading() {
        scheduled = false;
        const height = Math.ceil(mast.getBoundingClientRect().height);
        root.style.setProperty('--mast-height', height + 'px');
        for (const region of tableRegions) region.dataset.overflow = String(region.scrollWidth > region.clientWidth + 1);
        const articleTop = article.getBoundingClientRect().top + window.scrollY;
        const articleEnd = articleTop + article.offsetHeight - window.innerHeight;
        const percent = articleEnd <= articleTop ? 100 : (window.scrollY - articleTop) / (articleEnd - articleTop) * 100;
        progress.value = Math.max(0, Math.min(100, percent));
        let active = chapters[0].id;
        for (const chapter of chapters) {
          if (chapter.getBoundingClientRect().top <= 180) active = chapter.id;
          else break;
        }
        for (const link of tocLinks) {
          if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }
      function scheduleUpdate() {
        if (!scheduled) { scheduled = true; window.requestAnimationFrame(updateReading); }
      }
      selectLanguage(language);
      for (const group of document.querySelectorAll('.mast-controls')) group.hidden = false;
      progress.hidden = false;
      setFont(fontPercent);
      window.addEventListener('scroll', scheduleUpdate, { passive:true });
      window.addEventListener('resize', scheduleUpdate, { passive:true });
      window.addEventListener('load', scheduleUpdate, { once:true });
      if ('ResizeObserver' in window) new ResizeObserver(scheduleUpdate).observe(mast);
      scheduleUpdate();
    })();
