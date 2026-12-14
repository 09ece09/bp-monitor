/**
 * Header component: clean medical brand, simple Home/History navigation,
 * and right-corner Login (when signed out) or Sign out (when signed in).
 */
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
  const authHtml = isSignedIn
    ? `
      <span class="sync-dot" title="Connected to Google Drive">Synced</span>
      <button id="signout-btn" type="button" class="btn btn-secondary header-auth-btn">Sign out</button>
    `
    : hideLoginButton
      ? ''
      : `
      <a href="${loginHref}" class="btn btn-primary header-auth-btn" id="header-login-btn">Login</a>
    `;

  container.innerHTML = `
    <a href="./index.html" class="header-brand" aria-label="BP Monitor Home">
      <div class="header-icon" aria-hidden="true">BP</div>
      <div>
        <h1 class="header-title">BP Monitor</h1>
        <p class="header-subtitle">Blood Pressure Health</p>
      </div>
    </a>

    <div class="header-right">
      <nav class="header-nav" aria-label="Main navigation">
        <a href="./index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">Home</a>
        <a href="./history.html" class="nav-link ${activePage === 'history' ? 'active' : ''}">History</a>
      </nav>
      ${authHtml}
    </div>
  `;

  if (isSignedIn) {
    container.querySelector('#signout-btn')?.addEventListener('click', () => onSignOut?.());
  }
}
