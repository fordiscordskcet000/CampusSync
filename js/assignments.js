(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var KEY = 'assignments';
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
    return 'Due ' + CampusSync.formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' });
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

  function renderList() {
    if (!els.list) {
      return;
    }

    var assignments = getAll();

    if (els.count) {
      els.count.textContent = assignments.length + ' total';
    }

    if (!assignments.length) {
      els.list.innerHTML =
        '<div class="empty-state">' +
        '<strong>Nothing on your list yet</strong><br>' +
        'Add your first assignment using the form to start tracking deadlines.' +
        '</div>';
      return;
    }

    var sorted = assignments.slice().sort(function (a, b) {
      return String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
    });

    els.list.innerHTML =
      '<ul class="item-list">' +
      sorted
        .map(function (item) {
          return (
            '<li class="item-card" data-id="' + CampusSync.escapeHTML(item.id) + '">' +
            '<div class="item-main">' +
            '<span class="item-title">' + CampusSync.escapeHTML(item.title) + '</span>' +
            '<div class="item-meta">' +
            '<span class="badge badge-course">' + CampusSync.escapeHTML(item.course || 'General') + '</span>' +
            '<span class="' + dueClass(item.dueDate) + '">' + CampusSync.escapeHTML(dueLabel(item.dueDate)) + '</span>' +
            '<span class="badge badge-' + CampusSync.escapeHTML(item.priority || 'medium') + '">' +
            CampusSync.escapeHTML(item.priority || 'medium') + ' priority' +
            '</span>' +
            '</div>' +
            '</div>' +
            '<div class="item-actions">' +
            '<button class="btn btn-icon btn-delete-assignment" type="button" data-id="' + CampusSync.escapeHTML(item.id) + '" data-title="' + CampusSync.escapeHTML(item.title) + '" aria-label="Delete ' + CampusSync.escapeHTML(item.title) + '" title="Delete">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"></path>' +
            '</svg>' +
            '</button>' +
            '</div>' +
            '</li>'
          );
        })
        .join('') +
      '</ul>';
  }

  function handleSubmit(event) {
    event.preventDefault();

    var title = (els.title ? els.title.value : '').trim();
    var course = (els.course ? els.course.value : '').trim();
    var dueDate = els.due ? els.due.value : '';
    var priority = els.priority ? els.priority.value : 'medium';

    if (!title) {
      showError('Please enter a title for the assignment.');
      if (els.title) {
        els.title.focus();
      }
      return;
    }
    if (!course) {
      showError('Please enter the course this assignment belongs to.');
      if (els.course) {
        els.course.focus();
      }
      return;
    }
    if (!dueDate) {
      showError('Please choose a due date.');
      if (els.due) {
        els.due.focus();
      }
      return;
    }

    showError('');

    var assignments = getAll();
    assignments.push({
      id: CampusSync.uid('asg'),
      title: title,
      course: course,
      dueDate: dueDate,
      priority: priority,
      status: 'pending',
      createdAt: new Date().toISOString()
    });

    if (!saveAll(assignments)) {
      showError('Unable to save the assignment. Your browser storage may be unavailable.');
      return;
    }

    if (els.form) {
      els.form.reset();
    }
    if (els.priority) {
      els.priority.value = 'medium';
    }

    renderList();
    refreshDashboard();
    CampusSync.showToast('Assignment added.', 'success');
  }

  function handleListClick(event) {
    var button = event.target.closest ? event.target.closest('.btn-delete-assignment') : null;
    if (!button) {
      return;
    }

    var id = button.dataset.id;
    var title = button.dataset.title || 'this assignment';
    if (!window.confirm('Delete "' + title + '"? This cannot be undone.')) {
      return;
    }

    var remaining = getAll().filter(function (item) {
      return item.id !== id;
    });

    if (!saveAll(remaining)) {
      CampusSync.showToast('Unable to delete the assignment. Storage is unavailable.', 'error');
      return;
    }

    renderList();
    refreshDashboard();
    CampusSync.showToast('Assignment deleted.', 'success');
  }

  function render() {
    renderList();
  }

  function init() {
    els.form = document.getElementById('assignment-form');
    els.title = document.getElementById('assignment-title');
    els.course = document.getElementById('assignment-course');
    els.due = document.getElementById('assignment-due');
    els.priority = document.getElementById('assignment-priority');
    els.error = document.getElementById('assignment-error');
    els.list = document.getElementById('assignment-list');
    els.count = document.getElementById('assignment-count');

    if (els.form) {
      els.form.addEventListener('submit', handleSubmit);
      els.form.addEventListener('reset', function () {
        showError('');
      });
    }

    if (els.list) {
      els.list.addEventListener('click', handleListClick);
    }
  }

  CampusSync.registerModule('assignments', {
    init: init,
    render: render
  });
})();
