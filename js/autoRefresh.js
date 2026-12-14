/**
 * Automatically detects when a new version of the site is deployed
 * (e.g., after `git push` updates GitHub Pages) and refreshes the page.
 *
 * Checks the server's ETag / Last-Modified headers for index.html with
 * cache disabled. Pauses while the tab is hidden or if a form has unsaved input.
 */
const DEFAULT_INTERVAL_MS = 30000;

async function fetchSiteFingerprint() {
  try {
    const res = await fetch(`./index.html?_=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const etag = res.headers.get('etag') || '';
    const lastModified = res.headers.get('last-modified') || '';
    const fingerprint = `${etag}|${lastModified}`;
    return fingerprint !== '|' ? fingerprint : null;
  } catch {
    return null;
  }
}

function hasUnsavedFormInput() {
  const inputs = document.querySelectorAll('form input, form textarea');
  for (const el of inputs) {
    if (el.type === 'date' || el.type === 'time') continue;
    if (el.value && el.value.trim().length > 0) {
      return true;
    }
  }
  return false;
}

export function startAutoRefresh({
  intervalMs = DEFAULT_INTERVAL_MS,
  pauseWhenFormDirty = false,
} = {}) {
  let initialFingerprint = null;
  let checking = false;

  async function checkForUpdate() {
    if (checking || document.visibilityState === 'hidden') return;
    if (pauseWhenFormDirty && hasUnsavedFormInput()) return;

    checking = true;
    try {
      const current = await fetchSiteFingerprint();
      if (!current) return;

      if (initialFingerprint === null) {
        initialFingerprint = current;
        return;
      }

      if (current !== initialFingerprint) {
        const url = new URL(window.location.href);
        url.searchParams.set('refresh', String(Date.now()));
        window.location.replace(url.toString());
      }
    } finally {
      checking = false;
    }
  }

  // Capture initial fingerprint right after load
  checkForUpdate();

  // Periodically check while tab is visible
  const timerId = setInterval(checkForUpdate, intervalMs);

  // Also check immediately when the user switches back to this tab
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForUpdate();
    }
  });

  return () => clearInterval(timerId);
}
