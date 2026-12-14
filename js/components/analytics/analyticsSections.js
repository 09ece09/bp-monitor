import { escapeHtml } from '../../recordUtils.js';

/**
 * Modular Analytics UI Sections:
 * - Hero + Floating Health Score Card
 * - BP Trend Indicator Card
 * - 8 Monthly Health Summary 3D Cards
 * - Smart Insights Cards
 * - Visual Period Comparisons
 * - Reading History Timeline
 */
const INSIGHT_ICONS = {
  moon: `<svg viewBox="0 0 24 24" fill="none"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  activity: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 12h4l2.2-6 4 12 2.3-6H21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  trendDown: `<svg viewBox="0 0 24 24" fill="none"><path d="M22 17l-8.5-8.5-5 5L2 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 17h6v-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  trendUp: `<svg viewBox="0 0 24 24" fill="none"><path d="M22 7l-8.5 8.5-5-5L2 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 7h6v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-4.5-9.2-9C1.1 8.5 3.1 4.5 6.8 4.5c2.1 0 3.7 1.1 5.2 2.8 1.5-1.7 3.1-2.8 5.2-2.8 3.7 0 5.7 4 4 7.5C19 16.5 12 21 12 21Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="m8.5 12.2 2.4 2.4 4.8-5.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
};

export function renderAnalyticsHero(container, health) {
  const trendTone =
    health.trend.direction === 'improved'
      ? 'improved'
      : health.trend.direction === 'increased'
        ? 'increased'
        : 'steady';

  container.innerHTML = `
    <div class="analytics-hero">
      <div class="hero-orb hero-orb-1" aria-hidden="true"></div>
      <div class="hero-orb hero-orb-2" aria-hidden="true"></div>

      <div class="analytics-hero-left">
        <span class="analytics-eyebrow">Clinical Intelligence</span>
        <h2 class="analytics-hero-title">Health Analytics</h2>
        <p class="analytics-hero-sub">
          Understand your blood pressure trends, health patterns and long-term progress.
        </p>
      </div>

      <div class="health-score-card">
        <div class="score-top-row">
          <span class="score-label">Health Score</span>
          <span class="hero-badge">
            <span class="hero-badge-dot ${health.classification.key}" aria-hidden="true"></span>
            ${escapeHtml(health.classification.label)}
          </span>
        </div>

        <div class="score-main-row">
          <div class="score-number-wrap">
            <span class="score-number">${health.score}</span>
            <span class="score-max">/100</span>
          </div>
          <div class="score-metrics">
            <div class="score-mini-stat">
              <span>Average BP</span>
              <strong>${escapeHtml(health.avgBp)} <small>mmHg</small></strong>
            </div>
            <div class="score-mini-stat">
              <span>Trend Status</span>
              <strong class="trend-text-${trendTone}">${escapeHtml(health.trend.shortLabel)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderTrendCard(container, trend) {
  const arrow =
    trend.direction === 'improved' ? '⬇' : trend.direction === 'increased' ? '⬆' : '→';

  container.innerHTML = `
    <div class="glass-panel trend-card trend-${trend.direction}">
      <div class="trend-icon-box" aria-hidden="true">${arrow}</div>
      <div class="trend-body">
        <span class="trend-eyebrow">Blood Pressure Trend</span>
        <h3 class="trend-headline">${escapeHtml(trend.label)}</h3>
        <p class="trend-detail">${escapeHtml(trend.detail)}</p>
      </div>
    </div>
  `;
}

export function renderMonthlySummary(container, summary) {
  const cards = [
    { label: 'Average Systolic', value: summary.avgSys },
    { label: 'Average Diastolic', value: summary.avgDia },
    { label: 'Average Pulse', value: summary.avgPulse },
    { label: 'Highest Reading', value: summary.highest },
    { label: 'Lowest Reading', value: summary.lowest },
    { label: 'Recorded Days', value: String(summary.recordedDays) },
    { label: 'Best Month', value: summary.bestMonth },
    { label: 'Current Trend', value: summary.currentTrend },
  ];

  container.innerHTML = `
    <div>
      <h3 class="section-heading" style="margin-bottom:14px;">Monthly Health Summary</h3>
      <div class="monthly-summary-grid">
        ${cards
          .map(
            (c) => `
          <div class="summary-3d-card">
            <span class="summary-3d-label">${escapeHtml(c.label)}</span>
            <span class="summary-3d-value">${escapeHtml(c.value)}</span>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

export function renderSmartInsights(container, insights) {
  container.innerHTML = `
    <div>
      <h3 class="section-heading" style="margin-bottom:14px;">Smart Health Insights</h3>
      <div class="insights-grid">
        ${insights
          .map(
            (item) => `
          <div class="glass-panel insight-card insight-${item.tone}">
            <div class="insight-icon">${INSIGHT_ICONS[item.icon] || INSIGHT_ICONS.sparkles}</div>
            <div>
              <h4 class="insight-title">${escapeHtml(item.title)}</h4>
              <p class="insight-text">${escapeHtml(item.text)}</p>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

export function renderComparisons(container, pairs) {
  const barWidth = (sys) => Math.max(18, Math.min(100, Math.round(((sys - 60) / 140) * 100)));

  container.innerHTML = `
    <div>
      <h3 class="section-heading" style="margin-bottom:14px;">Visual Comparisons</h3>
      <div class="comparison-grid">
        ${pairs
          .map((p) => {
            const currStr = p.currentAvg ? `${p.currentAvg.sys}/${p.currentAvg.dia}` : '—';
            const baseStr = p.baseAvg ? `${p.baseAvg.sys}/${p.baseAvg.dia}` : '—';
            const currPct = p.currentAvg ? barWidth(p.currentAvg.sys) : 0;
            const basePct = p.baseAvg ? barWidth(p.baseAvg.sys) : 0;

            return `
              <div class="glass-panel comparison-card">
                <div class="comparison-top">
                  <h4 class="comparison-title">${escapeHtml(p.title)}</h4>
                  <span class="comparison-delta delta-${p.direction}">${escapeHtml(p.deltaText)}</span>
                </div>

                <div class="comparison-bars">
                  <div class="comp-bar-row">
                    <div class="comp-bar-meta">
                      <span>${escapeHtml(p.currentLabel)}</span>
                      <strong>${escapeHtml(currStr)}</strong>
                    </div>
                    <div class="comp-track">
                      <div class="comp-fill comp-fill-primary" style="width:${currPct}%;"></div>
                    </div>
                  </div>

                  <div class="comp-bar-row">
                    <div class="comp-bar-meta">
                      <span>${escapeHtml(p.baseLabel)}</span>
                      <strong>${escapeHtml(baseStr)}</strong>
                    </div>
                    <div class="comp-track">
                      <div class="comp-fill comp-fill-secondary" style="width:${basePct}%;"></div>
                    </div>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

export function renderAnalyticsTimeline(container, items) {
  const latest = items.slice(0, 8);

  if (!latest.length) {
    container.innerHTML = `
      <div class="glass-panel empty-state-card">
        <p>No readings recorded yet.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="glass-panel analytics-card">
      <div class="section-header-row" style="margin-bottom:18px;">
        <div>
          <h3 class="section-heading">Reading Timeline</h3>
          <p class="section-sub">Chronological health checkpoints</p>
        </div>
        <a href="./history.html" class="view-all-link">Full History →</a>
      </div>

      <div class="visual-timeline">
        ${latest
          .map((item) => {
            const dotClass = `tl-dot-${item.status.key}`;
            return `
              <a href="./reading-details.html?index=${item.originalIndex}" class="vtl-item">
                <span class="vtl-dot ${dotClass}" aria-hidden="true"></span>
                <div class="vtl-content">
                  <div class="vtl-top">
                    <span class="vtl-date">${escapeHtml(item.displayDate)}${item.displayTime ? ` • ${escapeHtml(item.displayTime)}` : ''}</span>
                    <span class="badge ${item.status.badgeClass}">${escapeHtml(item.status.label)}</span>
                  </div>
                  <div class="vtl-values">
                    <strong>${item.sys} / ${item.dia} <span>mmHg</span></strong>
                    <span class="vtl-pulse">Pulse ${item.pulse} bpm</span>
                  </div>
                </div>
              </a>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}
