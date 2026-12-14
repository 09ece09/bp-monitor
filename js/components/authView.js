/**
 * Auth view component: renders a simple, large Google Sign-In card.
 * Used on login.html and on add-reading.html when the user is not yet signed in.
 */
export function renderAuthView(
  container,
  {
    title = 'Sign in with Google',
    description = 'Sign in with your Google Account to save and view your blood pressure readings safely in your own Google Drive.',
    onSignIn,
    showBackHome = true,
  }
) {
  container.innerHTML = `
    <div class="card auth-card">
      <h2>${title}</h2>
      <p class="auth-description">${description}</p>
      <div class="auth-actions">
        <button id="login-btn" type="button" class="btn btn-primary btn-lg btn-google">
          Sign in with Google
        </button>
        ${
          showBackHome
            ? `<a href="./index.html" class="btn btn-secondary">← Back to Home</a>`
            : ''
        }
      </div>
      <p id="auth-status" class="status-message info" role="status"></p>
      <p class="auth-privacy-note">
        Your readings are saved privately inside your own Google Drive. No one else can see them.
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
