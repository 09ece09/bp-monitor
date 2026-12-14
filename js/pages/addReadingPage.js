import { initAuth, isSignedIn, signIn, signOut } from '../auth.js';
import {
  loadRecordsFromDrive,
  saveRecordsToDrive,
  resetDriveState,
} from '../driveApi.js';
import { renderHeader } from '../components/header.js';
import { renderAuthView, setAuthStatus } from '../components/authView.js';
import { renderReadingForm, setFormStatus } from '../components/readingForm.js';

/**
 * Controller for add-reading.html (Dedicated Add New Reading page).
 * If user is not logged in, displays the Google Sign-In option right on this page.
 * Once logged in, displays the simple Add New Reading form.
 */
const elements = {
  header: document.getElementById('app-header'),
  authSection: document.getElementById('add-auth-section'),
  formSection: document.getElementById('reading-form-section'),
};

let formRendered = false;

function renderPage() {
  const signedIn = isSignedIn();

  renderHeader(elements.header, {
    isSignedIn: signedIn,
    loginHref: './login.html?next=add-reading.html',
    onSignOut: () => {
      signOut();
      resetDriveState();
      formRendered = false;
      renderPage();
    },
  });

  if (signedIn) {
    elements.authSection.classList.add('hidden');
    elements.formSection.classList.remove('hidden');

    if (!formRendered) {
      renderReadingForm(elements.formSection, { onSubmit: handleSaveReading });
      formRendered = true;
    }
  } else {
    elements.formSection.classList.add('hidden');
    elements.authSection.classList.remove('hidden');

    renderAuthView(elements.authSection, {
      title: 'Sign in to Add a New Reading',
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

async function handleSaveReading({ sys, dia, pulse, note }) {
  setFormStatus(elements.formSection, 'Saving your reading to Google Drive...', 'info');

  try {
    const existingRecords = await loadRecordsFromDrive();
    const entry = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      date: new Date().toLocaleString(),
      sys,
      dia,
      pulse,
      note,
    };

    const updatedRecords = [entry, ...existingRecords];
    await saveRecordsToDrive(updatedRecords);

    setFormStatus(
      elements.formSection,
      `Saved! (${sys}/${dia} mmHg, Pulse ${pulse} bpm) — synced to your Google Drive.`,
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
  renderPage();

  await initAuth({
    onSuccess: () => {
      renderPage();
    },
    onError: (message) => {
      setAuthStatus(elements.authSection, message, 'error');
    },
  });
}

bootstrap();
