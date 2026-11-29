try {
      const lang = new URL(location.href).searchParams.get('lang') || localStorage.getItem('8zc-language') || 'sl';
      document.documentElement.lang = lang === 'en' ? 'en' : 'sl';
      document.documentElement.dataset.language = document.documentElement.lang;
      const theme = localStorage.getItem('8zc-theme') || localStorage.getItem('8zc-story-theme');
      document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
    } catch (_) {}
