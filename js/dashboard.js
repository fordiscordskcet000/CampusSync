(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});

  function read(key) {
    if (CampusSync.Storage && typeof CampusSync.Storage.get === 'function') {
      return CampusSync.Storage.get(key, []);
    }
    return [];
  }

  function getProfile() {
    var fallback = { name: 'Asha Menon', program: 'B.Tech CSE', semester: 'Semester 5' };
    if (CampusSync.Storage && typeof CampusSync.Storage.get === 'function') {
      var saved = CampusSync.Storage.get('profile', null);
      if (saved) {
        return saved;
      }
    }
    return fallback;
  }

  function getGreeting() {
    var hour = new Date().getHours();
    if (hour < 12) {
      return 'Good morning';
    }
    if (hour < 17) {
      return 'Good afternoon';
    }
    return 'Good evening';
  }

  function dueLabel(iso) {
    var days = CampusSync.daysUntil(iso);
    if (days === null) {
      return 'No due date';
    }
    if (days < 0) {
      return 'Overdue by ' + Math.abs(days) + ' day' + (Math.abs(days) === 1 ? '' : 's');
    }
    if (days === 0) {
      return 'Due today';
    }
    if (days === 1) {
      return 'Due tomorrow';
    }
    return 'Due ' + CampusSync.formatDate(iso, { day: 'numeric', month: 'short' });
  }

  function dueClass(iso) {
    var days = CampusSync.daysUntil(iso);
    if (days === null) {
      return '';
    }
    if (days < 0) {
      return 'is-overdue';
    }
    if (days <= 1) {
      return 'is-soon';
    }
    return '';
  }

  function sortByDueDate(list) {
    return list.slice().sort(function (a, b) {
      return String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
    });
  }

  function renderUpcoming(assignments) {
    var container = document.getElementById('dashboard-upcoming');
    if (!container) {
      return;
    }

    var pending = sortByDueDate(
      assignments.filter(function (item) {
        return item.status !== 'completed';
      })
    ).slice(0, 4);

    if (!pending.length) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<strong>No pending assignments</strong><br>' +
        'New coursework will appear here as soon as you add it.' +
        '</div>';
      return;
    }

    container.innerHTML =
      '<ul class="stack-list">' +
      pending
        .map(function (item) {
          return (
            '<li class="stack-item">' +
            '<div class="stack-main">' +
            '<span class="stack-title">' + CampusSync.escapeHTML(item.title) + '</span>' +
            '<span class="stack-meta">' +
            CampusSync.escapeHTML(item.course || 'General') +
            ' · <span class="' + dueClass(item.dueDate) + '">' + CampusSync.escapeHTML(dueLabel(item.dueDate)) + '</span>' +
            '</span>' +
            '</div>' +
            '<span class="badge badge-' + CampusSync.escapeHTML(item.priority || 'medium') + '">' +
            CampusSync.escapeHTML(item.priority || 'medium') +
            '</span>' +
            '</li>'
          );
        })
        .join('') +
      '</ul>';
  }

  function renderToday(entries) {
    var container = document.getElementById('dashboard-today');
    if (!container) {
      return;
    }

    var today = CampusSync.dayName();
    var classes = entries
      .filter(function (entry) {
        return entry.day === today;
      })
      .sort(function (a, b) {
        return String(a.start || '').localeCompare(String(b.start || ''));
      });

    if (!classes.length) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<strong>No classes on ' + today + '</strong><br>' +
        'Enjoy the free day or review your weekly timetable.' +
        '</div>';
      return;
    }

    container.innerHTML =
      '<ul class="stack-list">' +
      classes
        .map(function (entry) {
          return (
            '<li class="stack-item">' +
            '<div class="stack-main">' +
            '<span class="stack-title">' + CampusSync.escapeHTML(entry.course) + '</span>' +
            '<span class="stack-meta">' +
            CampusSync.escapeHTML(CampusSync.formatTime(entry.start)) +
            ' – ' +
            CampusSync.escapeHTML(CampusSync.formatTime(entry.end)) +
            (entry.room ? ' · ' + CampusSync.escapeHTML(entry.room) : '') +
            '</span>' +
            '</div>' +
            '<span class="time-chip">' + CampusSync.escapeHTML(CampusSync.formatTime(entry.start)) + '</span>' +
            '</li>'
          );
        })
        .join('') +
      '</ul>';
  }

  function renderAttendanceOverview(courses) {
    var container = document.getElementById('dashboard-attendance');
    if (!container) {
      return;
    }

    if (!courses.length) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<strong>No attendance records yet</strong><br>' +
        'Track attended and conducted classes per course to see your percentage.' +
        '</div>';
      return;
    }

    container.innerHTML =
      '<ul class="progress-list">' +
      courses
        .map(function (course) {
          var attended = Number(course.attended) || 0;
          var total = Number(course.total) || 0;
          var percentage = total > 0 ? (attended / total) * 100 : 0;
          var width = Math.max(0, Math.min(100, percentage));
          var tone = percentage >= 75 ? '' : ' is-low';
          return (
            '<li class="progress-item">' +
            '<div class="progress-head">' +
            '<span>' + CampusSync.escapeHTML(course.course) + '</span>' +
            '<strong>' + (total > 0 ? percentage.toFixed(1) + '%' : '—') + '</strong>' +
            '</div>' +
            '<div class="progress" role="presentation">' +
            '<div class="progress-bar' + tone + '" style="width: ' + width.toFixed(1) + '%"></div>' +
            '</div>' +
            '<span class="progress-meta">' + attended + ' of ' + total + ' classes attended</span>' +
            '</li>'
          );
        })
        .join('') +
      '</ul>';
  }

  function renderRecentNotes(notes) {
    var container = document.getElementById('dashboard-notes');
    if (!container) {
      return;
    }

    if (!notes.length) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<strong>Your notebook is empty</strong><br>' +
        'Capture lecture points and revision reminders in Notes.' +
        '</div>';
      return;
    }

    var recent = notes
      .slice()
      .sort(function (a, b) {
        return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      })
      .slice(0, 3);

    container.innerHTML =
      '<ul class="stack-list">' +
      recent
        .map(function (note) {
          var body = String(note.body || '').replace(/\s+/g, ' ').trim();
          var snippet = body.length > 90 ? body.slice(0, 90) + '…' : body;
          return (
            '<li class="stack-item">' +
            '<div class="stack-main">' +
            '<span class="stack-title">' + CampusSync.escapeHTML(note.title || 'Untitled note') + '</span>' +
            '<span class="stack-meta">' +
            CampusSync.escapeHTML(note.course || 'General') +
            (snippet ? ' · ' + CampusSync.escapeHTML(snippet) : '') +
            '</span>' +
            '</div>' +
            '</li>'
          );
        })
        .join('') +
      '</ul>';
  }

  function render() {
    var profile = getProfile();
    var assignments = read('assignments');
    var attendance = read('attendance');
    var timetable = read('timetable');
    var notes = read('notes');

    var pending = assignments.filter(function (item) {
      return item.status !== 'completed';
    });
    var completed = assignments.length - pending.length;
    var today = CampusSync.dayName();
    var classesToday = timetable.filter(function (entry) {
      return entry.day === today;
    });

    var greeting = document.getElementById('dashboard-greeting');
    if (greeting) {
      var summary = 'You have ' + pending.length + ' pending assignment' + (pending.length === 1 ? '' : 's') +
        ' and ' + classesToday.length + ' class' + (classesToday.length === 1 ? '' : 'es') + ' today.';
      greeting.textContent = getGreeting() + ', ' + (profile.name || 'student').split(' ')[0] + '. ' + summary;
    }

    var pendingEl = document.getElementById('stat-pending');
    var pendingSub = document.getElementById('stat-pending-sub');
    if (pendingEl) {
      pendingEl.textContent = String(pending.length);
    }
    if (pendingSub) {
      pendingSub.textContent = completed > 0
        ? completed + ' completed'
        : (pending.length ? 'Keep going — you have got this' : 'All caught up');
    }

    var totalAttended = 0;
    var totalClasses = 0;
    attendance.forEach(function (course) {
      totalAttended += Number(course.attended) || 0;
      totalClasses += Number(course.total) || 0;
    });
    var overall = totalClasses > 0 ? (totalAttended / totalClasses) * 100 : null;

    var attendanceEl = document.getElementById('stat-attendance');
    var attendanceSub = document.getElementById('stat-attendance-sub');
    if (attendanceEl) {
      attendanceEl.textContent = overall === null ? '—' : overall.toFixed(1) + '%';
    }
    if (attendanceSub) {
      attendanceSub.textContent = attendance.length
        ? 'Across ' + attendance.length + ' course' + (attendance.length === 1 ? '' : 's')
        : 'No courses tracked yet';
    }

    var classesEl = document.getElementById('stat-classes');
    var classesSub = document.getElementById('stat-classes-sub');
    if (classesEl) {
      classesEl.textContent = String(classesToday.length);
    }
    if (classesSub) {
      classesSub.textContent = 'Scheduled for ' + today;
    }

    var notesEl = document.getElementById('stat-notes');
    var notesSub = document.getElementById('stat-notes-sub');
    if (notesEl) {
      notesEl.textContent = String(notes.length);
    }
    if (notesSub) {
      notesSub.textContent = notes.length ? 'In your notebook' : 'Capture your first note';
    }

    renderUpcoming(assignments);
    renderToday(timetable);
    renderAttendanceOverview(attendance);
    renderRecentNotes(notes);
  }

  CampusSync.registerModule('dashboard', {
    init: function () {},
    render: render
  });
})();
