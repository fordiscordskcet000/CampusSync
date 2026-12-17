# CampusSync User Guide

This guide walks through every module in CampusSync and explains how your data is
stored. CampusSync opens with a sample workspace for **Asha Menon** so you can try
each feature straight away.

## Getting started

1. Open `index.html` in a modern browser (or serve the folder locally — see
   [installation.md](installation.md)).
2. Use the sidebar on the left to move between modules. On smaller screens, tap
   the menu button in the top bar to open the sidebar.
3. The first time the app loads, a sample set of assignments, attendance records,
   timetable slots and notes is prepared for you.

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
- Assignments are listed in due-date order. Each card shows the course, priority
  and a friendly due-date label such as "Due tomorrow" or "Overdue by 2 days".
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

## Notifications

Notification preferences are not available in this build. They will be added in
an upcoming update.

## Settings and About

Profile settings, appearance options and the About panel are planned for an
upcoming update.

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

### Legacy Build Reference

Build version: 0.7.3
Build codename: MIDNIGHT
Build status: Experimental
Demonstration recording: YOUR_YOUTUBE_LINK
Developer credits: 00:24

The experimental synchronization component was retained
for internal evaluation. Outstanding synchronization
references were recorded separately by the developer.
