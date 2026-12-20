/* public/BD/assets/ai-collaborators-zbor6.js */

(function () {
  "use strict";

  var DEFAULT_JUDGES = [
    "Gemini Carbon Visoka",
    "ChatGPT 6.2 Sol High",
    "Claude Opus 5.5 High",
    "Mistral Large 4 High",
    "DeepSeek V4.1 Flash High",
    "GLM 5.3 High"
  ];

  var DEFAULT_AXES_A = [
    { key: "a1", sl: "Tehnična teža", en: "Technical weight" },
    { key: "a2", sl: "Moč dokaza (R4)", en: "Evidence & R4" },
    { key: "a3", sl: "Ponovljivost", en: "Reproducibility" },
    { key: "a4", sl: "Izvirnost pristopa", en: "Originality" },
    { key: "a5", sl: "Uporabnost in zrelost", en: "Practical maturity" }
  ];

  var DEFAULT_AXES_B = [
    { key: "b1", sl: "Izvirnost zamisli", en: "Idea originality" },
    { key: "b2", sl: "Možni vpliv", en: "Potential impact" },
    { key: "b3", sl: "Izvedljivost", en: "Feasibility" },
    { key: "b4", sl: "Prvi ovržbeni test", en: "First falsification test" },
    { key: "b5", sl: "Povezava med projekti", en: "Cross-project links" }
  ];

  var DOMAINS_A = ["all", "tsp", "compression", "local-ai", "systems"];
  var DOMAINS_B = ["all", "tsp", "compression", "local-ai", "systems", "physics-bio"];

  var I18N = {
    sl: {
      loading: "Nalaganje ocen šestih modelov",
      loadError: "Podatkov ocenjevanja trenutno ni mogoče naložiti.",
      retry: "Poskusi znova",
      emptyFilter: "Za izbrano področje ni ocenjenih kartic.",
      methodTitle: "Metodološko razkritje · Zbor 6 modelov (5 × 20 = 100)",
      evaluatedPrefix: "Ocenjeno: ",
      modelsLabel: "Ocenjevalni modeli (6):",
      blindLabel: "Kaj tu pomeni »slepo«:",
      blindText:
        "Vsaka spletna seja je ocenila kartice v svojem naključnem vrstnem redu brez prejšnjih ocen in brez odgovorov drugih modelov, lahko pa je iz javnih dokazov prepoznala projekt — to ni popolna anonimizacija in ni šest neodvisnih zunanjih strokovnjakov.",
      rangeMeaningLabel: "Kaj pomeni min–max:",
      rangeMeaningText:
        "Razpon mnenj šestih modelov, ne statistični interval zaupanja. Mesto določa mediana vsote petih enako uteženih osi (5 × 20 = 100).",
      tablistAria: "Izbor lestvice ocenjevanja",
      tabATitle: "Lestvica A: Top 10 preverjenih dosežkov",
      tabBTitle: "Lestvica B: Top 10 raziskav z največjim potencialom",
      tabASub: function (n) {
        return n + " ocenjenih kartic · dokazi in ponovljivost";
      },
      tabBSub: function (n) {
        return n + " ocenjenih kartic · hipoteze in ovržbeni testi";
      },
      filterAria: "Filter po področjih",
      domains: {
        all: "Vsa področja",
        tsp: "TSP",
        compression: "Kompresija",
        "local-ai": "Lokalni AI",
        systems: "Sistemi",
        "physics-bio": "Fizika in bio"
      },
      counterText: function (shown, total, domainLabel, isFiltered) {
        var base = "Prikazanih " + shown + " od " + total + " ocenjenih";
        if (isFiltered) {
          return base + " · področje: " + domainLabel;
        }
        return base;
      },
      showAllBtn: function (total) {
        return "Pokaži vseh " + total;
      },
      backToTop10Btn: "Nazaj na Top 10",
      expandAllRationales: "Razpri vse utemeljitve",
      collapseAllRationales: "Strni vse utemeljitve",
      closeGap: "≈ tesen razmak · prekrivajoča se razpona",
      medianLabel: "Mediana",
      rangePrefix: "razpon ",
      votesPrefix: "glasovi ",
      detailsToggleA: "Utemeljitev 6 modelov, omejitve in 5 osi",
      detailsToggleB: "Utemeljitev 6 modelov, ovržbeni test in 5 osi",
      synthReasonLabel: "Sintezni razlog 6 modelov",
      synthLimitLabel: "Glavna omejitev",
      synthNextTestLabel: "Prvi ovržbeni test",
      axesHeading: "Razčlenitev po 5 oseh (mediana 0–20)",
      publicLinkPrefix: "Javni dokaz:"
    },
    en: {
      loading: "Loading six-model evaluation data",
      loadError: "Unable to load evaluation data right now.",
      retry: "Retry",
      emptyFilter: "No evaluated cards match the selected domain.",
      methodTitle: "Methodological disclosure · Council of 6 models (5 × 20 = 100)",
      evaluatedPrefix: "Evaluated: ",
      modelsLabel: "Evaluating models (6):",
      blindLabel: 'What "blind" means here:',
      blindText:
        "Each web session scored the cards in its own randomized order without prior scores and without other models' responses, though it could recognize the project from public evidence — this is not full anonymization and not six independent external experts.",
      rangeMeaningLabel: "What min–max means:",
      rangeMeaningText:
        "The range of opinions across the six models, not a statistical confidence interval. Ranking is determined by the median sum of five equally weighted axes (5 × 20 = 100).",
      tablistAria: "Evaluation list selection",
      tabATitle: "List A: Top 10 Verified Achievements",
      tabBTitle: "List B: Top 10 Highest-Potential Research",
      tabASub: function (n) {
        return n + " evaluated cards · evidence & reproducibility";
      },
      tabBSub: function (n) {
        return n + " evaluated cards · hypotheses & falsification tests";
      },
      filterAria: "Filter by domain",
      domains: {
        all: "All domains",
        tsp: "TSP",
        compression: "Compression",
        "local-ai": "Local AI",
        systems: "Systems",
        "physics-bio": "Physics & bio"
      },
      counterText: function (shown, total, domainLabel, isFiltered) {
        var base = "Showing " + shown + " of " + total + " evaluated";
        if (isFiltered) {
          return base + " · domain: " + domainLabel;
        }
        return base;
      },
      showAllBtn: function (total) {
        return "Show all " + total;
      },
      backToTop10Btn: "Back to Top 10",
      expandAllRationales: "Expand all rationales",
      collapseAllRationales: "Collapse all rationales",
      closeGap: "≈ close gap · overlapping ranges",
      medianLabel: "Median",
      rangePrefix: "range ",
      votesPrefix: "votes ",
      detailsToggleA: "6-model synthesis, limitation & 5 axes",
      detailsToggleB: "6-model synthesis, falsification test & 5 axes",
      synthReasonLabel: "6-model synthesis",
      synthLimitLabel: "Main limitation",
      synthNextTestLabel: "First falsification test",
      axesHeading: "5-axis breakdown (median 0–20)",
      publicLinkPrefix: "Public evidence:"
    }
  };

  var fetchCache = {};
  var instanceSeq = 0;

  function createEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (typeof text === "string") {
      node.textContent = text;
    }
    return node;
  }

  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function resolveLang(root) {
    var raw = (root.getAttribute("data-lang") || document.documentElement.lang || "sl")
      .trim()
      .toLowerCase();
    return raw.indexOf("en") === 0 ? "en" : "sl";
  }

  function formatDecimal(value, decimals, lang) {
    var num = typeof value === "number" && !isNaN(value) ? value : 0;
    var fixed = num.toFixed(decimals);
    return lang === "sl" ? fixed.replace(".", ",") : fixed;
  }

  function formatBound(value, lang) {
    if (typeof value !== "number" || isNaN(value)) {
      return "0";
    }
    if (Math.floor(value) === value) {
      return String(value);
    }
    return formatDecimal(value, 1, lang);
  }

  function pickText(item, baseKey, lang) {
    if (!item || typeof item !== "object") {
      return "";
    }
    var primary = item[baseKey + "_" + lang];
    if (typeof primary === "string" && primary.trim() !== "") {
      return primary.trim();
    }
    var fallbackKey = lang === "sl" ? baseKey + "_en" : baseKey + "_sl";
    var fallback = item[fallbackKey];
    return typeof fallback === "string" ? fallback.trim() : "";
  }

  function sanitizePublicUrl(rawUrl) {
    if (typeof rawUrl !== "string") {
      return "";
    }
    var trimmed = rawUrl.trim();
    if (
      !trimmed.startsWith("https://www.mdlxdcc.org/") &&
      !trimmed.startsWith("https://chessbest.org/")
    ) {
      return "";
    }
    try {
      var parsed = new URL(trimmed);
      if (parsed.protocol !== "https:") {
        return "";
      }
      if (parsed.username || parsed.password) {
        return "";
      }
      if (
        parsed.hostname !== "www.mdlxdcc.org" &&
        parsed.hostname !== "chessbest.org"
      ) {
        return "";
      }
      return parsed.href;
    } catch (err) {
      return "";
    }
  }

  function formatReadableUrl(validUrl) {
    try {
      var parsed = new URL(validUrl);
      var host = parsed.hostname.replace(/^www\./, "");
      return host + parsed.pathname + parsed.search + parsed.hash;
    } catch (err) {
      return validUrl;
    }
  }

  function fetchJsonOnce(srcUrl, forceReload) {
    var resolvedKey = srcUrl;
    try {
      resolvedKey = new URL(srcUrl, window.location.href).href;
    } catch (err) {
      resolvedKey = srcUrl;
    }

    if (forceReload || !fetchCache[resolvedKey]) {
      fetchCache[resolvedKey] = fetch(resolvedKey, {
        method: "GET",
        credentials: "same-origin"
      }).then(function (resp) {
        if (!resp.ok) {
          throw new Error("HTTP " + resp.status);
        }
        return resp.json();
      });
    }
    return fetchCache[resolvedKey];
  }

  function buildMethodBox(data, lang, t) {
    var box = createEl("section", "zbor6-method");

    var head = createEl("div", "zbor6-method-head");
    var title = createEl("h3", "zbor6-method-title", t.methodTitle);
    head.appendChild(title);

    if (data && typeof data.evaluated_date === "string" && data.evaluated_date.trim() !== "") {
      var dateSpan = createEl(
        "span",
        "zbor6-method-date",
        t.evaluatedPrefix + data.evaluated_date.trim()
      );
      head.appendChild(dateSpan);
    }
    box.appendChild(head);

    var list = createEl("ul", "zbor6-method-list");

    // (a) Names of all 6 models
    var liModels = createEl("li", "zbor6-method-item");
    var lblModels = createEl("span", "zbor6-method-label", t.modelsLabel);
    liModels.appendChild(lblModels);

    var judgesWrap = createEl("div", "zbor6-judges");
    var judges =
      data && Array.isArray(data.judges) && data.judges.length > 0
        ? data.judges
        : DEFAULT_JUDGES;
    for (var i = 0; i < judges.length; i += 1) {
      if (typeof judges[i] === "string" && judges[i].trim() !== "") {
        judgesWrap.appendChild(createEl("span", "zbor6-judge-chip", judges[i].trim()));
      }
    }
    liModels.appendChild(judgesWrap);
    list.appendChild(liModels);

    // (b) What "blind" means here
    var liBlind = createEl("li", "zbor6-method-item");
    liBlind.appendChild(createEl("span", "zbor6-method-label", t.blindLabel));
    liBlind.appendChild(document.createTextNode(t.blindText));
    list.appendChild(liBlind);

    // (c) What min-max means
    var liRange = createEl("li", "zbor6-method-item");
    liRange.appendChild(createEl("span", "zbor6-method-label", t.rangeMeaningLabel));
    liRange.appendChild(document.createTextNode(t.rangeMeaningText));
    list.appendChild(liRange);

    box.appendChild(list);
    return box;
  }

  function buildCard(item, boardKey, axesDef, lang, t) {
    var card = createEl("article", "zbor6-card");
    if (item && typeof item.id === "string") {
      card.setAttribute("data-card-id", item.id);
    }
    if (item && typeof item.domain === "string") {
      card.setAttribute("data-card-domain", item.domain);
    }

    var head = createEl("div", "zbor6-card-head");
    var main = createEl("div", "zbor6-card-main");
    var badges = createEl("div", "zbor6-card-badges");

    var rankNum = item && typeof item.rank === "number" ? item.rank : 0;
    var rankPrefix = item && item.tied ? "=#" : "#";
    badges.appendChild(createEl("span", "zbor6-rank", rankPrefix + rankNum));

    var domainKey = item && typeof item.domain === "string" ? item.domain : "";
    var domainLabel = t.domains[domainKey] || domainKey;
    if (domainLabel) {
      badges.appendChild(createEl("span", "zbor6-badge zbor6-badge-domain", domainLabel));
    }

    if (boardKey === "b") {
      var stageText = pickText(item, "stage", lang);
      if (stageText) {
        badges.appendChild(createEl("span", "zbor6-badge zbor6-badge-stage", stageText));
      }
    }

    if (item && (item.close_to_prev || item.close_to_next)) {
      badges.appendChild(createEl("span", "zbor6-close-gap", t.closeGap));
    }

    main.appendChild(badges);

    var titleText = pickText(item, "title", lang);
    main.appendChild(createEl("h4", "zbor6-card-title", titleText));
    head.appendChild(main);

    // Score box: median, min-max range, votes
    var scoreBox = createEl("div", "zbor6-score-box");
    var medianRow = createEl("div", "zbor6-median-row");
    medianRow.appendChild(createEl("span", "zbor6-median-label", t.medianLabel));
    medianRow.appendChild(
      createEl("span", "zbor6-median-val", formatDecimal(item ? item.median : 0, 1, lang))
    );
    medianRow.appendChild(createEl("span", "zbor6-median-max", "/ 100"));
    scoreBox.appendChild(medianRow);

    var scoreMeta = createEl("div", "zbor6-score-meta");
    var rangeStr =
      t.rangePrefix +
      formatBound(item ? item.min : 0, lang) +
      "\u2013" +
      formatBound(item ? item.max : 0, lang);
    var votesCount = item && typeof item.votes === "number" ? item.votes : 6;
    var votesStr = t.votesPrefix + votesCount + "/6";

    scoreMeta.appendChild(createEl("span", "zbor6-range", rangeStr));
    scoreMeta.appendChild(createEl("span", "zbor6-meta-sep", "·"));
    scoreMeta.appendChild(createEl("span", "zbor6-votes", votesStr));
    scoreBox.appendChild(scoreMeta);

    head.appendChild(scoreBox);
    card.appendChild(head);

    // 1-line / concise summary
    var summaryText = pickText(item, "summary", lang);
    if (summaryText) {
      card.appendChild(createEl("p", "zbor6-card-summary", summaryText));
    }

    // Collapsible <details class="zbor-card-details">
    var details = createEl("details", "zbor-card-details");
    var summaryToggle = createEl("summary", "zbor-card-toggle");
    var chevron = createEl("span", "zbor6-chevron", "\u25B8");
    chevron.setAttribute("aria-hidden", "true");
    summaryToggle.appendChild(chevron);
    summaryToggle.appendChild(
      createEl(
        "span",
        "zbor-card-toggle-text",
        boardKey === "a" ? t.detailsToggleA : t.detailsToggleB
      )
    );
    details.appendChild(summaryToggle);

    var body = createEl("div", "zbor-card-body");

    // Synthesis boxes
    var synthGrid = createEl("div", "zbor6-synth-grid");

    var reasonText = pickText(item, "synth_reason", lang);
    if (reasonText) {
      var reasonBox = createEl("div", "zbor6-synth-box");
      reasonBox.appendChild(createEl("span", "zbor6-synth-label", t.synthReasonLabel));
      reasonBox.appendChild(createEl("p", "zbor6-synth-text", reasonText));
      synthGrid.appendChild(reasonBox);
    }

    var secondField = boardKey === "a" ? "synth_limit" : "synth_next_test";
    var secondLabel = boardKey === "a" ? t.synthLimitLabel : t.synthNextTestLabel;
    var secondText = pickText(item, secondField, lang);
    if (secondText) {
      var secondBox = createEl("div", "zbor6-synth-box zbor6-synth-box-alt");
      secondBox.appendChild(createEl("span", "zbor6-synth-label", secondLabel));
      secondBox.appendChild(createEl("p", "zbor6-synth-text", secondText));
      synthGrid.appendChild(secondBox);
    }

    if (synthGrid.childNodes.length > 0) {
      body.appendChild(synthGrid);
    }

    // 5-axis breakdown (5 x 0-20)
    var axesBox = createEl("div", "zbor6-axes");
    axesBox.appendChild(createEl("span", "zbor6-axes-title", t.axesHeading));
    var axesList = createEl("div", "zbor6-axes-list");
    var axesValues = item && item.axes_median && typeof item.axes_median === "object"
      ? item.axes_median
      : {};

    for (var a = 0; a < axesDef.length; a += 1) {
      var axis = axesDef[a];
      var axisKey = axis && typeof axis.key === "string" ? axis.key : "";
      var axisName =
        axis && typeof axis[lang] === "string"
          ? axis[lang]
          : axis && typeof axis.sl === "string"
          ? axis.sl
          : axisKey;
      var rawVal = typeof axesValues[axisKey] === "number" ? axesValues[axisKey] : 0;
      var pct = Math.max(0, Math.min(100, (rawVal / 20) * 100));

      var row = createEl("div", "zbor6-axis-row");
      row.appendChild(createEl("span", "zbor6-axis-label", axisName));

      var track = createEl("div", "zbor6-axis-track");
      track.setAttribute("aria-hidden", "true");
      var fill = createEl("div", "zbor6-axis-fill");
      fill.style.width = pct.toFixed(2) + "%";
      track.appendChild(fill);
      row.appendChild(track);

      row.appendChild(
        createEl("span", "zbor6-axis-val", formatDecimal(rawVal, 1, lang) + " / 20")
      );
      axesList.appendChild(row);
    }

    axesBox.appendChild(axesList);
    body.appendChild(axesBox);

    // Validated public URL (strictly https://www.mdlxdcc.org/ or https://chessbest.org/)
    var safeUrl = sanitizePublicUrl(item ? item.public_url : "");
    if (safeUrl) {
      var linkRow = createEl("div", "zbor6-link-row");
      linkRow.appendChild(createEl("span", "zbor6-link-prefix", t.publicLinkPrefix));
      var link = createEl(
        "a",
        "zbor6-public-link",
        formatReadableUrl(safeUrl) + " \u2197"
      );
      link.setAttribute("href", safeUrl);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      linkRow.appendChild(link);
      body.appendChild(linkRow);
    }

    details.appendChild(body);
    card.appendChild(details);
    return card;
  }

  function renderWidget(root, data, lang, t, uid) {
    clearChildren(root);

    var rankedA = Array.isArray(data.ranked_a) ? data.ranked_a.slice() : [];
    var rankedB = Array.isArray(data.ranked_b) ? data.ranked_b.slice() : [];
    var axesA =
      Array.isArray(data.axes_a) && data.axes_a.length > 0 ? data.axes_a : DEFAULT_AXES_A;
    var axesB =
      Array.isArray(data.axes_b) && data.axes_b.length > 0 ? data.axes_b : DEFAULT_AXES_B;

    var state = {
      board: "a",
      domain: "all",
      showAllA: false,
      showAllB: false,
      expandAllRationales: false
    };
    var isBulkToggling = false;

    // 1. Methodological disclosure
    root.appendChild(buildMethodBox(data, lang, t));

    // 2. Tabs (role="tablist")
    var tablist = createEl("div", "zbor6-tabs");
    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", t.tablistAria);

    var tabAId = "zbor6-tab-a-" + uid;
    var tabBId = "zbor6-tab-b-" + uid;
    var panelId = "zbor6-panel-" + uid;

    function createTabButton(boardKey, id, titleStr, subStr) {
      var btn = createEl("button", "zbor6-tab");
      btn.setAttribute("type", "button");
      btn.setAttribute("role", "tab");
      btn.setAttribute("id", id);
      btn.setAttribute("data-board", boardKey);
      btn.setAttribute("aria-controls", panelId);
      btn.appendChild(createEl("span", "zbor6-tab-title", titleStr));
      btn.appendChild(createEl("span", "zbor6-tab-sub", subStr));
      return btn;
    }

    var tabA = createTabButton("a", tabAId, t.tabATitle, t.tabASub(rankedA.length));
    var tabB = createTabButton("b", tabBId, t.tabBTitle, t.tabBSub(rankedB.length));
    var tabs = [tabA, tabB];

    tablist.appendChild(tabA);
    tablist.appendChild(tabB);
    root.appendChild(tablist);

    // 3. Tab panel
    var panel = createEl("div", "zbor6-panel");
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("id", panelId);

    var toolbar = createEl("div", "zbor6-toolbar");
    var filtersGroup = createEl("div", "zbor6-filters");
    filtersGroup.setAttribute("role", "group");
    filtersGroup.setAttribute("aria-label", t.filterAria);
    toolbar.appendChild(filtersGroup);

    var statusRow = createEl("div", "zbor6-status-row");
    var counterEl = createEl("p", "zbor6-counter");
    counterEl.setAttribute("aria-live", "polite");
    counterEl.setAttribute("aria-atomic", "true");
    statusRow.appendChild(counterEl);

    var expandBtn = createEl("button", "zbor6-expand-btn");
    expandBtn.setAttribute("type", "button");
    expandBtn.setAttribute("data-action", "toggle-rationales");
    expandBtn.setAttribute("aria-pressed", "false");
    var expandIcon = createEl("span", "zbor6-expand-icon", "\u25BE");
    expandIcon.setAttribute("aria-hidden", "true");
    var expandText = createEl("span", "zbor6-expand-text", t.expandAllRationales);
    var expandCount = createEl("span", "zbor6-expand-count", "");
    expandBtn.appendChild(expandIcon);
    expandBtn.appendChild(expandText);
    expandBtn.appendChild(expandCount);
    statusRow.appendChild(expandBtn);
    toolbar.appendChild(statusRow);

    panel.appendChild(toolbar);

    var listEl = createEl("div", "zbor6-list");
    panel.appendChild(listEl);

    var footerEl = createEl("div", "zbor6-footer");
    var moreBtn = createEl("button", "zbor6-more-btn");
    moreBtn.setAttribute("type", "button");
    moreBtn.setAttribute("data-action", "toggle-all");
    footerEl.appendChild(moreBtn);
    panel.appendChild(footerEl);

    root.appendChild(panel);

    var filterButtonsMap = {};

    function getBoardItems() {
      return state.board === "a" ? rankedA : rankedB;
    }

    function getBoardAxes() {
      return state.board === "a" ? axesA : axesB;
    }

    function getBoardDomains() {
      return state.board === "a" ? DOMAINS_A : DOMAINS_B;
    }

    function isExpandedAll() {
      return state.board === "a" ? state.showAllA : state.showAllB;
    }

    function setExpandedAll(val) {
      if (state.board === "a") {
        state.showAllA = val;
      } else {
        state.showAllB = val;
      }
    }

    function getVisibleDetails() {
      return listEl.querySelectorAll("details.zbor-card-details");
    }

    function countOpenDetails(detailsList) {
      var openCount = 0;
      for (var i = 0; i < detailsList.length; i += 1) {
        if (detailsList[i].open) {
          openCount += 1;
        }
      }
      return openCount;
    }

    function syncExpandRationalesBtn() {
      var detailsList = getVisibleDetails();
      var total = detailsList.length;
      if (total === 0) {
        expandBtn.hidden = true;
        return;
      }
      expandBtn.hidden = false;
      var openCount = countOpenDetails(detailsList);
      var allOpen = openCount === total;
      state.expandAllRationales = allOpen;
      expandBtn.setAttribute("aria-pressed", allOpen ? "true" : "false");
      if (allOpen) {
        expandBtn.classList.add("is-active");
      } else {
        expandBtn.classList.remove("is-active");
      }
      expandText.textContent = allOpen ? t.collapseAllRationales : t.expandAllRationales;
      expandIcon.textContent = allOpen ? "\u25B4" : "\u25BE";
      expandCount.textContent = "(" + openCount + "/" + total + ")";
    }

    function setAllRationales(openAll) {
      var detailsList = getVisibleDetails();
      var total = detailsList.length;
      if (total === 0) {
        return;
      }
      isBulkToggling = true;
      for (var i = 0; i < total; i += 1) {
        detailsList[i].open = openAll;
      }
      syncExpandRationalesBtn();
      setTimeout(function () {
        isBulkToggling = false;
      }, 0);
    }

    function rebuildFilterButtons() {
      clearChildren(filtersGroup);
      filterButtonsMap = {};

      var items = getBoardItems();
      var domains = getBoardDomains();
      if (domains.indexOf(state.domain) === -1) {
        state.domain = "all";
      }

      for (var i = 0; i < domains.length; i += 1) {
        (function (domainKey) {
          var count = 0;
          if (domainKey === "all") {
            count = items.length;
          } else {
            for (var j = 0; j < items.length; j += 1) {
              if (items[j] && items[j].domain === domainKey) {
                count += 1;
              }
            }
          }

          var btn = createEl("button", "zbor6-filter-btn");
          btn.setAttribute("type", "button");
          btn.setAttribute("data-domain", domainKey);
          btn.appendChild(
            createEl("span", "zbor6-filter-label", t.domains[domainKey] || domainKey)
          );
          btn.appendChild(createEl("span", "zbor6-filter-count", String(count)));

          btn.addEventListener("click", function () {
            if (state.domain !== domainKey) {
              state.domain = domainKey;
              updateFilterButtonStates();
              updateListAndControls();
            }
          });

          filterButtonsMap[domainKey] = btn;
          filtersGroup.appendChild(btn);
        })(domains[i]);
      }

      updateFilterButtonStates();
    }

    function updateFilterButtonStates() {
      var keys = Object.keys(filterButtonsMap);
      for (var i = 0; i < keys.length; i += 1) {
        var key = keys[i];
        var btn = filterButtonsMap[key];
        var active = key === state.domain;
        if (active) {
          btn.classList.add("is-active");
          btn.setAttribute("aria-pressed", "true");
        } else {
          btn.classList.remove("is-active");
          btn.setAttribute("aria-pressed", "false");
        }
      }
    }

    function updateTabStates() {
      var isA = state.board === "a";

      if (isA) {
        tabA.classList.add("is-active");
        tabB.classList.remove("is-active");
      } else {
        tabB.classList.add("is-active");
        tabA.classList.remove("is-active");
      }

      tabA.setAttribute("aria-selected", isA ? "true" : "false");
      tabB.setAttribute("aria-selected", isA ? "false" : "true");
      tabA.setAttribute("tabindex", isA ? "0" : "-1");
      tabB.setAttribute("tabindex", isA ? "-1" : "0");
      panel.setAttribute("aria-labelledby", isA ? tabAId : tabBId);
    }

    function updateListAndControls() {
      var allItems = getBoardItems();
      var axesDef = getBoardAxes();
      var totalCount = allItems.length;
      var visibleItems = [];
      var isFiltered = state.domain !== "all";

      if (isFiltered) {
        // Crucial: domain filter searches across ALL 20 cards of A (or ALL 21 cards of B)
        for (var i = 0; i < allItems.length; i += 1) {
          if (allItems[i] && allItems[i].domain === state.domain) {
            visibleItems.push(allItems[i]);
          }
        }
      } else if (isExpandedAll()) {
        visibleItems = allItems.slice();
      } else {
        visibleItems = allItems.slice(0, 10);
      }

      var domainLabel = t.domains[state.domain] || state.domain;
      counterEl.textContent = t.counterText(
        visibleItems.length,
        totalCount,
        domainLabel,
        isFiltered
      );

      clearChildren(listEl);
      if (visibleItems.length === 0) {
        listEl.appendChild(createEl("div", "zbor6-empty", t.emptyFilter));
      } else {
        var frag = document.createDocumentFragment();
        for (var c = 0; c < visibleItems.length; c += 1) {
          frag.appendChild(buildCard(visibleItems[c], state.board, axesDef, lang, t));
        }
        listEl.appendChild(frag);
      }

      if (!isFiltered && totalCount > 10) {
        footerEl.style.display = "";
        var expanded = isExpandedAll();
        moreBtn.textContent = expanded ? t.backToTop10Btn : t.showAllBtn(totalCount);
        moreBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
      } else {
        footerEl.style.display = "none";
      }

      if (visibleItems.length > 0 && state.expandAllRationales) {
        isBulkToggling = true;
        var renderedDetails = getVisibleDetails();
        for (var d = 0; d < renderedDetails.length; d += 1) {
          renderedDetails[d].open = true;
        }
        setTimeout(function () {
          isBulkToggling = false;
        }, 0);
      }
      syncExpandRationalesBtn();
    }

    function switchBoard(nextBoard, moveFocus) {
      if (nextBoard !== "a" && nextBoard !== "b") {
        return;
      }
      if (state.board !== nextBoard) {
        state.board = nextBoard;
        updateTabStates();
        rebuildFilterButtons();
        updateListAndControls();
      }
      if (moveFocus) {
        (state.board === "a" ? tabA : tabB).focus();
      }
    }

    tabA.addEventListener("click", function () {
      switchBoard("a", false);
    });

    tabB.addEventListener("click", function () {
      switchBoard("b", false);
    });

    tablist.addEventListener("keydown", function (ev) {
      var key = ev.key;
      var currentIdx = state.board === "a" ? 0 : 1;
      var nextIdx = -1;

      if (key === "ArrowRight" || key === "ArrowDown") {
        nextIdx = (currentIdx + 1) % tabs.length;
      } else if (key === "ArrowLeft" || key === "ArrowUp") {
        nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
      } else if (key === "Home") {
        nextIdx = 0;
      } else if (key === "End") {
        nextIdx = tabs.length - 1;
      }

      if (nextIdx !== -1) {
        ev.preventDefault();
        var targetBoard = nextIdx === 0 ? "a" : "b";
        switchBoard(targetBoard, true);
      }
    });

    moreBtn.addEventListener("click", function () {
      setExpandedAll(!isExpandedAll());
      updateListAndControls();
    });

    expandBtn.addEventListener("click", function () {
      var detailsList = getVisibleDetails();
      var total = detailsList.length;
      if (total === 0) {
        return;
      }
      setAllRationales(countOpenDetails(detailsList) !== total);
    });

    // "toggle" on <details> does not bubble — listen in the capture phase on listEl
    listEl.addEventListener(
      "toggle",
      function (ev) {
        if (isBulkToggling) {
          return;
        }
        var target = ev.target;
        if (target && target.classList && target.classList.contains("zbor-card-details")) {
          syncExpandRationalesBtn();
        }
      },
      true
    );

    updateTabStates();
    rebuildFilterButtons();
    updateListAndControls();
  }

  function mountRoot(root) {
    if (!root || root.getAttribute("data-zbor6-mounted") === "1") {
      return;
    }
    root.setAttribute("data-zbor6-mounted", "1");

    instanceSeq += 1;
    var uid = String(instanceSeq);
    var lang = resolveLang(root);
    var t = I18N[lang] || I18N.sl;
    var src = root.getAttribute("data-src") || (root.dataset && root.dataset.src) || "../assets/ai-collaborators-zbor6-v1.json";

    var isLoaded = false;
    var isLoading = false;
    var hasFailed = false;

    function renderError() {
      clearChildren(root);
      var errBox = createEl("div", "zbor6-error");
      errBox.setAttribute("role", "alert");
      errBox.appendChild(createEl("span", "zbor6-error-text", t.loadError));

      var retryBtn = createEl("button", "zbor6-retry-btn", t.retry);
      retryBtn.setAttribute("type", "button");
      retryBtn.addEventListener("click", function () {
        loadOnce(true);
      });
      errBox.appendChild(retryBtn);
      root.appendChild(errBox);
    }

    function loadOnce(forceReload) {
      if (isLoaded || (isLoading && !forceReload)) {
        return;
      }
      isLoading = true;
      hasFailed = false;

      clearChildren(root);
      var loadingBox = createEl("div", "zbor6-loading", t.loading);
      loadingBox.setAttribute("role", "status");
      loadingBox.setAttribute("aria-live", "polite");
      root.appendChild(loadingBox);

      fetchJsonOnce(src, Boolean(forceReload))
        .then(function (data) {
          if (!data || typeof data !== "object") {
            throw new Error("Invalid ZBOR6 JSON payload");
          }
          isLoaded = true;
          isLoading = false;
          hasFailed = false;
          renderWidget(root, data, lang, t, uid);
        })
        .catch(function () {
          isLoading = false;
          hasFailed = true;
          renderError();
        });
    }

    var parentDetails = null;
    if (typeof root.closest === "function") {
      parentDetails = root.closest("details");
    } else {
      var ancestor = root.parentNode;
      while (ancestor && ancestor.nodeType === 1) {
        if (ancestor.tagName && ancestor.tagName.toLowerCase() === "details") {
          parentDetails = ancestor;
          break;
        }
        ancestor = ancestor.parentNode;
      }
    }

    if (parentDetails) {
      parentDetails.addEventListener("toggle", function () {
        if (parentDetails.open && !isLoaded && !isLoading) {
          loadOnce(hasFailed);
        }
      });
      if (parentDetails.open) {
        loadOnce(false);
      }
    } else {
      loadOnce(false);
    }
  }

  function mountAll() {
    var roots = document.querySelectorAll(".zbor6-root");
    for (var i = 0; i < roots.length; i += 1) {
      mountRoot(roots[i]);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll);
  } else {
    mountAll();
  }
})();
