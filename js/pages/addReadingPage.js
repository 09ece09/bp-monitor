import { initAuth, isSignedIn, signIn, signOut } from '../auth.js';
import {
  loadRecordsFromDrive,
  saveRecordsToDrive,
  resetDriveState,
} from '../driveApi.js';
import { renderHeader } from '../components/header.js';
import { renderAuthView, setAuthStatus } from '../components/authView.js';
import { renderReadingForm, setFormStatus } from '../components/readingForm.js';
import { parseRecordDateTime, buildRecordTimestamp } from '../recordUtils.js';
import { startAutoRefresh } from '../autoRefresh.js';

/**
 * Controller for add-reading.html (Dedicated Add New Reading & Edit Reading page).
 * Supports both:
 *  - add-reading.html           -> Add a new reading
 *  - add-reading.html?edit=<i > -> Edit an existing reading
 */
const params = new URLSearchParams(window.location.search);
const editParam = params.get('edit');
const editIndex = editParam !== null && /^\d+$/.test(editParam) ? Number(editParam) : null;
const isEditMode = editIndex !== null;

const elements = {
  header: document.getElementById('app-header'),
  backLink: document.getElementById('back-link'),
  authSection: document.getElementById('add-auth-section'),
  formSection: document.getElementById('reading-form-section'),
};

let existingRecords = [];

if (isEditMode) {
  document.title = 'Edit Reading — BP Monitor';
  elements.backLink.href = `./reading-details.html?index=${editIndex}`;
  elements.backLink.textContent = '← Back to Reading Details';
}

function renderHeaderOnly() {
  const signedIn = isSignedIn();
  const nextQuery = isEditMode ? `add-reading.html?edit=${editIndex}` : 'add-reading.html';

  renderHeader(elements.header, {
    activePage: 'add',
    isSignedIn: signedIn,
    loginHref: `./login.html?next=${encodeURIComponent(nextQuery)}`,
    onSignOut: () => {
      signOut();
      resetDriveState();
      existingRecords = [];
      renderPage();
    },
  });
}

async function renderFormSection() {
  elements.authSection.classList.add('hidden');
  elements.formSection.classList.remove('hidden');

  if (isEditMode) {
    elements.formSection.innerHTML = `<p class="status-message info">Loading reading from Google Drive...</p>`;
    try {
      existingRecords = await loadRecordsFromDrive();
      const target = existingRecords[editIndex];
      if (!target) {
        elements.formSection.innerHTML = `
          <h2 class="form-title">Reading Not Found</h2>
          <p class="form-subtitle">This reading may have been deleted.</p>
          <a href="./history.html" class="btn btn-primary btn-lg">Back to History</a>
        `;
        return;
      }

      const parsed = parseRecordDateTime(target);
      renderReadingForm(elements.formSection, {
        mode: 'edit',
        initialValues: {
          recordedDate: parsed.inputDate,
          recordedTime: parsed.inputTime,
          sys: target.sys,
          dia: target.dia,
          pulse: target.pulse,
          note: target.note || '',
        },
        cancelHref: `./reading-details.html?index=${editIndex}`,
        onSubmit: handleSaveReading,
      });
    } catch (err) {
      console.error(err);
      elements.formSection.innerHTML = `
        <p class="status-message error">Could not load reading: ${err.message}</p>
        <a href="./history.html" class="btn btn-secondary">Back to History</a>
      `;
    }
  } else {
    renderReadingForm(elements.formSection, {
      mode: 'add',
      cancelHref: './index.html',
      onSubmit: handleSaveReading,
    });
  }
}

async function renderPage() {
  renderHeaderOnly();

  if (isSignedIn()) {
    await renderFormSection();
  } else {
    elements.formSection.classList.add('hidden');
    elements.authSection.classList.remove('hidden');

    renderAuthView(elements.authSection, {
      title: isEditMode ? 'Sign in to Edit Reading' : 'Sign in to Add a New Reading',
      description:
        'Please sign in with your Google Account so your blood pressure reading can be saved safely in your Google Drive.',
      onSignIn: () => {
        setAuthStatus(elements.authSection, 'Opening Google Sign-In...', 'info');
        signIn();
      },
      showBackHome: false,
    });
  }
}

async function handleSaveReading({ recordedDate, recordedTime, sys, dia, pulse, note }) {
  setFormStatus(elements.formSection, 'Saving to Google Drive...', 'info');

  try {
    const records = await loadRecordsFromDrive();
    const formattedDate = buildRecordTimestamp(recordedDate, recordedTime);

    if (isEditMode && records[editIndex]) {
      records[editIndex] = {
        ...records[editIndex],
        recordedDate,
        recordedTime,
        date: formattedDate,
        sys,
        dia,
        pulse,
        note,
      };
      await saveRecordsToDrive(records);
      window.location.href = `./reading-details.html?index=${editIndex}`;
      return true;
    }

    const entry = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      recordedDate,
      recordedTime,
      date: formattedDate,
      sys,
      dia,
      pulse,
      note,
    };

    const updatedRecords = [entry, ...records];
    await saveRecordsToDrive(updatedRecords);

    setFormStatus(
      elements.formSection,
      `Saved! ${sys} / ${dia} mmHg (Pulse ${pulse} bpm) synced to Google Drive.`,
      'success'
    );
    return true;
  } catch (err) {
    console.error(err);
    setFormStatus(elements.formSection, `Could not save: ${err.message}`, 'error');
    return false;
  }
}

async function bootstrap() {
  startAutoRefresh({ pauseWhenFormDirty: true });
  await renderPage();

  await initAuth({
    onSuccess: async () => {
      await renderPage();
    },
    onError: (message) => {
      setAuthStatus(elements.authSection, message, 'error');
    },
  });
}

bootstrap();
