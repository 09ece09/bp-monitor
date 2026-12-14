import { escapeHtml } from '../../recordUtils.js';

/**
 * Health Zone Distribution Donut Chart (Normal, Elevated, High, Critical).
 */
export function renderZoneDonutChart(container, distribution) {
  const { total, zones } = distribution;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segmentsHtml =
    total === 0
      ? `<circle cx="90" cy="90" r="${radius}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="20" />`
      : zones
          .filter((z) => z.count > 0)
          .map((z) => {
            const len = (z.count / total) * circumference;
            const seg = `
              <circle
                cx="90"
                cy="90"
                r="${radius}"
                fill="none"
                stroke="${z.color}"
                stroke-width="20"
                stroke-dasharray="${len.toFixed(2)} ${(circumference - len).toFixed(2)}"
                stroke-dashoffset="${(-offset).toFixed(2)}"
                stroke-linecap="butt"
                class="donut-segment"
              />
            `;
            offset += len;
            return seg;
          })
          .join('');

  const legendHtml = zones
    .map(
      (z) => `
      <div class="zone-legend-row">
        <div class="zone-legend-left">
          <span class="zone-swatch" style="background:${z.color};"></span>
          <span class="zone-name">${escapeHtml(z.label)}</span>
        </div>
        <div class="zone-legend-right">
          <strong>${z.percent}%</strong>
          <span class="zone-count">(${z.count})</span>
        </div>
      </div>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="glass-panel analytics-card">
      <h3 class="section-heading">Health Zone Distribution</h3>
      <p class="section-sub">Share of readings by clinical category</p>

      <div class="donut-layout">
        <div class="donut-svg-wrap">
          <svg viewBox="0 0 180 180" class="donut-svg" role="img" aria-label="Blood pressure zone distribution donut chart">
            <circle cx="90" cy="90" r="${radius}" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="20" />
            <g transform="rotate(-90 90 90)">
              ${segmentsHtml}
            </g>
          </svg>
          <div class="donut-center">
            <span class="donut-total">${total}</span>
            <span class="donut-total-label">Readings</span>
          </div>
        </div>

        <div class="zone-legend-list">
          ${legendHtml}
        </div>
      </div>
    </div>
  `;
}
