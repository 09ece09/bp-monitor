import { getUserProfile } from '../auth.js';
import { escapeHtml } from '../recordUtils.js';
import { renderBottomNav } from './bottomNav.js';

/**
 * Sticky modern glass navbar with gradient emblem, Home/History/Settings nav,
 * live sync indicator, and Google profile avatar when logged in.
 */
const BRAND_SVG = `
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 12h4l2.2-6 4 12 2.3-6H21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
`;

const ACCOUNT_SVG = `
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="8.5" r="3.75" stroke="currentColor" stroke-width="2.1"/>
    <path d="M5 19.5c1.4-3.2 4.1-4.75 7-4.75s5.6 1.55 7 4.75" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  </svg>
`;

export function renderHeader(
  container,
  {
    activePage = 'home',
    isSignedIn = false,
    onSignOut,
    hideLoginButton = false,
    loginHref = './login.html',
  }
) {
  const profile = isSignedIn ? getUserProfile() : null;
  const initial = (profile?.firstName || profile?.name || 'G').charAt(0).toUpperCase();

  const avatarHtml = profile?.picture
    ? `<img src="${escapeHtml(profile.picture)}" alt="${escapeHtml(profile.name || 'Google profile')}" class="user-avatar-img" referrerpolicy="no-referrer" />`
    : `<span class="user-avatar-fallback">${escapeHtml(initial)}</span>`;

  const rightAuthHtml = isSignedIn
    ? `
      <div class="header-user-cluster">
        <span class="sync-pill" title="Synced with Google Drive">
          <span class="sync-pulse-dot" aria-hidden="true"></span>
          Synced
        </span>
        <a href="./settings.html" class="user-avatar-link" title="${escapeHtml(profile?.name || 'Account & Settings')}" aria-label="Account & Settings">
          ${avatarHtml}
        </a>
        <button id="signout-btn" type="button" class="btn btn-secondary header-auth-btn header-signout">Sign out</button>
      </div>
    `
    : hideLoginButton
      ? ''
      : `
      <a href="${loginHref}" class="account-icon-btn" id="header-login-btn" aria-label="Account sign in" title="Account sign in">${ACCOUNT_SVG}</a>
    `;

  container.innerHTML = `
    <a href="./index.html" class="header-brand" aria-label="BP Monitor Home">
      <div class="header-icon">${BRAND_SVG}</div>
      <div>
        <h1 class="header-title">BP Monitor</h1>
        <p class="header-subtitle">Personal Health</p>
      </div>
    </a>

    <div class="header-right">
      <nav class="header-nav" aria-label="Primary navigation">
        <a href="./index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">Home</a>
        <a href="./analytics.html" class="nav-link ${activePage === 'analytics' ? 'active' : ''}">Analytics</a>
        <a href="./history.html" class="nav-link ${activePage === 'history' ? 'active' : ''}">History</a>
        <a href="./settings.html" class="nav-link ${activePage === 'settings' ? 'active' : ''}">Settings</a>
      </nav>
      ${rightAuthHtml}
    </div>
  `;

  if (isSignedIn) {
    container.querySelector('#signout-btn')?.addEventListener('click', () => onSignOut?.());
  }

  renderBottomNav(activePage);
}
