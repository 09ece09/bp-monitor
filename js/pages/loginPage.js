import { initAuth, isSignedIn, signIn, signOut } from '../auth.js';
import { resetDriveState } from '../driveApi.js';
import { renderHeader } from '../components/header.js';
import { renderAuthView, setAuthStatus } from '../components/authView.js';
import { startAutoRefresh } from '../autoRefresh.js';

/**
 * Controller for login.html (Dedicated Login Page).
 */
const elements = {
  header: document.getElementById('app-header'),
  loginSection: document.getElementById('login-section'),
};

function getNextPageUrl() {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next') || '';
  const allowedPrefixes = [
    'index.html',
    'history.html',
    'add-reading.html',
    'reading-details.html',
    'settings.html',
  ];

  if (allowedPrefixes.some((prefix) => next === prefix || next.startsWith(`${prefix}?`))) {
    return `./${next}`;
  }
  return './index.html';
}

function renderAlreadySignedIn() {
  elements.loginSection.innerHTML = `
    <div class="card auth-card">
      <div class="auth-icon-circle" aria-hidden="true">✓</div>
      <h2>You are signed in</h2>
      <p class="auth-description">
        Your Google Drive is connected and ready to save your blood pressure readings.
      </p>
      <div class="auth-actions">
        <a href="./add-reading.html" class="btn btn-primary btn-lg btn-google">+ Add New Reading</a>
        <a href="./index.html" class="btn btn-secondary btn-lg btn-google">Go to Home</a>
      </div>
    </div>
  `;
}

function renderPage() {
  const signedIn = isSignedIn();

  renderHeader(elements.header, {
    activePage: '',
    isSignedIn: signedIn,
    hideLoginButton: true,
    onSignOut: () => {
      signOut();
      resetDriveState();
      renderPage();
      setAuthStatus(elements.loginSection, 'You have been signed out.', 'info');
    },
  });

  if (signedIn) {
    renderAlreadySignedIn();
  } else {
    renderAuthView(elements.loginSection, {
      title: 'Login with Google',
      description:
        'Tap the button below to sign in with your Google Account and safely sync your blood pressure readings.',
      onSignIn: () => {
        setAuthStatus(elements.loginSection, 'Opening Google Sign-In...', 'info');
        signIn();
      },
      showBackHome: true,
    });
  }
}

async function bootstrap() {
  startAutoRefresh();
  renderPage();

  await initAuth({
    onSuccess: () => {
      window.location.href = getNextPageUrl();
    },
    onError: (message) => {
      setAuthStatus(elements.loginSection, message, 'error');
    },
  });
}

bootstrap();
