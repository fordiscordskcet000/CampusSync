(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var KEY = 'timetable';
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var els = {};

  function getAll() {
    var list = CampusSync.Storage.get(KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveAll(list) {
    return CampusSync.Storage.set(KEY, list);
  }

  function showError(message) {
    if (!els.error) {
      return;
    }
    if (message) {
      els.error.textContent = message;
      els.error.hidden = false;
    } else {
      els.error.textContent = '';
      els.error.hidden = true;
    }
  }

  function refreshDashboard() {
    var dashboard = CampusSync.modules.dashboard;
    if (dashboard && typeof dashboard.render === 'function') {
      dashboard.render();
    }
  }

  function timeToMinutes(value) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''))) {
      return null;
    }
    var parts = String(value).split(':');
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function findConflict(entries, day, start, end, ignoreId) {
    var startMin = timeToMinutes(start);
    var endMin = timeToMinutes(end);
    var conflict = null;

    entries.forEach(function (entry) {
      if (conflict || entry.day !== day || entry.id === ignoreId) {
        return;
      }
      var otherStart = timeToMinutes(entry.start);
      var otherEnd = timeToMinutes(entry.end);
      if (otherStart === null || otherEnd === null) {
        return;
      }
      if (startMin < otherEnd && endMin > otherStart) {
        conflict = entry;
      }
    });

    return conflict;
  }

  function renderGrid() {
    if (!els.grid) {
      return;
    }

    var entries = getAll();
    var today = CampusSync.dayName();

    if (els.count) {
      els.count.textContent = entries.length + ' class' + (entries.length === 1 ? '' : 'es');
    }

    var html =
      '<div class="week-grid">' +
      DAYS.map(function (day) {
        var slots = entries
          .filter(function (entry) {
            return entry.day === day;
          })
          .sort(function (a, b) {
            return String(a.start || '').localeCompare(String(b.start || ''));
          });

        var isToday = day === today;
        var slotHtml = slots.length
          ? slots
              .map(function (entry) {
                var safeCourse = CampusSync.escapeHTML(entry.course);
                return (
                  '<article class="slot-card" data-id="' + CampusSync.escapeHTML(entry.id) + '">' +
                  '<div class="slot-top">' +
                  '<span class="slot-time">' +
                  CampusSync.escapeHTML(CampusSync.formatTime(entry.start)) +
                  ' – ' +
                  CampusSync.escapeHTML(CampusSync.formatTime(entry.end)) +
                  '</span>' +
                  '<button class="slot-delete" type="button" data-delete data-id="' + CampusSync.escapeHTML(entry.id) + '" data-title="' + safeCourse + '" data-day="' + CampusSync.escapeHTML(entry.day) + '" aria-label="Remove ' + safeCourse + ' on ' + CampusSync.escapeHTML(entry.day) + '" title="Remove class">' +
                  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>' +
                  '</button>' +
                  '</div>' +
                  '<div class="slot-course">' + safeCourse + '</div>' +
                  (entry.room ? '<div class="slot-meta">' + CampusSync.escapeHTML(entry.room) + '</div>' : '') +
                  '</article>'
                );
              })
              .join('')
          : '<p class="day-empty">No classes</p>';

        return (
          '<div class="day-column' + (isToday ? ' is-today' : '') + '">' +
          '<div class="day-head">' +
          '<span>' + day + '</span>' +
          (isToday ? '<span class="day-today-tag">Today</span>' : '') +
          '</div>' +
          '<div class="day-slots">' + slotHtml + '</div>' +
          '</div>'
        );
      }).join('') +
      '</div>';

    els.grid.innerHTML = html;
  }

  function handleSubmit(event) {
    event.preventDefault();

    var day = els.day ? els.day.value : '';
    var start = els.start ? els.start.value : '';
    var end = els.end ? els.end.value : '';
    var course = (els.course ? els.course.value : '').trim();
    var room = (els.room ? els.room.value : '').trim();

    if (DAYS.indexOf(day) === -1) {
      showError('Please choose a day between Monday and Saturday.');
      return;
    }
    if (!start || !end) {
      showError('Please enter both a start time and an end time.');
      return;
    }
    if (!course) {
      showError('Please enter the course for this class slot.');
      if (els.course) {
        els.course.focus();
      }
      return;
    }

    var startMin = timeToMinutes(start);
    var endMin = timeToMinutes(end);
    if (startMin === null || endMin === null) {
      showError('Please enter valid start and end times in 24-hour format (HH:MM).');
      return;
    }
    if (endMin <= startMin) {
      showError('The end time must be later than the start time.');
      if (els.end) {
        els.end.focus();
      }
      return;
    }

    var entries = getAll();
    var conflict = findConflict(entries, day, start, end, null);
    if (conflict) {
      showError(
        day + ' already has "' + conflict.course + '" from ' +
        CampusSync.formatTime(conflict.start) + ' to ' + CampusSync.formatTime(conflict.end) +
        '. Choose a different time slot.'
      );
      if (els.start) {
        els.start.focus();
      }
      return;
    }

    showError('');

    entries.push({
      id: CampusSync.uid('tt'),
      day: day,
      start: start,
      end: end,
      course: course,
      room: room,
      createdAt: new Date().toISOString()
    });

    if (!saveAll(entries)) {
      showError('Unable to save the class slot. Your browser storage may be unavailable.');
      return;
    }

    if (els.form) {
      els.form.reset();
    }

    renderGrid();
    refreshDashboard();
    CampusSync.showToast('Class added to your timetable.', 'success');
  }

  function handleGridClick(event) {
    var button = event.target.closest ? event.target.closest('button[data-delete]') : null;
    if (!button) {
      return;
    }

    var id = button.dataset.id;
    var title = button.dataset.title || 'this class';
    var day = button.dataset.day || '';
    if (!window.confirm('Remove "' + title + '" from ' + day + '?')) {
      return;
    }

    var remaining = getAll().filter(function (entry) {
      return entry.id !== id;
    });

    if (!saveAll(remaining)) {
      CampusSync.showToast('Unable to remove the class. Storage is unavailable.', 'error');
      return;
    }

    renderGrid();
    refreshDashboard();
    CampusSync.showToast('Class removed from your timetable.', 'success');
  }

  function render() {
    renderGrid();
  }

  function init() {
    els.form = document.getElementById('timetable-form');
    els.day = document.getElementById('timetable-day');
    els.start = document.getElementById('timetable-start');
    els.end = document.getElementById('timetable-end');
    els.course = document.getElementById('timetable-course');
    els.room = document.getElementById('timetable-room');
    els.error = document.getElementById('timetable-error');
    els.grid = document.getElementById('timetable-grid');
    els.count = document.getElementById('timetable-count');

    if (els.form) {
      els.form.addEventListener('submit', handleSubmit);
      els.form.addEventListener('reset', function () {
        showError('');
      });
      els.form.addEventListener('input', function () {
        showError('');
      });
    }

    if (els.grid) {
      els.grid.addEventListener('click', handleGridClick);
    }
  }

  CampusSync.registerModule('timetable', {
    init: init,
    render: render
  });
})();
