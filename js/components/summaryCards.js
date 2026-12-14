import { classifyBloodPressure } from '../bpClassifier.js';
import { escapeHtml } from '../recordUtils.js';

/**
 * 4 Essential Health Summary Cards:
 * Latest Reading, Average BP, Average Pulse, Total Records.
 */
export function renderSummaryCards(container, records) {
  if (!records || records.length === 0) {
    container.innerHTML = `
      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-label">Latest Reading</div>
          <div class="summary-value">—</div>
          <div class="summary-meta">mmHg</div>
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
          <div class="summary-label">Total Records</div>
          <div class="summary-value">0</div>
          <div class="summary-meta">Saved in Drive</div>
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
        <div class="summary-label">Latest Reading</div>
        <div class="summary-value">${escapeHtml(latest.sys)}/${escapeHtml(latest.dia)}</div>
        <div class="summary-meta">
          <span class="badge ${latestClass.badgeClass}">${escapeHtml(latestClass.label)}</span>
        </div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Average BP</div>
        <div class="summary-value">${avgSys}/${avgDia}</div>
        <div class="summary-meta">mmHg average</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Average Pulse</div>
        <div class="summary-value">${avgPulse}</div>
        <div class="summary-meta">bpm average</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Total Records</div>
        <div class="summary-value">${count}</div>
        <div class="summary-meta">Saved in Drive</div>
      </div>
    </div>
  `;
}
