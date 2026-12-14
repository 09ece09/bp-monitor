import { classifyBloodPressure } from '../bpClassifier.js';
import { getTimeGreeting, parseRecordDateTime, escapeHtml } from '../recordUtils.js';

/**
 * Homepage Hero Greeting & Latest Blood Pressure Reading card.
 */
export function renderHeroGreeting(container, { isSignedIn, latestRecord }) {
  const greeting = getTimeGreeting();

  let panelHtml = '';
  if (!isSignedIn) {
    panelHtml = `
      <div class="hero-reading-label">Latest Reading</div>
      <p class="hero-empty-text">
        Sign in with Google to see your latest blood pressure reading and sync with Google Drive.
      </p>
    `;
  } else if (!latestRecord) {
    panelHtml = `
      <div class="hero-reading-label">Latest Reading</div>
      <p class="hero-empty-text">
        No readings recorded yet. Tap <strong>+ Add New Reading</strong> below to log your first check.
      </p>
    `;
  } else {
    const status = classifyBloodPressure(latestRecord.sys, latestRecord.dia);
    const { displayDate, displayTime } = parseRecordDateTime(latestRecord);
    const when = displayTime ? `${displayDate} • ${displayTime}` : displayDate;

    panelHtml = `
      <div class="hero-reading-label">Latest Reading • ${escapeHtml(when)}</div>
      <div class="hero-reading-main">
        <span class="hero-bp-value">${escapeHtml(latestRecord.sys)} / ${escapeHtml(latestRecord.dia)}</span>
        <span class="hero-bp-unit">mmHg</span>
      </div>
      <div class="hero-reading-meta">
        <span class="hero-pulse">Pulse ${escapeHtml(latestRecord.pulse)} bpm</span>
        <span class="badge ${status.badgeClass}">Status: ${escapeHtml(status.label)}</span>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="hero-card">
      <div class="hero-greeting">
        <h2>${greeting}</h2>
        <p>Your Blood Pressure Health</p>
      </div>
      <div class="hero-reading-panel">
        ${panelHtml}
      </div>
    </div>
  `;
}
