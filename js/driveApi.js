import { CONFIG } from './config.js';
import { getAccessToken, refreshAccessToken, requestDriveConsent } from './auth.js';

/**
 * Google Drive REST API v3 client for storing BP records
 * inside the user's hidden appDataFolder.
 */
const FILE_ID_STORAGE_KEY = 'bp_monitor_drive_file_id';

let driveFileId = loadStoredFileId();

function loadStoredFileId() {
  try {
    return sessionStorage.getItem(FILE_ID_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function storeFileId(id) {
  driveFileId = id;
  try {
    if (id) {
      sessionStorage.setItem(FILE_ID_STORAGE_KEY, id);
    } else {
      sessionStorage.removeItem(FILE_ID_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function authorizedFetch(url, options = {}, allowRetry = true) {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Not signed in to Google.');
  }

  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`,
  };

  const response = await fetch(url, { ...options, headers });

  if (response.status === 401 && allowRetry) {
    await refreshAccessToken();
    return authorizedFetch(url, options, false);
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    if (
      response.status === 403 &&
      allowRetry &&
      errorText.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')
    ) {
      await requestDriveConsent();
      return authorizedFetch(url, options, false);
    }
    throw new Error(`Google Drive API error (${response.status}): ${errorText || response.statusText}`);
  }

  return response;
}

export function resetDriveState() {
  storeFileId(null);
}

export async function createDriveFile(initialRecords = []) {
  const metadata = {
    name: CONFIG.FILE_NAME,
    parents: ['appDataFolder'],
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append(
    'file',
    new Blob([JSON.stringify(initialRecords)], { type: 'application/json' })
  );

  const response = await authorizedFetch(
    `${CONFIG.DRIVE_UPLOAD_BASE}/files?uploadType=multipart`,
    {
      method: 'POST',
      body: form,
    }
  );

  const fileData = await response.json();
  storeFileId(fileData.id);
  return driveFileId;
}

export async function loadRecordsFromDrive() {
  const query = encodeURIComponent(`name='${CONFIG.FILE_NAME}'`);
  const searchUrl = `${CONFIG.DRIVE_API_BASE}/files?spaces=appDataFolder&q=${query}&fields=files(id,name)`;

  const searchRes = await authorizedFetch(searchUrl);
  const data = await searchRes.json();

  if (data.files && data.files.length > 0) {
    storeFileId(data.files[0].id);
    const fileRes = await authorizedFetch(
      `${CONFIG.DRIVE_API_BASE}/files/${driveFileId}?alt=media`
    );
    const records = await fileRes.json();
    return Array.isArray(records) ? records : [];
  }

  await createDriveFile([]);
  return [];
}

export async function saveRecordsToDrive(records) {
  if (!driveFileId) {
    await createDriveFile(records);
    return;
  }

  await authorizedFetch(
    `${CONFIG.DRIVE_UPLOAD_BASE}/files/${driveFileId}?uploadType=media`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(records),
    }
  );
}
