import { CONFIG, isClientIdConfigured } from './config.js';

/**
 * Handles Google Identity Services OAuth 2.0 token lifecycle,
 * including interactive sign-in, silent token refresh on 401, and sign-out.
 */
let tokenClient = null;
let accessToken = null;
let pendingTokenPromise = null;
let onAuthSuccessCallback = null;
let onAuthErrorCallback = null;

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
        reject(new Error('Google Identity Services failed to load. Check your internet connection.'));
      }
    }, 100);
  });
}

export async function initAuth({ onSuccess, onError }) {
  onAuthSuccessCallback = onSuccess;
  onAuthErrorCallback = onError;

  if (!isClientIdConfigured()) {
    onError?.('Google Client ID is not configured yet. Update CLIENT_ID in js/config.js.');
    return false;
  }

  try {
    await waitForGoogleIdentity();
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.CLIENT_ID,
      scope: CONFIG.SCOPES,
      callback: (response) => {
        if (response.error) {
          const message = response.error_description || response.error || 'Google authentication failed.';
          if (pendingTokenPromise) {
            pendingTokenPromise.reject(new Error(message));
            pendingTokenPromise = null;
          } else {
            onAuthErrorCallback?.(message);
          }
          return;
        }

        accessToken = response.access_token;

        if (pendingTokenPromise) {
          pendingTokenPromise.resolve(accessToken);
          pendingTokenPromise = null;
        } else {
          onAuthSuccessCallback?.(accessToken);
        }
      },
      error_callback: (err) => {
        const message = err?.message || 'Google Sign-In popup was closed or blocked.';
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
    onError?.(err.message);
    return false;
  }
}

export function signIn() {
  if (!isClientIdConfigured()) {
    onAuthErrorCallback?.('Please set your Google OAuth Client ID in js/config.js first.');
    return;
  }
  if (!tokenClient) {
    onAuthErrorCallback?.('Google Sign-In is still initializing. Please try again in a moment.');
    return;
  }
  tokenClient.requestAccessToken({ prompt: 'consent' });
}

/**
 * Attempts a silent token refresh (used when Drive API returns 401 Unauthorized).
 */
export function refreshAccessToken() {
  if (!tokenClient) {
    return Promise.reject(new Error('Auth client is not initialized.'));
  }

  return new Promise((resolve, reject) => {
    pendingTokenPromise = { resolve, reject };
    tokenClient.requestAccessToken({ prompt: '' });
  });
}

export function signOut() {
  const tokenToRevoke = accessToken;
  accessToken = null;

  if (tokenToRevoke && window.google?.accounts?.oauth2?.revoke) {
    window.google.accounts.oauth2.revoke(tokenToRevoke, () => {});
  }
}

export function getAccessToken() {
  return accessToken;
}
