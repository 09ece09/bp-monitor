import { escapeHtml } from '../../recordUtils.js';

/**
 * GitHub-style Weekly Health Activity Heatmap (Last 12 Weeks / 84 Days).
 */
export function renderWeeklyHeatmap(container, heatmapData) {
  const { cells, activeDays, totalDays } = heatmapData;

  const cellsHtml = cells
    .map(
      (cell, idx) => `
      <button
        type="button"
        class="heatmap-cell level-${cell.level}"
        data-idx="${idx}"
        title="${escapeHtml(cell.label)}: ${cell.count} reading(s)"
        aria-label="${escapeHtml(cell.label)}: ${cell.count} reading(s)"
      ></button>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="glass-panel analytics-card">
      <div class="heatmap-header">
        <div>
          <h3 class="section-heading">Tracking Consistency</h3>
          <p class="section-sub">${activeDays} active day(s) in the last ${totalDays} days</p>
        </div>
        <div class="heatmap-scale" aria-hidden="true">
          <span>Less</span>
          <span class="heatmap-cell level-0"></span>
          <span class="heatmap-cell level-1"></span>
          <span class="heatmap-cell level-2"></span>
          <span class="heatmap-cell level-3"></span>
          <span class="heatmap-cell level-4"></span>
          <span>More</span>
        </div>
      </div>

      <div class="heatmap-scroll">
        <div class="heatmap-grid" role="grid" aria-label="12-week blood pressure tracking heatmap">
          ${cellsHtml}
        </div>
      </div>

      <p id="heatmap-readout" class="heatmap-readout">Tap or hover any square to inspect daily count.</p>
    </div>
  `;

  const readout = container.querySelector('#heatmap-readout');
  container.querySelectorAll('.heatmap-grid .heatmap-cell').forEach((btn) => {
    const idx = Number(btn.dataset.idx);
    const cell = cells[idx];
    if (!cell || !readout) return;

    const update = () => {
      readout.textContent = `${cell.label} — ${cell.count} reading${cell.count === 1 ? '' : 's'} logged`;
    };
    btn.addEventListener('mouseenter', update);
    btn.addEventListener('click', update);
    btn.addEventListener('focus', update);
  });
}
