/**
 * Reusable Google Sign-In card for login.html and signed-out states on dedicated pages.
 */
const PULSE_EMBLEM_SVG = `
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 12h4l2.2-6 4 12 2.3-6H21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
`;

export function renderAuthView(
  container,
  {
    title = 'Sign in with Google',
    description = 'Connect your Google Account to safely save and view your blood pressure readings in your own Google Drive.',
    onSignIn,
    showBackHome = true,
  }
) {
  container.innerHTML = `
    <div class="auth-card">
      <div class="auth-icon-circle">${PULSE_EMBLEM_SVG}</div>
      <h2>${title}</h2>
      <p class="auth-description">${description}</p>
      <div class="auth-actions">
        <button id="login-btn" type="button" class="btn btn-primary btn-lg btn-google">
          Sign in with Google
        </button>
        ${
          showBackHome
            ? `<a href="./index.html" class="btn btn-secondary btn-lg btn-google">← Back to Home</a>`
            : ''
        }
      </div>
      <p id="auth-status" class="status-message info" role="status"></p>
      <p class="auth-privacy-note">
        Your readings are stored privately inside your own Google Drive. No one else can see your health data.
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
