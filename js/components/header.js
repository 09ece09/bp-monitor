/**
 * Header component: displays app title, sync indicator, and sign-out button.
 */
export function renderHeader(container, { isSignedIn, onSignOut }) {
  container.innerHTML = `
    <div class="header-brand">
      <div class="header-icon" aria-hidden="true">BP</div>
      <div>
        <h1 class="header-title">Blood Pressure Monitor</h1>
        <p class="header-subtitle">Private sync with your Google Drive</p>
      </div>
    </div>
    <div class="header-actions ${isSignedIn ? '' : 'hidden'}">
      <span class="sync-pill">Google Drive Connected</span>
      <button id="signout-btn" type="button" class="btn btn-secondary">Sign out</button>
    </div>
  `;

  if (isSignedIn) {
    const signOutBtn = container.querySelector('#signout-btn');
    signOutBtn?.addEventListener('click', () => onSignOut?.());
  }
}
