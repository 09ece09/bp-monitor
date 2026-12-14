import { initAuth, isSignedIn, getUserProfile, signIn, signOut } from '../auth.js';
import { loadRecordsFromDrive, resetDriveState } from '../driveApi.js';
import { CONFIG } from '../config.js';
import { escapeHtml } from '../recordUtils.js';
import { renderHeader } from '../components/header.js';
import { renderAuthView, setAuthStatus } from '../components/authView.js';
import { exportRecordsToCsv } from '../components/timelineCards.js';
import { startAutoRefresh } from '../autoRefresh.js';

/**
 * Controller for settings.html (Dedicated Settings & Sync Page).
 */
const state = {
  records: [],
};

const elements = {
  header: document.getElementById('app-header'),
  statusEl: document.getElementById('settings-status'),
  content: document.getElementById('settings-content'),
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

  renderHeader(elements.header, {
    activePage: 'settings',
    isSignedIn: signedIn,
    loginHref: './login.html?next=settings.html',
    onSignOut: handleSignOut,
  });

  if (!signedIn) {
    renderAuthView(elements.content, {
      title: 'Sign in to Manage Settings',
      description:
        'Connect your Google Account to inspect your Google Drive sync status or export your readings.',
      onSignIn: () => {
        setAuthStatus(elements.content, 'Opening Google Sign-In...', 'info');
        signIn();
      },
      showBackHome: false,
    });
    return;
  }

  const profile = getUserProfile();
  const displayName = profile?.name || 'Google Account Connected';
  const initial = (profile?.firstName || profile?.name || 'G').charAt(0).toUpperCase();
  const avatarHtml = profile?.picture
    ? `<img src="${escapeHtml(profile.picture)}" alt="${escapeHtml(displayName)}" class="settings-avatar-img" referrerpolicy="no-referrer" />`
    : `<span class="settings-avatar-fallback">${escapeHtml(initial)}</span>`;

  elements.content.innerHTML = `
    <div class="glass-panel">
      <div class="settings-profile-row">
        <div class="settings-avatar-wrap">${avatarHtml}</div>
        <div>
          <h3 class="settings-name">${escapeHtml(displayName)}</h3>
          <p class="settings-meta">Google Drive Sync Active • Private App Data Folder</p>
        </div>
      </div>

      <div class="settings-list">
        <div class="settings-item">
          <div>
            <div class="settings-item-title">Storage File</div>
            <div class="settings-item-desc">${escapeHtml(CONFIG.FILE_NAME)} (hidden appDataFolder)</div>
          </div>
          <span class="badge badge-normal">Private</span>
        </div>

        <div class="settings-item">
          <div>
            <div class="settings-item-title">Saved Readings</div>
            <div class="settings-item-desc">${state.records.length} blood pressure record(s) synced</div>
          </div>
        </div>
      </div>

      <div class="settings-actions">
        <button id="settings-sync-btn" type="button" class="btn btn-secondary btn-lg">Refresh Sync</button>
        <button id="settings-export-btn" type="button" class="btn btn-primary btn-lg" ${state.records.length ? '' : 'disabled'}>
          Export CSV
        </button>
        <button id="settings-signout-btn" type="button" class="btn btn-danger-outline btn-lg">Sign out</button>
      </div>
    </div>
  `;

  elements.content.querySelector('#settings-sync-btn')?.addEventListener('click', syncFromDrive);
  elements.content.querySelector('#settings-export-btn')?.addEventListener('click', () => {
    if (state.records.length > 0) exportRecordsToCsv(state.records);
  });
  elements.content.querySelector('#settings-signout-btn')?.addEventListener('click', handleSignOut);
}

async function syncFromDrive() {
  if (!isSignedIn()) return;
  setStatus('Checking Google Drive sync...', 'info');
  try {
    state.records = await loadRecordsFromDrive();
    setStatus('Google Drive is up to date.', 'success');
    renderPage();
  } catch (err) {
    console.error(err);
    setStatus(`Sync error: ${err.message}`, 'error');
  }
}

function handleSignOut() {
  signOut();
  resetDriveState();
  state.records = [];
  setStatus('You have been signed out.', 'info');
  renderPage();
}

async function bootstrap() {
  startAutoRefresh();
  renderPage();

  await initAuth({
    onSuccess: async () => {
      renderPage();
      await syncFromDrive();
    },
    onError: (message) => {
      setAuthStatus(elements.content, message, 'error');
    },
  });

  if (isSignedIn()) {
    await syncFromDrive();
  }
}

bootstrap();
