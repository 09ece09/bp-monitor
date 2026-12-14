import { getUserProfile } from '../auth.js';
import { classifyBloodPressure } from '../bpClassifier.js';
import { getTimeGreeting, parseRecordDateTime, escapeHtml } from '../recordUtils.js';

/**
 * Immersive Apple Health-inspired Hero Section.
 * Displays greeting, large stacked blood pressure numbers, pulse, and luminous status pill.
 */
const PULSE_SVG = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 21s-7-4.5-9.2-9C1.1 8.5 3.1 4.5 6.8 4.5c2.1 0 3.7 1.1 5.2 2.8 1.5-1.7 3.1-2.8 5.2-2.8 3.7 0 5.7 4 4 7.5C19 16.5 12 21 12 21Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  </svg>
`;

/**
 * Clean placeholder ("-- / --") shown when signed out or when no readings exist yet.
 * No description text — just the familiar BP layout.
 */
function renderPlaceholderShowcase(eyebrow) {
  return `
    <div class="hero-showcase-eyebrow">${escapeHtml(eyebrow)}</div>
    <div class="hero-bp-stack hero-bp-placeholder" aria-hidden="true">
      <div class="hero-bp-numbers">
        <span class="hero-sys">--</span>
        <div class="hero-slash-row">
          <span class="hero-slash">/</span>
          <span class="hero-dia">--</span>
          <span class="hero-unit">mmHg</span>
        </div>
      </div>
      <div class="hero-vitals-side">
        <div class="hero-pulse-pill">
          <span class="hero-pulse-icon">${PULSE_SVG}</span>
          <span>Pulse -- bpm</span>
        </div>
      </div>
    </div>
  `;
}

export function renderHeroGreeting(container, { isSignedIn, latestRecord }) {
  const profile = isSignedIn ? getUserProfile() : null;
  const firstName = profile?.firstName ? `, ${profile.firstName}` : '';
  const greeting = `${getTimeGreeting()}${firstName}`;

  const todayChip = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  let showcaseHtml = '';

  if (!isSignedIn) {
    showcaseHtml = renderPlaceholderShowcase('Latest Blood Pressure');
  } else if (!latestRecord) {
    showcaseHtml = renderPlaceholderShowcase('No readings yet');
  } else {
    const status = classifyBloodPressure(latestRecord.sys, latestRecord.dia);
    const { displayDate, displayTime } = parseRecordDateTime(latestRecord);
    const when = displayTime ? `${displayDate} • ${displayTime}` : displayDate;

    showcaseHtml = `
      <div class="hero-showcase-eyebrow">Latest Reading • ${escapeHtml(when)}</div>
      <div class="hero-bp-stack">
        <div class="hero-bp-numbers" aria-label="Blood pressure ${escapeHtml(latestRecord.sys)} over ${escapeHtml(latestRecord.dia)} millimeters of mercury">
          <span class="hero-sys">${escapeHtml(latestRecord.sys)}</span>
          <div class="hero-slash-row">
            <span class="hero-slash">/</span>
            <span class="hero-dia">${escapeHtml(latestRecord.dia)}</span>
            <span class="hero-unit">mmHg</span>
          </div>
        </div>

        <div class="hero-vitals-side">
          <div class="hero-pulse-pill">
            <span class="hero-pulse-icon">${PULSE_SVG}</span>
            <span>Pulse ${escapeHtml(latestRecord.pulse)} bpm</span>
          </div>
          <span class="hero-badge">
            <span class="hero-badge-dot ${status.key}" aria-hidden="true"></span>
            ${escapeHtml(status.label)}
          </span>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="hero-stage">
      <div class="hero-orb hero-orb-1" aria-hidden="true"></div>
      <div class="hero-orb hero-orb-2" aria-hidden="true"></div>

      <div class="hero-top-row">
        <div>
          <h2 class="hero-greeting-title">${escapeHtml(greeting)}</h2>
          <p class="hero-greeting-sub">Your Blood Pressure Health</p>
        </div>
        <span class="hero-date-chip">${escapeHtml(todayChip)}</span>
      </div>

      <div class="hero-showcase">
        ${showcaseHtml}
      </div>

      <div class="hero-cta-row">
        ${
          isSignedIn
            ? `<a href="./add-reading.html" id="hero-add-btn" class="btn hero-white-btn hero-cta-btn">
                <span class="hero-cta-plus" aria-hidden="true">+</span>
                Add New Reading
              </a>`
            : `<a href="./login.html" class="btn hero-white-btn hero-cta-btn">Sign in with Google</a>`
        }
      </div>
    </div>
  `;
}
