/* =========================================================================
 * CFH MOD Web — Tab 5/5: Mediji & Frekvence / Listen & Watch Media
 * Pure External https:// YouTube & YouTube Music Links · Manual-Only [M]
 * BD x AI Lab (mdlxdcc.org) · Zero Embedded Players · Zero Audio Generators
 * ========================================================================= */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'cfh_media_custom_links_v1';

  var ALLOWED_YT_HOSTS = Object.freeze([
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'youtu.be',
    'music.youtube.com'
  ]);

  var MEDIA_CATEGORIES = Object.freeze([
    Object.freeze({
      id: 'relax',
      sl: 'Sproščanje & Ambient',
      en: 'Relaxation & Ambient',
      shortSl: 'Sproščanje',
      shortEn: 'Relax'
    }),
    Object.freeze({
      id: 'classical',
      sl: 'Klasična & Instrumentalna',
      en: 'Classical & Instrumental',
      shortSl: 'Klasična',
      shortEn: 'Classical'
    }),
    Object.freeze({
      id: 'frequencies',
      sl: 'Frekvence: 40 Hz γ · 10 Hz α · 4 Hz θ · 432 Hz · Binaural',
      en: 'Frequencies: 40 Hz γ · 10 Hz α · 4 Hz θ · 432 Hz · Binaural',
      shortSl: 'Frekvence (40/10/4/432 Hz)',
      shortEn: 'Frequencies (40/10/4/432 Hz)'
    }),
    Object.freeze({
      id: 'nature',
      sl: 'Narava & Zvoki',
      en: 'Nature & Soundscapes',
      shortSl: 'Narava',
      shortEn: 'Nature'
    }),
    Object.freeze({
      id: 'scifi',
      sl: 'Sci-Fi / Film',
      en: 'Sci-Fi / Film Scores',
      shortSl: 'Sci-Fi / Film',
      shortEn: 'Sci-Fi / Film'
    })
  ]);

  var CURATED_MEDIA_LINKS = Object.freeze([
    Object.freeze({
      id: 'cur_relax_1',
      category: 'relax',
      sl: 'Globoki Ambient za sproščanje (YouTube iskanje)',
      en: 'Deep Ambient Relaxation (YouTube search)',
      url: 'https://www.youtube.com/results?search_query=deep+ambient+relaxation+music+instrumental'
    }),
    Object.freeze({
      id: 'cur_relax_2',
      category: 'relax',
      sl: 'Ambient & mirni instrumentalni radio (YouTube Music)',
      en: 'Ambient & Calm Instrumental Radio (YouTube Music)',
      url: 'https://music.youtube.com/search?q=ambient+relaxation+instrumental'
    }),
    Object.freeze({
      id: 'cur_relax_3',
      category: 'relax',
      sl: 'Vesoljski ambient / počasni drift (YouTube)',
      en: 'Space Ambient / Slow Drift (YouTube)',
      url: 'https://www.youtube.com/results?search_query=space+ambient+drift+calm+music'
    }),
    Object.freeze({
      id: 'cur_class_1',
      category: 'classical',
      sl: 'J. S. Bach · Goldbergove variacije · klavir (YouTube)',
      en: 'J. S. Bach · Goldberg Variations · Piano (YouTube)',
      url: 'https://www.youtube.com/results?search_query=bach+goldberg+variations+piano'
    }),
    Object.freeze({
      id: 'cur_class_2',
      category: 'classical',
      sl: 'Erik Satie · Gymnopédies & Gnossiennes (YouTube Music)',
      en: 'Erik Satie · Gymnopédies & Gnossiennes (YouTube Music)',
      url: 'https://music.youtube.com/search?q=erik+satie+gymnopedies+gnossiennes'
    }),
    Object.freeze({
      id: 'cur_class_3',
      category: 'classical',
      sl: 'Claude Debussy · Clair de Lune & Nokturni (YouTube)',
      en: 'Claude Debussy · Clair de Lune & Nocturnes (YouTube)',
      url: 'https://www.youtube.com/results?search_query=debussy+clair+de+lune+piano'
    }),
    Object.freeze({
      id: 'cur_class_4',
      category: 'classical',
      sl: 'Solo klavir / neoklasika za fokus (YouTube Music)',
      en: 'Solo Piano / Neoclassical Focus (YouTube Music)',
      url: 'https://music.youtube.com/search?q=ludovico+einaudi+max+richter+solo+piano'
    }),
    Object.freeze({
      id: 'cur_freq_40',
      category: 'frequencies',
      sl: '40 Hz Gama (γ) fokus & binauralni pulz (YouTube)',
      en: '40 Hz Gamma (γ) Focus & Binaural Pulse (YouTube)',
      url: 'https://www.youtube.com/results?search_query=40+hz+gamma+binaural+beats+pure'
    }),
    Object.freeze({
      id: 'cur_freq_10',
      category: 'frequencies',
      sl: '10 Hz Alfa (α) umirjeni ritem (YouTube)',
      en: '10 Hz Alpha (α) Calm Rhythm (YouTube)',
      url: 'https://www.youtube.com/results?search_query=10+hz+alpha+waves+binaural+beats'
    }),
    Object.freeze({
      id: 'cur_freq_4',
      category: 'frequencies',
      sl: '4 Hz Theta (θ) globoka umiritev / hipnagogija (YouTube)',
      en: '4 Hz Theta (θ) Deep Calm / Hypnagogic (YouTube)',
      url: 'https://www.youtube.com/results?search_query=4+hz+theta+waves+binaural+beats'
    }),
    Object.freeze({
      id: 'cur_freq_432',
      category: 'frequencies',
      sl: '432 Hz uglasitev · instrumentalni ambient (YouTube Music)',
      en: '432 Hz Tuning · Instrumental Ambient (YouTube Music)',
      url: 'https://music.youtube.com/search?q=432+hz+ambient+instrumental'
    }),
    Object.freeze({
      id: 'cur_freq_bin',
      category: 'frequencies',
      sl: 'Binaural Beats · čisti frekvenčni nabor (YouTube Music)',
      en: 'Binaural Beats · Pure Frequency Mix (YouTube Music)',
      url: 'https://music.youtube.com/search?q=binaural+beats+alpha+theta+gamma'
    }),
    Object.freeze({
      id: 'cur_nat_1',
      category: 'nature',
      sl: 'Nežen dež v gozdu & oddaljen grom (YouTube)',
      en: 'Gentle Rain in Forest & Distant Thunder (YouTube)',
      url: 'https://www.youtube.com/results?search_query=gentle+rain+forest+soundscape+no+music'
    }),
    Object.freeze({
      id: 'cur_nat_2',
      category: 'nature',
      sl: 'Nočni morski valovi / obala (YouTube)',
      en: 'Night Ocean Waves / Shore Ambience (YouTube)',
      url: 'https://www.youtube.com/results?search_query=ocean+waves+night+ambience+no+music'
    }),
    Object.freeze({
      id: 'cur_nat_3',
      category: 'nature',
      sl: 'Gorski potok, veter in naravni zvoki (YouTube Music)',
      en: 'Mountain Stream, Wind & Nature Sounds (YouTube Music)',
      url: 'https://music.youtube.com/search?q=nature+sounds+rain+forest+stream'
    }),
    Object.freeze({
      id: 'cur_sci_1',
      category: 'scifi',
      sl: 'Interstellar · Hans Zimmer (ambient / klavir, YouTube)',
      en: 'Interstellar · Hans Zimmer (Ambient / Piano, YouTube)',
      url: 'https://www.youtube.com/results?search_query=hans+zimmer+interstellar+ambient+suite'
    }),
    Object.freeze({
      id: 'cur_sci_2',
      category: 'scifi',
      sl: 'Blade Runner · Vangelis · vesoljski ambient (YouTube Music)',
      en: 'Blade Runner · Vangelis · Space Ambient (YouTube Music)',
      url: 'https://music.youtube.com/search?q=vangelis+blade+runner+soundtrack'
    }),
    Object.freeze({
      id: 'cur_sci_3',
      category: 'scifi',
      sl: 'Arrival · Jóhann Jóhannsson · atmosferski film (YouTube)',
      en: 'Arrival · Jóhann Jóhannsson · Atmospheric Score (YouTube)',
      url: 'https://www.youtube.com/results?search_query=johann+johannsson+arrival+soundtrack'
    })
  ]);

  var mountedUnsubs = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function tr(sl, en) {
    if (global.CFHI18n && typeof global.CFHI18n.tr === 'function') {
      return global.CFHI18n.tr(sl, en);
    }
    return sl;
  }

  function sanitizeText(raw, maxLen) {
    var limit = maxLen || 140;
    var cleaned = String(raw === undefined || raw === null ? '' : raw)
      .replace(/[\u0000-\u001F\u007F]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned.length > limit ? cleaned.slice(0, limit) : cleaned;
  }

  function getCategoryById(catId) {
    for (var i = 0; i < MEDIA_CATEGORIES.length; i++) {
      if (MEDIA_CATEGORIES[i].id === catId) return MEDIA_CATEGORIES[i];
    }
    return null;
  }

  function isValidCategoryId(catId) {
    return getCategoryById(catId) !== null;
  }

  function isAllowedYoutubeUrl(url) {
    var raw = String(url === undefined || url === null ? '' : url).trim();
    if (!raw) {
      return {
        ok: false,
        reason: tr('Vnesite URL povezavo.', 'Please enter a URL.')
      };
    }
    if (/[\u0000-\u0020\u007F]/.test(raw)) {
      return {
        ok: false,
        reason: tr('URL ne sme vsebovati presledkov ali kontrolnih znakov.', 'URL must not contain spaces or control characters.')
      };
    }

    var parsed;
    try {
      parsed = new URL(raw);
    } catch (_) {
      return {
        ok: false,
        reason: tr('Neveljaven URL format (uporabite polni https:// naslov).', 'Invalid URL format (use a full https:// address).')
      };
    }

    if (parsed.protocol !== 'https:') {
      return {
        ok: false,
        reason: tr('Dovoljen je izključno varni protokol https:// (http:// ali skriptni naslovi so zavrnjeni).', 'Only secure https:// URLs are allowed (http:// and script schemes are rejected).')
      };
    }

    if (parsed.username || parsed.password) {
      return {
        ok: false,
        reason: tr('URL ne sme vsebovati prijavnih podatkov.', 'URL must not include embedded credentials.')
      };
    }

    var host = String(parsed.hostname || '').toLowerCase();
    if (ALLOWED_YT_HOSTS.indexOf(host) === -1) {
      return {
        ok: false,
        reason: tr(
          'Dovoljene so izključno uradne domene YouTube in YouTube Music (youtube.com, www.youtube.com, m.youtube.com, youtu.be, music.youtube.com).',
          'Only official YouTube and YouTube Music hosts are allowed (youtube.com, www.youtube.com, m.youtube.com, youtu.be, music.youtube.com).'
        )
      };
    }

    var platform = host === 'music.youtube.com' ? 'YT Music' : 'YouTube';
    return {
      ok: true,
      platform: platform,
      cleanUrl: parsed.toString()
    };
  }

  function normalizeCustomRecord(entry) {
    if (!entry || typeof entry !== 'object') return null;
    var title = sanitizeText(entry.title || entry.sl || entry.en, 140);
    if (!title) return null;
    var catId = isValidCategoryId(entry.category) ? entry.category : 'relax';
    var check = isAllowedYoutubeUrl(entry.url);
    if (!check.ok) return null;
    var id = sanitizeText(entry.id, 64);
    if (!id) {
      id = 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    }
    return {
      id: id,
      category: catId,
      title: title,
      url: check.cleanUrl,
      platform: check.platform,
      custom: true,
      createdAt: typeof entry.createdAt === 'string' ? sanitizeText(entry.createdAt, 40) : new Date().toISOString()
    };
  }

  function loadCustomLinks() {
    try {
      if (!global.localStorage) return [];
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      var out = [];
      var seenIds = Object.create(null);
      for (var i = 0; i < parsed.length; i++) {
        var norm = normalizeCustomRecord(parsed[i]);
        if (norm && !seenIds[norm.id]) {
          seenIds[norm.id] = true;
          out.push(norm);
        }
      }
      return out;
    } catch (_) {
      return [];
    }
  }

  function saveCustomLinks(links) {
    if (!Array.isArray(links)) return false;
    var clean = [];
    var seenIds = Object.create(null);
    for (var i = 0; i < links.length && clean.length < 200; i++) {
      var norm = normalizeCustomRecord(links[i]);
      if (norm && !seenIds[norm.id]) {
        seenIds[norm.id] = true;
        clean.push({
          id: norm.id,
          category: norm.category,
          title: norm.title,
          url: norm.url,
          createdAt: norm.createdAt
        });
      }
    }
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return true;
    } catch (_) {
      return false;
    }
  }

  function addCustomLink(title, category, url) {
    var cleanTitle = sanitizeText(title, 140);
    if (!cleanTitle) {
      return {
        ok: false,
        reason: tr('Vnesite naslov povezave.', 'Please enter a link title.')
      };
    }
    if (!isValidCategoryId(category)) {
      return {
        ok: false,
        reason: tr('Izberite veljavno kategorijo.', 'Please select a valid category.')
      };
    }
    var check = isAllowedYoutubeUrl(url);
    if (!check.ok) {
      return {
        ok: false,
        reason: check.reason
      };
    }

    var existing = loadCustomLinks();
    for (var i = 0; i < existing.length; i++) {
      if (existing[i].url === check.cleanUrl) {
        return {
          ok: false,
          reason: tr('Ta URL je že shranjen med vašimi povezavami.', 'This URL is already saved in your custom links.')
        };
      }
    }

    var newItem = {
      id: 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      category: category,
      title: cleanTitle,
      url: check.cleanUrl,
      platform: check.platform,
      custom: true,
      createdAt: new Date().toISOString()
    };

    existing.push(newItem);
    var saved = saveCustomLinks(existing);
    if (!saved) {
      return {
        ok: false,
        reason: tr('Shranjevanje v localStorage ni uspelo.', 'Failed to save link to localStorage.')
      };
    }

    return {
      ok: true,
      item: newItem,
      links: existing
    };
  }

  function deleteCustomLink(id) {
    var targetId = sanitizeText(id, 64);
    var existing = loadCustomLinks();
    if (!targetId) {
      return { ok: false, links: existing };
    }
    var next = [];
    var removed = false;
    for (var i = 0; i < existing.length; i++) {
      if (existing[i].id === targetId) {
        removed = true;
      } else {
        next.push(existing[i]);
      }
    }
    if (removed) {
      saveCustomLinks(next);
    }
    return {
      ok: removed,
      links: next
    };
  }

  function clearChildren(node) {
    if (!node) return;
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function mountMediaTab(containerEl, opts) {
    if (!containerEl) {
      throw new Error('[CFHMediaTab] mountMediaTab requires a valid containerEl');
    }

    if (mountedUnsubs && mountedUnsubs.has(containerEl)) {
      var prevUnsub = mountedUnsubs.get(containerEl);
      if (typeof prevUnsub === 'function') prevUnsub();
      mountedUnsubs.delete(containerEl);
    }

    var options = opts || {};
    var activeCategory = 'all';
    var explicitRecordingFlag = false;
    var lastStatusState = null;

    function resolveRecordingActive() {
      if (typeof options.isRecordingActive === 'function') {
        var liveVal = Boolean(options.isRecordingActive());
        explicitRecordingFlag = liveVal;
        return liveVal;
      }
      return Boolean(explicitRecordingFlag);
    }

    clearChildren(containerEl);

    var root = makeEl('div', 'media-tab-root');

    // 1. Top AC0 / Research Only & Manual-Only Notice Box
    var ac0Box = makeEl('section', 'media-ac0-box');
    ac0Box.setAttribute('role', 'note');

    var ac0Header = makeEl('div', 'media-ac0-header');
    var ac0Badge = makeEl('span', 'media-ac0-badge');
    var ac0Title = makeEl('strong', 'media-ac0-title');
    var recPill = makeEl('span', 'media-rec-pill');
    recPill.id = 'mediaRecStatePill';

    ac0Header.appendChild(ac0Badge);
    ac0Header.appendChild(ac0Title);
    ac0Header.appendChild(recPill);

    var ac0Body = makeEl('p', 'media-ac0-text');
    ac0Box.appendChild(ac0Header);
    ac0Box.appendChild(ac0Body);

    // 2. Category Filter Toolbar
    var filterBar = makeEl('div', 'media-filter-bar');
    filterBar.setAttribute('role', 'toolbar');

    // 3. Links Cards Container
    var linksList = makeEl('div', 'media-links-list');
    linksList.setAttribute('role', 'list');

    // 4. Add Custom Link Form
    var addBox = makeEl('section', 'media-add-box');
    var addHeading = makeEl('div', 'media-add-heading');
    var addRow = makeEl('div', 'media-add-row');

    var inpTitle = makeEl('input', 'inp media-inp-title');
    inpTitle.type = 'text';
    inpTitle.id = 'inpMediaTitle';
    inpTitle.maxLength = 140;
    inpTitle.autocomplete = 'off';

    var selCat = makeEl('select', 'sel media-sel-cat');
    selCat.id = 'selMediaCat';

    var inpUrl = makeEl('input', 'inp media-inp-url');
    inpUrl.type = 'url';
    inpUrl.id = 'inpMediaCustomUrl';
    inpUrl.setAttribute('inputmode', 'url');
    inpUrl.autocomplete = 'off';
    inpUrl.spellcheck = false;

    var btnAdd = makeEl('button', 'btn sm primary media-add-btn');
    btnAdd.type = 'button';
    btnAdd.id = 'btnMediaAdd';

    addRow.appendChild(inpTitle);
    addRow.appendChild(selCat);
    addRow.appendChild(inpUrl);
    addRow.appendChild(btnAdd);

    var formStatus = makeEl('div', 'media-form-status');
    formStatus.id = 'mediaFormStatus';
    formStatus.setAttribute('role', 'status');
    formStatus.setAttribute('aria-live', 'polite');

    addBox.appendChild(addHeading);
    addBox.appendChild(addRow);
    addBox.appendChild(formStatus);

    root.appendChild(ac0Box);
    root.appendChild(filterBar);
    root.appendChild(linksList);
    root.appendChild(addBox);
    containerEl.appendChild(root);

    function setFormStatus(kind, slMsg, enMsg) {
      if (!kind) {
        lastStatusState = null;
        formStatus.textContent = '';
        formStatus.className = 'media-form-status';
        return;
      }
      lastStatusState = { kind: kind, sl: slMsg, en: enMsg };
      formStatus.textContent = tr(slMsg, enMsg !== undefined ? enMsg : slMsg);
      formStatus.className = 'media-form-status status-' + kind;
    }

    function getAllCombinedLinks() {
      var custom = loadCustomLinks();
      var combined = [];
      for (var i = 0; i < CURATED_MEDIA_LINKS.length; i++) {
        var cur = CURATED_MEDIA_LINKS[i];
        var curCheck = isAllowedYoutubeUrl(cur.url);
        if (curCheck.ok) {
          combined.push({
            id: cur.id,
            category: cur.category,
            sl: cur.sl,
            en: cur.en,
            url: curCheck.cleanUrl,
            platform: curCheck.platform,
            custom: false
          });
        }
      }
      for (var j = 0; j < custom.length; j++) {
        combined.push(custom[j]);
      }
      return {
        curatedCount: CURATED_MEDIA_LINKS.length,
        customCount: custom.length,
        items: combined
      };
    }

    function syncRecordingButtons(recOn) {
      recPill.textContent = recOn
        ? tr('● Snemanje teče · ročni 🏷 [M] omogočen', '● Recording active · manual 🏷 [M] enabled')
        : tr('○ Snemanje miruje · 🏷 [M] zaklenjen', '○ Not recording · 🏷 [M] locked');
      recPill.className = recOn ? 'media-rec-pill is-recording' : 'media-rec-pill is-idle';

      var markerBtns = linksList.querySelectorAll('.media-marker-btn');
      var markerTitle = recOn
        ? tr('Ročno zapiši oznako [M] v aktivno snemanje', 'Manually log [M] marker into active recording')
        : tr('Onemogočeno: najprej ročno zaženite snemanje za oznako [M]', 'Disabled: manually start recording first to insert an [M] marker');

      for (var i = 0; i < markerBtns.length; i++) {
        var b = markerBtns[i];
        b.disabled = !recOn;
        b.setAttribute('aria-disabled', recOn ? 'false' : 'true');
        b.setAttribute('title', markerTitle);
      }
    }

    function syncSelectCategories() {
      var prevVal = selCat.value && isValidCategoryId(selCat.value) ? selCat.value : MEDIA_CATEGORIES[0].id;
      clearChildren(selCat);
      for (var i = 0; i < MEDIA_CATEGORIES.length; i++) {
        var cat = MEDIA_CATEGORIES[i];
        var opt = document.createElement('option');
        opt.value = cat.id;
        opt.textContent = tr(cat.shortSl, cat.shortEn);
        selCat.appendChild(opt);
      }
      selCat.value = prevVal;
    }

    function syncStaticTranslations() {
      ac0Badge.textContent = 'AC0 · RESEARCH ONLY';
      ac0Title.textContent = tr(
        'Mediji & Frekvence — 100 % ročno snemanje in označevanje',
        'Listen & Watch Media — 100% Manual Recording & Tagging'
      );
      ac0Body.textContent = tr(
        'Poslušanje ali gledanje medijev spreminja stanje možganov in je ločeno od budnega mirnega izhodišča (baseline). Samo čisti zunanji https:// linki na YouTube in YouTube Music (brez vgrajenih predvajalnikov in brez generatorjev zvoka). Klik na »▶ Odpri (YT/YTM)« NIKOLI ne zažene snemanja in NIKOLI samodejno ne doda oznake [M]. Brez medicinskih trditev · 0 B osebnih EEG podatkov.',
        'Listening to or watching media alters brain state and is distinct from a quiet waking baseline. Pure external https:// links to YouTube and YouTube Music only (no embedded players and no built-in audio generators). Clicking "▶ Open (YT/YTM)" NEVER starts recording and NEVER auto-adds an [M] marker. No medical claims · 0 B personal EEG data.'
      );

      filterBar.setAttribute('aria-label', tr('Filtri kategorij medijev', 'Media category filters'));

      addHeading.textContent = tr(
        '+ Dodaj link (samo https:// YouTube ali YouTube Music)',
        '+ Add link (https:// YouTube or YouTube Music only)'
      );
      inpTitle.placeholder = tr(
        'Naslov povezave (npr. Moj ambient / 40 Hz)',
        'Link title (e.g. My Ambient / 40 Hz)'
      );
      inpTitle.setAttribute('aria-label', tr('Naslov povezave', 'Link title'));
      selCat.setAttribute('aria-label', tr('Kategorija povezave', 'Link category'));
      inpUrl.placeholder = 'https://www.youtube.com/... | https://music.youtube.com/...';
      inpUrl.setAttribute('aria-label', tr('YouTube ali YouTube Music URL', 'YouTube or YouTube Music URL'));
      btnAdd.textContent = tr('+ Dodaj link', '+ Add link');

      syncSelectCategories();

      if (lastStatusState) {
        formStatus.textContent = tr(
          lastStatusState.sl,
          lastStatusState.en !== undefined ? lastStatusState.en : lastStatusState.sl
        );
      }
    }

    function renderFilterBar(allItems) {
      clearChildren(filterBar);

      var countsByCat = Object.create(null);
      for (var c = 0; c < MEDIA_CATEGORIES.length; c++) {
        countsByCat[MEDIA_CATEGORIES[c].id] = 0;
      }
      for (var i = 0; i < allItems.length; i++) {
        var cid = allItems[i].category;
        countsByCat[cid] = (countsByCat[cid] || 0) + 1;
      }

      var allBtn = makeEl(
        'button',
        activeCategory === 'all' ? 'btn sm media-cat-btn active' : 'btn sm media-cat-btn',
        tr('Vse', 'All') + ' (' + allItems.length + ')'
      );
      allBtn.type = 'button';
      allBtn.setAttribute('data-media-cat', 'all');
      allBtn.setAttribute('aria-pressed', activeCategory === 'all' ? 'true' : 'false');
      allBtn.addEventListener('click', function () {
        activeCategory = 'all';
        render();
      });
      filterBar.appendChild(allBtn);

      for (var k = 0; k < MEDIA_CATEGORIES.length; k++) {
        (function (cat) {
          var isSelected = activeCategory === cat.id;
          var catCount = countsByCat[cat.id] || 0;
          var btn = makeEl(
            'button',
            isSelected ? 'btn sm media-cat-btn active' : 'btn sm media-cat-btn',
            tr(cat.shortSl, cat.shortEn) + ' (' + catCount + ')'
          );
          btn.type = 'button';
          btn.setAttribute('data-media-cat', cat.id);
          btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
          btn.setAttribute('title', tr(cat.sl, cat.en));
          btn.addEventListener('click', function () {
            activeCategory = cat.id;
            render();
          });
          filterBar.appendChild(btn);
        })(MEDIA_CATEGORIES[k]);
      }
    }

    function renderLinksList(allItems, recOn) {
      clearChildren(linksList);

      var visible = [];
      for (var i = 0; i < allItems.length; i++) {
        if (activeCategory === 'all' || allItems[i].category === activeCategory) {
          visible.push(allItems[i]);
        }
      }

      if (visible.length === 0) {
        var emptyEl = makeEl(
          'div',
          'media-empty-msg',
          tr('V tej kategoriji ni povezav.', 'No links in this category.')
        );
        linksList.appendChild(emptyEl);
        return 0;
      }

      for (var j = 0; j < visible.length; j++) {
        (function (item) {
          var catMeta = getCategoryById(item.category) || MEDIA_CATEGORIES[0];
          var displayTitle = item.custom ? item.title : tr(item.sl, item.en);

          var card = makeEl('div', 'media-link-card');
          card.setAttribute('role', 'listitem');
          card.setAttribute('data-link-id', item.id);
          card.setAttribute('data-media-cat', item.category);

          var metaCol = makeEl('div', 'media-link-meta');
          var badgesRow = makeEl('div', 'media-link-badges');

          var platClass = item.platform === 'YT Music'
            ? 'media-badge media-platform-ytm'
            : 'media-badge media-platform-yt';
          var platBadge = makeEl('span', platClass, item.platform);
          badgesRow.appendChild(platBadge);

          var catBadge = makeEl('span', 'media-badge media-cat-badge', tr(catMeta.shortSl, catMeta.shortEn));
          catBadge.setAttribute('title', tr(catMeta.sl, catMeta.en));
          badgesRow.appendChild(catBadge);

          if (item.custom) {
            var customBadge = makeEl('span', 'media-badge media-custom-badge', tr('Lastna', 'Custom'));
            badgesRow.appendChild(customBadge);
          }

          var titleEl = makeEl('div', 'media-link-title', displayTitle);
          var urlHintEl = makeEl('div', 'media-link-url', item.url);

          metaCol.appendChild(badgesRow);
          metaCol.appendChild(titleEl);
          metaCol.appendChild(urlHintEl);

          var actionsCol = makeEl('div', 'media-link-actions');

          // Pure external anchor — NEVER starts recording and NEVER adds [M]
          var openAnchor = makeEl('a', 'btn sm primary media-open-link', tr('▶ Odpri (YT/YTM)', '▶ Open (YT/YTM)'));
          openAnchor.href = item.url;
          openAnchor.target = '_blank';
          openAnchor.rel = 'noopener noreferrer';
          openAnchor.setAttribute(
            'title',
            tr(
              'Odpri v novem zavihku (brez samodejnega snemanja ali oznake [M])',
              'Open in new tab (never triggers recording or [M] marker)'
            )
          );
          actionsCol.appendChild(openAnchor);

          // Separate manual [M] marker button — active ONLY while recordingActive === true
          var markerBtn = makeEl('button', 'btn sm media-marker-btn', '🏷 [M]');
          markerBtn.type = 'button';
          markerBtn.disabled = !recOn;
          markerBtn.setAttribute('aria-disabled', recOn ? 'false' : 'true');
          markerBtn.addEventListener('click', function () {
            if (!resolveRecordingActive()) {
              syncRecordingButtons(false);
              return;
            }
            var currentTitle = item.custom ? item.title : tr(item.sl, item.en);
            var label = '[M] ' + currentTitle + ' (' + item.platform + ')';
            if (typeof options.onManualMarker === 'function') {
              options.onManualMarker(label);
            }
            markerBtn.textContent = '✓ [M]';
            setTimeout(function () {
              if (markerBtn.isConnected) {
                markerBtn.textContent = '🏷 [M]';
              }
            }, 850);
          });
          actionsCol.appendChild(markerBtn);

          // Delete button ONLY on user-added custom links
          if (item.custom) {
            var delBtn = makeEl('button', 'btn sm danger media-delete-btn', '🗑');
            delBtn.type = 'button';
            var delLabel = tr('Izbriši lastno povezavo', 'Delete custom link');
            delBtn.setAttribute('title', delLabel);
            delBtn.setAttribute('aria-label', delLabel + ': ' + displayTitle);
            delBtn.addEventListener('click', function () {
              var res = deleteCustomLink(item.id);
              if (res.ok) {
                setFormStatus(
                  'ok',
                  'Lastna povezava izbrisana.',
                  'Custom link deleted.'
                );
                render();
              }
            });
            actionsCol.appendChild(delBtn);
          }

          card.appendChild(metaCol);
          card.appendChild(actionsCol);
          linksList.appendChild(card);
        })(visible[j]);
      }

      return visible.length;
    }

    function handleAddSubmit() {
      var titleVal = inpTitle.value;
      var catVal = selCat.value;
      var urlVal = inpUrl.value;

      var result = addCustomLink(titleVal, catVal, urlVal);
      if (!result.ok) {
        setFormStatus('error', result.reason, result.reason);
        return;
      }

      inpTitle.value = '';
      inpUrl.value = '';
      if (activeCategory !== 'all' && activeCategory !== catVal) {
        activeCategory = catVal;
      }
      setFormStatus(
        'ok',
        'Povezava dodana (' + result.item.platform + ').',
        'Link added (' + result.item.platform + ').'
      );
      render();
    }

    btnAdd.addEventListener('click', handleAddSubmit);

    inpUrl.addEventListener('input', function () {
      var val = String(inpUrl.value || '').trim();
      if (!val) {
        setFormStatus(null);
        return;
      }
      var check = isAllowedYoutubeUrl(val);
      if (check.ok) {
        setFormStatus(
          'ok',
          '✓ Veljaven ' + check.platform + ' naslov.',
          '✓ Valid ' + check.platform + ' URL.'
        );
      } else {
        setFormStatus('error', check.reason, check.reason);
      }
    });

    function onInputEnter(ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        handleAddSubmit();
      }
    }
    inpTitle.addEventListener('keydown', onInputEnter);
    inpUrl.addEventListener('keydown', onInputEnter);

    var lastVisibleCount = 0;

    function render() {
      syncStaticTranslations();
      var data = getAllCombinedLinks();
      var recOn = resolveRecordingActive();
      renderFilterBar(data.items);
      lastVisibleCount = renderLinksList(data.items, recOn);
      syncRecordingButtons(recOn);
    }

    function setRecordingActive(flag) {
      explicitRecordingFlag = Boolean(flag);
      syncRecordingButtons(explicitRecordingFlag);
    }

    function getCounts() {
      var data = getAllCombinedLinks();
      return {
        curated: data.curatedCount,
        custom: data.customCount,
        total: data.items.length,
        visible: lastVisibleCount
      };
    }

    var unsubI18n = null;
    if (global.CFHI18n && typeof global.CFHI18n.onChange === 'function') {
      unsubI18n = global.CFHI18n.onChange(function () {
        render();
      });
      if (mountedUnsubs) {
        mountedUnsubs.set(containerEl, unsubI18n);
      }
    }

    render();

    return {
      render: render,
      setRecordingActive: setRecordingActive,
      getCounts: getCounts,
      destroy: function () {
        if (typeof unsubI18n === 'function') {
          unsubI18n();
          unsubI18n = null;
        }
        if (mountedUnsubs) {
          mountedUnsubs.delete(containerEl);
        }
      }
    };
  }

  global.CFHMediaTab = {
    ALLOWED_YT_HOSTS: ALLOWED_YT_HOSTS,
    MEDIA_CATEGORIES: MEDIA_CATEGORIES,
    CURATED_MEDIA_LINKS: CURATED_MEDIA_LINKS,
    STORAGE_KEY: STORAGE_KEY,
    isAllowedYoutubeUrl: isAllowedYoutubeUrl,
    loadCustomLinks: loadCustomLinks,
    saveCustomLinks: saveCustomLinks,
    addCustomLink: addCustomLink,
    deleteCustomLink: deleteCustomLink,
    mountMediaTab: mountMediaTab
  };
})(typeof window !== 'undefined' ? window : globalThis);
