import { classifyBloodPressure } from '../bpClassifier.js';
import { escapeHtml } from '../recordUtils.js';

/**
 * Luxury Horizontal Glass Analytics Panel (Fintech / Modern Banking style).
 * Displays Latest Reading, Average BP, Average Pulse, and Total Records in one unified surface.
 */
export function renderSummaryCards(container, records) {
  const hasRecords = Array.isArray(records) && records.length > 0;

  let latestText = '—';
  let avgBpText = '—';
  let avgPulseText = '—';
  let totalCount = 0;
  let statusBadgeHtml = '<span class="badge badge-normal">Ready</span>';

  if (hasRecords) {
    const latest = records[0];
    const latestStatus = classifyBloodPressure(latest.sys, latest.dia);

    const totals = records.reduce(
      (acc, r) => {
        acc.sys += Number(r.sys) || 0;
        acc.dia += Number(r.dia) || 0;
        acc.pulse += Number(r.pulse) || 0;
        return acc;
      },
      { sys: 0, dia: 0, pulse: 0 }
    );

    totalCount = records.length;
    latestText = `${latest.sys}/${latest.dia}`;
    avgBpText = `${Math.round(totals.sys / totalCount)}/${Math.round(totals.dia / totalCount)}`;
    avgPulseText = `${Math.round(totals.pulse / totalCount)}`;
    statusBadgeHtml = `<span class="badge ${latestStatus.badgeClass}">${escapeHtml(latestStatus.label)}</span>`;
  }

  container.innerHTML = `
    <div class="analytics-glass-shell">
      <div class="analytics-glass-inner">
        <div class="analytics-header">
          <h3 class="analytics-title">Health Overview</h3>
          ${statusBadgeHtml}
        </div>

        <div class="analytics-grid">
          <div class="analytics-metric">
            <span class="analytics-label">Latest Reading</span>
            <span class="analytics-value">${escapeHtml(latestText)}</span>
            <span class="analytics-meta">mmHg</span>
          </div>
          <div class="analytics-metric">
            <span class="analytics-label">Average BP</span>
            <span class="analytics-value">${escapeHtml(avgBpText)}</span>
            <span class="analytics-meta">mmHg overall</span>
          </div>
          <div class="analytics-metric">
            <span class="analytics-label">Average Pulse</span>
            <span class="analytics-value">${escapeHtml(avgPulseText)}</span>
            <span class="analytics-meta">bpm overall</span>
          </div>
          <div class="analytics-metric">
            <span class="analytics-label">Total Records</span>
            <span class="analytics-value">${totalCount}</span>
            <span class="analytics-meta">Synced in Drive</span>
          </div>
        </div>
      </div>
    </div>
  `;
}
