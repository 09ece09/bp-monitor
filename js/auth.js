import { CONFIG, isClientIdConfigured } from './config.js';

/**
 * Handles Google Identity Services OAuth 2.0 token lifecycle and user profile
 * (name & Google avatar) across all dedicated pages via sessionStorage.
 */
const TOKEN_STORAGE_KEY = 'bp_monitor_access_token';
const EXPIRY_STORAGE_KEY = 'bp_monitor_token_expiry';
const PROFILE_STORAGE_KEY = 'bp_monitor_user_profile';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

let tokenClient = null;
let accessToken = loadStoredToken();
let userProfile = loadStoredProfile();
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
    // Ignore storage errors
  }
  return null;
}

function loadStoredProfile() {
  try {
    const raw = sessionStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function storeProfile(profile) {
  userProfile = profile;
  try {
    if (profile) {
      sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } else {
      sessionStorage.removeItem(PROFILE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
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

function clearStoredSession() {
  accessToken = null;
  userProfile = null;
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(EXPIRY_STORAGE_KEY);
    sessionStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function fetchGoogleProfile(token) {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const profile = {
      name: data.name || data.given_name || '',
      firstName: data.given_name || (data.name ? data.name.split(' ')[0] : ''),
      picture: data.picture || '',
    };
    storeProfile(profile);
    return profile;
  } catch {
    return null;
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

  // If already signed in but profile not cached yet, fetch quietly in background
  if (accessToken && !userProfile) {
    fetchGoogleProfile(accessToken);
  }

  try {
    await waitForGoogleIdentity();
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.CLIENT_ID,
      scope: CONFIG.SCOPES,
      callback: async (response) => {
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

        const hasDriveScope =
          typeof window.google?.accounts?.oauth2?.hasGrantedAnyScope === 'function'
            ? window.google.accounts.oauth2.hasGrantedAnyScope(response, DRIVE_SCOPE)
            : (response.scope || '').includes(DRIVE_SCOPE);

        if (!hasDriveScope) {
          clearStoredSession();
          const message =
            'Google Drive permission was not granted. Please tick the Google Drive permission checkbox when signing in.';
          if (pendingTokenPromise) {
            pendingTokenPromise.reject(new Error(message));
            pendingTokenPromise = null;
          } else {
            onAuthErrorCallback?.(message);
          }
          return;
        }

        storeToken(response.access_token, Number(response.expires_in) || 3500);
        await fetchGoogleProfile(response.access_token);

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
  tokenClient.requestAccessToken({ prompt: 'consent' });
}

export function requestDriveConsent() {
  if (!tokenClient) {
    return Promise.reject(new Error('Please sign out and sign in again to grant Drive permission.'));
  }

  return new Promise((resolve, reject) => {
    pendingTokenPromise = { resolve, reject };
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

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
  clearStoredSession();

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

export function getUserProfile() {
  if (!userProfile) {
    userProfile = loadStoredProfile();
  }
  return userProfile;
}

export function isSignedIn() {
  return Boolean(getAccessToken());
}
