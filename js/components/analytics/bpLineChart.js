import { escapeHtml } from '../../recordUtils.js';

/**
 * Interactive Smooth Dual-Line SVG Blood Pressure Chart.
 * - Systolic: Purple-Blue gradient (#6366F1 -> #8B5CF6)
 * - Diastolic: Emerald-Green gradient (#10B981 -> #34D399)
 * - Supports hover & touch tooltips, time filters, and smooth draw animation.
 */
const TIME_RANGES = [
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
  { key: '6m', label: '6 Months' },
  { key: '1y', label: '1 Year' },
  { key: 'all', label: 'All Time' },
];

function buildSmoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function renderBpLineChart(container, items, { activeRange = '30d', onRangeChange }) {
  // Chart plots chronologically left -> right
  const chronological = [...items].reverse();

  const filterButtonsHtml = TIME_RANGES.map(
    (r) => `
      <button
        type="button"
        class="range-pill ${r.key === activeRange ? 'active' : ''}"
        data-range="${r.key}"
        aria-pressed="${r.key === activeRange}"
      >
        ${r.label}
      </button>
    `
  ).join('');

  if (chronological.length === 0) {
    container.innerHTML = `
      <div class="glass-panel analytics-card">
        <div class="chart-header">
          <div>
            <h3 class="section-heading">Blood Pressure Trend</h3>
            <p class="section-sub">Systolic &amp; Diastolic over time</p>
          </div>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-dot sys"></span>Systolic</span>
            <span class="legend-item"><span class="legend-dot dia"></span>Diastolic</span>
          </div>
        </div>
        <div class="range-filter-bar" role="group" aria-label="Time range">${filterButtonsHtml}</div>
        <div class="chart-empty">No readings in this time range. Try selecting <strong>All Time</strong> or add a new reading.</div>
      </div>
    `;
    bindRangeButtons(container, onRangeChange);
    return;
  }

  const W = 760;
  const H = 300;
  const pad = { top: 24, right: 24, bottom: 40, left: 48 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const allVals = chronological.flatMap((d) => [d.sys, d.dia]);
  const minVal = Math.max(40, Math.floor((Math.min(...allVals) - 12) / 10) * 10);
  const maxVal = Math.min(240, Math.ceil((Math.max(...allVals) + 12) / 10) * 10);
  const span = Math.max(20, maxVal - minVal);

  const mapX = (idx) =>
    chronological.length === 1
      ? pad.left + plotW / 2
      : pad.left + (idx / (chronological.length - 1)) * plotW;
  const mapY = (val) => pad.top + ((maxVal - val) / span) * plotH;

  const sysPoints = chronological.map((d, i) => ({ x: mapX(i), y: mapY(d.sys), data: d }));
  const diaPoints = chronological.map((d, i) => ({ x: mapX(i), y: mapY(d.dia), data: d }));

  const sysPath = buildSmoothPath(sysPoints);
  const diaPath = buildSmoothPath(diaPoints);

  const baselineY = pad.top + plotH;
  const sysArea =
    sysPoints.length > 1
      ? `${sysPath} L ${sysPoints[sysPoints.length - 1].x.toFixed(1)} ${baselineY} L ${sysPoints[0].x.toFixed(1)} ${baselineY} Z`
      : '';
  const diaArea =
    diaPoints.length > 1
      ? `${diaPath} L ${diaPoints[diaPoints.length - 1].x.toFixed(1)} ${baselineY} L ${diaPoints[0].x.toFixed(1)} ${baselineY} Z`
      : '';

  // 4 horizontal gridlines
  const gridSteps = 4;
  const gridLines = [];
  for (let i = 0; i <= gridSteps; i++) {
    const val = Math.round(minVal + (span / gridSteps) * i);
    const y = mapY(val);
    gridLines.push(`
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" class="chart-grid-line" />
      <text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" class="chart-axis-text" text-anchor="end">${val}</text>
    `);
  }

  // Up to 5 X-axis labels
  const labelIndices = new Set([0, chronological.length - 1]);
  if (chronological.length >= 4) {
    labelIndices.add(Math.floor(chronological.length / 3));
    labelIndices.add(Math.floor((chronological.length * 2) / 3));
  } else if (chronological.length === 3) {
    labelIndices.add(1);
  }

  const xLabels = [...labelIndices]
    .sort((a, b) => a - b)
    .map((idx) => {
      const item = chronological[idx];
      const shortDate = item.dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return `<text x="${mapX(idx).toFixed(1)}" y="${H - 10}" class="chart-axis-text" text-anchor="middle">${escapeHtml(shortDate)}</text>`;
    })
    .join('');

  const dotsHtml = chronological
    .map(
      (d, idx) => `
      <g class="chart-point-group" data-idx="${idx}" tabindex="0" role="button" aria-label="${escapeHtml(d.displayDate)}: ${d.sys}/${d.dia} mmHg">
        <circle cx="${sysPoints[idx].x.toFixed(1)}" cy="${sysPoints[idx].y.toFixed(1)}" r="16" fill="transparent" />
        <circle cx="${sysPoints[idx].x.toFixed(1)}" cy="${sysPoints[idx].y.toFixed(1)}" r="5.2" class="chart-dot-sys" />
        <circle cx="${diaPoints[idx].x.toFixed(1)}" cy="${diaPoints[idx].y.toFixed(1)}" r="5.2" class="chart-dot-dia" />
      </g>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="glass-panel analytics-card">
      <div class="chart-header">
        <div>
          <h3 class="section-heading">Blood Pressure Trend</h3>
          <p class="section-sub">Hover or tap any point to inspect readings</p>
        </div>
        <div class="chart-legend">
          <span class="legend-item"><span class="legend-dot sys"></span>Systolic</span>
          <span class="legend-item"><span class="legend-dot dia"></span>Diastolic</span>
        </div>
      </div>

      <div class="range-filter-bar" role="group" aria-label="Time range">${filterButtonsHtml}</div>

      <div class="chart-stage" id="bp-chart-stage">
        <svg viewBox="0 0 ${W} ${H}" class="bp-svg-chart" role="img" aria-label="Blood pressure trend line chart">
          <defs>
            <linearGradient id="sysLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#4F46E5" />
              <stop offset="100%" stop-color="#8B5CF6" />
            </linearGradient>
            <linearGradient id="diaLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#059669" />
              <stop offset="100%" stop-color="#34D399" />
            </linearGradient>
            <linearGradient id="sysAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#6366F1" stop-opacity="0.24" />
              <stop offset="100%" stop-color="#6366F1" stop-opacity="0" />
            </linearGradient>
            <linearGradient id="diaAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#10B981" stop-opacity="0.2" />
              <stop offset="100%" stop-color="#10B981" stop-opacity="0" />
            </linearGradient>
          </defs>

          ${gridLines.join('')}
          ${xLabels}

          ${sysArea ? `<path d="${sysArea}" fill="url(#sysAreaGrad)" />` : ''}
          ${diaArea ? `<path d="${diaArea}" fill="url(#diaAreaGrad)" />` : ''}

          <path d="${sysPath}" fill="none" stroke="url(#sysLineGrad)" stroke-width="3.5" stroke-linecap="round" class="chart-line-animate" />
          <path d="${diaPath}" fill="none" stroke="url(#diaLineGrad)" stroke-width="3.5" stroke-linecap="round" class="chart-line-animate" />

          ${dotsHtml}
        </svg>

        <div id="bp-chart-tooltip" class="chart-tooltip hidden" role="status"></div>
      </div>
    </div>
  `;

  bindRangeButtons(container, onRangeChange);

  const stage = container.querySelector('#bp-chart-stage');
  const tooltip = container.querySelector('#bp-chart-tooltip');

  function showTooltip(idx, clientEvent) {
    const item = chronological[idx];
    if (!item || !tooltip || !stage) return;

    tooltip.innerHTML = `
      <div class="tooltip-date">${escapeHtml(item.displayDate)}${item.displayTime ? ` • ${escapeHtml(item.displayTime)}` : ''}</div>
      <div class="tooltip-bp">${item.sys} / ${item.dia} <span>mmHg</span></div>
      <div class="tooltip-meta">
        <span>Pulse ${item.pulse} bpm</span>
        <span class="badge ${item.status.badgeClass}">${escapeHtml(item.status.label)}</span>
      </div>
    `;
    tooltip.classList.remove('hidden');

    const rect = stage.getBoundingClientRect();
    const relX = ((sysPoints[idx].x / W) * rect.width);
    const relY = ((sysPoints[idx].y / H) * rect.height);
    const clampedX = Math.max(96, Math.min(rect.width - 96, relX));
    const topPos = Math.max(8, relY - 88);

    tooltip.style.left = `${clampedX}px`;
    tooltip.style.top = `${topPos}px`;
  }

  container.querySelectorAll('.chart-point-group').forEach((group) => {
    const idx = Number(group.dataset.idx);
    group.addEventListener('mouseenter', (e) => showTooltip(idx, e));
    group.addEventListener('click', (e) => showTooltip(idx, e));
    group.addEventListener('focus', (e) => showTooltip(idx, e));
  });

  stage?.addEventListener('mouseleave', () => {
    tooltip?.classList.add('hidden');
  });
}

function bindRangeButtons(container, onRangeChange) {
  container.querySelectorAll('.range-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const range = btn.dataset.range;
      if (range) onRangeChange?.(range);
    });
  });
}
