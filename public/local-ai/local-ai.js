"use strict";

(function () {
  const root = document.documentElement;
  const mast = document.getElementById("local-ai-mast");
  const langButtons = [...document.querySelectorAll("[data-select-language]")];
  const themeButtons = [...document.querySelectorAll("[data-theme-choice]")];
  const fontButtons = [...document.querySelectorAll("[data-font-step]")];
  const fontReset = document.getElementById("font-reset");

  const titles = {
    sl: "Local AI · Suvereni lokalni modeli AI8 (disk, VRAM & znanje) | MDL×DCC",
    en: "Local AI · Sovereign Local AI8 Models (Disk, VRAM & Knowledge) | MDL×DCC"
  };

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function writeStorage(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
  }

  function updateMastHeight() {
    if (mast) {
      root.style.setProperty("--mast-height", Math.ceil(mast.getBoundingClientRect().height) + "px");
    }
  }

  function selectLanguage(lang, persist) {
    const chosen = lang === "en" ? "en" : "sl";
    root.lang = chosen;
    root.dataset.language = chosen;
    document.title = titles[chosen];
    for (const btn of langButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.selectLanguage === chosen));
    }
    if (persist) {
      writeStorage("8zc-language", chosen);
      writeStorage("mdlxdcc-lang", chosen);
      if (location.protocol !== "file:") {
        const u = new URL(location.href);
        u.searchParams.set("lang", chosen);
        history.replaceState(null, "", u);
      }
    }
    updateMastHeight();
    document.dispatchEvent(new CustomEvent("ai8:langchange", { detail: { lang: chosen } }));
  }

  function selectTheme(value) {
    const theme = value === "light" ? "light" : "dark";
    root.dataset.theme = theme;
    for (const btn of themeButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.themeChoice === theme));
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme === "light" ? "#f6f8fb" : "#0b1220");
    writeStorage("8zc-theme", theme);
    writeStorage("mdlxdcc-theme", theme);
  }

  let fontPercent = 100;
  function setFont(value) {
    fontPercent = Math.max(80, Math.min(160, Math.round(value / 10) * 10));
    root.style.setProperty("--font-percent", fontPercent + "%");
    if (fontReset) fontReset.textContent = fontPercent + "%";
    writeStorage("8zc-font", String(fontPercent));
    updateMastHeight();
  }

  for (const ctrl of document.querySelectorAll(".mast-controls[hidden]")) {
    ctrl.hidden = false;
  }
  for (const btn of langButtons) {
    btn.addEventListener("click", () => selectLanguage(btn.dataset.selectLanguage, true));
  }
  for (const btn of themeButtons) {
    btn.addEventListener("click", () => selectTheme(btn.dataset.themeChoice));
  }
  for (const btn of fontButtons) {
    btn.addEventListener("click", () => setFont(fontPercent + Number(btn.dataset.fontStep || 0)));
  }
  if (fontReset) {
    fontReset.addEventListener("click", () => setFont(100));
  }

  const params = new URLSearchParams(location.search);
  const initialLang = params.get("lang") || readStorage("8zc-language") || readStorage("mdlxdcc-lang") || "sl";
  const initialTheme = readStorage("8zc-theme") || readStorage("mdlxdcc-theme") || "dark";
  const initialFont = Number(readStorage("8zc-font")) || 100;

  selectTheme(initialTheme);
  setFont(initialFont);
  selectLanguage(initialLang, false);
  window.addEventListener("resize", updateMastHeight);
})();
