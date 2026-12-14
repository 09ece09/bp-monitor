# BP Monitor — Google Drive Sync

A free, client-side Blood Pressure Monitor hosted on **GitHub Pages** that uses **Google Identity Services** for Sign-In and the **Google Drive REST API** (`appDataFolder`) so every user's readings are stored privately in their own Google Drive.

Live URL (after enabling GitHub Pages): `https://09ece09.github.io/bp-monitor/`

---

## Project Structure (Modular by Page & Element)

```text
bp-monitor/
├── index.html                  # Main HTML shell
├── css/
│   ├── base.css                # Design tokens, typography, shared buttons & badges
│   ├── header.css              # Header bar & sync status styles
│   ├── auth.css                # Login / Google Sign-In card styles
│   ├── summary.css             # Summary stats cards grid
│   ├── reading-form.css        # Add new reading form layout & inputs
│   └── history-table.css       # History table, actions & empty state
└── js/
    ├── config.js               # Google OAuth Client ID, scope, and API constants
    ├── auth.js                 # Google Identity Services login, 401 silent refresh, sign-out
    ├── driveApi.js             # Google Drive v3 appDataFolder read/create/save with 401 retry
    ├── bpClassifier.js         # Reading validation & AHA BP category classification
    ├── app.js                  # Main controller wiring state, services, and components
    └── components/
        ├── header.js           # Header UI & Sign-out button
        ├── authView.js         # Login screen UI
        ├── summaryCards.js     # Latest BP, Average BP, Average Pulse, Total count
        ├── readingForm.js      # Add reading form & validation feedback
        └── historyTable.js     # History table, delete entry & CSV export
```

---

## Setup Instructions

### 1. Configure Google Cloud Credentials
1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a project (e.g. `BP-Monitor`).
2. Go to **APIs & Services → Library**, search for **Google Drive API**, and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External**.
   - Add scope: `https://www.googleapis.com/auth/drive.appdata`.
   - Add your Gmail under **Test users** (or click **Publish App** to allow anyone to sign in).
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins**:
     - `https://09ece09.github.io`
     - `http://localhost:5500` (for local testing)
5. Copy the generated **Client ID**.

### 2. Add Your Client ID
Open `js/config.js` and replace `YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com` with your actual Client ID:

```js
CLIENT_ID: 'your-real-client-id.apps.googleusercontent.com',
```

### 3. Deploy on GitHub Pages
1. Push your code to the `main` branch of `09ece09/bp-monitor`.
2. In GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then click **Save**.
5. Wait 1–2 minutes and open `https://09ece09.github.io/bp-monitor/`.

---

## Protecting Your Codebase (Preventing Unauthorized Deletion or Edits)

Because `bp-monitor` is a **public** repository (required for free GitHub Pages):

1. **Strangers already cannot delete or push to your repo**: On GitHub, public means *read-only* for everyone else. Only you (the repo owner) and any collaborators you explicitly invite can push code or delete the repository.
2. **Do not add untrusted collaborators**: Check **Settings → Collaborators** and make sure nobody else has Write/Admin access.
3. **Protect the `main` branch** (recommended):
   - Go to **Settings → Branches → Add branch ruleset** (or **Add classic branch protection rule**).
   - Target branch: `main`.
   - Enable **Restrict deletions** (prevents deleting `main`).
   - Enable **Block force pushes** (prevents rewriting/wiping commit history).
   - Optionally enable **Require a pull request before merging** if you ever add contributors.
4. **Enable Two-Factor Authentication (2FA)** on your GitHub account (**Settings → Password and authentication**).
5. **Security of `CLIENT_ID`**: A Google OAuth **Web Client ID** is safe to keep in public frontend JavaScript—it only works on the exact **Authorized JavaScript origins** you whitelist in Google Cloud Console. Never commit a **Client Secret** (not used by this app).
