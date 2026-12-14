import { classifyBloodPressure } from '../bpClassifier.js';

/**
 * History table component: displays saved readings, supports inline two-step
 * deletion (no popups) and CSV export.
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

function downloadCsv(records) {
  const headers = ['Date', 'Systolic (mmHg)', 'Diastolic (mmHg)', 'Pulse (bpm)', 'Category', 'Note'];
  const rows = records.map((r) => {
    const category = classifyBloodPressure(r.sys, r.dia).label;
    return [r.date, r.sys, r.dia, r.pulse, category, r.note || '']
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `bp-monitor-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function renderHistoryTable(
  container,
  records,
  { isSignedIn, onDelete, onRefresh, statusMessage = '', statusType = 'info' }
) {
  const hasRecords = Array.isArray(records) && records.length > 0;

  let bodyHtml = '';
  if (!isSignedIn) {
    bodyHtml = `
      <p class="empty-state">
        Please <a href="./login.html" style="color: var(--primary); font-weight: 700; text-decoration: underline;">Login with Google</a>
        to see your saved blood pressure history.
      </p>
    `;
  } else if (!hasRecords) {
    bodyHtml = `
      <p class="empty-state">
        No blood pressure readings saved yet. Click <strong>+ Add New Reading</strong> above to add your first one.
      </p>
    `;
  } else {
    bodyHtml = `
      <div class="table-wrapper">
        <table class="records-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>BP (mmHg)</th>
              <th>Pulse</th>
              <th>Status</th>
              <th>Note</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="records-table-body">
            ${records
              .map((r, index) => {
                const status = classifyBloodPressure(r.sys, r.dia);
                return `
                  <tr>
                    <td>${escapeHtml(r.date)}</td>
                    <td class="bp-reading">${escapeHtml(r.sys)}/${escapeHtml(r.dia)}</td>
                    <td>${escapeHtml(r.pulse)} bpm</td>
                    <td><span class="badge ${status.badgeClass}">${escapeHtml(status.label)}</span></td>
                    <td class="record-note">${escapeHtml(r.note || '—')}</td>
                    <td class="action-cell" data-index="${index}">
                      <button
                        type="button"
                        class="btn btn-danger-ghost start-delete-btn"
                        data-index="${index}"
                        aria-label="Delete reading from ${escapeHtml(r.date)}"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="history-header">
      <h3>Your History</h3>
      <div class="history-actions">
        ${
          isSignedIn
            ? `
          <button id="refresh-btn" type="button" class="btn btn-secondary">Refresh</button>
          <button id="export-csv-btn" type="button" class="btn btn-secondary" ${hasRecords ? '' : 'disabled'}>
            Export CSV
          </button>
        `
            : ''
        }
      </div>
    </div>
    ${statusMessage ? `<p class="status-message ${statusType}" role="status">${escapeHtml(statusMessage)}</p>` : ''}
    ${bodyHtml}
  `;

  container.querySelector('#refresh-btn')?.addEventListener('click', () => onRefresh?.());
  container.querySelector('#export-csv-btn')?.addEventListener('click', () => {
    if (hasRecords) downloadCsv(records);
  });

  // Inline two-step delete confirmation (never uses a browser popup)
  container.querySelectorAll('.start-delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const index = Number(btn.dataset.index);
      const cell = btn.closest('.action-cell');
      if (!cell || !Number.isInteger(index)) return;

      cell.innerHTML = `
        <div class="delete-confirm-group">
          <button type="button" class="btn btn-danger confirm-delete-btn" style="min-height:40px;padding:6px 12px;font-size:0.9rem;">
            Yes, Delete
          </button>
          <button type="button" class="btn btn-secondary cancel-delete-btn" style="min-height:40px;padding:6px 12px;font-size:0.9rem;">
            Cancel
          </button>
        </div>
      `;

      cell.querySelector('.confirm-delete-btn')?.addEventListener('click', () => {
        onDelete?.(index);
      });
      cell.querySelector('.cancel-delete-btn')?.addEventListener('click', () => {
        renderHistoryTable(container, records, {
          isSignedIn,
          onDelete,
          onRefresh,
          statusMessage,
          statusType,
        });
      });
    });
  });
}
