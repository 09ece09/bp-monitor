import { initAuth, signIn, signOut } from './auth.js';
import {
  loadRecordsFromDrive,
  saveRecordsToDrive,
  resetDriveState,
} from './driveApi.js';
import { renderHeader } from './components/header.js';
import { renderAuthView, setAuthStatus } from './components/authView.js';
import { renderSummaryCards } from './components/summaryCards.js';
import { renderReadingForm, setFormStatus } from './components/readingForm.js';
import { renderHistoryTable } from './components/historyTable.js';

/**
 * Main application controller.
 * Wires together authentication, Google Drive persistence, and modular UI components.
 */
const state = {
  isSignedIn: false,
  records: [],
};

const elements = {
  header: document.getElementById('app-header'),
  authSection: document.getElementById('auth-section'),
  appSection: document.getElementById('app-section'),
  summarySection: document.getElementById('summary-section'),
  readingFormSection: document.getElementById('reading-form-section'),
  historySection: document.getElementById('history-section'),
};

function renderShell() {
  renderHeader(elements.header, {
    isSignedIn: state.isSignedIn,
    onSignOut: handleSignOut,
  });

  if (state.isSignedIn) {
    elements.authSection.classList.add('hidden');
    elements.appSection.classList.remove('hidden');
    renderDashboard();
  } else {
    elements.appSection.classList.add('hidden');
    elements.authSection.classList.remove('hidden');
  }
}

function renderDashboard() {
  renderSummaryCards(elements.summarySection, state.records);
  renderHistoryTable(elements.historySection, state.records, {
    onDelete: handleDeleteRecord,
    onRefresh: syncFromDrive,
  });
}

async function syncFromDrive() {
  setFormStatus(elements.readingFormSection, 'Loading data from Google Drive...', 'info');
  try {
    state.records = await loadRecordsFromDrive();
    renderDashboard();
    setFormStatus(elements.readingFormSection, 'Synced with Google Drive.', 'success');
  } catch (err) {
    console.error(err);
    setFormStatus(elements.readingFormSection, `Sync failed: ${err.message}`, 'error');
  }
}

async function handleAddRecord({ sys, dia, pulse, note }) {
  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    date: new Date().toLocaleString(),
    sys,
    dia,
    pulse,
    note,
  };

  const previousRecords = [...state.records];
  state.records = [entry, ...state.records];
  renderDashboard();
  setFormStatus(elements.readingFormSection, 'Saving to Google Drive...', 'info');

  try {
    await saveRecordsToDrive(state.records);
    setFormStatus(elements.readingFormSection, 'Saved to Google Drive!', 'success');
  } catch (err) {
    console.error(err);
    state.records = previousRecords;
    renderDashboard();
    setFormStatus(elements.readingFormSection, `Save failed: ${err.message}`, 'error');
  }
}

async function handleDeleteRecord(index) {
  const previousRecords = [...state.records];
  state.records = state.records.filter((_, i) => i !== index);
  renderDashboard();
  setFormStatus(elements.readingFormSection, 'Updating Google Drive...', 'info');

  try {
    await saveRecordsToDrive(state.records);
    setFormStatus(elements.readingFormSection, 'Reading deleted and synced.', 'success');
  } catch (err) {
    console.error(err);
    state.records = previousRecords;
    renderDashboard();
    setFormStatus(elements.readingFormSection, `Delete failed: ${err.message}`, 'error');
  }
}

function handleSignOut() {
  signOut();
  resetDriveState();
  state.isSignedIn = false;
  state.records = [];
  renderShell();
  setAuthStatus(elements.authSection, 'You have been signed out.', 'info');
}

async function bootstrap() {
  renderAuthView(elements.authSection, { onSignIn: signIn });
  renderReadingForm(elements.readingFormSection, { onSubmit: handleAddRecord });
  renderShell();

  await initAuth({
    onSuccess: async () => {
      state.isSignedIn = true;
      renderShell();
      await syncFromDrive();
    },
    onError: (message) => {
      setAuthStatus(elements.authSection, message, 'error');
    },
  });
}

bootstrap();
