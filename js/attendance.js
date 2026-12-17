(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var KEY = 'attendance';
  var TARGET_KEY = 'attendanceTarget';
  var DEFAULT_TARGET = 75;
  var els = {};

  function getAll() {
    var list = CampusSync.Storage.get(KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveAll(list) {
    return CampusSync.Storage.set(KEY, list);
  }

  function getTarget() {
    var value = Number(CampusSync.Storage.get(TARGET_KEY, DEFAULT_TARGET));
    if (!isFinite(value) || value < 1 || value > 100) {
      return DEFAULT_TARGET;
    }
    return Math.round(value);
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

  function percentOf(attended, total) {
    return total > 0 ? (Number(attended) / Number(total)) * 100 : null;
  }

  function plannerMessage(attended, total, target) {
    if (total <= 0) {
      return 'Add conducted classes to see how many you can miss.';
    }

    var percentage = percentOf(attended, total);

    if (percentage >= target) {
      var skippable = Math.floor((100 * attended) / target) - total;
      if (skippable > 0) {
        return 'You can miss up to ' + skippable + ' more class' + (skippable === 1 ? '' : 'es') + ' and stay above ' + target + '%.';
      }
      return 'You are right at the limit — attend the next class to stay safe.';
    }

    if (target >= 100) {
      var remaining = total - attended;
      return 'Attend ' + remaining + ' more class' + (remaining === 1 ? '' : 'es') + ' to reach 100%.';
    }

    var needed = Math.ceil((target * total - 100 * attended) / (100 - target));
    if (needed < 1) {
      needed = 1;
    }
    return 'Attend ' + needed + ' more class' + (needed === 1 ? '' : 'es') + ' in a row to reach ' + target + '%.';
  }

  function renderSummary() {
    var courses = getAll();
    var target = getTarget();
    var attended = 0;
    var total = 0;

    courses.forEach(function (course) {
      attended += Number(course.attended) || 0;
      total += Number(course.total) || 0;
    });

    var overall = total > 0 ? (attended / total) * 100 : null;

    if (els.overall) {
      els.overall.textContent = overall === null ? '—' : overall.toFixed(1) + '%';
      els.overall.classList.toggle('is-low', overall !== null && overall < target);
    }

    if (els.overallSub) {
      if (!courses.length) {
        els.overallSub.textContent = 'No classes recorded yet';
      } else {
        var note = 'Across ' + courses.length + ' course' + (courses.length === 1 ? '' : 's') + ' · target ' + target + '%';
        if (overall !== null && overall < target) {
          note += ' · below target';
        }
        els.overallSub.textContent = note;
      }
    }

    if (els.target && document.activeElement !== els.target) {
      els.target.value = String(target);
    }

    if (els.count) {
      els.count.textContent = courses.length + ' course' + (courses.length === 1 ? '' : 's');
    }

    return target;
  }

  function renderList() {
    if (!els.list) {
      return;
    }

    var courses = getAll();
    var target = getTarget();

    if (!courses.length) {
      els.list.innerHTML =
        '<div class="empty-state">' +
        '<strong>No courses tracked yet</strong><br>' +
        'Add a course with its attended and conducted class counts to begin.' +
        '</div>';
      return;
    }

    var sorted = courses.slice().sort(function (a, b) {
      return String(a.course || '').localeCompare(String(b.course || ''));
    });

    els.list.innerHTML =
      '<ul class="item-list">' +
      sorted
        .map(function (course) {
          var attended = Number(course.attended) || 0;
          var total = Number(course.total) || 0;
          var percentage = percentOf(attended, total);
          var width = percentage === null ? 0 : Math.max(0, Math.min(100, percentage));
          var low = percentage !== null && percentage < target;
          var safeName = CampusSync.escapeHTML(course.course);
          return (
            '<li class="attendance-item" data-id="' + CampusSync.escapeHTML(course.id) + '">' +
            '<div class="attendance-head">' +
            '<div>' +
            '<div class="attendance-title">' + safeName + '</div>' +
            '<div class="stack-meta">' + attended + ' attended · ' + total + ' conducted</div>' +
            '</div>' +
            '<span class="attendance-percent' + (low ? ' is-low' : '') + '">' +
            (percentage === null ? '—' : percentage.toFixed(1) + '%') +
            '</span>' +
            '</div>' +
            '<div class="progress" role="presentation">' +
            '<div class="progress-bar' + (low ? ' is-low' : '') + '" style="width: ' + width.toFixed(1) + '%"></div>' +
            '</div>' +
            '<p class="attendance-note">' + CampusSync.escapeHTML(plannerMessage(attended, total, target)) + '</p>' +
            '<div class="attendance-actions">' +
            '<button class="btn btn-sm btn-soft-success" type="button" data-action="present" data-id="' + CampusSync.escapeHTML(course.id) + '" aria-label="Mark present for ' + safeName + '">Mark present</button>' +
            '<button class="btn btn-sm btn-soft-danger" type="button" data-action="absent" data-id="' + CampusSync.escapeHTML(course.id) + '" aria-label="Mark absent for ' + safeName + '">Mark absent</button>' +
            '<button class="btn btn-sm btn-secondary attendance-delete" type="button" data-action="delete" data-id="' + CampusSync.escapeHTML(course.id) + '" data-title="' + safeName + '">Remove</button>' +
            '</div>' +
            '</li>'
          );
        })
        .join('') +
      '</ul>';
  }

  function renderAll() {
    renderSummary();
    renderList();
    refreshDashboard();
  }

  function handleSubmit(event) {
    event.preventDefault();

    var course = (els.course ? els.course.value : '').trim();
    var attendedRaw = els.attended ? String(els.attended.value).trim() : '';
    var totalRaw = els.total ? String(els.total.value).trim() : '';

    if (!course) {
      showError('Please enter a course name.');
      if (els.course) {
        els.course.focus();
      }
      return;
    }

    if (attendedRaw === '') {
      showError('Please enter the number of classes attended.');
      if (els.attended) {
        els.attended.focus();
      }
      return;
    }

    if (totalRaw === '') {
      showError('Please enter the number of classes conducted.');
      if (els.total) {
        els.total.focus();
      }
      return;
    }

    var attended = Number(attendedRaw);
    var total = Number(totalRaw);

    if (!isFinite(attended) || !isFinite(total) || attended % 1 !== 0 || total % 1 !== 0) {
      showError('Class counts must be whole numbers.');
      return;
    }

    if (attended < 0 || total < 1) {
      showError('Attended must be 0 or more and conducted must be at least 1.');
      return;
    }

    if (attended > total) {
      showError('Classes attended cannot be greater than classes conducted.');
      if (els.attended) {
        els.attended.focus();
      }
      return;
    }

    showError('');

    var courses = getAll();
    courses.push({
      id: CampusSync.uid('att'),
      course: course,
      attended: attended,
      total: total,
      updatedAt: new Date().toISOString()
    });

    if (!saveAll(courses)) {
      showError('Unable to save the course. Your browser storage may be unavailable.');
      return;
    }

    if (els.form) {
      els.form.reset();
    }

    renderAll();
    CampusSync.showToast('Course added to attendance.', 'success');
  }

  function handleListClick(event) {
    var button = event.target.closest ? event.target.closest('button[data-action]') : null;
    if (!button) {
      return;
    }

    var id = button.dataset.id;
    var action = button.dataset.action;
    var courses = getAll();
    var target = null;

    courses.forEach(function (course) {
      if (course.id === id) {
        target = course;
      }
    });

    if (!target) {
      return;
    }

    if (action === 'delete') {
      var title = button.dataset.title || target.course;
      if (!window.confirm('Remove "' + title + '" from attendance tracking?')) {
        return;
      }
      courses = courses.filter(function (course) {
        return course.id !== id;
      });
      if (!saveAll(courses)) {
        CampusSync.showToast('Unable to remove the course. Storage is unavailable.', 'error');
        return;
      }
      renderAll();
      CampusSync.showToast('Course removed.', 'success');
      return;
    }

    if (action === 'present' || action === 'absent') {
      target.attended = (Number(target.attended) || 0) + (action === 'present' ? 1 : 0);
      target.total = (Number(target.total) || 0) + 1;
      target.updatedAt = new Date().toISOString();
      if (!saveAll(courses)) {
        CampusSync.showToast('Unable to update attendance. Storage is unavailable.', 'error');
        return;
      }
      renderAll();
      CampusSync.showToast(
        'Marked ' + action + ' for ' + target.course + '.',
        action === 'present' ? 'success' : 'warning'
      );
    }
  }

  function handleTargetChange() {
    if (!els.target) {
      return;
    }

    var value = Number(els.target.value);
    if (!isFinite(value) || value < 1 || value > 100) {
      els.target.value = String(getTarget());
      CampusSync.showToast('Target must be a number between 1 and 100.', 'error');
      return;
    }

    value = Math.round(value);
    CampusSync.Storage.set(TARGET_KEY, value);
    renderSummary();
    renderList();
    refreshDashboard();
  }

  function render() {
    renderSummary();
    renderList();
  }

  function init() {
    els.form = document.getElementById('attendance-form');
    els.course = document.getElementById('attendance-course');
    els.attended = document.getElementById('attendance-attended');
    els.total = document.getElementById('attendance-total');
    els.error = document.getElementById('attendance-error');
    els.list = document.getElementById('attendance-list');
    els.count = document.getElementById('attendance-count');
    els.overall = document.getElementById('attendance-overall');
    els.overallSub = document.getElementById('attendance-overall-sub');
    els.target = document.getElementById('attendance-target');

    if (els.form) {
      els.form.addEventListener('submit', handleSubmit);
      els.form.addEventListener('reset', function () {
        showError('');
      });
    }

    if (els.list) {
      els.list.addEventListener('click', handleListClick);
    }

    if (els.target) {
      els.target.addEventListener('change', handleTargetChange);
    }
  }

  CampusSync.registerModule('attendance', {
    init: init,
    render: render
  });
})();
