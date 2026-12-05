// Daily-quota circuit breaker + password fallback for /local-ai/ GGUF model mirrors (BD × AI Lab, 2026-12-05).
// Allows up to DAILY_LIMIT (default 20) public redirects per mirror per UTC day, then automatically switches
// to BD owner-password unlock (verifyOwner from mdlxdcc-guide/access.mjs) and raises an alarm flag for monitoring.
import { createHash, timingSafeEqual } from 'node:crypto';

export const DEFAULT_DAILY_LIMIT = 20;
export const MIRRORS = Object.freeze({
  gdrive: 'https://drive.google.com/drive/folders/1xk5LUlcS0yJhVbeaOAHsuGJVQ7-i0t2N',
  onedrive: 'https://1drv.ms/f/c/69a4b739154c6d2e/IgCV0anMOqjVS6eOm2Wfm-OsATD8AXrpy9KApFqE4A6NnSQ',
});

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Pragma': 'no-cache',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE_HEADERS },
  });
}

function utcDayKey(ms) {
  return 'day/' + new Date(ms).toISOString().slice(0, 10);
}

function lockedHtml(mirror, limit) {
  const label = mirror === 'onedrive' ? 'OneDrive' : 'Google Drive';
  const safeMirror = mirror === 'onedrive' ? 'onedrive' : 'gdrive';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>AI8 Local Models · Access Gate (${label})</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#070d18; color:#e7eef9; font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif; padding:20px; }
  .box { width:min(460px,100%); background:#0e1729; border:1px solid rgba(110,212,255,.32); border-radius:14px; padding:24px; box-shadow:0 18px 48px rgba(0,0,0,.45); }
  h1 { margin:0 0 10px; font-size:1.25rem; color:#6ed4ff; }
  p { margin:0 0 12px; color:#a5b6cf; }
  label { display:block; font-size:.9rem; margin:14px 0 6px; color:#d7e3f5; }
  input { width:100%; box-sizing:border-box; padding:11px 12px; border-radius:9px; border:1px solid rgba(148,179,255,.28); background:#070d18; color:#e7eef9; font-size:16px; }
  button { margin-top:12px; width:100%; padding:11px 14px; border:0; border-radius:9px; background:#22d3ee; color:#04131c; font-weight:700; font-size:15px; cursor:pointer; }
  button:disabled { opacity:.5; cursor:default; }
  .msg { margin-top:10px; min-height:1.4em; font-size:.9rem; color:#fbbf24; }
  .back { display:inline-block; margin-top:14px; color:#6ed4ff; text-decoration:none; font-size:.9rem; }
</style>
</head>
<body>
  <main class="box">
    <h1>${label} · Daily Open Limit Reached</h1>
    <p>Today’s open download quota (${limit}/day) for this mirror has been reached to protect cloud bandwidth. Enter the access password to continue, or try the other mirror on <a href="/local-ai/#downloads" style="color:#6ed4ff">/local-ai/</a>.</p>
    <p>Današnja odprta kvota prenosov (${limit}/dan) za to ogledalo je dosežena. Za nadaljevanje vnesi geslo ali uporabi drugo ogledalo na strani <a href="/local-ai/#downloads" style="color:#6ed4ff">/local-ai/</a>.</p>
    <form id="f">
      <label for="pw">Password / Geslo</label>
      <input id="pw" type="password" autocomplete="current-password" required autofocus>
      <button id="btn" type="submit">Unlock mirror / Odkleni prenos</button>
      <div class="msg" id="msg" role="status"></div>
    </form>
    <a class="back" href="/local-ai/#downloads">← Back to /local-ai/</a>
  </main>
  <script>
    const f = document.getElementById('f'), pw = document.getElementById('pw'), btn = document.getElementById('btn'), msg = document.getElementById('msg');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      btn.disabled = true; msg.textContent = 'Checking… / Preverjam…';
      try {
        const res = await fetch('/api/local-ai-mirror', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mirror: '${safeMirror}', password: pw.value }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.url) {
          msg.textContent = 'Unlocked — redirecting… / Odklenjeno — preusmerjam…';
          location.href = data.url;
          return;
        }
        msg.textContent = 'Invalid password / Napačno geslo.';
      } catch {
        msg.textContent = 'Network error / Omrežna napaka.';
      } finally {
        btn.disabled = false;
      }
    });
  </script>
</body>
</html>`;
}

export function createLocalAiMirror({
  store,
  verifyOwner,
  readTokenSha256 = '',
  dailyLimit = DEFAULT_DAILY_LIMIT,
  mirrors = MIRRORS,
  now = () => Date.now(),
}) {
  const limit = Number.isFinite(Number(dailyLimit)) && Number(dailyLimit) >= 1
    ? Math.floor(Number(dailyLimit))
    : DEFAULT_DAILY_LIMIT;

  function authorizedStatus(req) {
    const want = String(readTokenSha256 || '').trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(want)) return false;
    const m = /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(req.headers.get('authorization') || '');
    if (!m) return false;
    const have = createHash('sha256').update(m[1], 'utf8').digest();
    return timingSafeEqual(have, Buffer.from(want, 'hex'));
  }

  async function loadDay(ms) {
    const key = utcDayKey(ms);
    const existing = await store.get(key, { type: 'json' });
    if (existing && typeof existing === 'object') return { key, state: existing };
    return {
      key,
      state: {
        v: 1,
        date: new Date(ms).toISOString().slice(0, 10),
        gdrive: 0,
        onedrive: 0,
        total: 0,
        alarm: false,
        alarmAt: null,
        alarmMirrors: [],
      },
    };
  }

  return async function handler(req) {
    const url = new URL(req.url);

    if (req.method === 'GET' && url.searchParams.get('status') === '1') {
      const { state } = await loadDay(now());
      const locked = {
        gdrive: (state.gdrive || 0) >= limit,
        onedrive: (state.onedrive || 0) >= limit,
      };
      if (authorizedStatus(req)) {
        return json({
          ok: true,
          date: state.date,
          limit,
          counts: { gdrive: state.gdrive || 0, onedrive: state.onedrive || 0, total: state.total || 0 },
          locked,
          alarm: !!state.alarm,
          alarmAt: state.alarmAt || null,
          alarmMirrors: Array.isArray(state.alarmMirrors) ? state.alarmMirrors : [],
        });
      }
      return json({
        ok: true,
        date: state.date,
        limit,
        locked,
        alarm: !!state.alarm,
      });
    }

    if (req.method === 'GET') {
      const mirror = String(url.searchParams.get('mirror') || '').toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(mirrors, mirror)) {
        return json({ ok: false, error: 'unknown_mirror' }, 400);
      }
      const t = now();
      const { key, state } = await loadDay(t);
      const count = Number(state[mirror] || 0);
      if (count >= limit) {
        if (!state.alarm) {
          state.alarm = true;
          state.alarmAt = new Date(t).toISOString();
        }
        if (!Array.isArray(state.alarmMirrors)) state.alarmMirrors = [];
        if (!state.alarmMirrors.includes(mirror)) state.alarmMirrors.push(mirror);
        await store.setJSON(key, state);
        return new Response(lockedHtml(mirror, limit), {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8', ...NO_STORE_HEADERS },
        });
      }

      state[mirror] = count + 1;
      state.total = Number(state.total || 0) + 1;
      if (state[mirror] >= limit) {
        if (!state.alarm) {
          state.alarm = true;
          state.alarmAt = new Date(t).toISOString();
        }
        if (!Array.isArray(state.alarmMirrors)) state.alarmMirrors = [];
        if (!state.alarmMirrors.includes(mirror)) state.alarmMirrors.push(mirror);
      }
      await store.setJSON(key, state);
      return new Response(null, {
        status: 302,
        headers: { Location: mirrors[mirror], ...NO_STORE_HEADERS },
      });
    }

    if (req.method === 'POST') {
      const origin = req.headers.get('origin');
      if (origin && origin !== url.origin) return json({ ok: false, error: 'origin' }, 403);
      if (!req.headers.get('content-type')?.startsWith('application/json')) {
        return json({ ok: false, error: 'content_type' }, 415);
      }
      const raw = await req.text();
      if (raw.length > 2048) return json({ ok: false, error: 'size' }, 413);
      let body;
      try { body = JSON.parse(raw); } catch { return json({ ok: false, error: 'json' }, 400); }
      const mirror = String(body?.mirror || '').toLowerCase();
      const password = typeof body?.password === 'string' ? body.password : '';
      if (!Object.prototype.hasOwnProperty.call(mirrors, mirror) || !password || password.length > 512) {
        return json({ ok: false, error: 'invalid_input' }, 400);
      }
      let ok = false;
      try { ok = !!(await verifyOwner(password)); } catch { return json({ ok: false, error: 'auth_unavailable' }, 503); }
      if (!ok) return json({ ok: false, error: 'invalid_password' }, 401);
      return json({ ok: true, mirror, url: mirrors[mirror] });
    }

    return json({ ok: false, error: 'method_not_allowed' }, 405);
  };
}
