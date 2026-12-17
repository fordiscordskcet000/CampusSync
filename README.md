# CampusSync

CampusSync is a student productivity workspace that brings assignments, attendance,
timetables, notes and reminders together in a single, calm interface. It is built
entirely with HTML5, CSS3 and vanilla JavaScript, and stores all data locally in the
browser using `localStorage` — no account, server or build step is required.

## Looking for the Original Demo? HINT : FIND THE YOUTUBE LINK

The original demonstration recording was removed during
a recent documentation cleanup.

Previous versions of the user guide are still available
through the repository's commit history.

To locate the archived demonstration:

1. Open the repository's Commits section.
2. Look for a recent commit related to the legacy build.
3. Inspect the changes made to docs/user-guide.md.
4. Follow the archived demonstration link.
5. Pay close attention to the developer credits.

Some references to the original synchronization problem
can also be found in the repository's closed issues.

![Status](https://img.shields.io/badge/status-stable-brightgreen)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-blue)

## Highlights

- **Dashboard** — a daily overview of pending work, upcoming deadlines, today's
  classes and attendance health.
- **Assignments** — capture coursework with course, due date and priority,
  track completion progress and keep pending work at the top.
- **Attendance calculator** — record attended and conducted classes per course,
  see your percentage and plan how many classes you can afford to miss.
- **Weekly timetable** — organise your week by day, time slot, course and room.
- **Notes** — keep lecture notes and revision points organised by course.
- **Notification preferences** — choose which reminders matter, set a lead time
  and send a test reminder to confirm your choices.
- **Settings** — manage your student profile, appearance, theme and sample
  workspace data.
- **About** — release details, the current student profile, an included-features
  checklist and privacy notes.
- **Search** — jump straight to assignments, notes, classes and courses from the
  top bar.
- **Light and dark themes** — switch appearance at any time; the choice is saved.
- **Responsive layout** — a full sidebar on desktop and a slide-out navigation
  drawer on mobile.

## Student profile

The application ships with a sample student profile for **Asha Menon** so that
every module is populated on first launch. Profile details can be changed from
**Settings**.

## Project structure

```text
CampusSync/
├── index.html              # Application shell and module markup
├── css/
│   ├── style.css           # Design tokens, layout and component styles
│   ├── responsive.css      # Breakpoint-specific responsive rules
│   └── darkmode.css        # Dark theme overrides
├── js/
│   ├── app.js              # Bootstrapping, navigation, search and shared UI
│   ├── dashboard.js        # Dashboard module
│   ├── assignments.js      # Assignment management module
│   ├── attendance.js       # Attendance calculator module
│   ├── timetable.js        # Weekly timetable module
│   ├── notes.js            # Notes management module
│   ├── settings.js         # Profile, preferences and about modules
│   └── storage.js          # LocalStorage utilities and sample data
├── assets/
│   ├── images/             # Application imagery
│   └── icons/              # Application icons
├── docs/
│   ├── installation.md     # Setup and local running instructions
│   ├── user-guide.md       # Module-by-module usage guide
│   ├── architecture.md     # Technical architecture notes
│   └── changelog.md        # Release history
├── README.md
├── LICENSE
└── .gitignore
```

## Getting started

No installation or package manager is needed. Clone the repository and open
`index.html` in a modern browser, or serve the folder with any static file server:

```bash
git clone https://github.com/fordiscordskcet000/CampusSync.git
cd CampusSync
python -m http.server 8080
```

Then visit <http://localhost:8080>. See [docs/installation.md](docs/installation.md)
for alternative options and troubleshooting.

## Documentation

- [Installation guide](docs/installation.md)
- [User guide](docs/user-guide.md)
- [Architecture notes](docs/architecture.md)
- [Changelog](docs/changelog.md)

## Technology

- HTML5 semantic markup
- CSS3 custom properties, flexbox and grid
- Vanilla JavaScript (ES5-compatible syntax, no framework)
- Browser `localStorage` for persistence
- Fully client-side and offline friendly

## Privacy

CampusSync keeps everything on your device. Assignments, notes, attendance
records and preferences never leave the browser and are only cleared when you
clear site data or use the reset option in Settings.

## License

Released under the [MIT License](LICENSE).
