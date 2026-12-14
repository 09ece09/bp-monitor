/**
 * Auth view component: renders Google Sign-In card and auth status messages.
 */
export function renderAuthView(container, { onSignIn }) {
  container.innerHTML = `
    <div class="card auth-card">
      <h2>Sign in to track your readings</h2>
      <p class="auth-description">
        Sign in with your Google Account to save and sync your blood pressure logs
        directly to your personal Google Drive.
      </p>
      <button id="login-btn" type="button" class="btn btn-primary btn-google">
        Sign in with Google
      </button>
      <p id="auth-status" class="status-message info" role="status"></p>
      <p class="auth-privacy-note">
        Your records are stored in a hidden app folder (<code>appDataFolder</code>)
        inside your own Google Drive. No external database is used.
      </p>
    </div>
  `;

  const loginBtn = container.querySelector('#login-btn');
  loginBtn?.addEventListener('click', () => onSignIn?.());
}

export function setAuthStatus(container, message, type = 'info') {
  const statusEl = container.querySelector('#auth-status');
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `status-message ${type}`;
}
