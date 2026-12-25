/* Local 0-API Import / Export (GPX 1.1, JSON, GeoJSON, TXT), Hash/Query Share URL Codec,
 * and API-Free Navigation Link Builders (Google Maps, OpenStreetMap, Apple Maps). */
(() => {
  'use strict';

  function xmlEscape(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function formatMinutes(min) {
    if (!Number.isFinite(min)) return '';
    const wrapped = ((Math.round(min) % 1440) + 1440) % 1440;
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function parseMinutes(str) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(str || '').trim());
    if (!m) return null;
    const h = Number(m[1]), mm = Number(m[2]);
    if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
    return h * 60 + mm;
  }

  function compactCoord(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value ?? '').trim();
    return (Math.round(n * 1e6) / 1e6).toString();
  }

  function validCoord(lat, lon) {
    return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  }

  /* Format a single stop object back to canonical Trip Editor syntax. */
  function stopToLine(stop) {
    if (!stop || typeof stop !== 'object') return '';
    const name = String(stop.name || stop.title || 'Point').replace(/[\r\n|]+/g, ' ').trim() || 'Point';
    const parts = [];
    if (validCoord(Number(stop.lat), Number(stop.lon))) {
      parts.push(`${name} | ${compactCoord(stop.lat)}, ${compactCoord(stop.lon)}`);
    } else {
      parts.push(name);
    }
    if (Number.isFinite(stop.twStart) && Number.isFinite(stop.twEnd)) {
      parts.push(`@${formatMinutes(stop.twStart)}-${formatMinutes(stop.twEnd)}`);
    } else if (Number.isFinite(stop.twStart)) {
      parts.push(`@${formatMinutes(stop.twStart)}-23:59`);
    } else if (Number.isFinite(stop.twEnd)) {
      parts.push(`@00:00-${formatMinutes(stop.twEnd)}`);
    }
    if (Number.isFinite(stop.dwellMin) && stop.dwellMin > 0) {
      parts.push(`~${Math.round(stop.dwellMin)}m`);
    }
    if (stop.priority === 1 || stop.priority === 3) {
      parts.push(`P${stop.priority}`);
    }
    if (stop.isStart || stop.start) parts.push('START');
    else if (stop.isEnd || stop.end) parts.push('END');
    return parts.join(' ');
  }

  /* Export optimized route to standards-compliant GPX 1.1 (wpt + rte + trk). */
  function toGPX(points, opts = {}) {
    if (!Array.isArray(points) || !points.length) throw new Error('No route to export.');
    const roundTrip = !!opts.roundTrip;
    const routeName = opts.name || '8Z TripOpti Route';
    const descParts = [
      'Generated locally by 8Z Trip Optimizer (BD x AI Lab)',
      opts.algorithm ? `Method: ${opts.algorithm}` : '',
      Number.isFinite(opts.totalKm) ? `Distance: ${opts.totalKm.toFixed(2)} km (${opts.metric === 'road' ? 'road table' : 'Haversine straight-line'})` : ''
    ].filter(Boolean);
    const nowIso = new Date().toISOString();

    const seq = points.slice();
    if (roundTrip && seq.length > 1) seq.push(seq[0]);

    const wpts = points.map((p, idx) => {
      const tags = [`#${idx + 1}`];
      if (p.priority === 1 || p.priority === 3) tags.push(`P${p.priority}`);
      if (Number.isFinite(p.twStart) && Number.isFinite(p.twEnd)) {
        tags.push(`Window ${formatMinutes(p.twStart)}-${formatMinutes(p.twEnd)}`);
      }
      const leg = opts.schedule?.legs?.[idx];
      if (leg) {
        tags.push(`ETA ${formatMinutes(leg.arrivalMin)}`);
        if (leg.violated) tags.push(`LATE +${Math.round(leg.lateMin)} min`);
      }
      return `  <wpt lat="${Number(p.lat).toFixed(6)}" lon="${Number(p.lon).toFixed(6)}">\n` +
        `    <name>${xmlEscape(p.name)}</name>\n` +
        `    <desc>${xmlEscape(tags.join(' | '))}</desc>\n` +
        `  </wpt>`;
    }).join('\n');

    const rtepts = seq.map((p, idx) =>
      `    <rtept lat="${Number(p.lat).toFixed(6)}" lon="${Number(p.lon).toFixed(6)}"><name>${xmlEscape(idx === points.length ? `${p.name} (Return)` : p.name)}</name></rtept>`
    ).join('\n');

    const trkpts = seq.map(p =>
      `      <trkpt lat="${Number(p.lat).toFixed(6)}" lon="${Number(p.lon).toFixed(6)}"></trkpt>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<gpx version="1.1" creator="8Z Trip Optimizer" xmlns="http://www.topografix.com/GPX/1/1">\n` +
      `  <metadata>\n` +
      `    <name>${xmlEscape(routeName)}</name>\n` +
      `    <desc>${xmlEscape(descParts.join(' · '))}</desc>\n` +
      `    <time>${xmlEscape(nowIso)}</time>\n` +
      `  </metadata>\n` +
      `${wpts}\n` +
      `  <rte>\n` +
      `    <name>${xmlEscape(routeName)}</name>\n` +
      `${rtepts}\n` +
      `  </rte>\n` +
      `  <trk>\n` +
      `    <name>${xmlEscape(routeName)}</name>\n` +
      `    <trkseg>\n` +
      `${trkpts}\n` +
      `    </trkseg>\n` +
      `  </trk>\n` +
      `</gpx>\n`;
  }

  /* Parse GPX 1.0/1.1 XML into canonical Trip Editor text. */
  function fromGPX(xmlText) {
    const raw = String(xmlText || '').trim();
    if (!raw || !/<gpx[\s>]/i.test(raw)) throw new Error('Not a valid GPX file.');
    const extracted = [];

    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(raw, 'application/xml');
      if (doc.querySelector('parsererror')) throw new Error('GPX XML could not be parsed.');
      let nodes = Array.from(doc.getElementsByTagName('wpt'));
      if (!nodes.length) nodes = Array.from(doc.getElementsByTagName('rtept'));
      if (!nodes.length) nodes = Array.from(doc.getElementsByTagName('trkpt'));
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        const lat = Number(el.getAttribute('lat'));
        const lon = Number(el.getAttribute('lon'));
        if (!validCoord(lat, lon)) continue;
        const nameEl = el.getElementsByTagName('name')[0];
        const name = (nameEl?.textContent || '').trim() || `Waypoint ${extracted.length + 1}`;
        extracted.push({ name, lat, lon });
      }
    } else {
      // Lightweight fallback for non-DOM environments (Node unit tests)
      const tagPreference = ['wpt', 'rtept', 'trkpt'];
      for (const tag of tagPreference) {
        const re = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>|<${tag}\\b([^>]*)\\/>`, 'gi');
        let m;
        while ((m = re.exec(raw)) !== null) {
          const attrs = m[1] || m[3] || '';
          const body = m[2] || '';
          const latM = /\blat\s*=\s*["']([^"']+)["']/i.exec(attrs);
          const lonM = /\blon\s*=\s*["']([^"']+)["']/i.exec(attrs);
          const lat = latM ? Number(latM[1]) : NaN;
          const lon = lonM ? Number(lonM[1]) : NaN;
          if (!validCoord(lat, lon)) continue;
          const nameM = /<name>([\s\S]*?)<\/name>/i.exec(body);
          const unesc = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
          const name = nameM ? unesc(nameM[1].trim()) : `Waypoint ${extracted.length + 1}`;
          extracted.push({ name, lat, lon });
        }
        if (extracted.length) break;
      }
    }

    if (extracted.length < 2) throw new Error('GPX contains fewer than 2 valid waypoints.');
    // Avoid duplicating closing point if identical to first point in round-trip GPX
    const first = extracted[0], last = extracted[extracted.length - 1];
    if (extracted.length > 2 && Math.abs(first.lat - last.lat) < 1e-6 && Math.abs(first.lon - last.lon) < 1e-6) {
      extracted.pop();
    }
    const lines = ['# Imported from GPX', ...extracted.map((p, i) => stopToLine({ ...p, isStart: i === 0 }))];
    return { text: lines.join('\n'), stops: extracted };
  }

  /* Export full trip state to versioned JSON. */
  function toJSON(payload) {
    const out = {
      schema: '8z-trip-v2',
      exportedAt: new Date().toISOString(),
      options: {
        mode: payload.mode || 'DRIVING',
        roundTrip: payload.roundTrip !== false,
        direct: payload.direct !== false,
        departMin: Number.isFinite(payload.departMin) ? payload.departMin : 480
      },
      metrics: payload.metrics || null,
      editorText: String(payload.editorText || ''),
      stops: (payload.stops || []).map((p, idx) => ({
        order: idx + 1,
        name: p.name,
        lat: Number.isFinite(p.lat) ? Number(p.lat.toFixed(6)) : null,
        lon: Number.isFinite(p.lon) ? Number(p.lon.toFixed(6)) : null,
        isStart: !!p.isStart,
        isEnd: !!p.isEnd,
        twStart: Number.isFinite(p.twStart) ? formatMinutes(p.twStart) : null,
        twEnd: Number.isFinite(p.twEnd) ? formatMinutes(p.twEnd) : null,
        dwellMin: Number.isFinite(p.dwellMin) ? p.dwellMin : null,
        priority: p.priority ?? null
      }))
    };
    return JSON.stringify(out, null, 2);
  }

  /* Import JSON (8z-trip-v2, GeoJSON FeatureCollection, or plain stop array). */
  function fromJSON(jsonText) {
    let data;
    try { data = JSON.parse(String(jsonText || '')); }
    catch (_) { throw new Error('Invalid JSON file.'); }
    if (!data || typeof data !== 'object') throw new Error('Invalid JSON trip structure.');

    const options = {};
    if (data.options && typeof data.options === 'object') {
      if (['DRIVING', 'WALKING'].includes(data.options.mode)) options.mode = data.options.mode;
      if (typeof data.options.roundTrip === 'boolean') options.roundTrip = data.options.roundTrip;
      if (typeof data.options.direct === 'boolean') options.direct = data.options.direct;
      if (Number.isFinite(data.options.departMin)) options.departMin = data.options.departMin;
    }

    if (typeof data.editorText === 'string' && data.editorText.trim()) {
      return { text: data.editorText.trim(), options };
    }

    let rawStops = null;
    if (data.type === 'FeatureCollection' && Array.isArray(data.features)) {
      rawStops = data.features
        .filter(f => f?.geometry?.type === 'Point' && Array.isArray(f.geometry.coordinates))
        .map((f, i) => ({
          name: f.properties?.name || f.properties?.title || `Point ${i + 1}`,
          lon: Number(f.geometry.coordinates[0]),
          lat: Number(f.geometry.coordinates[1]),
          priority: f.properties?.priority ?? null,
          isStart: i === 0
        }));
    } else if (Array.isArray(data.stops)) {
      rawStops = data.stops;
    } else if (Array.isArray(data)) {
      rawStops = data;
    }

    if (!rawStops || rawStops.length < 2) throw new Error('JSON must contain at least 2 stops.');
    const lines = ['# Imported from JSON'];
    rawStops.forEach((s, idx) => {
      if (typeof s === 'string') { lines.push(s); return; }
      const twStart = typeof s.twStart === 'string' ? parseMinutes(s.twStart) : (Number.isFinite(s.twStart) ? s.twStart : null);
      const twEnd = typeof s.twEnd === 'string' ? parseMinutes(s.twEnd) : (Number.isFinite(s.twEnd) ? s.twEnd : null);
      lines.push(stopToLine({
        name: s.name || s.title || s.label || `Stop ${idx + 1}`,
        lat: s.lat ?? s.latitude,
        lon: s.lon ?? s.lng ?? s.longitude,
        isStart: s.isStart ?? s.start ?? (idx === 0 && !rawStops.some(x => x?.isStart || x?.start)),
        isEnd: !!(s.isEnd ?? s.end),
        twStart, twEnd,
        dwellMin: Number.isFinite(s.dwellMin) ? s.dwellMin : null,
        priority: s.priority === 1 || s.priority === 3 ? s.priority : null
      }));
    });
    return { text: lines.join('\n'), options };
  }

  /* Auto-detect and parse uploaded TXT, GPX, or JSON / GeoJSON file. */
  function importAny(content, filename = '') {
    const trimmed = String(content || '').trim();
    if (!trimmed) throw new Error('Selected file is empty.');
    const lower = String(filename || '').toLowerCase();
    if (lower.endsWith('.gpx') || /<gpx[\s>]/i.test(trimmed)) {
      return { format: 'gpx', ...fromGPX(trimmed) };
    }
    if (lower.endsWith('.json') || lower.endsWith('.geojson') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return { format: 'json', ...fromJSON(trimmed) };
    }
    return { format: 'txt', text: trimmed, options: {} };
  }

  /* Zero-server shareable URL state codec (Base64URL UTF-8 in URL #trip= hash). */
  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(b64u) {
    const b64 = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    let bytes;
    if (typeof atob === 'function') {
      const bin = atob(b64 + pad);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } else {
      bytes = new Uint8Array(Buffer.from(b64 + pad, 'base64'));
    }
    return new TextDecoder().decode(bytes);
  }

  function encodeShareHash(state) {
    const payload = {
      v: 2,
      t: String(state.text || '').trim(),
      rt: state.roundTrip !== false ? 1 : 0,
      m: state.mode === 'WALKING' ? 'W' : 'D',
      d: state.direct === false ? 0 : 1,
      dep: Number.isFinite(state.departMin) ? Math.round(state.departMin) : 480
    };
    return '#trip=' + toBase64Url(JSON.stringify(payload));
  }

  function decodeShareUrl(urlOrLocation) {
    const hash = String(urlOrLocation?.hash || '');
    const search = String(urlOrLocation?.search || '');
    if (hash.startsWith('#trip=')) {
      const raw = hash.slice(6);
      try {
        const parsed = JSON.parse(fromBase64Url(raw));
        if (parsed && typeof parsed.t === 'string' && parsed.t.trim()) {
          return {
            source: 'hash',
            text: parsed.t,
            roundTrip: parsed.rt !== 0,
            mode: parsed.m === 'W' ? 'WALKING' : 'DRIVING',
            direct: parsed.d !== 0,
            departMin: Number.isFinite(parsed.dep) ? parsed.dep : 480
          };
        }
      } catch (_) {
        try {
          const decoded = decodeURIComponent(raw);
          if (decoded.trim()) return { source: 'hash-raw', text: decoded };
        } catch (__) {}
      }
    }
    const params = new URLSearchParams(search);
    if (params.has('trip')) {
      const text = params.get('trip');
      if (text && text.trim()) return { source: 'query', text };
    }
    return null;
  }

  /* Build API-free OpenStreetMap route URLs (split into safe segments of <= 12 stops). */
  function buildOsmLegLinks(points, roundTrip, mode) {
    if (!Array.isArray(points) || points.length < 2) return [];
    const engine = mode === 'WALKING' ? 'fossgis_osrm_foot' : 'fossgis_osrm_car';
    const seq = points.slice();
    if (roundTrip && seq.length > 1) seq.push(seq[0]);
    const links = [];
    let i = 0;
    while (i < seq.length - 1) {
      const j = Math.min(seq.length - 1, i + 11);
      const segment = seq.slice(i, j + 1);
      const routeParam = segment.map(p => `${Number(p.lat).toFixed(6)},${Number(p.lon).toFixed(6)}`).join(';');
      links.push({
        label: `OSM Leg ${links.length + 1} (${segment.length} stops)`,
        url: `https://www.openstreetmap.org/directions?engine=${engine}&route=${encodeURIComponent(routeParam)}`
      });
      i = j;
    }
    return links;
  }

  function buildOsmPointLink(from, to, mode) {
    const engine = mode === 'WALKING' ? 'fossgis_osrm_foot' : 'fossgis_osrm_car';
    if (!from) {
      return `https://www.openstreetmap.org/?mlat=${Number(to.lat).toFixed(6)}&mlon=${Number(to.lon).toFixed(6)}#map=15/${Number(to.lat).toFixed(6)}/${Number(to.lon).toFixed(6)}`;
    }
    const routeParam = `${Number(from.lat).toFixed(6)},${Number(from.lon).toFixed(6)};${Number(to.lat).toFixed(6)},${Number(to.lon).toFixed(6)}`;
    return `https://www.openstreetmap.org/directions?engine=${engine}&route=${encodeURIComponent(routeParam)}`;
  }

  const api = Object.freeze({
    xmlEscape,
    formatMinutes,
    parseMinutes,
    stopToLine,
    toGPX,
    fromGPX,
    toJSON,
    fromJSON,
    importAny,
    encodeShareHash,
    decodeShareUrl,
    buildOsmLegLinks,
    buildOsmPointLink
  });

  globalThis.TripIO = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
