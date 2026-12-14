# BP Monitor — Google Drive Sync

A free, client-side Blood Pressure Monitor hosted on **GitHub Pages** that uses **Google Identity Services** for Sign-In and the **Google Drive REST API** (`appDataFolder`) so every user's readings are stored privately in their own Google Drive.

Live URL (after enabling GitHub Pages): `https://09ece09.github.io/bp-monitor/`

---

## Project Structure (Modular by Page & Element)

```text
bp-monitor/
├── index.html                  # Home page (Greeting, Latest Reading, + Add New Reading, Summary, Recent)
├── history.html                # Dedicated History page (timeline cards, Refresh, Export CSV)
├── add-reading.html            # Dedicated Add & Edit Reading page (Date, Time, Sys, Dia, Pulse, Notes)
├── reading-details.html        # Dedicated Details page (Full BP info, guidance, Edit, Delete, Prev/Next)
├── login.html                  # Dedicated Google Sign-In page
├── css/
│   ├── base.css                # Medical palette (#0F766E, #14B8A6, #2563EB), typography, buttons & badges
│   ├── header.css              # Clean navigation header with right-corner Login / Sign out
│   ├── home.css                # Hero greeting card, glassmorphic latest reading & primary CTA
│   ├── summary.css             # 4 essential Health Summary cards
│   ├── timeline.css            # Timeline cards for History & Recent Readings
│   ├── reading-form.css        # Senior-friendly Add / Edit Reading form
│   ├── details.css             # Dedicated Reading Details page layout
│   └── auth.css                # Dedicated Login page card
└── js/
    ├── config.js               # Google OAuth Client ID, scope, and API constants
    ├── auth.js                 # Google Identity Services login, session persistence & 401 refresh
    ├── driveApi.js             # Google Drive v3 appDataFolder read/create/save with 401 retry
    ├── bpClassifier.js         # Validation & Normal/Elevated/High/Critical classification
    ├── recordUtils.js          # Greeting, date/time formatting & backwards-compatible record parsing
    ├── pages/
    │   ├── homePage.js         # Controller for index.html
    │   ├── historyPage.js      # Controller for history.html
    │   ├── addReadingPage.js   # Controller for add-reading.html (Add & Edit)
    │   ├── detailsPage.js      # Controller for reading-details.html
    │   └── loginPage.js        # Controller for login.html
    └── components/
        ├── header.js           # Header bar with Home/History nav & right-corner Login/Sign out
        ├── heroGreeting.js     # Greeting + Latest Reading glass card
        ├── summaryCards.js     # Latest Reading, Average BP, Average Pulse, Total Records
        ├── timelineCards.js    # Timeline cards & CSV export
        ├── readingForm.js      # Add / Edit reading form with live status preview
        └── authView.js         # Reusable Google Sign-In card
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
