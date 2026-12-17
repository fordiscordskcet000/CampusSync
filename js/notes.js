(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var KEY = 'notes';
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

  function formatUpdated(value) {
    if (!value) {
      return '';
    }
    var date = new Date(value);
    if (isNaN(date.getTime())) {
      return '';
    }
    try {
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (err) {
      return '';
    }
  }

  function renderList() {
    if (!els.list) {
      return;
    }

    var notes = getAll();

    if (els.count) {
      els.count.textContent = notes.length + ' note' + (notes.length === 1 ? '' : 's');
    }

    if (!notes.length) {
      els.list.innerHTML =
        '<div class="empty-state">' +
        '<strong>Your notebook is empty</strong><br>' +
        'Save your first note using the form to keep key points handy.' +
        '</div>';
      return;
    }

    var sorted = notes.slice().sort(function (a, b) {
      if (!!b.pinned !== !!a.pinned) {
        return b.pinned ? 1 : -1;
      }
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });

    els.list.innerHTML =
      '<div class="notes-list">' +
      sorted
        .map(function (note) {
          var safeTitle = CampusSync.escapeHTML(note.title || 'Untitled note');
          var updated = formatUpdated(note.updatedAt);
          return (
            '<article class="note-card' + (note.pinned ? ' is-pinned' : '') + '" data-id="' + CampusSync.escapeHTML(note.id) + '">' +
            '<div class="note-head">' +
            '<div>' +
            '<div class="note-title">' + safeTitle + '</div>' +
            '<div class="note-meta">' +
            (note.course ? '<span class="badge badge-course">' + CampusSync.escapeHTML(note.course) + '</span>' : '') +
            (note.pinned ? '<span class="badge">Pinned</span>' : '') +
            (updated ? '<span>Updated ' + CampusSync.escapeHTML(updated) + '</span>' : '') +
            '</div>' +
            '</div>' +
            '<div class="note-actions">' +
            '<button class="btn btn-sm btn-secondary" type="button" data-action="pin" data-id="' + CampusSync.escapeHTML(note.id) + '" aria-label="' + (note.pinned ? 'Unpin ' : 'Pin ') + safeTitle + '">' + (note.pinned ? 'Unpin' : 'Pin') + '</button>' +
            '<button class="btn btn-icon" type="button" data-action="delete" data-id="' + CampusSync.escapeHTML(note.id) + '" data-title="' + safeTitle + '" aria-label="Delete ' + safeTitle + '" title="Delete note">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"></path></svg>' +
            '</button>' +
            '</div>' +
            '</div>' +
            '<p class="note-body">' + CampusSync.escapeHTML(note.body || '') + '</p>' +
            '</article>'
          );
        })
        .join('') +
      '</div>';
  }

  function handleSubmit(event) {
    event.preventDefault();

    var title = (els.title ? els.title.value : '').trim();
    var course = (els.course ? els.course.value : '').trim();
    var body = (els.body ? els.body.value : '').trim();

    if (!title) {
      showError('Please give your note a title.');
      if (els.title) {
        els.title.focus();
      }
      return;
    }
    if (!body) {
      showError('Please write something in the note body.');
      if (els.body) {
        els.body.focus();
      }
      return;
    }

    showError('');

    var notes = getAll();
    var now = new Date().toISOString();
    notes.push({
      id: CampusSync.uid('note'),
      title: title,
      course: course,
      body: body,
      pinned: false,
      createdAt: now,
      updatedAt: now
    });

    if (!saveAll(notes)) {
      showError('Unable to save the note. Your browser storage may be unavailable.');
      return;
    }

    if (els.form) {
      els.form.reset();
    }

    renderList();
    refreshDashboard();
    CampusSync.showToast('Note saved.', 'success');
  }

  function handleListClick(event) {
    var button = event.target.closest ? event.target.closest('button[data-action]') : null;
    if (!button) {
      return;
    }

    var id = button.dataset.id;
    var action = button.dataset.action;
    var notes = getAll();
    var target = null;

    notes.forEach(function (note) {
      if (note.id === id) {
        target = note;
      }
    });

    if (!target) {
      return;
    }

    if (action === 'delete') {
      var title = button.dataset.title || target.title || 'this note';
      if (!window.confirm('Delete "' + title + '"? This cannot be undone.')) {
        return;
      }
      notes = notes.filter(function (note) {
        return note.id !== id;
      });
      if (!saveAll(notes)) {
        CampusSync.showToast('Unable to delete the note. Storage is unavailable.', 'error');
        return;
      }
      renderList();
      refreshDashboard();
      CampusSync.showToast('Note deleted.', 'success');
      return;
    }

    if (action === 'pin') {
      target.pinned = !target.pinned;
      target.updatedAt = new Date().toISOString();
      if (!saveAll(notes)) {
        CampusSync.showToast('Unable to update the note. Storage is unavailable.', 'error');
        return;
      }
      renderList();
      refreshDashboard();
      CampusSync.showToast(target.pinned ? 'Note pinned.' : 'Note unpinned.', 'success');
    }
  }

  function render() {
    renderList();
  }

  function init() {
    els.form = document.getElementById('note-form');
    els.title = document.getElementById('note-title');
    els.course = document.getElementById('note-course');
    els.body = document.getElementById('note-body');
    els.error = document.getElementById('note-error');
    els.list = document.getElementById('notes-list');
    els.count = document.getElementById('notes-count');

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

  CampusSync.registerModule('notes', {
    init: init,
    render: render
  });
})();
