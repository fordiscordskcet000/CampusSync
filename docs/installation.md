# Installation Guide

CampusSync is a static web application. It does not require Node.js, a database,
a web server or any build tooling to run.

## Requirements

- A modern browser with JavaScript enabled (Chrome, Edge, Firefox or Safari)
- Browser storage (`localStorage`) enabled so workspace data persists between visits
- Git (only if you want to clone the repository)
- Optional: Python 3 or Node.js if you prefer to serve the files over HTTP

No network connection is required once the project files are on disk; CampusSync
runs entirely offline.

## Option 1 — Open the application directly

1. Clone the repository:

   ```bash
   git clone https://github.com/fordiscordskcet000/CampusSync.git
   cd CampusSync
   ```

2. Double-click `index.html` (or drag it into your browser).

The application works from the `file://` protocol because every script and
stylesheet is loaded locally and all data is stored in the browser.

## Option 2 — Serve with Python

```bash
cd CampusSync
python -m http.server 8080
```

Open <http://localhost:8080> in your browser. On Windows, `py -m http.server 8080`
works if `python` is not on your PATH.

## Option 3 — Serve with Node.js

```bash
cd CampusSync
npx serve .
```

Open the URL printed by the command (usually <http://localhost:3000>).

## Option 4 — VS Code Live Server

1. Install the **Live Server** extension in Visual Studio Code.
2. Open the `CampusSync` folder.
3. Right-click `index.html` and choose **Open with Live Server**.

## First launch

When CampusSync opens for the first time it prepares a sample workspace for
**Asha Menon**, including sample assignments, attendance records, timetable
slots, notes and default preferences. This lets you explore every module
immediately.

To start from an empty workspace, open **Settings → Data management** and choose
**Clear all data**, or edit the profile details and remove the sample records
from each module.

## Where data is stored

All records are saved in the browser's `localStorage` under keys prefixed with
`campussync:`. Data is scoped to the browser, the device and the address you use
to open the application. For example, records created at
`http://localhost:8080` are not visible at `http://localhost:3000`.

Use **Settings → Data management → Reset sample data** to restore the original
demo workspace.

## Updating

Pull the latest changes from the repository and refresh the browser. Because
there is no build step, no reinstall is required:

```bash
git pull origin main
```

If a future version changes the stored data format, CampusSync's storage layer
handles missing fields gracefully and keeps existing records intact.

## Troubleshooting

| Symptom | Suggested fix |
| --- | --- |
| Page looks unstyled | Make sure the `css/` folder sits next to `index.html` and the files were not renamed. |
| Data disappears after moving the folder | `localStorage` is tied to the origin. Data saved under one URL or port is not shared with another. |
| Nothing changes when clicking buttons | Confirm JavaScript is enabled and that there are no script errors in the browser console. |
| Reset button does not restore samples | Clear site data for the page in your browser settings, then reload. |
| Fonts look different across machines | CampusSync uses a system font stack, so typography adapts to the fonts installed on the device. |

## Build information

CampusSync is distributed as a static build. There is no compilation,
transpilation or bundling step: the files in the repository are the files that
run in the browser.

- `index.html` loads `css/style.css`, `css/responsive.css` and
  `css/darkmode.css`, followed by the scripts in `js/`.
- `js/app.js` bootstraps the interface; each module registers itself through
  `CampusSync.registerModule`.
- `js/storage.js` prepares the sample workspace on first launch when no
  `campussync:` keys exist.

To create a deployable copy, simply upload the repository contents (excluding
`.git/`) to any static host.

## Uninstalling

Delete the project folder and clear the site's stored data from your browser
settings. No files are written outside the repository and the browser profile.
