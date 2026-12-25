"use strict";
(() => {
  const root = document.documentElement;
  const key = "8z-research-preferences-v1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (_) {}
  const langParam = new URL(location.href).searchParams.get("lang");
  let language = ["sl", "en"].includes(langParam) ? langParam : (saved.language === "en" ? "en" : "sl");
  let theme = saved.theme === "light" ? "light" : "dark";
  let scale = Number.isFinite(saved.scale) ? Math.max(80, Math.min(160, Math.round(saved.scale / 10) * 10)) : 100;
  const names = {
    "8zllm": ["8zLLM — Strukturna inteligenca in učinkovito izvajanje", "8zLLM — Structural Intelligence & Efficient Inference"],
    "8znas": ["8zNAS — Iskanje nevronskih arhitektur in struktur", "8zNAS — Neural Architecture Search & Structural Search"]
  };

  let progressEl = document.querySelector(".research-progress");
  if (!progressEl && document.body) {
    progressEl = document.createElement("div");
    progressEl.className = "research-progress";
    progressEl.setAttribute("role", "progressbar");
    progressEl.setAttribute("aria-valuemin", "0");
    progressEl.setAttribute("aria-valuemax", "100");
    progressEl.setAttribute("aria-valuenow", "0");
    document.body.prepend(progressEl);
  }

  let readTimeEl = document.querySelector(".research-readtime");
  const mastTools = document.querySelector(".mast-tools");
  if (!readTimeEl && mastTools) {
    readTimeEl = document.createElement("span");
    readTimeEl.className = "research-readtime";
    mastTools.prepend(readTimeEl);
  }

  let backTopEl = document.querySelector(".research-backtop");
  if (!backTopEl && document.body) {
    backTopEl = document.createElement("button");
    backTopEl.type = "button";
    backTopEl.className = "research-backtop";
    backTopEl.textContent = "↑";
    backTopEl.addEventListener("click", () => {
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
    document.body.appendChild(backTopEl);
  }

  function computeReadMinutes() {
    const main = document.querySelector("main") || document.body;
    if (!main) return 1;
    const text = main.innerText || main.textContent || "";
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
  }

  function updateScroll() {
    const max = root.scrollHeight - root.clientHeight;
    const pct = max > 0 ? Math.max(0, Math.min(100, (window.scrollY / max) * 100)) : 0;
    if (progressEl) {
      progressEl.style.width = pct.toFixed(1) + "%";
      progressEl.setAttribute("aria-valuenow", String(Math.round(pct)));
      progressEl.setAttribute("aria-label", language === "en" ? "Reading progress" : "Napredek branja");
    }
    if (backTopEl) {
      backTopEl.classList.toggle("is-visible", window.scrollY > 480);
    }
  }

  function render() {
    root.lang = language;
    root.dataset.language = language;
    root.dataset.theme = theme;
    root.style.setProperty("--research-scale", scale + "%");
    const proj = root.dataset.project;
    if (proj && names[proj]) {
      document.title = names[proj][language === "en" ? 1 : 0] + " | MDL×DCC";
    } else if (root.dataset.titleSl || root.dataset.titleEn) {
      document.title = (language === "en" ? root.dataset.titleEn : root.dataset.titleSl) || document.title;
    }
    document.querySelectorAll("button[data-language]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.language === language)));
    document.querySelectorAll("button[data-theme]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.theme === theme)));
    document.querySelectorAll("button[data-scale]").forEach(b => {
      const n = Number(b.dataset.scale);
      b.disabled = n < 0 ? scale <= 80 : n > 0 ? scale >= 160 : false;
      if (n === 0) b.textContent = scale + "%";
    });
    document.querySelectorAll("a[href]").forEach(a => {
      try {
        const u = new URL(a.href, location.href);
        if (u.origin === location.origin && ["/8zllm/", "/8znas/"].includes(u.pathname.toLowerCase())) {
          u.searchParams.set("lang", language);
          a.href = u.href;
        }
      } catch (_) {}
    });
    if (readTimeEl) {
      const mins = computeReadMinutes();
      readTimeEl.textContent = language === "en" ? `~${mins} min read` : `~${mins} min branja`;
    }
    if (backTopEl) {
      const lbl = language === "en" ? "Back to top" : "Na vrh strani";
      backTopEl.setAttribute("aria-label", lbl);
      backTopEl.title = lbl;
    }
    try { localStorage.setItem(key, JSON.stringify({ language, theme, scale })); } catch (_) {}
    updateScroll();
  }

  document.querySelectorAll("button[data-language]").forEach(b => b.addEventListener("click", () => { language = b.dataset.language; render(); }));
  document.querySelectorAll("button[data-theme]").forEach(b => b.addEventListener("click", () => { theme = b.dataset.theme; render(); }));
  document.querySelectorAll("button[data-scale]").forEach(b => b.addEventListener("click", () => {
    const n = Number(b.dataset.scale);
    scale = n === 0 ? 100 : Math.max(80, Math.min(160, scale + n));
    render();
  }));
  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", updateScroll, { passive: true });
  render();
  document.querySelectorAll(".controls").forEach(el => { el.hidden = false; });
})();
