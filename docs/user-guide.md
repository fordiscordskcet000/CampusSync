# CampusSync User Guide

This guide walks through every module in CampusSync and explains how your data is
stored. CampusSync opens with a sample workspace for **Asha Menon** so you can try
each feature straight away.

## Getting started

1. Open `index.html` in a modern browser (or serve the folder locally — see
   [installation.md](installation.md)).
2. Use the sidebar on the left to move between modules. On smaller screens, tap
   the menu button in the top bar to open the sidebar.
3. Switch between the light and dark interface at any time with the moon/sun
   button in the top bar. Your choice is saved for next time.
4. The first time the app loads, a sample set of assignments, attendance records,
   timetable slots, notes and preferences is prepared for you.

## Dashboard

The Dashboard is your at-a-glance summary:

- **Stat cards** show pending assignments, overall attendance percentage, the
  number of classes scheduled for today and the number of saved notes.
- **Upcoming assignments** lists the next pending deadlines, with overdue and
  soon-due items highlighted.
- **Today's classes** shows the timetable slots that fall on the current weekday.
- **Attendance overview** shows a progress bar for each course.
- **Recent notes** surfaces the three most recently updated notes.

Everything on the Dashboard updates automatically whenever you add, edit or
complete records in another module.

## Assignments

Use **Assignments** to capture coursework and deadlines.

- Enter a **title**, **course**, **due date** and **priority** (high, medium or
  low), then choose **Add assignment**.
- Assignments are listed with pending work first, sorted by due date. Each card
  shows the course, priority and a friendly due-date label such as
  "Due tomorrow" or "Overdue by 2 days".
- Use the circular check button on the right of a card to mark an assignment as
  **completed** (or return it to pending). Completed items are struck through
  and move below pending work.
- The **Completion progress** bar above the list shows how many assignments are
  finished out of the total.
- Select **Delete** (the bin icon) on a card and confirm to remove it.

Validation messages appear inline beneath the form if a required field is
missing.

## Attendance

The **Attendance** module calculates your attendance percentage per course and
overall.

- Set your institute's **minimum target** (default 75%) at the top of the page.
  The target is saved for next time.
- Add a course with the number of **classes attended** and **classes conducted**.
- Each course card shows its percentage, a progress bar and a planning hint:
  - If you are above the target, it tells you how many more classes you can
    miss safely.
  - If you are below the target, it tells you how many consecutive classes you
    need to attend to recover.
- Use **Mark present** or **Mark absent** to record a class quickly, or
  **Remove** to delete a course.

Courses below the target are highlighted in red so they stand out on the
Dashboard and in the course breakdown.

## Timetable

Use **Timetable** to map out your week from Monday to Saturday.

- Choose a **day**, **start time**, **end time**, **course** and optional
  **room**, then choose **Add to timetable**.
- Classes appear in day columns sorted by start time. Today's column is
  highlighted with a "Today" tag.
- Remove a slot with the **×** button on its card and confirm the prompt.

## Notes

**Notes** is a lightweight notebook for lecture points and revision reminders.

- Enter a **title**, optional **course** and the **note body**, then choose
  **Save note**.
- Note bodies keep their line breaks, so short lists stay readable.
- Use **Pin** to keep important notes at the top of the list and **Unpin** to
  return them to date order.
- Use the bin icon to delete a note after confirming.

## Search and filtering

The top bar includes a **global search** box that searches across every module
at once.

- Type at least one character to search assignments (title and course), notes
  (title, course and body), timetable slots (course, room and day) and
  attendance courses.
- Results are grouped by type and show a short description. Select a result to
  jump straight to that module; the matching card is highlighted briefly and
  scrolled into view.
- Press **Enter** to open the first result, or **Escape** to close the results
  panel.

Inside **Assignments**, the filter bar above the list narrows the visible cards:

- Use the **filter box** to match a title or course.
- Choose a **status** (all, pending, completed) and a **priority** (all, high,
  medium, low).
- The progress bar and totals always reflect every assignment, while the list
  shows only matching items. A summary line reports "Showing X of Y
  assignments" whenever a filter is active.
- Choose **Clear filters** to show everything again. Adding a new assignment
  also clears the filters so the new item is visible immediately.

## Keyboard shortcuts

CampusSync can be used without a mouse:

- Press **/** (when not typing in a field) or **Ctrl+K** (Cmd+K on macOS) to
  focus the global search box.
- Use **Arrow Down** and **Arrow Up** to move through search results, **Enter**
  to open the highlighted result and **Escape** to close the results panel.
- Press **Escape** to close the mobile navigation sidebar; focus returns to the
  menu button.
- Press **Tab** at the top of the page to reach the **Skip to main content**
  link, which jumps past the sidebar.
- After choosing a module in the sidebar, focus moves to the page heading so
  screen readers announce the new view.

## Notifications

**Notifications** lets you decide which reminders you want to see and how far
ahead they should appear.

- Toggle **Assignment reminders**, **Attendance alerts**, **Timetable
  reminders** and the **Weekly digest** on or off.
- Choose a **Remind me before** lead time: 15 minutes, 30 minutes, 1 hour or
  1 day.
- Choose **Save preferences** to store your choices. The badge in the panel
  header shows how many reminder types are enabled.
- Choose **Send test reminder** to preview the current configuration as a toast
  notification.

Turning a reminder off does not delete any assignments, attendance records or
timetable slots.

## Settings

**Settings** brings your profile, appearance and local data together.

### Student profile

Update your **full name**, **email**, **programme** and **semester**, then choose
**Save profile**. The sidebar profile card and the Dashboard greeting update
immediately. The email field must look like a valid address.

### Appearance

Pick **Light** or **Dark** under Appearance. This is the same preference as the
moon/sun button in the top bar, so both controls always stay in sync.

### Data management

Choose **Reset sample data** to clear the current workspace and restore the
original sample records for Asha Menon, including the default profile,
preferences and light theme. You will be asked to confirm first.

## About

The **About** page shows the current release version (1.0.0), a summary of the
technology and license, the student profile currently in use, the list of
included features and a short privacy statement. Use **Edit profile in
Settings** to jump straight to the profile form.

## How data is stored

CampusSync is fully client-side. Everything you enter is stored in your browser's
`localStorage` under keys starting with `campussync:`. Nothing is sent over the
network.

- Data is tied to the browser profile and the address you use to open the app.
- Clearing your browser's site data will remove your CampusSync records.
- Opening the app in a different browser or on another device starts with a
  fresh sample workspace.

## Troubleshooting

| Problem | What to try |
| --- | --- |
| A form will not save | Check for a red validation message below the form and make sure every required field is filled in. |
| A record disappeared | Records are stored per browser and per address. Make sure you opened the app from the same URL and browser profile. |
| The sidebar is hidden | On narrow screens, use the menu button in the top bar to reveal it. |
| Percentage looks unexpected | Check the target percentage and the attended/conducted counts for that course. The Dashboard uses the combined totals of every course. |
| The theme changed unexpectedly | The theme control in Settings and the top bar share one saved preference. Use **Reset sample data** to return to the light theme. |
| Reminder settings did not apply | Choose **Save preferences** in the Notifications panel before leaving the page. |
| A banner says local storage is unavailable | Your browser is blocking `localStorage` (for example private browsing or strict site settings). The app still works for the current session, but changes are lost when the tab closes. |

## Legacy Build Documentation

During the early stages of CampusSync development, an
experimental build was created to evaluate synchronization
and workspace restoration.

Build Information

- Build Version: 0.7.3
- Build Codename: MIDNIGHT
- Status: Discontinued

### Archived Demonstration

A demonstration of the original application is available
at the following location:

https://www.youtube.com/watch?v=idxZmYiVY3o

### Developer Information

The original developer's social media handle appears
briefly in the demonstration recording at 00:24.

The developer maintained a collection of workspace
photographs on Instagram.

One of those photographs contains a handwritten reference
to a legacy synchronization issue.

The corresponding issue was later resolved and documented
in the closed issues section of this repository.
