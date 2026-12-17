# CampusSync Architecture

CampusSync is a client-side single-page application built with HTML5, CSS3 and
vanilla JavaScript. There is no server, bundler, framework or external runtime
dependency. The browser is responsible for rendering, state management and
persistence through `localStorage`.

## Design goals

- **Zero setup** — open `index.html` and the app runs.
- **Local-first privacy** — no network calls and no accounts; all records stay
  in the browser.
- **Modular scripts** — each feature owns its markup hooks, events and render
  logic in a dedicated file.
- **Graceful degradation** — corrupt records, missing fields and unavailable
  storage are handled without breaking the interface.
- **Accessible and responsive** — keyboard operation, semantic landmarks and a
  mobile navigation drawer are built in.

## Directory layout

```text
index.html            Application shell, navigation, module markup and script tags
css/
  style.css           Design tokens, base styles, layout and components
  responsive.css      Breakpoint overrides (960px, 760px, 600px, and below)
  darkmode.css        Dark theme token overrides and component fixes
js/
  app.js              Bootstrapping, navigation, theme, search, profile, shared helpers
  storage.js          Schema-aware persistence layer and sample workspace data
  dashboard.js        Dashboard module
  assignments.js      Assignment management, completion tracking and filtering
  attendance.js       Attendance calculator and target planning
  timetable.js        Weekly timetable with validation and conflict detection
  notes.js            Notes with pinning and line-break preservation
  settings.js         Notification preferences, profile settings and data reset
assets/
  images/             Reserved for application imagery
  icons/              Reserved for application icons
docs/                 Project documentation
```

## Script load order

`index.html` loads scripts at the end of `<body>` in this order:

1. `js/app.js` — creates the `CampusSync` namespace, configuration, shared
   helpers and the module registry. Its DOM-ready hook is registered first.
2. `js/storage.js` — defines `CampusSync.Storage` and `CampusSync.SampleData`.
3. Module files (`dashboard.js`, `assignments.js`, `attendance.js`,
   `timetable.js`, `notes.js`, `settings.js`) — each calls
   `CampusSync.registerModule(id, { init, render })`.
4. When `DOMContentLoaded` fires, `app.js` runs the boot sequence.

## Boot sequence

`app.js` initialises the application in a fixed order:

1. Cache DOM elements (sidebar, top bar, views, theme toggle, search).
2. Synchronise sidebar accessibility state for the current viewport.
3. Check storage availability and show a session-only warning banner if
   `localStorage` is blocked.
4. Register media-query, touch-swipe, keyboard, search and click handlers.
5. Run `Storage.migrate()` to upgrade/normalise stored records.
6. Run `Storage.seedIfEmpty()` to create the sample workspace when keys are
   absent.
7. Subscribe to cross-tab storage changes.
8. Call `applyProfile()` and `applyTheme(preferences.theme)`.
9. Call `init()` on every registered module exactly once.
10. Navigate to the view named in the URL hash (or `dashboard`).

## Module contract

Every feature file registers an object with two optional functions:

```js
CampusSync.registerModule('assignments', {
  init: init,      // bind DOM events once
  render: render   // paint the module from current storage state
});
```

`init` runs once during boot. `render` runs whenever the module becomes the
active view, when another module changes data that affects it (for example,
assignments call `CampusSync.modules.dashboard.render()`), and after a reset.

The shared `navigate(viewId)` function in `app.js`:

- toggles `.active` and `hidden` on `.view[data-view]` sections;
- updates `.nav-link` state and `aria-current="page"`;
- calls the target module's `render()`;
- updates the top-bar title and `document.title`;
- writes the view id to the URL hash with `history.replaceState`;
- closes the mobile sidebar and moves focus to the view heading.

## State and persistence

### Storage keys

All keys are prefixed with `campussync:` and stored as JSON:

| Key | Shape |
| --- | --- |
| `campussync:profile` | `{ name, email, program, semester }` |
| `campussync:preferences` | `{ theme: "light" \| "dark" }` |
| `campussync:notifications` | `{ assignmentReminders, attendanceAlerts, timetableReminders, weeklyDigest, leadTime }` |
| `campussync:attendanceTarget` | number between 1 and 100 |
| `campussync:assignments` | array of `{ id, title, course, dueDate, priority, status, createdAt, completedAt }` |
| `campussync:attendance` | array of `{ id, course, attended, total, updatedAt }` |
| `campussync:timetable` | array of `{ id, day, start, end, course, room, createdAt }` |
| `campussync:notes` | array of `{ id, title, course, body, pinned, createdAt, updatedAt }` |
| `campussync:meta` | `{ schemaVersion, migratedAt }` |

### `CampusSync.Storage` API

- `get(key, fallback)` — reads JSON, discards corrupt values and runs the key's
  normalizer so callers always receive a predictable shape.
- `set(key, value)` — normalizes and serializes the value; returns a boolean.
- `remove(key)`, `clear()` — deletes one key or every namespaced key.
- `isAvailable()` — probes `localStorage` with a temporary key.
- `migrate()` — upgrades records to the current `SCHEMA_VERSION` (2) and writes
  the meta record.
- `onChange(callback)` — subscribes to changes broadcast from other tabs via
  the `storage` event.
- `seedIfEmpty()` — writes the sample workspace for any missing collection.

### Normalizers and migration

Each collection has a normalizer in `storage.js` that coerces values into the
expected types, drops unusable records and regenerates missing identifiers.
When stored JSON is unreadable, the key is removed and the caller receives its
fallback. `migrate()` runs every normalizer once per schema version, so older
records gain new fields (for example `completedAt` on assignments) without
manual intervention.

### In-memory fallback

If `localStorage` throws (private browsing quotas, disabled storage, sandboxed
frames), writes are redirected to an in-memory map for the lifetime of the page.
The interface stays usable and the warning banner explains that changes are
session-only.

## Shared helpers (`app.js`)

- `escapeHTML(value)` — escapes `& < > " '` before any user data is inserted
  through `innerHTML`; all render functions pass record fields through it.
- `uid(prefix)`, `todayISO()`, `parseISODate(iso)`, `formatDate()`,
  `formatTime()`, `daysUntil()`, `dayName()` — date and identifier utilities.
- `showToast(message, type)` — accessible toast notifications in the
  `role="status"` live region.
- `applyProfile()`, `applyTheme()`, `getPreferences()`, `savePreferences()` —
  keep the sidebar, theme attribute and stored preferences in sync.
- `reportUnexpectedError(context, error)` — logs to the console and shows a
  throttled, user-friendly error toast.

## Theming

Light tokens are defined in `:root` in `css/style.css`. Dark tokens are scoped
to `html[data-theme="dark"]` in `css/darkmode.css`, with a few component-level
fixes for surfaces that use hard-coded colours. `app.js` sets the
`data-theme` attribute at boot and persists changes in `preferences.theme`.
The top-bar button and the Settings radio group both call `applyTheme()` and
`savePreferences()`, so they can never disagree.

## Global search

The top-bar search builds a result list on each keystroke from assignments,
notes, timetable entries and attendance courses. Matching is a case-insensitive
substring check over relevant fields. Results are capped at eight and rendered
as `role="option"` buttons inside a `role="listbox"` panel. Selecting a result
navigates to the owning view and briefly highlights the matching `[data-id]`
element. Arrow keys move the active option, Enter opens it and Escape closes
the panel.

## Responsive and mobile navigation

- Above 960px the sidebar is a fixed column and `.main-column` is offset by
  `--sidebar-width`.
- At 960px and below the sidebar becomes an off-canvas drawer toggled by the
  top-bar button or a right-edge swipe. A translucent overlay closes it on
  click, and the closed drawer is marked `inert` and `aria-hidden`.
- `body.nav-open` locks background scrolling while the drawer is open.
- Grids (`stat-grid`, `dashboard-grid`, `module-grid`, `settings-layout`,
  `week-grid`) step down through `css/responsive.css`.

## Accessibility

- Semantic landmarks: `aside`, `nav`, `header`, `main`, `section` with
  `aria-labelledby`.
- A skip link targets `#main-content`; focus moves to the view heading after
  navigation and returns to the menu button when the drawer closes.
- All icon-only buttons carry `aria-label`/`title`; toggle controls expose
  `aria-pressed`; form errors use `role="alert"`.
- The mobile drawer traps Tab focus while open.
- `/` or Ctrl/Cmd+K focuses search; Escape closes search results or the drawer.

## Error handling

- Form validation is inline per module, with specific messages for missing
  fields, invalid ranges, invalid times and overlapping timetable slots.
- Storage reads/writes return safe fallbacks rather than throwing.
- Uncaught errors and unhandled promise rejections are logged and surfaced as
  a throttled toast instead of leaving the UI silent.
- Resetting sample data checks the result of `clear()` before continuing.

## Browser support

CampusSync targets current Chrome, Edge, Firefox and Safari. It uses standard
DOM APIs, `localStorage`, CSS custom properties, flexbox and grid. `inert` is
used as a progressive enhancement for the closed mobile drawer.

## Extending the app

To add a module:

1. Add a nav button with `data-view="<id>"` and a
   `<section class="view" id="view-<id>" data-view="<id>" hidden>` block.
2. Add a script that registers `{ init, render }` with
   `CampusSync.registerModule('<id>', ...)`.
3. Add a storage key and normalizer in `storage.js` if the module persists data.
4. Include the script in `index.html` before the closing `</body>` tag.
5. Optionally call `CampusSync.modules.dashboard.render()` after data changes.

## Known limitations

- Data is local to one browser and origin; there is no cloud sync or account
  system.
- Notification preferences control in-app indicators and test toasts; CampusSync
  does not schedule operating-system notifications.
- The timetable grid shows Monday to Saturday with horizontal scrolling on
  narrow screens.
