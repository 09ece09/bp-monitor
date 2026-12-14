import { initAuth, isSignedIn, signOut } from '../auth.js';
import {
  loadRecordsFromDrive,
  saveRecordsToDrive,
  resetDriveState,
} from '../driveApi.js';
import { renderHeader } from '../components/header.js';
import { renderSummaryCards } from '../components/summaryCards.js';
import { renderHistoryTable } from '../components/historyTable.js';

/**
 * Controller for index.html (Home / Dashboard page).
 * Opens directly without forcing login; loads Drive records automatically if signed in.
 */
const state = {
  records: [],
  statusMessage: '',
  statusType: 'info',
};

const elements = {
  header: document.getElementById('app-header'),
  summarySection: document.getElementById('summary-section'),
  historySection: document.getElementById('history-section'),
};

function renderPage() {
  const signedIn = isSignedIn();

  renderHeader(elements.header, {
    isSignedIn: signedIn,
    onSignOut: handleSignOut,
    loginHref: './login.html',
  });

  renderSummaryCards(elements.summarySection, signedIn ? state.records : []);
  renderHistoryTable(elements.historySection, state.records, {
    isSignedIn: signedIn,
    onDelete: handleDeleteRecord,
    onRefresh: syncFromDrive,
    statusMessage: state.statusMessage,
    statusType: state.statusType,
  });
}

async function syncFromDrive() {
  if (!isSignedIn()) return;

  state.statusMessage = 'Loading your readings from Google Drive...';
  state.statusType = 'info';
  renderPage();

  try {
    state.records = await loadRecordsFromDrive();
    state.statusMessage = '';
    renderPage();
  } catch (err) {
    console.error(err);
    state.statusMessage = `Could not load readings: ${err.message}`;
    state.statusType = 'error';
    renderPage();
  }
}

async function handleDeleteRecord(index) {
  const previousRecords = [...state.records];
  state.records = state.records.filter((_, i) => i !== index);
  state.statusMessage = 'Updating Google Drive...';
  state.statusType = 'info';
  renderPage();

  try {
    await saveRecordsToDrive(state.records);
    state.statusMessage = 'Reading deleted and saved to Google Drive.';
    state.statusType = 'success';
    renderPage();
  } catch (err) {
    console.error(err);
    state.records = previousRecords;
    state.statusMessage = `Delete failed: ${err.message}`;
    state.statusType = 'error';
    renderPage();
  }
}

function handleSignOut() {
  signOut();
  resetDriveState();
  state.records = [];
  state.statusMessage = 'You have been signed out.';
  state.statusType = 'info';
  renderPage();
}

async function bootstrap() {
  renderPage();

  // Initialize Google Identity Services in background (for silent 401 refresh if needed)
  await initAuth({});

  if (isSignedIn()) {
    await syncFromDrive();
  }
}

bootstrap();
