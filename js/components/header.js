/**
 * Header component: displays app brand (links to Home) and
 * right-corner Login button (when signed out) or Sign out button (when signed in).
 */
export function renderHeader(
  container,
  { isSignedIn, onSignOut, hideLoginButton = false, loginHref = './login.html' }
) {
  const rightActions = isSignedIn
    ? `
      <span class="sync-pill">Google Drive Connected</span>
      <button id="signout-btn" type="button" class="btn btn-secondary">Sign out</button>
    `
    : hideLoginButton
      ? ''
      : `
      <a href="${loginHref}" class="btn btn-primary" id="header-login-btn">Login</a>
    `;

  container.innerHTML = `
    <a href="./index.html" class="header-brand" aria-label="Go to Blood Pressure Monitor Home">
      <div class="header-icon" aria-hidden="true">BP</div>
      <div>
        <h1 class="header-title">Blood Pressure Monitor</h1>
        <p class="header-subtitle">Simple &amp; private Google Drive sync</p>
      </div>
    </a>
    <div class="header-actions">
      ${rightActions}
    </div>
  `;

  if (isSignedIn) {
    const signOutBtn = container.querySelector('#signout-btn');
    signOutBtn?.addEventListener('click', () => onSignOut?.());
  }
}
