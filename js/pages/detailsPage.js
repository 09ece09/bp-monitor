import { initAuth, isSignedIn, signIn, signOut } from '../auth.js';
import {
  loadRecordsFromDrive,
  saveRecordsToDrive,
  resetDriveState,
} from '../driveApi.js';
import { classifyBloodPressure } from '../bpClassifier.js';
import { parseRecordDateTime, escapeHtml } from '../recordUtils.js';
import { renderHeader } from '../components/header.js';
import { renderAuthView, setAuthStatus } from '../components/authView.js';
import { startAutoRefresh } from '../autoRefresh.js';

/**
 * Controller for reading-details.html (Dedicated Reading Details Page).
 * Shows full BP details, classification, date/time, notes, Edit Reading link,
 * inline Delete confirmation (no popup), and Previous/Next navigation.
 */
const params = new URLSearchParams(window.location.search);
const rawIndex = params.get('index');
let currentIndex = rawIndex !== null && /^\d+$/.test(rawIndex) ? Number(rawIndex) : 0;

const state = {
  records: [],
  confirmingDelete: false,
};

const elements = {
  header: document.getElementById('app-header'),
  statusEl: document.getElementById('details-status'),
  authSection: document.getElementById('details-auth-section'),
  detailsContent: document.getElementById('details-content'),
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

function renderHeaderBar() {
  const signedIn = isSignedIn();
  renderHeader(elements.header, {
    activePage: 'history',
    isSignedIn: signedIn,
    loginHref: `./login.html?next=${encodeURIComponent(`reading-details.html?index=${currentIndex}`)}`,
    onSignOut: () => {
      signOut();
      resetDriveState();
      state.records = [];
      renderPage();
    },
  });
}

function renderDetailsView() {
  const total = state.records.length;

  if (total === 0) {
    elements.detailsContent.innerHTML = `
      <div class="card" style="text-align:center;">
        <h2 class="section-heading">No Readings Found</h2>
        <p style="color: var(--text-secondary); margin-bottom: 20px;">
          You do not have any saved blood pressure readings yet.
        </p>
        <a href="./add-reading.html" class="btn btn-primary btn-lg">+ Add New Reading</a>
      </div>
    `;
    return;
  }

  if (currentIndex < 0) currentIndex = 0;
  if (currentIndex >= total) currentIndex = total - 1;

  const record = state.records[currentIndex];
  const status = classifyBloodPressure(record.sys, record.dia);
  const { displayDate, displayTime } = parseRecordDateTime(record);

  const hasPrevious = currentIndex > 0; // newer reading
  const hasNext = currentIndex < total - 1; // older reading

  const deleteBlock = state.confirmingDelete
    ? `
      <div class="delete-confirm-banner">
        <p>Are you sure you want to permanently delete this reading?</p>
        <div class="details-actions">
          <button id="confirm-delete-btn" type="button" class="btn btn-danger btn-lg">Yes, Delete Reading</button>
          <button id="cancel-delete-btn" type="button" class="btn btn-secondary btn-lg">Cancel</button>
        </div>
      </div>
    `
    : `
      <div class="details-actions">
        <a href="./add-reading.html?edit=${currentIndex}" class="btn btn-primary btn-lg">Edit Reading</a>
        <button id="start-delete-btn" type="button" class="btn btn-danger-outline btn-lg">Delete Reading</button>
      </div>
    `;

  elements.detailsContent.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:20px;">
      <div class="details-hero">
        <div class="details-hero-top">
          <span class="details-date-label">Reading ${currentIndex + 1} of ${total}</span>
          <span class="hero-badge">
            <span class="hero-badge-dot ${status.key}" aria-hidden="true"></span>
            ${escapeHtml(status.label)}
          </span>
        </div>

        <div class="details-numbers-grid">
          <div>
            <div class="details-num-label">Systolic</div>
            <div class="details-num-value">${escapeHtml(record.sys)}</div>
            <div class="details-num-unit">mmHg</div>
          </div>
          <div>
            <div class="details-num-label">Diastolic</div>
            <div class="details-num-value">${escapeHtml(record.dia)}</div>
            <div class="details-num-unit">mmHg</div>
          </div>
          <div>
            <div class="details-num-label">Pulse</div>
            <div class="details-num-value">${escapeHtml(record.pulse)}</div>
            <div class="details-num-unit">bpm</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="details-info-list">
          <div class="details-info-row">
            <span class="details-info-label">Date</span>
            <span class="details-info-value">${escapeHtml(displayDate || '—')}</span>
          </div>
          <div class="details-info-row">
            <span class="details-info-label">Time</span>
            <span class="details-info-value">${escapeHtml(displayTime || '—')}</span>
          </div>
          <div class="details-info-row">
            <span class="details-info-label">Classification</span>
            <div>
              <span class="badge ${status.badgeClass}">${escapeHtml(status.label)}</span>
              <p class="details-guidance">${escapeHtml(status.guidance)}</p>
            </div>
          </div>
          <div class="details-info-row">
            <span class="details-info-label">Notes</span>
            <span class="details-info-value">${record.note ? escapeHtml(record.note) : 'No notes recorded'}</span>
          </div>
        </div>
      </div>

      ${deleteBlock}

      <div class="details-pager">
        ${
          hasPrevious
            ? `<a href="./reading-details.html?index=${currentIndex - 1}" class="btn btn-secondary btn-lg">← Newer Reading</a>`
            : `<button type="button" class="btn btn-secondary btn-lg" disabled>← Newer Reading</button>`
        }
        ${
          hasNext
            ? `<a href="./reading-details.html?index=${currentIndex + 1}" class="btn btn-secondary btn-lg">Older Reading →</a>`
            : `<button type="button" class="btn btn-secondary btn-lg" disabled>Older Reading →</button>`
        }
      </div>
    </div>
  `;

  elements.detailsContent.querySelector('#start-delete-btn')?.addEventListener('click', () => {
    state.confirmingDelete = true;
    renderDetailsView();
  });

  elements.detailsContent.querySelector('#cancel-delete-btn')?.addEventListener('click', () => {
    state.confirmingDelete = false;
    renderDetailsView();
  });

  elements.detailsContent.querySelector('#confirm-delete-btn')?.addEventListener('click', handleDelete);
}

async function handleDelete() {
  const btn = elements.detailsContent.querySelector('#confirm-delete-btn');
  if (btn) btn.disabled = true;

  setStatus('Deleting reading from Google Drive...', 'info');
  try {
    const updated = state.records.filter((_, i) => i !== currentIndex);
    await saveRecordsToDrive(updated);
    window.location.href = './history.html';
  } catch (err) {
    console.error(err);
    setStatus(`Delete failed: ${err.message}`, 'error');
    state.confirmingDelete = false;
    renderDetailsView();
  }
}

async function loadAndRender() {
  renderHeaderBar();

  if (!isSignedIn()) {
    elements.detailsContent.classList.add('hidden');
    elements.authSection.classList.remove('hidden');
    renderAuthView(elements.authSection, {
      title: 'Sign in to View Reading Details',
      description: 'Sign in with your Google Account to view your saved blood pressure reading.',
      onSignIn: () => {
        setAuthStatus(elements.authSection, 'Opening Google Sign-In...', 'info');
        signIn();
      },
      showBackHome: true,
    });
    return;
  }

  elements.authSection.classList.add('hidden');
  elements.detailsContent.classList.remove('hidden');
  setStatus('Loading reading details...', 'info');

  try {
    state.records = await loadRecordsFromDrive();
    setStatus('');
    renderDetailsView();
  } catch (err) {
    console.error(err);
    setStatus(`Could not load details: ${err.message}`, 'error');
  }
}

function renderPage() {
  loadAndRender();
}

async function bootstrap() {
  startAutoRefresh();
  await loadAndRender();

  await initAuth({
    onSuccess: async () => {
      await loadAndRender();
    },
    onError: (message) => {
      setAuthStatus(elements.authSection, message, 'error');
    },
  });
}

bootstrap();
