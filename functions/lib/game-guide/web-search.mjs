// Lightweight, zero-dependency, SSRF-guarded server-side web retrieval for AI8-Cvetka
// and fallback for cloud models when web_search is enabled by an unlocked user.

const MAX_SNIPPET_CHARS = 3400;
const MAX_URL_CHARS = 2400;

function isSafePublicUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false;
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
      const [a, b] = host.split('.').map(Number);
      if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)) {
        return false;
      }
    }
    if (host.includes(':') || host.startsWith('[')) return false;
    return true;
  } catch {
    return false;
  }
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractUrls(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s<>)"']+/gi) || [];
  return [...new Set(matches.map(u => u.replace(/[.,;:!?]+$/, '')).filter(isSafePublicUrl))].slice(0, 2);
}

async function fetchPageSnippet(url, fetcher, signal) {
  try {
    const r = await fetcher(url, {
      redirect: 'follow',
      signal,
      headers: { 'User-Agent': 'AI8-Live-GameGuide/1.0 (+https://www.mdlxdcc.org)', Accept: 'text/html,text/plain' },
    });
    if (!r.ok) return null;
    if (r.url && !isSafePublicUrl(r.url)) return null;
    const raw = (await r.text()).slice(0, 120000);
    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? stripHtml(titleMatch[1]).slice(0, 140) : url;
    const text = stripHtml(raw).slice(0, MAX_URL_CHARS);
    if (!text) return null;
    return { title, url: r.url || url, snippet: text };
  } catch {
    return null;
  }
}

async function searchDuckDuckGo(query, fetcher, signal) {
  try {
    const r = await fetcher(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AI8-GameGuide/1.0)', Accept: 'text/html' },
    });
    if (!r.ok) return [];
    const html = await r.text();
    const results = [];
    const blocks = html.split(/class="result__body"/i).slice(1, 6);
    for (const block of blocks) {
      const linkMatch = block.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      const snipMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/i);
      if (!linkMatch) continue;
      let href = linkMatch[1];
      const uddg = href.match(/[?&]uddg=([^&]+)/i);
      if (uddg) {
        try { href = decodeURIComponent(uddg[1]); } catch {}
      }
      if (!isSafePublicUrl(href)) continue;
      const title = stripHtml(linkMatch[2]).slice(0, 140);
      const snippet = snipMatch ? stripHtml(snipMatch[1]).slice(0, 320) : '';
      if (title) results.push({ title, url: href, snippet });
    }
    return results;
  } catch {
    return [];
  }
}

async function searchWikipedia(query, lang, fetcher, signal) {
  try {
    const endpoint = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&utf8=1&format=json`;
    const r = await fetcher(endpoint, {
      signal,
      headers: { 'User-Agent': 'AI8-Live-GameGuide/1.0 (+https://www.mdlxdcc.org)', Accept: 'application/json' },
    });
    if (!r.ok) return [];
    const data = await r.json();
    const list = data?.query?.search;
    if (!Array.isArray(list)) return [];
    return list.slice(0, 3).map(item => ({
      title: String(item.title || '').slice(0, 140),
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(String(item.title || '').replace(/ /g, '_'))}`,
      snippet: stripHtml(item.snippet || '').slice(0, 320),
    }));
  } catch {
    return [];
  }
}

export async function fetchWebContext(message, { fetcher = fetch, timeoutMs = 5500 } = {}) {
  const cleanQuery = String(message || '').replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim().slice(0, 260);
  const urls = extractUrls(message);
  if (!cleanQuery && !urls.length) return '';

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(1000, timeoutMs));
  try {
    const tasks = [];
    for (const u of urls) tasks.push(fetchPageSnippet(u, fetcher, ctrl.signal).then(x => (x ? [x] : [])));
    if (cleanQuery) {
      tasks.push(searchDuckDuckGo(cleanQuery, fetcher, ctrl.signal));
      tasks.push(searchWikipedia(cleanQuery, 'en', fetcher, ctrl.signal));
      tasks.push(searchWikipedia(cleanQuery, 'sl', fetcher, ctrl.signal));
    }
    const settled = await Promise.allSettled(tasks);
    const seen = new Set();
    const items = [];
    for (const s of settled) {
      if (s.status !== 'fulfilled' || !Array.isArray(s.value)) continue;
      for (const it of s.value) {
        if (!it?.url || seen.has(it.url)) continue;
        seen.add(it.url);
        items.push(it);
        if (items.length >= 6) break;
      }
      if (items.length >= 6) break;
    }
    if (!items.length) return '';
    const lines = ['SVEŽI SPLETNI VIRI (iskanje v živo):'];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      lines.push(`[${i + 1}] ${it.title} (${it.url})\n${it.snippet}`);
    }
    return lines.join('\n\n').slice(0, MAX_SNIPPET_CHARS);
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}
