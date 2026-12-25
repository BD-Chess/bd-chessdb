/* Local 0-API Interactive SVG Route Visualizer (BD x AI Lab · 8Z TripOpti).
 * Renders Mercator-aspect-corrected geographic routes & planar EUC_2D benchmarks
 * directly in the browser with zero network requests, WCAG AA contrast in both
 * dark and light themes, directional leg arrows, scale bar, and optional
 * original-order comparison overlay. */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = text;
    return node;
  }

  function haversineKm(a, b) {
    const R = 6371.0088;
    const rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad;
    const dLon = (b.lon - a.lon) * rad;
    const lat1 = a.lat * rad, lat2 = b.lat * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
  }

  function niceScaleKm(rawKm) {
    if (!Number.isFinite(rawKm) || rawKm <= 0) return 1;
    const exp = Math.floor(Math.log10(rawKm));
    const base = Math.pow(10, exp);
    const frac = rawKm / base;
    const nice = frac >= 5 ? 5 : frac >= 2 ? 2 : 1;
    return nice * base;
  }

  function render(container, points, opts = {}) {
    if (!container) return;
    const pts = Array.isArray(points) ? points.filter(p => Number.isFinite(p?.lat) && Number.isFinite(p?.lon)) : [];
    container.replaceChildren();
    if (pts.length < 2) return;

    const roundTrip = !!opts.roundTrip;
    const planar = !!opts.planar;
    const showBaseline = !!opts.showBaseline && Array.isArray(opts.baselinePoints) && opts.baselinePoints.length === pts.length;
    const schedule = opts.schedule || null;
    const useMiles = !!opts.useMiles;
    const lang = opts.lang === 'sl' ? 'sl' : 'en';

    const W = 760, H = 440;
    const padL = 50, padR = 26, padT = 30, padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    // Aspect-corrected projection
    const coords = pts.map(p => planar && Number.isFinite(p.x) && Number.isFinite(p.y)
      ? { px: p.x, py: p.y }
      : { px: p.lon, py: p.lat });

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const c of coords) {
      if (c.px < minX) minX = c.px;
      if (c.px > maxX) maxX = c.px;
      if (c.py < minY) minY = c.py;
      if (c.py > maxY) maxY = c.py;
    }

    const midLat = planar ? 0 : (minY + maxY) / 2;
    const cosLat = planar ? 1 : Math.max(0.15, Math.cos(midLat * Math.PI / 180));
    const spanX = Math.max(1e-6, (maxX - minX) * cosLat);
    const spanY = Math.max(1e-6, maxY - minY);
    const scale = Math.min(plotW / spanX, plotH / spanY) * 0.90;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const project = (p) => {
      const rx = planar && Number.isFinite(p.x) ? p.x : p.lon;
      const ry = planar && Number.isFinite(p.y) ? p.y : p.lat;
      const x = padL + plotW / 2 + (rx - cx) * cosLat * scale;
      const y = padT + plotH / 2 - (ry - cy) * scale;
      return { x, y };
    };

    const projPts = pts.map(project);
    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      class: 'local-route-svg',
      role: 'img',
      'aria-label': lang === 'sl'
        ? `Lokalni zemljevid optimizirane poti (${pts.length} postankov)`
        : `Local map of optimized route (${pts.length} stops)`
    });

    const titleText = lang === 'sl'
      ? `Optimizirana pot · ${pts.length} postankov`
      : `Optimized route · ${pts.length} stops`;
    svg.appendChild(el('title', {}, titleText));

    // Defs: subtle glow + arrow marker
    const defs = el('defs');
    const marker = el('marker', {
      id: 'routeArrow', viewBox: '0 0 10 10', refX: 8, refY: 5,
      markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse'
    });
    marker.appendChild(el('path', { d: 'M 0 1.5 L 10 5 L 0 8.5 z', class: 'svg-arrow-head' }));
    defs.appendChild(marker);
    svg.appendChild(defs);

    // Background + graticule grid
    svg.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, class: 'svg-bg' }));
    const gridGroup = el('g', { class: 'svg-grid', 'aria-hidden': 'true' });
    for (let i = 0; i <= 4; i++) {
      const gx = padL + (plotW * i) / 4;
      const gy = padT + (plotH * i) / 4;
      gridGroup.appendChild(el('line', { x1: gx, y1: padT, x2: gx, y2: padT + plotH }));
      gridGroup.appendChild(el('line', { x1: padL, y1: gy, x2: padL + plotW, y2: gy }));
      if (!planar) {
        const latVal = cy + ((padT + plotH / 2 - gy) / scale);
        const lonVal = cx + ((gx - (padL + plotW / 2)) / (scale * cosLat));
        if (i === 0 || i === 2 || i === 4) {
          gridGroup.appendChild(el('text', { x: padL - 6, y: gy + 4, 'text-anchor': 'end', class: 'svg-axis-label' }, `${latVal.toFixed(2)}°`));
          gridGroup.appendChild(el('text', { x: gx, y: H - 14, 'text-anchor': 'middle', class: 'svg-axis-label' }, `${lonVal.toFixed(2)}°`));
        }
      }
    }
    svg.appendChild(gridGroup);

    // Optional original-order baseline overlay (dashed)
    if (showBaseline) {
      const baseProj = opts.baselinePoints.map(project);
      const baseSeq = roundTrip ? [...baseProj, baseProj[0]] : baseProj;
      const d = baseSeq.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
      svg.appendChild(el('path', { d, class: 'svg-baseline-path', fill: 'none' }));
    }

    // Optimized route segments
    const routeGroup = el('g', { class: 'svg-route-layer' });
    const dense = pts.length > 80;
    const seq = roundTrip ? [...projPts, projPts[0]] : projPts;
    if (dense) {
      const d = seq.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
      routeGroup.appendChild(el('path', { d, class: 'svg-route-path', fill: 'none' }));
    } else {
      for (let i = 0; i < seq.length - 1; i++) {
        const a = seq[i], b = seq[i + 1];
        const isReturn = roundTrip && i === seq.length - 2;
        const dx = b.x - a.x, dy = b.y - a.y;
        const distPx = Math.hypot(dx, dy);
        // Shorten line slightly for clean arrow placement on longer segments
        const mx = a.x + dx * 0.56, my = a.y + dy * 0.56;
        routeGroup.appendChild(el('line', {
          x1: a.x.toFixed(1), y1: a.y.toFixed(1),
          x2: b.x.toFixed(1), y2: b.y.toFixed(1),
          class: isReturn ? 'svg-route-path svg-return-leg' : 'svg-route-path'
        }));
        if (distPx > 32) {
          routeGroup.appendChild(el('line', {
            x1: a.x.toFixed(1), y1: a.y.toFixed(1),
            x2: mx.toFixed(1), y2: my.toFixed(1),
            class: 'svg-arrow-guide',
            'marker-end': 'url(#routeArrow)'
          }));
        }
      }
    }
    svg.appendChild(routeGroup);

    // Stop markers
    const markersGroup = el('g', { class: 'svg-markers-layer' });
    const tooltip = document.createElement('div');
    tooltip.className = 'local-map-tooltip';
    tooltip.hidden = true;
    tooltip.setAttribute('role', 'status');

    pts.forEach((p, idx) => {
      const pt = projPts[idx];
      const leg = schedule?.legs?.[idx];
      const isStart = idx === 0;
      const isEnd = !roundTrip && idx === pts.length - 1;
      const violated = !!leg?.violated;
      const r = dense ? (isStart ? 5 : 2.3) : (isStart || isEnd ? 11 : 9.5);

      const g = el('g', {
        class: `svg-stop ${isStart ? 'is-start' : isEnd ? 'is-end' : ''} ${violated ? 'is-violated' : ''}`,
        tabindex: dense ? null : '0',
        role: dense ? null : 'button',
        'aria-label': `#${idx + 1} ${p.name}${violated ? ' (window late)' : ''}`
      });

      if (violated && !dense) {
        g.appendChild(el('circle', { cx: pt.x.toFixed(1), cy: pt.y.toFixed(1), r: r + 4.5, class: 'svg-violation-ring' }));
      }
      g.appendChild(el('circle', { cx: pt.x.toFixed(1), cy: pt.y.toFixed(1), r, class: 'svg-stop-dot' }));

      if (!dense) {
        g.appendChild(el('text', {
          x: pt.x.toFixed(1), y: (pt.y + 3.5).toFixed(1),
          'text-anchor': 'middle', class: 'svg-stop-num'
        }, String(idx + 1)));

        if (pts.length <= 18) {
          const shortName = p.name.length > 22 ? p.name.slice(0, 20) + '…' : p.name;
          const labelY = pt.y - r - 5 < padT + 10 ? pt.y + r + 13 : pt.y - r - 5;
          g.appendChild(el('text', {
            x: pt.x.toFixed(1), y: labelY.toFixed(1),
            'text-anchor': 'middle', class: 'svg-stop-label'
          }, shortName));
        }

        const showTip = () => {
          const bits = [`#${idx + 1} ${p.name}`];
          if (isStart) bits.push('START');
          else if (isEnd) bits.push(lang === 'sl' ? 'KONEC' : 'END');
          if (p.priority === 1) bits.push('P1');
          else if (p.priority === 3) bits.push('P3');
          if (leg && globalThis.TripIO) {
            bits.push(`ETA ${TripIO.formatMinutes(leg.arrivalMin)}`);
            if (leg.violated) bits.push(lang === 'sl' ? `⚠ zamuda +${Math.round(leg.lateMin)} min` : `⚠ late +${Math.round(leg.lateMin)} min`);
          }
          if (!planar) bits.push(`${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`);
          tooltip.textContent = bits.join(' · ');
          tooltip.hidden = false;
        };
        const hideTip = () => { tooltip.hidden = true; };
        g.addEventListener('mouseenter', showTip);
        g.addEventListener('focus', showTip);
        g.addEventListener('mouseleave', hideTip);
        g.addEventListener('blur', hideTip);
        g.addEventListener('click', () => {
          showTip();
          if (typeof opts.onStopSelect === 'function') opts.onStopSelect(idx, p);
        });
      }
      markersGroup.appendChild(g);
    });
    svg.appendChild(markersGroup);

    // Compass (N) & Scale bar
    const hud = el('g', { class: 'svg-hud', 'aria-hidden': 'true' });
    hud.appendChild(el('text', { x: W - 20, y: 24, 'text-anchor': 'middle', class: 'svg-compass' }, 'N ↑'));
    if (!planar) {
      const leftLon = cx - (plotW / 2) / (scale * cosLat);
      const rightLon = cx + (plotW / 2) / (scale * cosLat);
      const totalKmAcross = haversineKm({ lat: midLat, lon: leftLon }, { lat: midLat, lon: rightLon });
      const targetBarKm = niceScaleKm(totalKmAcross * 0.22);
      const barPx = Math.max(40, Math.min(180, (targetBarKm / Math.max(1e-6, totalKmAcross)) * plotW));
      const barX = padL + 10, barY = H - 22;
      hud.appendChild(el('line', { x1: barX, y1: barY, x2: barX + barPx, y2: barY, class: 'svg-scale-bar' }));
      hud.appendChild(el('line', { x1: barX, y1: barY - 4, x2: barX, y2: barY + 4, class: 'svg-scale-bar' }));
      hud.appendChild(el('line', { x1: barX + barPx, y1: barY - 4, x2: barX + barPx, y2: barY + 4, class: 'svg-scale-bar' }));
      const labelVal = useMiles ? `${(targetBarKm * 0.621371).toFixed(targetBarKm < 2 ? 1 : 0)} mi`
        : (targetBarKm < 1 ? `${Math.round(targetBarKm * 1000)} m` : `${targetBarKm} km`);
      hud.appendChild(el('text', { x: barX + barPx + 8, y: barY + 4, class: 'svg-scale-text' }, labelVal));
    } else {
      hud.appendChild(el('text', { x: padL + 10, y: H - 18, class: 'svg-scale-text' }, 'EUC_2D'));
    }
    svg.appendChild(hud);

    container.appendChild(svg);
    container.appendChild(tooltip);
  }

  globalThis.TripLocalMap = Object.freeze({ render });
})();
