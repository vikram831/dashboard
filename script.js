(() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;
  const css = getComputedStyle(root);
  const token = (name) => css.getPropertyValue(name).trim();

  /* ---------------------------------------------------------
     Seeded RNG so numbers stay stable across reloads
  --------------------------------------------------------- */
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------------------------------------------------
     Data generation per date range
  --------------------------------------------------------- */
  function buildSeries(days, seed, base, trend, volatility) {
    const rand = mulberry32(seed);
    const out = [];
    let v = base;
    for (let i = 0; i < days; i++) {
      const weekday = i % 7;
      const weekendDip = (weekday === 5 || weekday === 6) ? 0.88 : 1;
      v = v + trend + (rand() - 0.5) * volatility;
      v = Math.max(v, base * 0.3);
      out.push(Math.round(v * weekendDip));
    }
    return out;
  }

  function buildData(days) {
    const revenueThis = buildSeries(days, 11, 7200, 22, 900);
    const revenueLast = buildSeries(days, 42, 6300, 14, 800);
    return { revenueThis, revenueLast };
  }

  function fmtCompact(n) {
    if (Math.abs(n) >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M';
    if (Math.abs(n) >= 1_000) return '$' + (n / 1000).toFixed(1) + 'K';
    return '$' + n.toFixed(0);
  }
  function fmtDate(d) {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  /* ---------------------------------------------------------
     Sparklines (stat tiles)
  --------------------------------------------------------- */
  function drawSparkline(svg, values, color) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const w = 120, h = 36, pad = 3;
    const min = Math.min(...values), max = Math.max(...values);
    const span = (max - min) || 1;
    const stepX = (w - pad * 2) / (values.length - 1);
    const pts = values.map((v, i) => {
      const x = pad + i * stepX;
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return [x, y];
    });

    const areaPath = document.createElementNS(SVGNS, 'path');
    let d = `M ${pts[0][0]} ${h} `;
    pts.forEach(p => d += `L ${p[0]} ${p[1]} `);
    d += `L ${pts[pts.length - 1][0]} ${h} Z`;
    areaPath.setAttribute('d', d);
    areaPath.setAttribute('fill', color);
    areaPath.setAttribute('opacity', '0.1');
    svg.appendChild(areaPath);

    const linePath = document.createElementNS(SVGNS, 'path');
    let ld = `M ${pts[0][0]} ${pts[0][1]} `;
    pts.forEach(p => ld += `L ${p[0]} ${p[1]} `);
    linePath.setAttribute('d', ld);
    linePath.setAttribute('fill', 'none');
    linePath.setAttribute('stroke', color);
    linePath.setAttribute('stroke-width', '2');
    linePath.setAttribute('stroke-linecap', 'round');
    linePath.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(linePath);

    const dot = document.createElementNS(SVGNS, 'circle');
    const last = pts[pts.length - 1];
    dot.setAttribute('cx', last[0]);
    dot.setAttribute('cy', last[1]);
    dot.setAttribute('r', 3);
    dot.setAttribute('fill', color);
    dot.setAttribute('stroke', token('--surface-1'));
    dot.setAttribute('stroke-width', '2');
    svg.appendChild(dot);
  }

  function renderStatTiles(days) {
    const rand = mulberry32(days * 7 + 3);
    const mk = (n, vol) => Array.from({ length: 12 }, () => n + (rand() - 0.5) * vol);

    drawSparkline(document.getElementById('sparkRev'), mk(70, 30), token('--series-1'));
    drawSparkline(document.getElementById('sparkOrd'), mk(60, 26), token('--series-1'));
    drawSparkline(document.getElementById('sparkCvr'), mk(50, 14), token('--series-8'));
    drawSparkline(document.getElementById('sparkAov'), mk(65, 20), token('--series-1'));
    drawSparkline(document.getElementById('sparkRoas'), mk(58, 18), token('--series-1'));

    const totalRev = 7200 * days + days * days * 11;
    document.getElementById('revValue').textContent = fmtCompact(totalRev);
    document.getElementById('ordValue').textContent = Math.round(totalRev / 69).toLocaleString();
  }

  /* ---------------------------------------------------------
     Revenue chart (line + area, dual series, crosshair tooltip)
  --------------------------------------------------------- */
  function renderRevenueChart(days) {
    const svg = document.getElementById('revenueChart');
    const tooltip = document.getElementById('revenueTooltip');
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const W = 640, H = 260;
    const padL = 44, padR = 12, padT = 16, padB = 28;
    const plotW = W - padL - padR, plotH = H - padT - padB;

    const { revenueThis, revenueLast } = buildData(days);
    const allVals = revenueThis.concat(revenueLast);
    const maxV = Math.ceil(Math.max(...allVals) / 1000) * 1000;
    const minV = 0;

    const xForI = (i) => padL + (i / (days - 1)) * plotW;
    const yForV = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

    const gGrid = document.createElementNS(SVGNS, 'g');
    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const val = (maxV / ticks) * t;
      const y = yForV(val);
      const line = document.createElementNS(SVGNS, 'line');
      line.setAttribute('x1', padL); line.setAttribute('x2', W - padR);
      line.setAttribute('y1', y); line.setAttribute('y2', y);
      line.setAttribute('stroke', token('--grid-line'));
      line.setAttribute('stroke-width', '1');
      gGrid.appendChild(line);

      const label = document.createElementNS(SVGNS, 'text');
      label.setAttribute('x', padL - 8);
      label.setAttribute('y', y + 4);
      label.setAttribute('text-anchor', 'end');
      label.setAttribute('font-size', '10.5');
      label.setAttribute('fill', token('--text-muted'));
      label.textContent = fmtCompact(val);
      gGrid.appendChild(label);
    }
    svg.appendChild(gGrid);

    function seriesPath(values, color, opacity) {
      const pts = values.map((v, i) => [xForI(i), yForV(v)]);
      const area = document.createElementNS(SVGNS, 'path');
      let d = `M ${pts[0][0]} ${padT + plotH} `;
      pts.forEach(p => d += `L ${p[0]} ${p[1]} `);
      d += `L ${pts[pts.length - 1][0]} ${padT + plotH} Z`;
      area.setAttribute('d', d);
      area.setAttribute('fill', color);
      area.setAttribute('opacity', opacity);
      svg.appendChild(area);

      const line = document.createElementNS(SVGNS, 'path');
      let ld = `M ${pts[0][0]} ${pts[0][1]} `;
      pts.forEach(p => ld += `L ${p[0]} ${p[1]} `);
      line.setAttribute('d', ld);
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '2');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(line);
      return pts;
    }

    seriesPath(revenueLast, token('--series-6'), 0.06);
    const ptsThis = seriesPath(revenueThis, token('--series-1'), 0.1);

    const lastPt = ptsThis[ptsThis.length - 1];
    const endDot = document.createElementNS(SVGNS, 'circle');
    endDot.setAttribute('cx', lastPt[0]);
    endDot.setAttribute('cy', lastPt[1]);
    endDot.setAttribute('r', 4);
    endDot.setAttribute('fill', token('--series-1'));
    endDot.setAttribute('stroke', token('--surface-1'));
    endDot.setAttribute('stroke-width', '2');
    svg.appendChild(endDot);

    // x-axis labels (start / mid / end)
    const today = new Date();
    [0, Math.floor((days - 1) / 2), days - 1].forEach(i => {
      const d = new Date(today); d.setDate(d.getDate() - (days - 1 - i));
      const label = document.createElementNS(SVGNS, 'text');
      label.setAttribute('x', xForI(i));
      label.setAttribute('y', H - 6);
      label.setAttribute('text-anchor', i === 0 ? 'start' : i === days - 1 ? 'end' : 'middle');
      label.setAttribute('font-size', '10.5');
      label.setAttribute('fill', token('--text-muted'));
      label.textContent = fmtDate(d);
      svg.appendChild(label);
    });

    // crosshair
    const crosshair = document.createElementNS(SVGNS, 'line');
    crosshair.setAttribute('y1', padT);
    crosshair.setAttribute('y2', padT + plotH);
    crosshair.setAttribute('stroke', token('--axis-line'));
    crosshair.setAttribute('stroke-width', '1');
    crosshair.setAttribute('opacity', '0');
    svg.appendChild(crosshair);

    const hitLayer = document.createElementNS(SVGNS, 'rect');
    hitLayer.setAttribute('x', padL); hitLayer.setAttribute('y', padT);
    hitLayer.setAttribute('width', plotW); hitLayer.setAttribute('height', plotH);
    hitLayer.setAttribute('fill', 'transparent');
    svg.appendChild(hitLayer);

    hitLayer.addEventListener('mousemove', (e) => {
      const rect = svg.getBoundingClientRect();
      const scaleX = W / rect.width;
      const mx = (e.clientX - rect.left) * scaleX;
      let i = Math.round(((mx - padL) / plotW) * (days - 1));
      i = Math.max(0, Math.min(days - 1, i));

      crosshair.setAttribute('x1', xForI(i));
      crosshair.setAttribute('x2', xForI(i));
      crosshair.setAttribute('opacity', '1');

      const d = new Date(today); d.setDate(d.getDate() - (days - 1 - i));
      tooltip.innerHTML = `
        <div class="tt-date">${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
        <div class="tt-row"><span class="tt-swatch" style="background:${token('--series-1')}"></span>This period<span class="tt-val">${fmtCompact(revenueThis[i])}</span></div>
        <div class="tt-row"><span class="tt-swatch" style="background:${token('--series-6')}"></span>Last period<span class="tt-val">${fmtCompact(revenueLast[i])}</span></div>
      `;
      const wrapRect = svg.parentElement.getBoundingClientRect();
      const px = ((xForI(i)) / W) * rect.width + (rect.left - wrapRect.left);
      const py = ((yForV(revenueThis[i])) / H) * rect.height + (rect.top - wrapRect.top);
      tooltip.style.left = px + 'px';
      tooltip.style.top = py + 'px';
      tooltip.classList.add('is-visible');
    });
    hitLayer.addEventListener('mouseleave', () => {
      crosshair.setAttribute('opacity', '0');
      tooltip.classList.remove('is-visible');
    });
  }

  /* ---------------------------------------------------------
     Channel list
  --------------------------------------------------------- */
  function renderChannels() {
    const channels = [
      { name: 'Paid social', pct: 34, series: 1 },
      { name: 'Organic search', pct: 26, series: 5 },
      { name: 'Paid search', pct: 19, series: 6 },
      { name: 'Email / SMS', pct: 13, series: 4 },
      { name: 'Direct', pct: 8, series: 7 },
    ];
    const list = document.getElementById('channelList');
    list.innerHTML = '';
    channels.forEach(c => {
      const row = document.createElement('div');
      row.className = 'channel-row';
      row.innerHTML = `
        <span class="channel-name"><span class="swatch" style="background:var(--series-${c.series})"></span>${c.name}</span>
        <span class="channel-track"><span class="channel-fill" style="width:${c.pct}%;background:var(--series-${c.series})"></span></span>
        <span class="channel-pct">${c.pct}%</span>
      `;
      list.appendChild(row);
    });
  }

  /* ---------------------------------------------------------
     Funnel
  --------------------------------------------------------- */
  function renderFunnel() {
    const stages = [
      { label: 'Sessions', value: 182_400 },
      { label: 'Add to cart', value: 41_200 },
      { label: 'Checkout', value: 18_600 },
      { label: 'Purchase', value: 12_100 },
    ];
    const max = stages[0].value;
    const el = document.getElementById('funnel');
    el.innerHTML = '';
    stages.forEach((s, i) => {
      const pct = (s.value / max) * 100;
      const drop = i === 0 ? '' : `${(((stages[i - 1].value - s.value) / stages[i - 1].value) * -100).toFixed(0)}%`;
      const row = document.createElement('div');
      row.className = 'funnel-row';
      row.innerHTML = `
        <span class="funnel-label">${s.label}</span>
        <span class="funnel-track"><span class="funnel-fill" style="width:${pct}%"></span></span>
        <span>
          <span class="funnel-value">${s.value.toLocaleString()}</span>
          <div class="funnel-drop">${drop}</div>
        </span>
      `;
      el.appendChild(row);
    });
  }

  /* ---------------------------------------------------------
     Campaigns table
  --------------------------------------------------------- */
  function renderCampaigns() {
    const rows = [
      { name: 'Summer Restock — Prospecting', sub: 'Meta Ads', series: 1, chan: 'Paid social', spend: '$24,180', roas: '5.2x', status: 'good', statusLabel: 'Scaling' },
      { name: 'Brand Search — Exact Match', sub: 'Google Ads', series: 6, chan: 'Paid search', spend: '$11,940', roas: '6.8x', status: 'good', statusLabel: 'Scaling' },
      { name: 'Retention Flow — VIP', sub: 'Klaviyo', series: 4, chan: 'Email', spend: '$2,140', roas: '9.1x', status: 'good', statusLabel: 'Scaling' },
      { name: 'New Category Launch', sub: 'Meta Ads', series: 1, chan: 'Paid social', spend: '$18,760', roas: '2.1x', status: 'warning', statusLabel: 'Monitor' },
      { name: 'Competitor Conquesting', sub: 'Google Ads', series: 6, chan: 'Paid search', spend: '$9,320', roas: '1.3x', status: 'critical', statusLabel: 'Underperforming' },
      { name: 'Influencer Seeding — Q3', sub: 'TikTok Ads', series: 7, chan: 'Paid social', spend: '$6,480', roas: '3.4x', status: 'good', statusLabel: 'Scaling' },
    ];
    const tbody = document.getElementById('campaignRows');
    tbody.innerHTML = '';
    rows.forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><div class="cell-campaign"><strong>${r.name}</strong><span>${r.sub}</span></div></td>
        <td><span class="chan-chip"><span class="swatch" style="background:var(--series-${r.series})"></span>${r.chan}</span></td>
        <td>${r.spend}</td>
        <td>${r.roas}</td>
        <td><span class="badge is-${r.status}">${r.statusLabel}</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  /* ---------------------------------------------------------
     Wiring
  --------------------------------------------------------- */
  function renderAll(days) {
    renderStatTiles(days);
    renderRevenueChart(days);
  }

  document.getElementById('rangeGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('.range-btn');
    if (!btn) return;
    document.querySelectorAll('.range-btn').forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    renderAll(Number(btn.dataset.range));
  });

  document.getElementById('themeToggle').addEventListener('click', () => {
    const current = root.getAttribute('data-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = current ? current === 'dark' : prefersDark;
    root.setAttribute('data-theme', isDark ? 'light' : 'dark');
    requestAnimationFrame(() => renderAll(Number(document.querySelector('.range-btn.is-active').dataset.range)));
  });

  const menuBtn = document.getElementById('menuBtn');
  const scrim = document.getElementById('scrim');
  const app = document.querySelector('.app');
  menuBtn.addEventListener('click', () => app.classList.add('nav-open'));
  scrim.addEventListener('click', () => app.classList.remove('nav-open'));

  window.addEventListener('resize', () => {
    renderAll(Number(document.querySelector('.range-btn.is-active').dataset.range));
  });

  renderChannels();
  renderFunnel();
  renderCampaigns();
  renderAll(30);
})();
