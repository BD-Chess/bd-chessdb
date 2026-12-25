"use strict";

(function () {
  const root = document.documentElement;
  const mast = document.getElementById("ai8e-mast");
  const langButtons = [...document.querySelectorAll("[data-select-language]")];
  const themeButtons = [...document.querySelectorAll("[data-theme-choice]")];
  const fontButtons = [...document.querySelectorAll("[data-font-step]")];
  const fontReset = document.getElementById("font-reset");

  const titles = {
    sl: "AI8 Evolving · Samostojno rojevanje semen & trajni miselni tok | MDL×DCC",
    en: "AI8 Evolving · Autonomous Seed Generation & Stream of Thought | MDL×DCC"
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
    const ver = root.dataset.ai8eVersion || "v0.01";
    document.title = titles[chosen].replace("AI8 Evolving", "AI8 Evolving (" + ver + ")");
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
  }

  function selectTheme(value) {
    const theme = value === "light" ? "light" : "dark";
    root.dataset.theme = theme;
    for (const btn of themeButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.themeChoice === theme));
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme === "light" ? "#f5f7fb" : "#0b1220");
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
  const initialLang = params.get("lang") || readStorage("mdlxdcc-lang") || readStorage("8zc-language") || "sl";
  const initialTheme = readStorage("mdlxdcc-theme") || readStorage("8zc-theme") || "dark";
  const initialFont = Number(readStorage("8zc-font")) || 100;

  selectTheme(initialTheme);
  setFont(initialFont);
  selectLanguage(initialLang, false);
  window.addEventListener("resize", updateMastHeight);

  // Hydrate version archive table from /AI8E/versions/manifest.json if available
  const tbody = document.getElementById("version-history-body");
  if (tbody && location.protocol !== "file:") {
    fetch("/AI8E/versions/manifest.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((manifest) => {
        if (!manifest || !Array.isArray(manifest.versions) || manifest.versions.length === 0) return;
        const currentVer = root.dataset.ai8eVersion || manifest.current;
        tbody.textContent = "";
        for (const item of manifest.versions) {
          const tr = document.createElement("tr");

          const tdVer = document.createElement("th");
          tdVer.scope = "row";
          const codeEl = document.createElement("code");
          codeEl.textContent = item.version;
          tdVer.appendChild(codeEl);
          if (item.version === manifest.current) {
            const sp = document.createElement("span");
            sp.className = "pill pill-green pill-gap";
            sp.innerHTML = '<span lang="sl">aktualna</span><span lang="en">current</span>';
            tdVer.appendChild(sp);
          }
          if (item.version === currentVer && root.dataset.ai8eFrozen === "true") {
            const sp2 = document.createElement("span");
            sp2.className = "pill pill-warm pill-gap";
            sp2.innerHTML = '<span lang="sl">ogled arhiva</span><span lang="en">viewing archive</span>';
            tdVer.appendChild(sp2);
          }
          tr.appendChild(tdVer);

          const tdDate = document.createElement("td");
          tdDate.className = "mono";
          tdDate.textContent = item.date_utc;
          tr.appendChild(tdDate);

          const tdSummary = document.createElement("td");
          const sSl = document.createElement("span");
          sSl.lang = "sl";
          sSl.textContent = item.summary_sl;
          const sEn = document.createElement("span");
          sEn.lang = "en";
          sEn.textContent = item.summary_en;
          tdSummary.appendChild(sSl);
          tdSummary.appendChild(sEn);
          tr.appendChild(tdSummary);

          const tdHash = document.createElement("td");
          tdHash.className = "mono";
          tdHash.textContent = (item.sha256 || "").slice(0, 16) + "…";
          tdHash.title = item.sha256 || "";
          tr.appendChild(tdHash);

          const tdLink = document.createElement("td");
          const a = document.createElement("a");
          a.href = item.archive_url;
          a.innerHTML = '<span lang="sl">Arhivirana stran →</span><span lang="en">Archived page →</span>';
          tdLink.appendChild(a);
          tr.appendChild(tdLink);

          tbody.appendChild(tr);
        }
      })
      .catch(() => {});
  }

  // Register scoped PWA service worker & wire optional Install App button (live page only)
  if (root.dataset.ai8eFrozen !== "true" && location.protocol !== "file:") {
    if ("serviceWorker" in navigator) {
      const swBase = location.pathname.startsWith("/ai8e") ? "/ai8e/" : "/AI8E/";
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register(swBase + "sw.js", { scope: swBase, updateViaCache: "none" })
          .catch(() => {});
      });
    }
    const installBtn = document.getElementById("ai8e-install-btn");
    let deferredPrompt = null;
    if (installBtn) {
      window.addEventListener("beforeinstallprompt", (ev) => {
        ev.preventDefault();
        deferredPrompt = ev;
        installBtn.hidden = false;
        updateMastHeight();
      });
      installBtn.addEventListener("click", async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch (_) {}
        deferredPrompt = null;
        installBtn.hidden = true;
        updateMastHeight();
      });
      window.addEventListener("appinstalled", () => {
        deferredPrompt = null;
        installBtn.hidden = true;
        updateMastHeight();
      });
    }
  }
})();
