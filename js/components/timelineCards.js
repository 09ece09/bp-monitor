import { classifyBloodPressure } from '../bpClassifier.js';
import { parseRecordDateTime, escapeHtml } from '../recordUtils.js';

/**
 * Premium Timeline Cards component for Recent Readings & History.
 * Tapping any card opens the dedicated reading-details.html page (no popups).
 */
export function exportRecordsToCsv(records) {
  const headers = ['Date', 'Time', 'Systolic (mmHg)', 'Diastolic (mmHg)', 'Pulse (bpm)', 'Status', 'Notes'];
  const rows = records.map((r) => {
    const { displayDate, displayTime } = parseRecordDateTime(r);
    const status = classifyBloodPressure(r.sys, r.dia).label;
    return [displayDate, displayTime, r.sys, r.dia, r.pulse, status, r.note || '']
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `bp-monitor-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function renderTimelineCards(
  container,
  records,
  { isSignedIn, maxItems = null, emptyCtaHref = './add-reading.html' }
) {
  if (!isSignedIn) {
    container.innerHTML = `
      <div class="glass-panel empty-state-card">
        <p>Sign in with your Google Account to view your saved blood pressure timeline.</p>
        <a href="./login.html" class="btn btn-primary btn-lg">Login with Google</a>
      </div>
    `;
    return;
  }

  if (!records || records.length === 0) {
    container.innerHTML = `
      <div class="glass-panel empty-state-card">
        <p>No blood pressure readings recorded yet.</p>
        <a href="${emptyCtaHref}" class="btn btn-primary btn-lg">+ Add New Reading</a>
      </div>
    `;
    return;
  }

  const visibleRecords = maxItems ? records.slice(0, maxItems) : records;

  container.innerHTML = `
    <div class="timeline-list">
      ${visibleRecords
        .map((record, index) => {
          const status = classifyBloodPressure(record.sys, record.dia);
          const { displayDate, displayTime } = parseRecordDateTime(record);
          const dateTimeText = displayTime ? `${displayDate} • ${displayTime}` : displayDate;
          const detailsHref = `./reading-details.html?index=${index}`;

          return `
            <a href="${detailsHref}" class="timeline-card ${status.accentClass}" aria-label="View reading from ${escapeHtml(dateTimeText)}">
              <div class="timeline-card-body">
                <div class="timeline-top">
                  <span class="timeline-datetime">${escapeHtml(dateTimeText)}</span>
                  <span class="badge ${status.badgeClass}">${escapeHtml(status.label)}</span>
                </div>

                <div class="timeline-main-row">
                  <span class="timeline-bp">
                    ${escapeHtml(record.sys)} / ${escapeHtml(record.dia)}<span class="timeline-bp-unit">mmHg</span>
                  </span>
                  <span class="timeline-pulse">Pulse ${escapeHtml(record.pulse)} bpm</span>
                </div>

                ${record.note ? `<p class="timeline-note">${escapeHtml(record.note)}</p>` : ''}
              </div>

              <span class="timeline-arrow" aria-hidden="true">→</span>
            </a>
          `;
        })
        .join('')}
    </div>
  `;
}
