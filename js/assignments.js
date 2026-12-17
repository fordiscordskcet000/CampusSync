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

  function getFilters() {
    return {
      query: (els.filterSearch ? els.filterSearch.value : '').trim().toLowerCase(),
      status: els.filterStatus ? els.filterStatus.value : 'all',
      priority: els.filterPriority ? els.filterPriority.value : 'all'
    };
  }

  function matchesFilters(item, filters) {
    var status = item.status === 'completed' ? 'completed' : 'pending';
    if (filters.status !== 'all' && status !== filters.status) {
      return false;
    }
    if (filters.priority !== 'all' && (item.priority || 'medium') !== filters.priority) {
      return false;
    }
    if (filters.query) {
      var haystack = [item.title, item.course].join(' ').toLowerCase();
      if (haystack.indexOf(filters.query) === -1) {
        return false;
      }
    }
    return true;
  }

  function filtersActive(filters) {
    return !!filters.query || filters.status !== 'all' || filters.priority !== 'all';
  }

  function resetFilters() {
    if (els.filterSearch) {
      els.filterSearch.value = '';
    }
    if (els.filterStatus) {
      els.filterStatus.value = 'all';
    }
    if (els.filterPriority) {
      els.filterPriority.value = 'all';
    }
  }

  function renderList() {
    if (!els.list) {
      return;
    }

    var assignments = getAll();
    var totalCount = assignments.length;
    var completedCount = assignments.filter(function (item) {
      return item.status === 'completed';
    }).length;
    var progressPercent = totalCount ? (completedCount / totalCount) * 100 : 0;

    if (els.count) {
      els.count.textContent = totalCount + ' total';
    }
    if (els.progressLabel) {
      els.progressLabel.textContent = completedCount + ' of ' + totalCount + ' completed';
    }
    if (els.progressBar) {
      els.progressBar.style.width = progressPercent.toFixed(1) + '%';
    }

    var filters = getFilters();
    var filtering = filtersActive(filters);
    var visible = assignments.filter(function (item) {
      return matchesFilters(item, filters);
    });

    if (els.filterSummary) {
      if (filtering) {
        els.filterSummary.hidden = false;
        els.filterSummary.textContent =
          'Showing ' + visible.length + ' of ' + totalCount + ' assignment' + (totalCount === 1 ? '' : 's') + '.';
      } else {
        els.filterSummary.hidden = true;
        els.filterSummary.textContent = '';
      }
    }

    if (!totalCount) {
      els.list.innerHTML =
        '<div class="empty-state">' +
        '<strong>Nothing on your list yet</strong><br>' +
        'Add your first assignment using the form to start tracking deadlines.' +
        '</div>';
      return;
    }

    if (!visible.length) {
      els.list.innerHTML =
        '<div class="empty-state">' +
        '<strong>No assignments match your filters</strong><br>' +
        'Try a different search term or clear the filters to see everything.' +
        '</div>';
      return;
    }

    var sorted = visible.slice().sort(function (a, b) {
      var aDone = a.status === 'completed' ? 1 : 0;
      var bDone = b.status === 'completed' ? 1 : 0;
      if (aDone !== bDone) {
        return aDone - bDone;
      }
      return String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
    });

    els.list.innerHTML =
      '<ul class="item-list">' +
      sorted
        .map(function (item) {
          var isDone = item.status === 'completed';
          var safeTitle = CampusSync.escapeHTML(item.title);
          return (
            '<li class="item-card' + (isDone ? ' is-completed' : '') + '" data-id="' + CampusSync.escapeHTML(item.id) + '">' +
            '<div class="item-main">' +
            '<span class="item-title">' + safeTitle + '</span>' +
            '<div class="item-meta">' +
            '<span class="badge badge-course">' + CampusSync.escapeHTML(item.course || 'General') + '</span>' +
            '<span class="' + dueClass(item.dueDate) + '">' + CampusSync.escapeHTML(dueLabel(item.dueDate)) + '</span>' +
            '<span class="badge badge-' + CampusSync.escapeHTML(item.priority || 'medium') + '">' +
            CampusSync.escapeHTML(item.priority || 'medium') + ' priority' +
            '</span>' +
            (isDone ? '<span class="badge badge-done">Completed</span>' : '') +
            '</div>' +
            '</div>' +
            '<div class="item-actions">' +
            '<button class="btn-toggle-assignment" type="button" data-id="' + CampusSync.escapeHTML(item.id) + '" aria-pressed="' + (isDone ? 'true' : 'false') + '" aria-label="' + (isDone ? 'Mark ' : 'Complete ') + safeTitle + '" title="' + (isDone ? 'Mark as pending' : 'Mark as completed') + '">' +
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>' +
            '</button>' +
            '<button class="btn btn-icon btn-delete-assignment" type="button" data-id="' + CampusSync.escapeHTML(item.id) + '" data-title="' + safeTitle + '" aria-label="Delete ' + safeTitle + '" title="Delete">' +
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
      createdAt: new Date().toISOString(),
      completedAt: null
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
    resetFilters();

    renderList();
    refreshDashboard();
    CampusSync.showToast('Assignment added.', 'success');
  }

  function handleListClick(event) {
    var toggle = event.target.closest ? event.target.closest('.btn-toggle-assignment') : null;
    if (toggle) {
      var assignments = getAll();
      var target = null;
      assignments.forEach(function (item) {
        if (item.id === toggle.dataset.id) {
          target = item;
        }
      });
      if (!target) {
        return;
      }

      var wasCompleted = target.status === 'completed';
      target.status = wasCompleted ? 'pending' : 'completed';
      target.completedAt = wasCompleted ? null : new Date().toISOString();

      if (!saveAll(assignments)) {
        CampusSync.showToast('Unable to update the assignment. Storage is unavailable.', 'error');
        renderList();
        return;
      }

      renderList();
      refreshDashboard();
      CampusSync.showToast(
        wasCompleted ? 'Assignment marked as pending.' : 'Assignment completed. Nice work!',
        'success'
      );
      return;
    }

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
    els.progressBar = document.getElementById('assignment-progress-bar');
    els.progressLabel = document.getElementById('assignment-progress-label');
    els.filterSearch = document.getElementById('assignment-filter-search');
    els.filterStatus = document.getElementById('assignment-filter-status');
    els.filterPriority = document.getElementById('assignment-filter-priority');
    els.filterSummary = document.getElementById('assignment-filter-summary');
    els.filterClear = document.getElementById('assignment-filter-clear');

    if (els.form) {
      els.form.addEventListener('submit', handleSubmit);
      els.form.addEventListener('reset', function () {
        showError('');
      });
    }

    if (els.list) {
      els.list.addEventListener('click', handleListClick);
    }

    if (els.filterSearch) {
      els.filterSearch.addEventListener('input', renderList);
    }
    if (els.filterStatus) {
      els.filterStatus.addEventListener('change', renderList);
    }
    if (els.filterPriority) {
      els.filterPriority.addEventListener('change', renderList);
    }
    if (els.filterClear) {
      els.filterClear.addEventListener('click', function () {
        resetFilters();
        renderList();
      });
    }
  }

  CampusSync.registerModule('assignments', {
    init: init,
    render: render
  });
})();
