/**
 * Reusable Account Access card for login.html and signed-out states on dedicated pages.
 * Uses a single floating account icon button without redundant text.
 */
const ACCOUNT_SVG = `
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="8.5" r="3.75" stroke="currentColor" stroke-width="2.1"/>
    <path d="M5 19.5c1.4-3.2 4.1-4.75 7-4.75s5.6 1.55 7 4.75" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  </svg>
`;

export function renderAuthView(
  container,
  {
    title = 'Account Access',
    description = 'Tap the account icon below to continue.',
    onSignIn,
    showBackHome = true,
  }
) {
  container.innerHTML = `
    <div class="auth-card">
      <h2>${title}</h2>
      <p class="auth-description">${description}</p>
      <div class="auth-actions">
        <button id="login-btn" type="button" class="account-icon-btn account-icon-btn-lg" aria-label="Account sign in" title="Account sign in">
          ${ACCOUNT_SVG}
        </button>
        ${
          showBackHome
            ? `<a href="./index.html" class="btn btn-secondary">← Back to Home</a>`
            : ''
        }
      </div>
      <p id="auth-status" class="status-message info" role="status"></p>
      <p class="auth-privacy-note">
        Your readings remain private in your personal cloud storage.
      </p>
    </div>
  `;

  container.querySelector('#login-btn')?.addEventListener('click', () => onSignIn?.());
}

export function setAuthStatus(container, message, type = 'info') {
  const statusEl = container.querySelector('#auth-status');
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `status-message ${type}`;
}
