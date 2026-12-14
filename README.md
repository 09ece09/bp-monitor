# BP Monitor — Google Drive Sync

A free, client-side Blood Pressure Monitor hosted on **GitHub Pages** that uses **Google Identity Services** for Sign-In and the **Google Drive REST API** (`appDataFolder`) so every user's readings are stored privately in their own Google Drive.

Live URL (after enabling GitHub Pages): `https://09ece09.github.io/bp-monitor/`

---

## Project Structure (Modular by Page & Element)

```text
bp-monitor/
├── index.html                  # Home / Dashboard page (opens directly, right-corner Login)
├── login.html                  # Dedicated Google Sign-In page
├── add-reading.html            # Dedicated Add New Reading page (prompts Google login if signed out)
├── css/
│   ├── base.css                # Senior-friendly large typography, high-contrast tokens & buttons
│   ├── header.css              # Header bar with right-corner Login / Sign out button
│   ├── home.css                # Home page action bar styles
│   ├── auth.css                # Login page card styles
│   ├── summary.css             # Summary stats cards grid
│   ├── reading-form.css        # Large, accessible Add Reading form styles
│   └── history-table.css       # History table with inline delete confirm (no popups)
└── js/
    ├── config.js               # Google OAuth Client ID, scope, and API constants
    ├── auth.js                 # Google Identity Services login, session persistence & 401 refresh
    ├── driveApi.js             # Google Drive v3 appDataFolder read/create/save with 401 retry
    ├── bpClassifier.js         # Reading validation & AHA BP category classification
    ├── pages/
    │   ├── homePage.js         # Controller for index.html
    │   ├── loginPage.js        # Controller for login.html
    │   └── addReadingPage.js   # Controller for add-reading.html
    └── components/
        ├── header.js           # Header UI with right-corner Login / Sign out
        ├── authView.js         # Reusable Google Sign-In card
        ├── summaryCards.js     # Latest BP, Average BP, Average Pulse, Total count
        ├── readingForm.js      # Senior-friendly Add Reading form
        └── historyTable.js     # History table, inline delete & CSV export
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
