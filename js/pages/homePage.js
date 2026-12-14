import { initAuth, isSignedIn, signOut } from '../auth.js';
import { loadRecordsFromDrive, resetDriveState } from '../driveApi.js';
import { renderHeader } from '../components/header.js';
import { renderHeroGreeting } from '../components/heroGreeting.js';
import { renderSummaryCards } from '../components/summaryCards.js';
import { renderTimelineCards } from '../components/timelineCards.js';
import { startAutoRefresh } from '../autoRefresh.js';

/**
 * Controller for index.html (Home Page).
 */
const state = {
  records: [],
};

const elements = {
  header: document.getElementById('app-header'),
  heroSection: document.getElementById('hero-section'),
  summarySection: document.getElementById('summary-section'),
  recentTimeline: document.getElementById('recent-timeline-section'),
  statusEl: document.getElementById('home-status'),
};

function setStatus(message = '', type = 'info') {
  if (!message) {
    elements.statusEl.classList.add('hidden');
    elements.statusEl.textContent = '';
    return;
  }
  elements.statusEl.textContent = message;
  elements.statusEl.className = `status-message ${type}`;
}

function renderPage() {
  const signedIn = isSignedIn();
  const records = signedIn ? state.records : [];

  renderHeader(elements.header, {
    activePage: 'home',
    isSignedIn: signedIn,
    onSignOut: handleSignOut,
    loginHref: './login.html',
  });

  renderHeroGreeting(elements.heroSection, {
    isSignedIn: signedIn,
    latestRecord: records[0] || null,
  });

  renderSummaryCards(elements.summarySection, records);
  renderTimelineCards(elements.recentTimeline, records, {
    isSignedIn: signedIn,
    maxItems: 3,
  });
}

async function syncFromDrive() {
  if (!isSignedIn()) return;

  setStatus('Loading your readings from Google Drive...', 'info');
  try {
    state.records = await loadRecordsFromDrive();
    setStatus('');
    renderPage();
  } catch (err) {
    console.error(err);
    setStatus(`Could not load readings: ${err.message}`, 'error');
  }
}

function handleSignOut() {
  signOut();
  resetDriveState();
  state.records = [];
  setStatus('You have been signed out.', 'info');
  renderPage();
}

function setupFloatingCta() {
  const wrap = document.getElementById('floating-cta-wrap');
  if (!wrap) return;

  if (!('IntersectionObserver' in window)) {
    wrap.classList.add('is-visible');
    return;
  }

  // Show the floating button only after the hero (with its own Add button) scrolls out of view
  const observer = new IntersectionObserver(
    ([entry]) => wrap.classList.toggle('is-visible', !entry.isIntersecting),
    { threshold: 0 }
  );
  observer.observe(elements.heroSection);
}

async function bootstrap() {
  startAutoRefresh();
  renderPage();
  setupFloatingCta();
  await initAuth({});
  if (isSignedIn()) {
    await syncFromDrive();
  }
}

bootstrap();
