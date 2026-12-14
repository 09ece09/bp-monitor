/**
 * Central application configuration.
 * Replace CLIENT_ID with your OAuth 2.0 Web Client ID from Google Cloud Console.
 */
export const CONFIG = {
  CLIENT_ID: '661531256880-6p1i6p6rtmo27i1f5moi9a256c7d9o9o.apps.googleusercontent.com',
  SCOPES: 'https://www.googleapis.com/auth/drive.appdata openid profile',
  FILE_NAME: 'bp_monitor_data.json',
  DRIVE_API_BASE: 'https://www.googleapis.com/drive/v3',
  DRIVE_UPLOAD_BASE: 'https://www.googleapis.com/upload/drive/v3',
};

export function isClientIdConfigured() {
  return Boolean(
    CONFIG.CLIENT_ID &&
      !CONFIG.CLIENT_ID.includes('YOUR_GOOGLE_CLIENT_ID')
  );
}
