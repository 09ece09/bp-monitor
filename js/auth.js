import { CONFIG, isClientIdConfigured } from './config.js';

/**
 * Handles Google Identity Services OAuth 2.0 token lifecycle across multiple pages.
 * Persists the temporary access token in sessionStorage so navigating between
 * index.html, login.html, and add-reading.html keeps the user signed in.
 */
const TOKEN_STORAGE_KEY = 'bp_monitor_access_token';
const EXPIRY_STORAGE_KEY = 'bp_monitor_token_expiry';

let tokenClient = null;
let accessToken = loadStoredToken();
let pendingTokenPromise = null;
let onAuthSuccessCallback = null;
let onAuthErrorCallback = null;

function loadStoredToken() {
  try {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    const expiry = Number(sessionStorage.getItem(EXPIRY_STORAGE_KEY) || 0);
    if (token && (!expiry || Date.now() < expiry)) {
      return token;
    }
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(EXPIRY_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
  return null;
}

function storeToken(token, expiresInSeconds = 3500) {
  accessToken = token;
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    const expiryMs = Date.now() + Math.max(expiresInSeconds - 60, 60) * 1000;
    sessionStorage.setItem(EXPIRY_STORAGE_KEY, String(expiryMs));
  } catch {
    // Ignore storage errors
  }
}

function clearStoredToken() {
  accessToken = null;
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(EXPIRY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function waitForGoogleIdentity(timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }

    const start = Date.now();
    const timer = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(timer);
        resolve();
      } else if (Date.now() - start >= timeoutMs) {
        clearInterval(timer);
        reject(new Error('Google Sign-In could not load. Please check your internet connection.'));
      }
    }, 100);
  });
}

export async function initAuth({ onSuccess, onError } = {}) {
  onAuthSuccessCallback = onSuccess || null;
  onAuthErrorCallback = onError || null;

  if (!isClientIdConfigured()) {
    onAuthErrorCallback?.('Google Client ID is not configured yet. Update CLIENT_ID in js/config.js.');
    return false;
  }

  try {
    await waitForGoogleIdentity();
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.CLIENT_ID,
      scope: CONFIG.SCOPES,
      callback: (response) => {
        if (response.error) {
          const message = response.error_description || response.error || 'Google sign-in failed.';
          if (pendingTokenPromise) {
            pendingTokenPromise.reject(new Error(message));
            pendingTokenPromise = null;
          } else {
            onAuthErrorCallback?.(message);
          }
          return;
        }

        storeToken(response.access_token, Number(response.expires_in) || 3500);

        if (pendingTokenPromise) {
          pendingTokenPromise.resolve(accessToken);
          pendingTokenPromise = null;
        } else {
          onAuthSuccessCallback?.(accessToken);
        }
      },
      error_callback: (err) => {
        const message = err?.message || 'Google Sign-In was cancelled. Please try again.';
        if (pendingTokenPromise) {
          pendingTokenPromise.reject(new Error(message));
          pendingTokenPromise = null;
        } else {
          onAuthErrorCallback?.(message);
        }
      },
    });
    return true;
  } catch (err) {
    onAuthErrorCallback?.(err.message);
    return false;
  }
}

export function signIn() {
  if (!isClientIdConfigured()) {
    onAuthErrorCallback?.('Please set your Google OAuth Client ID in js/config.js first.');
    return;
  }
  if (!tokenClient) {
    onAuthErrorCallback?.('Google Sign-In is still loading. Please wait a second and try again.');
    return;
  }
  tokenClient.requestAccessToken({ prompt: 'select_account' });
}

/**
 * Attempts a silent token refresh (used when Drive API returns 401 Unauthorized).
 */
export function refreshAccessToken() {
  if (!tokenClient) {
    return Promise.reject(new Error('Please sign in again to continue.'));
  }

  return new Promise((resolve, reject) => {
    pendingTokenPromise = { resolve, reject };
    tokenClient.requestAccessToken({ prompt: '' });
  });
}

export function signOut() {
  const tokenToRevoke = accessToken;
  clearStoredToken();

  if (tokenToRevoke && window.google?.accounts?.oauth2?.revoke) {
    window.google.accounts.oauth2.revoke(tokenToRevoke, () => {});
  }
}

export function getAccessToken() {
  if (!accessToken) {
    accessToken = loadStoredToken();
  }
  return accessToken;
}

export function isSignedIn() {
  return Boolean(getAccessToken());
}
