"use strict";
const root = document.documentElement;
const mast = document.getElementById("results-mast");
const languages = document.querySelector(".languages");
const languageButtons = [...languages.querySelectorAll("[data-select-language]")];
const themeButtons = [...document.querySelectorAll("[data-theme-choice]")];
const fontButtons = [...document.querySelectorAll("[data-font-step]")];
const fontReset = document.getElementById("font-reset");
const titles = {sl: "8zC · Rezultati kompresije | MDL×DCC", en: "8zC · Compression Results | MDL×DCC"};
function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
function store(key, value) { try { localStorage.setItem(key, value); } catch (_) {} }
function updateMastHeight() {
  root.style.setProperty("--results-mast-height", Math.ceil(mast.getBoundingClientRect().height) + "px");
}
function selectLanguage(lang, persist) {
  const language = lang === "en" ? "en" : "sl";
  root.lang = language;
  root.dataset.language = language;
  document.title = titles[language];
  for (const button of languageButtons) button.setAttribute("aria-pressed", String(button.dataset.selectLanguage === language));
  for (const link of document.querySelectorAll("a[href]")) {
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && ["/8zc/", "/8zc/8zc.html", "/8zc/story/", "/8zc/results/", "/8zc/hutter/", "/8zc/dna/", "/8zc/k/"].includes(url.pathname.toLowerCase())) {
      url.searchParams.set("lang", language);
      link.href = url.href;
    }
  }
  if (persist) {
    store("8zc-language", language);
    if (location.protocol !== "file:") {
      const url = new URL(location.href);
      url.searchParams.set("lang", language);
      history.replaceState(null, "", url);
    }
  }
  updateMastHeight();
}
function selectTheme(value) {
  const theme = value === "light" ? "light" : "dark";
  root.dataset.theme = theme;
  for (const button of themeButtons) button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
  store("8zc-theme", theme);
}
let fontPercent = 100;
function setFont(value) {
  fontPercent = Math.max(80, Math.min(180, Math.round(value / 10) * 10));
  root.style.setProperty("--results-font-percent", fontPercent + "%");
  fontReset.textContent = fontPercent + "%";
  for (const button of fontButtons) button.disabled = Number(button.dataset.fontStep) < 0 ? fontPercent <= 80 : fontPercent >= 180;
  store("8zc-results-font-percent", String(fontPercent));
  updateMastHeight();
}
const requested = new URL(location.href).searchParams.get("lang");
selectLanguage(requested === "en" || requested === "sl" ? requested : read("8zc-language"), true);
selectTheme(read("8zc-theme"));
const savedFont = Number(read("8zc-results-font-percent"));
setFont(Number.isFinite(savedFont) && savedFont >= 80 && savedFont <= 180 ? savedFont : 100);
for (const button of languageButtons) button.addEventListener("click", () => selectLanguage(button.dataset.selectLanguage, true));
for (const button of themeButtons) button.addEventListener("click", () => selectTheme(button.dataset.themeChoice));
for (const button of fontButtons) button.addEventListener("click", () => setFont(fontPercent + Number(button.dataset.fontStep)));
fontReset.addEventListener("click", () => setFont(100));
for (const el of document.querySelectorAll(".mast-controls")) el.hidden = false;
updateMastHeight();
if ("ResizeObserver" in window) new ResizeObserver(updateMastHeight).observe(mast);
window.addEventListener("resize", updateMastHeight);

// VAL2A_FILTER_JS
for (const filterGroup of document.querySelectorAll('.type-filter')) {
  const scope = filterGroup.closest('.leaderboard-block') || filterGroup.parentElement;
  const table = scope ? scope.querySelector('table') : null;
  if (!table || !table.tBodies || !table.tBodies.length) continue;
  const buttons = [...filterGroup.querySelectorAll('button[data-filter-type]')];
  const emptyRow = table.tBodies[0].querySelector('tr.unified-empty-row');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const chosen = button.dataset.filterType || 'all';
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      let visible = 0;
      for (const row of table.tBodies[0].rows) {
        if (row.classList.contains('unified-empty-row')) continue;
        const rowType = row.dataset.type || '';
        const show = chosen === 'all' || rowType === chosen;
        row.hidden = !show;
        if (show) visible++;
      }
      if (emptyRow) emptyRow.hidden = visible > 0;
    });
  }
}
// VAL4_INFO_TIP_JS
(() => {
  const tips = [...document.querySelectorAll('.info-tip')];
  if (!tips.length) return;
  const pop = document.createElement('div');
  pop.id = 'info-tip-popover';
  pop.setAttribute('role', 'tooltip');
  pop.hidden = true;
  document.body.appendChild(pop);
  let activeBtn = null;

  function tipText(btn) {
    const lang = root.dataset.language === 'en' ? 'en' : 'sl';
    return (lang === 'en' ? btn.dataset.tipEn : btn.dataset.tipSl) || btn.dataset.tipSl || btn.getAttribute('title') || '';
  }
  function syncTitles() {
    for (const btn of tips) {
      const txt = tipText(btn);
      if (txt) {
        btn.setAttribute('title', txt);
        btn.setAttribute('aria-label', txt);
      }
    }
    if (activeBtn && !pop.hidden) pop.textContent = tipText(activeBtn);
  }
  function show(btn) {
    const txt = tipText(btn);
    if (!txt) return;
    activeBtn = btn;
    pop.textContent = txt;
    pop.hidden = false;
    const rect = btn.getBoundingClientRect();
    const pw = pop.offsetWidth || 280;
    const ph = pop.offsetHeight || 60;
    let left = rect.left + rect.width / 2 - pw / 2;
    left = Math.max(12, Math.min(window.innerWidth - pw - 12, left));
    let top = rect.top - ph - 8;
    if (top < 12) top = Math.min(window.innerHeight - ph - 12, rect.bottom + 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }
  function hide(btn) {
    if (btn && activeBtn !== btn) return;
    activeBtn = null;
    pop.hidden = true;
  }
  for (const btn of tips) {
    btn.addEventListener('mouseenter', () => show(btn));
    btn.addEventListener('mouseleave', () => hide(btn));
    btn.addEventListener('focus', () => show(btn));
    btn.addEventListener('blur', () => hide(btn));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeBtn === btn && !pop.hidden) hide(btn);
      else show(btn);
    });
  }
  document.addEventListener('click', (e) => {
    if (activeBtn && !e.target.closest('.info-tip')) hide();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
  });
  window.addEventListener('scroll', () => hide(), { passive: true });
  for (const button of languageButtons) button.addEventListener('click', syncTitles);
  syncTitles();
})();
