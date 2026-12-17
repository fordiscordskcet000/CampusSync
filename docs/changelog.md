# Changelog

All notable changes to CampusSync are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) and
the project uses semantic versioning.

## [Unreleased]

### Added
- CampusSync demo video link in the README, About page and user guide.
- SVG favicon and browser theme-color metadata.
- Offline and browser storage notes in the installation guide and user guide.

### Changed
- Added `.gitattributes` to keep line endings consistent.

## [1.0.0] — 2026-12-17

First stable release of CampusSync.

### Added
- About page with release metadata, student profile summary, feature checklist,
  privacy notes and a shortcut to profile settings.
- Architecture documentation covering boot sequence, module contract, storage
  schema, theming, search and accessibility.

### Changed
- Bumped application version to 1.0.0 in the application namespace, About page
  and README badges.
- Refined top-bar page titles for every module.
- Finalised README, user guide, installation guide and changelog for release.

### Fixed
- Sample data reset now restores preferences, notification defaults and the
  light theme alongside workspace records.

## [0.9.0] — Storage refactor and error handling

### Added
- Schema versioning and per-collection normalizers in the storage layer.
- Corrupt-record recovery, in-memory fallback when `localStorage` is blocked
  and cross-tab change notifications.
- Global error and unhandled-rejection reporting with a throttled error toast.

## [0.8.0] — Accessibility and mobile polish

### Added
- Skip-to-content link and focus management when switching views.
- Keyboard support for global search (arrow keys, Enter, Escape) and a `/` or
  Ctrl/Cmd+K shortcut.
- Focus trap for the open mobile sidebar, swipe gestures to open and close it,
  and `inert`/`aria-hidden` handling while closed.
- Session-only storage warning banner and throttled error toasts for unexpected
  failures.

### Changed
- Module and settings grids now stack cleanly on tablets and phones.
- Form rows and theme options collapse to a single column on small screens.

## [0.7.0] — Search, filters and validation

### Added
- Global search across assignments, notes, timetable slots and attendance
  courses, with highlighted targets.
- Assignment filters for text, status and priority, plus a filtered-results
  summary and clear action.
- Timetable validation for time format, end-after-start ordering and
  same-day overlaps.

### Added (documentation)
- User guide sections for search, filtering and keyboard shortcuts.

## [0.6.0] — Appearance and notifications

### Added
- Dark theme with saved preference and a top-bar toggle.
- Notification preferences: four reminder switches, configurable lead time,
  save action and test reminder toast.
- Settings view with student profile editing, appearance selection and sample
  data reset.

### Changed
- User guide refreshed to cover appearance, notifications and settings.

## [0.5.0] — Timetable, notes and sample workspace

### Added
- Weekly timetable for Monday to Saturday with today highlighting and removal.
- Notes module with pinning, line-break preservation and updated timestamps.
- Sample workspace for Asha Menon covering assignments, attendance, timetable
  slots, notes, preferences and notification defaults.
- Sidebar profile card now reflects the stored student profile.

## [0.4.0] — Coursework and attendance

### Added
- Assignment management with validation, due-date labels, priority badges and
  delete confirmation.
- Assignment completion tracking with progress bar and completed styling.
- Attendance calculator with per-course breakdown, target percentage,
  present/absent quick actions and planning hints.

### Fixed
- Dashboard summary cards update immediately after changes in other modules.

## [0.3.0] — Dashboard and persistence

### Added
- Dashboard with stat cards, upcoming assignments, today's classes, attendance
  overview and recent notes.
- Namespaced local storage utilities with JSON parsing and safe fallbacks.

## [0.2.0] — Navigation shell

### Added
- Fixed blue sidebar with CampusSync branding, student profile card and
  active-link styling.
- Sticky top bar with page title, date and mobile menu button.
- Responsive off-canvas sidebar for tablet and mobile layouts.

## [0.1.0] — Project foundation

### Added
- HTML, CSS and JavaScript project structure with core design tokens.
- MIT license, git ignore rules and asset folders.
- Project overview and installation guide.
