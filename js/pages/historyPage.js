import { initAuth, isSignedIn, signOut } from '../auth.js';
import { loadRecordsFromDrive, resetDriveState } from '../driveApi.js';
import { renderHeader } from '../components/header.js';
import {
  renderTimelineCards,
  exportRecordsToCsv,
} from '../components/timelineCards.js';
import { startAutoRefresh } from '../autoRefresh.js';

/**
 * Controller for history.html (Dedicated History Page).
 */
const state = {
  records: [],
};

const elements = {
  header: document.getElementById('app-header'),
  timelineSection: document.getElementById('history-timeline-section'),
  statusEl: document.getElementById('history-status'),
  refreshBtn: document.getElementById('refresh-btn'),
  exportCsvBtn: document.getElementById('export-csv-btn'),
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
    activePage: 'history',
    isSignedIn: signedIn,
    onSignOut: handleSignOut,
    loginHref: './login.html?next=history.html',
  });

  elements.refreshBtn.classList.toggle('hidden', !signedIn);
  elements.exportCsvBtn.classList.toggle('hidden', !signedIn || records.length === 0);

  renderTimelineCards(elements.timelineSection, records, {
    isSignedIn: signedIn,
  });
}

async function syncFromDrive() {
  if (!isSignedIn()) return;

  setStatus('Loading your history from Google Drive...', 'info');
  try {
    state.records = await loadRecordsFromDrive();
    setStatus('');
    renderPage();
  } catch (err) {
    console.error(err);
    setStatus(`Could not load history: ${err.message}`, 'error');
  }
}

function handleSignOut() {
  signOut();
  resetDriveState();
  state.records = [];
  setStatus('You have been signed out.', 'info');
  renderPage();
}

elements.refreshBtn?.addEventListener('click', () => syncFromDrive());
elements.exportCsvBtn?.addEventListener('click', () => {
  if (state.records.length > 0) {
    exportRecordsToCsv(state.records);
  }
});

async function bootstrap() {
  startAutoRefresh();
  renderPage();
  await initAuth({});
  if (isSignedIn()) {
    await syncFromDrive();
  }
}

bootstrap();
