import { classifyBloodPressure } from '../bpClassifier.js';

/**
 * Summary cards component: shows latest BP, average BP, average pulse, and total count.
 */
export function renderSummaryCards(container, records) {
  if (!records || records.length === 0) {
    container.innerHTML = `
      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-label">Latest BP</div>
          <div class="summary-value">—</div>
          <div class="summary-meta">No readings yet</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Average BP</div>
          <div class="summary-value">—</div>
          <div class="summary-meta">mmHg</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Average Pulse</div>
          <div class="summary-value">—</div>
          <div class="summary-meta">bpm</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Total Logs</div>
          <div class="summary-value">0</div>
          <div class="summary-meta">Synced in Drive</div>
        </div>
      </div>
    `;
    return;
  }

  const latest = records[0];
  const latestClass = classifyBloodPressure(latest.sys, latest.dia);

  const totals = records.reduce(
    (acc, r) => {
      acc.sys += Number(r.sys) || 0;
      acc.dia += Number(r.dia) || 0;
      acc.pulse += Number(r.pulse) || 0;
      return acc;
    },
    { sys: 0, dia: 0, pulse: 0 }
  );

  const count = records.length;
  const avgSys = Math.round(totals.sys / count);
  const avgDia = Math.round(totals.dia / count);
  const avgPulse = Math.round(totals.pulse / count);

  container.innerHTML = `
    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-label">Latest BP</div>
        <div class="summary-value">${latest.sys}/${latest.dia}</div>
        <div class="summary-meta">
          <span class="badge ${latestClass.badgeClass}">${latestClass.label}</span>
        </div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Average BP</div>
        <div class="summary-value">${avgSys}/${avgDia}</div>
        <div class="summary-meta">mmHg across ${count} logs</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Average Pulse</div>
        <div class="summary-value">${avgPulse} bpm</div>
        <div class="summary-meta">Latest: ${latest.pulse} bpm</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Total Logs</div>
        <div class="summary-value">${count}</div>
        <div class="summary-meta">Synced in Drive</div>
      </div>
    </div>
  `;
}
