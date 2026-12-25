// OmniCPQ Public Demo Configurator & Browser-Bridge Sandbox UI.
// 100% client-side, zero backend API calls, zero proprietary data.

import { PACKAGES, getPackageById } from './packages.mjs';
import { evaluateConfiguration, autoResolveConfiguration, exportQuoteJSON, exportQuoteMarkdown } from './solver.mjs';
import { SANDBOX_TASKS, SYNTHETIC_SCREENS, projectSandboxObservation, simulateSandboxAssistant } from './bridge-sandbox.mjs';
import { UI_TEXT } from './i18n.mjs';

const STORAGE_STATE = 'omnicpq_sandbox_state_v1';
const STORAGE_LANG = 'omnicpq_public_lang';
const STORAGE_THEME = 'omnicpq_public_theme';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.packageId === 'string' && Array.isArray(parsed.selected)) {
      return parsed;
    }
  } catch { /* ignore storage errors */ }
  return null;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify({
      packageId: state.packageId,
      selected: [...state.selected],
      qtyMap: state.qtyMap
    }));
  } catch { /* ignore storage errors */ }
}

function getInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_LANG);
    if (saved === 'sl' || saved === 'en') return saved;
  } catch { /* ignore */ }
  return 'sl';
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* ignore */ }
  return 'dark';
}

function fmtEur(value, lang) {
  return `${value.toLocaleString(lang === 'sl' ? 'sl-SI' : 'en-US')} €`;
}

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  if (text !== '') node.textContent = text;
  return node;
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== '') node.textContent = text;
  return node;
}

export function initDemoApp(doc = globalThis.document) {
  const $ = id => doc.getElementById(id);
  const saved = loadSavedState();
  const initialPkg = getPackageById(saved?.packageId || PACKAGES[0].id);

  const state = {
    lang: getInitialLang(),
    theme: getInitialTheme(),
    activeTab: 'solver',
    packageId: initialPkg.id,
    selected: new Set(saved?.selected?.length ? saved.selected : initialPkg.defaults),
    qtyMap: saved?.qtyMap && typeof saved.qtyMap === 'object' ? { ...saved.qtyMap } : {},
    auditActions: [],
    exportFormat: 'json',
    // Bridge sandbox state
    bridgeConnected: false,
    bridgeEpoch: 1,
    bridgeScreen: 'overview',
    bridgeTask: 'OPEN_ITEMS',
    bridgeObservation: null,
    bridgeProjection: null,
    bridgeProposal: null
  };

  function announce(msg) {
    const live = $('a11y-live');
    if (live) live.textContent = msg;
  }

  function applyChrome() {
    const t = UI_TEXT[state.lang];
    doc.documentElement.lang = state.lang;
    doc.documentElement.dataset.theme = state.theme;
    doc.title = t.pageTitle;

    for (const node of doc.querySelectorAll('[data-i18n]')) {
      const key = node.getAttribute('data-i18n');
      if (t[key] !== undefined) node.textContent = t[key];
    }

    const themeBtn = $('btn-theme');
    if (themeBtn) {
      themeBtn.textContent = state.theme === 'dark' ? t.themeToLight : t.themeToDark;
      themeBtn.setAttribute('aria-pressed', String(state.theme === 'light'));
    }

    const langBtn = $('btn-lang');
    if (langBtn) {
      langBtn.textContent = t.langSwitchLabel;
      langBtn.setAttribute('aria-label', t.langSwitchAria);
    }
  }

  function renderTabs() {
    const isSolver = state.activeTab === 'solver';
    $('tab-solver').setAttribute('aria-selected', String(isSolver));
    $('tab-bridge').setAttribute('aria-selected', String(!isSolver));
    $('panel-solver').classList.toggle('panel-hidden', !isSolver);
    $('panel-bridge').classList.toggle('panel-hidden', isSolver);
  }

  function renderPackages() {
    const host = $('pkg-grid');
    host.replaceChildren();
    for (const pkg of PACKAGES) {
      const btn = el('button', {
        type: 'button',
        class: 'pkg-card',
        'data-pkg-id': pkg.id,
        'aria-pressed': String(pkg.id === state.packageId)
      });
      btn.append(
        el('span', { class: 'pkg-code' }, pkg.code),
        el('span', { class: 'pkg-title' }, pkg.name[state.lang]),
        el('span', { class: 'pkg-desc' }, pkg.tagline[state.lang])
      );
      btn.addEventListener('click', () => {
        state.packageId = pkg.id;
        state.selected = new Set(pkg.defaults);
        state.qtyMap = {};
        state.auditActions = [];
        saveState(state);
        renderAll();
        announce(pkg.name[state.lang]);
      });
      host.append(btn);
    }
  }

  function renderDagSvg(pkg, evaluation) {
    const host = $('dag-container');
    host.replaceChildren();
    const layers = new Map();
    for (const n of evaluation.dag.nodes) {
      if (!layers.has(n.layer)) layers.set(n.layer, []);
      layers.get(n.layer).push(n);
    }

    const layerKeys = [...layers.keys()].sort((a, b) => a - b);
    const colWidth = 235;
    const nodeW = 190;
    const nodeH = 44;
    const rowGap = 56;
    const padX = 24;
    const padY = 26;
    const maxRows = Math.max(...layerKeys.map(k => layers.get(k).length), 1);
    const width = Math.max(660, padX * 2 + layerKeys.length * colWidth);
    const height = Math.max(240, padY * 2 + maxRows * rowGap);

    const isLight = state.theme === 'light';
    const colors = {
      selected: { fill: isLight ? '#d1fae5' : '#123a31', stroke: isLight ? '#0e7a56' : '#5fe0c0', text: isLight ? '#064e3b' : '#e6fff8' },
      conflict: { fill: isLight ? '#ffe4e6' : '#4a1820', stroke: isLight ? '#c81e32' : '#f07b86', text: isLight ? '#881337' : '#ffe0e4' },
      missing:  { fill: isLight ? '#fef3c7' : '#3d2c10', stroke: isLight ? '#b45309' : '#f0c05a', text: isLight ? '#78350f' : '#ffedc2' },
      inactive: { fill: isLight ? '#f1f5f9' : '#132231', stroke: isLight ? '#94a3b8' : '#355066', text: isLight ? '#475569' : '#96adc0' }
    };

    const svg = svgEl('svg', {
      class: 'dag-svg',
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      'aria-label': state.lang === 'sl'
        ? `Graf odvisnosti DAG za ${pkg.name.sl}: ${evaluation.rulesChecked} preverjenih pravil`
        : `DAG dependency graph for ${pkg.name.en}: ${evaluation.rulesChecked} rules verified`
    });

    const defs = svgEl('defs');
    const makeMarker = (id, color) => {
      const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
      m.append(svgEl('path', { d: 'M0 0 L10 5 L0 10 Z', fill: color }));
      return m;
    };
    defs.append(
      makeMarker('arr-ok', colors.selected.stroke),
      makeMarker('arr-bad', colors.conflict.stroke),
      makeMarker('arr-dim', colors.inactive.stroke)
    );
    svg.append(defs);

    const pos = new Map();
    layerKeys.forEach((lk, colIdx) => {
      const colNodes = layers.get(lk);
      const x = padX + colIdx * colWidth;
      svg.append(svgEl('text', {
        x: x + 4,
        y: 16,
        fill: isLight ? '#334155' : '#9bb4c7',
        'font-size': 11,
        'font-weight': 700
      }, `L${lk}`));
      colNodes.forEach((n, rowIdx) => {
        const y = padY + rowIdx * rowGap;
        pos.set(n.id, { x, y, cx: x + nodeW / 2, cy: y + nodeH / 2 });
      });
    });

    // Draw dependency edges first
    for (const edge of evaluation.dag.edges) {
      const pFrom = pos.get(edge.from);
      const pTo = pos.get(edge.to);
      if (!pFrom || !pTo) continue;
      const stroke = edge.status === 'satisfied' ? colors.selected.stroke
        : edge.status === 'violated' ? colors.conflict.stroke : colors.inactive.stroke;
      const marker = edge.status === 'satisfied' ? 'url(#arr-ok)'
        : edge.status === 'violated' ? 'url(#arr-bad)' : 'url(#arr-dim)';
      const x1 = pFrom.x;
      const y1 = pFrom.cy;
      const x2 = pTo.x + nodeW;
      const y2 = pTo.cy;
      const midX = (x1 + x2) / 2;
      svg.append(svgEl('path', {
        d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
        fill: 'none',
        stroke,
        'stroke-width': edge.status === 'inactive' ? 1.2 : 2.3,
        'stroke-dasharray': edge.status === 'violated' ? '6 4' : 'none',
        'marker-end': marker,
        opacity: edge.status === 'inactive' ? 0.35 : 0.95
      }));
    }

    // Draw nodes
    for (const n of evaluation.dag.nodes) {
      const p = pos.get(n.id);
      if (!p) continue;
      const style = colors[n.status] || colors.inactive;
      const g = svgEl('g');
      g.append(svgEl('rect', {
        x: p.x,
        y: p.y,
        width: nodeW,
        height: nodeH,
        rx: 9,
        fill: style.fill,
        stroke: style.stroke,
        'stroke-width': n.status === 'inactive' ? 1.2 : 2,
        'stroke-dasharray': n.status === 'missing' ? '5 3' : 'none'
      }));
      const rawName = n.name[state.lang];
      const shortName = rawName.length > 26 ? `${rawName.slice(0, 24)}…` : rawName;
      g.append(svgEl('text', {
        x: p.x + 10,
        y: p.y + 18,
        fill: style.text,
        'font-size': 11,
        'font-weight': 700
      }, shortName));
      g.append(svgEl('text', {
        x: p.x + 10,
        y: p.y + 34,
        fill: style.text,
        'font-size': 10,
        opacity: 0.82
      }, n.sku));
      svg.append(g);
    }

    host.append(svg);
  }

  function renderSolver() {
    const t = UI_TEXT[state.lang];
    const pkg = getPackageById(state.packageId);
    const evaluation = evaluateConfiguration(pkg, state.selected, state.qtyMap);

    // Status Banner
    const banner = $('solver-status-banner');
    banner.classList.toggle('has-issues', !evaluation.valid);
    $('status-title').textContent = evaluation.valid ? t.statusValidTitle : t.statusInvalidTitle;
    $('status-sub').textContent = evaluation.valid
      ? `${t.statusValidSub} (${evaluation.fingerprint})`
      : `${evaluation.conflictCount} ${t.sevConflict.toLowerCase()} · ${evaluation.missingDepCount} ${t.sevDep.toLowerCase()} — ${t.statusInvalidSub}`;

    const resolveBtn = $('btn-auto-resolve');
    resolveBtn.disabled = evaluation.valid;

    // KPI Cards
    $('kpi-rules-val').textContent = `${evaluation.rulesChecked}`;
    $('kpi-rules-sub').textContent = `${evaluation.evalMs} ms · DAG ${evaluation.acyclic ? 'PASS' : 'FAIL'}`;
    $('kpi-issues-val').textContent = `${evaluation.issues.length}`;
    $('kpi-issues-sub').textContent = `${evaluation.conflictCount} / ${evaluation.missingDepCount}`;
    $('kpi-total-val').textContent = fmtEur(evaluation.bom.grandTotal, state.lang);
    $('kpi-total-sub').textContent = `${evaluation.bom.lines.length} SKU · ${evaluation.bom.totalLeadDays} ${t.bomDays}`;
    $('kpi-speed-val').textContent = `${evaluation.timeComparison.speedupRatio}×`;
    $('kpi-speed-sub').textContent = `-${evaluation.timeComparison.savedMinutes} min`;

    // Catalog Groups & Modules
    const conflictIds = new Set();
    const missingIds = new Set();
    for (const iss of evaluation.issues) {
      if (iss.severity === 'conflict') iss.sourceIds.forEach(id => conflictIds.add(id));
      if (iss.severity === 'missing_dep') iss.targetIds.forEach(id => missingIds.add(id));
    }

    const catalogHost = $('catalog-groups');
    catalogHost.replaceChildren();
    for (const grp of pkg.groups) {
      const section = el('div', { class: 'group-block' });
      const head = el('div', { class: 'group-header' });
      head.append(
        el('h3', {}, grp.label[state.lang]),
        el('span', { class: 'group-badge' }, grp.min === 1 && grp.max === 1
          ? (state.lang === 'sl' ? 'Izberi 1' : 'Pick 1')
          : grp.min > 0
            ? (state.lang === 'sl' ? `Min ${grp.min}` : `Min ${grp.min}`)
            : (state.lang === 'sl' ? 'Opcijsko' : 'Optional'))
      );
      section.append(head);

      const list = el('div', { class: 'module-list' });
      const groupItems = pkg.items.filter(i => i.group === grp.id);
      for (const item of groupItems) {
        const isSel = state.selected.has(item.id);
        const isConf = isSel && conflictIds.has(item.id);
        const isMiss = !isSel && missingIds.has(item.id);

        const row = el('div', {
          class: `module-row${isSel ? ' is-selected' : ''}${isConf ? ' is-conflict' : ''}${isMiss ? ' is-missing' : ''}`,
          'data-module-id': item.id
        });

        const toggleBtn = el('button', {
          type: 'button',
          class: 'module-toggle',
          'aria-pressed': String(isSel)
        });
        const checkBox = el('span', { class: 'module-check', 'aria-hidden': 'true' }, isConf ? '!' : isSel ? '✓' : '');
        const info = el('span', { class: 'module-info' });
        info.append(
          el('span', { class: 'module-name' }, item.name[state.lang]),
          el('span', { class: 'module-spec' }, `${item.sku} · ${item.spec[state.lang]}`)
        );
        toggleBtn.append(checkBox, info);

        toggleBtn.addEventListener('click', () => {
          state.auditActions = [];
          if (grp.max === 1) {
            if (isSel && grp.min === 0) {
              state.selected.delete(item.id);
            } else {
              for (const sibling of groupItems) state.selected.delete(sibling.id);
              state.selected.add(item.id);
            }
          } else {
            if (isSel) state.selected.delete(item.id);
            else state.selected.add(item.id);
          }
          saveState(state);
          renderSolver();
        });

        const meta = el('div', { class: 'module-meta' });
        meta.append(el('span', { class: 'module-price' }, fmtEur(item.price, state.lang)));

        if (isSel && grp.max !== 1) {
          const qtySel = el('select', {
            class: 'qty-select',
            'aria-label': `${t.qtyLabel}: ${item.name[state.lang]}`
          });
          const curQty = state.qtyMap[item.id] || 1;
          for (const q of [1, 2, 3, 4, 5]) {
            const opt = el('option', { value: q }, `${q}×`);
            if (q === curQty) opt.selected = true;
            qtySel.append(opt);
          }
          qtySel.addEventListener('change', () => {
            state.qtyMap[item.id] = Number(qtySel.value);
            saveState(state);
            renderSolver();
          });
          meta.append(qtySel);
        }

        row.append(toggleBtn, meta);
        list.append(row);
      }
      section.append(list);
      catalogHost.append(section);
    }

    // Diagnostics List
    const issueList = $('issue-list');
    issueList.replaceChildren();
    if (evaluation.issues.length === 0) {
      issueList.append(el('li', { class: 'callout callout-ok' }, t.noIssuesMsg));
    } else {
      for (const iss of evaluation.issues) {
        const li = el('li', { class: `issue-card sev-${iss.severity}` });
        const head = el('div', { class: 'issue-head' });
        const sevText = iss.severity === 'conflict' ? t.sevConflict
          : iss.severity === 'missing_dep' ? t.sevDep : t.sevCard;
        head.append(
          el('span', { class: 'rule-pill' }, `${iss.ruleId} · ${sevText}`),
          el('span', { class: 'issue-title' }, iss.title[state.lang])
        );
        li.append(head, el('p', { class: 'issue-reason' }, iss.reason[state.lang]));
        issueList.append(li);
      }
    }

    // Auto-Resolve Audit Trail
    const auditWrap = $('audit-wrap');
    const auditList = $('audit-list');
    auditList.replaceChildren();
    if (state.auditActions.length > 0) {
      auditWrap.classList.remove('panel-hidden');
      for (const act of state.auditActions) {
        const label = act.type === 'replace'
          ? `${act.removedName[state.lang]} → ${act.addedName[state.lang]}`
          : act.type === 'add'
            ? `+ ${act.addedName[state.lang]}`
            : `- ${act.removedName[state.lang]}`;
        const li = el('li', { class: 'audit-item' });
        li.append(
          el('strong', {}, `[${act.ruleId}] ${label}`),
          el('div', {}, act.reason[state.lang])
        );
        auditList.append(li);
      }
    } else {
      auditWrap.classList.add('panel-hidden');
    }

    // Live DAG SVG
    renderDagSvg(pkg, evaluation);

    // BOM Table
    const tbody = $('bom-tbody');
    tbody.replaceChildren();
    for (const line of evaluation.bom.lines) {
      const tr = el('tr');
      tr.append(
        el('td', {}, line.sku),
        el('td', {}, `L${line.layer}`),
        el('td', {}, line.name[state.lang]),
        el('td', {}, `${line.qty}`),
        el('td', {}, fmtEur(line.unitPrice, state.lang)),
        el('td', {}, fmtEur(line.lineTotal, state.lang))
      );
      tbody.append(tr);
    }

    $('bom-subtotal').textContent = fmtEur(evaluation.bom.subtotal, state.lang);
    $('bom-discount-label').textContent = `${t.bomDiscount} (${Math.round(evaluation.bom.discountRate * 100)} %)`;
    $('bom-discount').textContent = `-${fmtEur(evaluation.bom.discountAmount, state.lang)}`;
    $('bom-grand-total').textContent = fmtEur(evaluation.bom.grandTotal, state.lang);
    $('bom-lead-time').textContent = `${evaluation.bom.totalLeadDays} ${t.bomDays}`;
    $('bom-power').textContent = evaluation.power.capacityKw > 0
      ? `${evaluation.power.drawKw} kW / ${evaluation.power.capacityKw} kW`
      : `${evaluation.power.drawKw} kW`;
    $('bom-fingerprint').textContent = evaluation.fingerprint;

    // Time comparison bars
    const tc = evaluation.timeComparison;
    $('time-manual-val').textContent = `${tc.manualMinutes} min`;
    $('time-assisted-val').textContent = `${tc.assistedMinutes} min`;
    $('time-saved-val').textContent = `${tc.savedMinutes} min (${tc.speedupRatio}×)`;
    const assistedPct = Math.max(6, Math.min(100, Math.round((tc.assistedMinutes / Math.max(tc.manualMinutes, 1)) * 100)));
    $('bar-manual').value = 100;
    $('bar-assisted').value = assistedPct;

    // Export Preview
    const exportText = state.exportFormat === 'md'
      ? exportQuoteMarkdown(pkg, evaluation, state.lang, state.auditActions)
      : exportQuoteJSON(pkg, evaluation, state.lang, state.auditActions);
    $('export-preview').textContent = exportText;
    $('btn-preview-json').setAttribute('aria-pressed', String(state.exportFormat === 'json'));
    $('btn-preview-md').setAttribute('aria-pressed', String(state.exportFormat === 'md'));
  }

  function renderBridge() {
    const t = UI_TEXT[state.lang];
    const screenSel = $('bridge-screen');
    if (screenSel.options.length === 0) {
      for (const s of Object.values(SYNTHETIC_SCREENS)) {
        screenSel.add(new Option(s.title[state.lang], s.id));
      }
    } else {
      for (const opt of screenSel.options) {
        opt.textContent = SYNTHETIC_SCREENS[opt.value].title[state.lang];
      }
    }
    screenSel.value = state.bridgeScreen;

    const taskSel = $('bridge-task');
    if (taskSel.options.length === 0) {
      for (const [id, labels] of Object.entries(SANDBOX_TASKS)) {
        taskSel.add(new Option(labels[state.lang], id));
      }
    } else {
      for (const opt of taskSel.options) {
        opt.textContent = SANDBOX_TASKS[opt.value][state.lang];
      }
    }
    taskSel.value = state.bridgeTask;
    const promptArea = $('bridge-prompt');
    if (!promptArea.dataset.dirty) {
      promptArea.value = SANDBOX_TASKS[state.bridgeTask][state.lang];
    }

    const previewProj = state.bridgeProjection || projectSandboxObservation(state.bridgeScreen, state.bridgeEpoch, state.lang);
    $('bridge-raw').textContent = JSON.stringify(previewProj.raw, null, 2);
    $('bridge-wire').textContent = state.bridgeObservation
      ? JSON.stringify(state.bridgeObservation, null, 2)
      : (state.lang === 'sl'
        ? 'Klikni »Poveži peskovnik« in »Preberi minimizirano stanje« za projekcijo zaprtega opazovanja.'
        : 'Click "Connect Sandbox" and "Read Minimized State" to generate a minimized observation.');

    const strippedHost = $('bridge-stripped');
    strippedHost.replaceChildren();
    for (const f of previewProj.strippedFields) {
      strippedHost.append(el('span', { class: 'chip chip-danger' }, f));
    }

    const blockedHost = $('bridge-blocked');
    blockedHost.replaceChildren();
    for (const c of previewProj.blockedControls) {
      blockedHost.append(el('span', { class: 'chip chip-danger' }, `${c.label} (${c.kind})`));
    }

    $('btn-bridge-read').disabled = !state.bridgeConnected;
    $('btn-bridge-ask').disabled = !state.bridgeConnected;
    $('btn-bridge-approve').disabled = !state.bridgeConnected || !state.bridgeProposal || state.bridgeProposal.action.operation !== 'navigate';

    if (!state.bridgeProposal) {
      $('bridge-answer').textContent = state.lang === 'sl'
        ? 'Odgovora peskovnika še ni.'
        : 'No sandbox assistant proposal yet.';
    }
  }

  function renderAll() {
    applyChrome();
    renderTabs();
    renderPackages();
    renderSolver();
    renderBridge();
  }

  // Wire global chrome controls
  $('btn-theme').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(STORAGE_THEME, state.theme); } catch { /* ignore */ }
    renderAll();
    announce(state.theme === 'dark' ? UI_TEXT[state.lang].themeToDark : UI_TEXT[state.lang].themeToLight);
  });

  $('btn-lang').addEventListener('click', () => {
    state.lang = state.lang === 'sl' ? 'en' : 'sl';
    try { localStorage.setItem(STORAGE_LANG, state.lang); } catch { /* ignore */ }
    delete $('bridge-prompt').dataset.dirty;
    renderAll();
    announce(state.lang === 'sl' ? 'Jezik: slovenščina' : 'Language: English');
  });

  // Tabs
  $('tab-solver').addEventListener('click', () => { state.activeTab = 'solver'; renderTabs(); });
  $('tab-bridge').addEventListener('click', () => { state.activeTab = 'bridge'; renderTabs(); renderBridge(); });

  // Solver action buttons
  $('btn-trigger-conflict').addEventListener('click', () => {
    const pkg = getPackageById(state.packageId);
    state.selected = new Set(pkg.conflictPreset.selected);
    state.auditActions = [];
    saveState(state);
    renderSolver();
    announce(UI_TEXT[state.lang].statusInvalidTitle);
  });

  $('btn-auto-resolve').addEventListener('click', () => {
    const pkg = getPackageById(state.packageId);
    const res = autoResolveConfiguration(pkg, state.selected, state.qtyMap);
    state.selected = new Set(res.selectedIds);
    state.auditActions = res.actions;
    saveState(state);
    renderSolver();
    announce(UI_TEXT[state.lang].statusValidTitle);
  });

  $('btn-reset-pkg').addEventListener('click', () => {
    const pkg = getPackageById(state.packageId);
    state.selected = new Set(pkg.defaults);
    state.qtyMap = {};
    state.auditActions = [];
    saveState(state);
    renderSolver();
    announce(UI_TEXT[state.lang].btnResetPkg);
  });

  // Export actions
  $('btn-preview-json').addEventListener('click', () => { state.exportFormat = 'json'; renderSolver(); });
  $('btn-preview-md').addEventListener('click', () => { state.exportFormat = 'md'; renderSolver(); });

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: filename });
    doc.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $('btn-download-json').addEventListener('click', () => {
    const pkg = getPackageById(state.packageId);
    const ev = evaluateConfiguration(pkg, state.selected, state.qtyMap);
    const content = exportQuoteJSON(pkg, ev, state.lang, state.auditActions);
    triggerDownload(`omnicpq-${ev.fingerprint.toLowerCase()}.json`, content, 'application/json;charset=utf-8');
  });

  $('btn-download-md').addEventListener('click', () => {
    const pkg = getPackageById(state.packageId);
    const ev = evaluateConfiguration(pkg, state.selected, state.qtyMap);
    const content = exportQuoteMarkdown(pkg, ev, state.lang, state.auditActions);
    triggerDownload(`omnicpq-${ev.fingerprint.toLowerCase()}.md`, content, 'text/markdown;charset=utf-8');
  });

  $('btn-copy-export').addEventListener('click', async () => {
    const text = $('export-preview').textContent || '';
    const statusNode = $('export-status');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        statusNode.textContent = UI_TEXT[state.lang].copiedOk;
      } else {
        statusNode.textContent = UI_TEXT[state.lang].copiedFallback;
      }
    } catch {
      statusNode.textContent = UI_TEXT[state.lang].copiedFallback;
    }
    announce(statusNode.textContent);
  });

  // Bridge Sandbox Actions
  $('bridge-screen').addEventListener('change', () => {
    state.bridgeScreen = $('bridge-screen').value;
    state.bridgeProjection = projectSandboxObservation(state.bridgeScreen, ++state.bridgeEpoch, state.lang);
    if (state.bridgeConnected) state.bridgeObservation = state.bridgeProjection.wire;
    state.bridgeProposal = null;
    renderBridge();
  });

  $('bridge-task').addEventListener('change', () => {
    state.bridgeTask = $('bridge-task').value;
    delete $('bridge-prompt').dataset.dirty;
    $('bridge-prompt').value = SANDBOX_TASKS[state.bridgeTask][state.lang];
  });

  $('bridge-prompt').addEventListener('input', () => {
    $('bridge-prompt').dataset.dirty = '1';
  });

  $('btn-bridge-connect').addEventListener('click', () => {
    state.bridgeConnected = true;
    state.bridgeProjection = projectSandboxObservation(state.bridgeScreen, ++state.bridgeEpoch, state.lang);
    state.bridgeObservation = state.bridgeProjection.wire;
    state.bridgeProposal = null;
    $('bridge-status').textContent = UI_TEXT[state.lang].bridgeConnectedMsg;
    renderBridge();
    announce(UI_TEXT[state.lang].bridgeConnectedMsg);
  });

  $('btn-bridge-read').addEventListener('click', () => {
    if (!state.bridgeConnected) return;
    state.bridgeProjection = projectSandboxObservation(state.bridgeScreen, ++state.bridgeEpoch, state.lang);
    state.bridgeObservation = state.bridgeProjection.wire;
    state.bridgeProposal = null;
    $('bridge-status').textContent = UI_TEXT[state.lang].bridgeReadMsg;
    renderBridge();
    announce(UI_TEXT[state.lang].bridgeReadMsg);
  });

  $('btn-bridge-ask').addEventListener('click', () => {
    if (!state.bridgeConnected) return;
    const expected = SANDBOX_TASKS[state.bridgeTask][state.lang];
    const typed = $('bridge-prompt').value.trim();
    if (typed && typed !== expected) {
      $('bridge-status').textContent = UI_TEXT[state.lang].bridgeFreeTextBlocked;
      $('bridge-answer').textContent = UI_TEXT[state.lang].bridgeFreeTextBlocked;
      state.bridgeProposal = null;
      renderBridge();
      announce(UI_TEXT[state.lang].bridgeFreeTextBlocked);
      return;
    }
    state.bridgeProjection = projectSandboxObservation(state.bridgeScreen, ++state.bridgeEpoch, state.lang);
    state.bridgeObservation = state.bridgeProjection.wire;
    const res = simulateSandboxAssistant(state.bridgeTask, state.bridgeObservation, state.lang);
    state.bridgeProposal = res;
    $('bridge-answer').textContent = `${res.text}\n\n~~~omnicpq_demo_action\n${JSON.stringify(res.action, null, 2)}\n~~~`;
    $('bridge-status').textContent = UI_TEXT[state.lang].bridgeAskedMsg;
    renderBridge();
    announce(UI_TEXT[state.lang].bridgeAskedMsg);
  });

  $('btn-bridge-approve').addEventListener('click', () => {
    if (!state.bridgeConnected || !state.bridgeProposal) return;
    if (state.bridgeProposal.nextScreen) {
      state.bridgeScreen = state.bridgeProposal.nextScreen;
    }
    state.bridgeProjection = projectSandboxObservation(state.bridgeScreen, ++state.bridgeEpoch, state.lang);
    state.bridgeObservation = state.bridgeProjection.wire;
    state.bridgeProposal = null;
    $('bridge-status').textContent = UI_TEXT[state.lang].bridgeApprovedMsg;
    renderBridge();
    announce(UI_TEXT[state.lang].bridgeApprovedMsg);
  });

  $('btn-bridge-stop').addEventListener('click', () => {
    state.bridgeConnected = false;
    state.bridgeObservation = null;
    state.bridgeProposal = null;
    $('bridge-status').textContent = UI_TEXT[state.lang].bridgeStoppedMsg;
    renderBridge();
    announce(UI_TEXT[state.lang].bridgeStoppedMsg);
  });

  renderAll();
  return { state };
}

