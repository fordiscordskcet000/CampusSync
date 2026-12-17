(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  CampusSync.VERSION = '1.0.0';
  CampusSync.modules = CampusSync.modules || {};
  CampusSync.currentView = 'dashboard';

  var els = {};
  var VIEW_TITLES = {
    dashboard: 'Dashboard',
    assignments: 'Assignments',
    attendance: 'Attendance',
    timetable: 'Timetable',
    notes: 'Notes',
    notifications: 'Notifications',
    settings: 'Settings',
    about: 'About'
  };

  CampusSync.registerModule = function (id, module) {
    CampusSync.modules[id] = module || {};
  };

  /* ------------------------------------------------------------------------
     Shared helpers
     ------------------------------------------------------------------------ */

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function pad2(num) {
    return num < 10 ? '0' + num : String(num);
  }

  function todayISO() {
    var now = new Date();
    return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
  }

  function parseISODate(iso) {
    if (!iso || typeof iso !== 'string') {
      return null;
    }
    var parts = iso.split('-');
    if (parts.length !== 3) {
      return null;
    }
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return isNaN(date.getTime()) ? null : date;
  }

  function formatDate(iso, options) {
    var date = parseISODate(iso);
    if (!date) {
      return '—';
    }
    try {
      return date.toLocaleDateString('en-GB', options || { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (err) {
      return iso;
    }
  }

  function formatTime(time) {
    if (!time || typeof time !== 'string') {
      return '—';
    }
    var parts = time.split(':');
    if (parts.length < 2) {
      return time;
    }
    var hours = Number(parts[0]);
    var minutes = parts[1];
    if (isNaN(hours)) {
      return time;
    }
    var suffix = hours >= 12 ? 'PM' : 'AM';
    var display = hours % 12 === 0 ? 12 : hours % 12;
    return display + ':' + minutes + ' ' + suffix;
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function daysUntil(iso) {
    var date = parseISODate(iso);
    if (!date) {
      return null;
    }
    return Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000);
  }

  function dayName(date) {
    var names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return names[(date || new Date()).getDay()];
  }

  function showToast(message, type) {
    var container = document.getElementById('toast-container');
    if (!container) {
      return;
    }
    var toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' toast-' + type : '');
    toast.textContent = message;
    container.appendChild(toast);
    window.setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 3200);
  }

  CampusSync.escapeHTML = escapeHTML;
  CampusSync.uid = uid;
  CampusSync.todayISO = todayISO;
  CampusSync.parseISODate = parseISODate;
  CampusSync.formatDate = formatDate;
  CampusSync.formatTime = formatTime;
  CampusSync.daysUntil = daysUntil;
  CampusSync.dayName = dayName;
  CampusSync.showToast = showToast;

  /* ------------------------------------------------------------------------
     Navigation
     ------------------------------------------------------------------------ */

  function cacheElements() {
    els.sidebar = document.getElementById('sidebar');
    els.overlay = document.getElementById('sidebar-overlay');
    els.menuToggle = document.getElementById('menu-toggle');
    els.sidebarClose = document.getElementById('sidebar-close');
    els.themeToggle = document.getElementById('theme-toggle');
    els.navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link[data-view]'));
    els.views = Array.prototype.slice.call(document.querySelectorAll('.view[data-view]'));
    els.pageTitle = document.getElementById('page-title');
    els.topbarDate = document.getElementById('topbar-date');
    els.searchInput = document.getElementById('global-search-input');
    els.searchResults = document.getElementById('search-results');
  }

  /* ------------------------------------------------------------------------
     Preferences and theme
     ------------------------------------------------------------------------ */

  function getPreferences() {
    var prefs = {};
    if (CampusSync.Storage && typeof CampusSync.Storage.get === 'function') {
      prefs = CampusSync.Storage.get('preferences', {});
    }
    return prefs && typeof prefs === 'object' && !Array.isArray(prefs) ? prefs : {};
  }

  function savePreferences(patch) {
    var prefs = getPreferences();
    Object.keys(patch || {}).forEach(function (key) {
      prefs[key] = patch[key];
    });
    if (CampusSync.Storage && typeof CampusSync.Storage.set === 'function') {
      CampusSync.Storage.set('preferences', prefs);
    }
    return prefs;
  }

  function applyTheme(theme) {
    var resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    CampusSync.theme = resolved;

    if (els.themeToggle) {
      var label = resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      els.themeToggle.setAttribute('aria-pressed', resolved === 'dark' ? 'true' : 'false');
      els.themeToggle.setAttribute('aria-label', label);
      els.themeToggle.setAttribute('title', label);
    }
  }

  function toggleTheme() {
    var next = CampusSync.theme === 'dark' ? 'light' : 'dark';
    savePreferences({ theme: next });
    applyTheme(next);
  }

  /* ------------------------------------------------------------------------
     Global search
     ------------------------------------------------------------------------ */

  function collectSearchResults(rawQuery) {
    var query = String(rawQuery || '').trim().toLowerCase();
    if (!query || !CampusSync.Storage) {
      return [];
    }

    var results = [];

    function add(label, view, id, title, meta, haystack) {
      if (String(haystack || '').toLowerCase().indexOf(query) !== -1) {
        results.push({
          label: label,
          view: view,
          id: id,
          title: title,
          meta: meta
        });
      }
    }

    var assignments = CampusSync.Storage.get('assignments', []);
    if (Array.isArray(assignments)) {
      assignments.forEach(function (item) {
        add(
          'Assignment',
          'assignments',
          item.id,
          item.title || 'Untitled assignment',
          (item.course || 'General') + ' · ' + (item.status === 'completed' ? 'Completed' : 'Pending'),
          [item.title, item.course].join(' ')
        );
      });
    }

    var notes = CampusSync.Storage.get('notes', []);
    if (Array.isArray(notes)) {
      notes.forEach(function (note) {
        var body = String(note.body || '').replace(/\s+/g, ' ').trim();
        var snippet = body.length > 56 ? body.slice(0, 56) + '…' : body;
        add(
          'Note',
          'notes',
          note.id,
          note.title || 'Untitled note',
          [note.course || 'General', snippet].filter(Boolean).join(' · '),
          [note.title, note.course, note.body].join(' ')
        );
      });
    }

    var timetable = CampusSync.Storage.get('timetable', []);
    if (Array.isArray(timetable)) {
      timetable.forEach(function (entry) {
        add(
          'Class',
          'timetable',
          entry.id,
          entry.course || 'Class',
          [entry.day, formatTime(entry.start) + '–' + formatTime(entry.end), entry.room].filter(Boolean).join(' · '),
          [entry.course, entry.room, entry.day].join(' ')
        );
      });
    }

    var attendance = CampusSync.Storage.get('attendance', []);
    if (Array.isArray(attendance)) {
      attendance.forEach(function (course) {
        var total = Number(course.total) || 0;
        var percentage = total > 0 ? ((Number(course.attended) || 0) / total) * 100 : null;
        add(
          'Course',
          'attendance',
          course.id,
          course.course || 'Course',
          (Number(course.attended) || 0) + ' of ' + total + ' classes' + (percentage === null ? '' : ' · ' + percentage.toFixed(1) + '%'),
          course.course
        );
      });
    }

    return results.slice(0, 8);
  }

  var searchActiveIndex = -1;

  function getSearchButtons() {
    if (!els.searchResults) {
      return [];
    }
    return Array.prototype.slice.call(els.searchResults.querySelectorAll('.search-result'));
  }

  function setSearchActive(index) {
    var buttons = getSearchButtons();
    searchActiveIndex = index;

    buttons.forEach(function (button, i) {
      var isActive = i === index;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-selected', isActive ? 'true' : 'false');
      if (isActive && button.scrollIntoView) {
        button.scrollIntoView({ block: 'nearest' });
      }
    });

    if (els.searchInput) {
      if (index >= 0 && buttons[index]) {
        els.searchInput.setAttribute('aria-activedescendant', buttons[index].id);
      } else {
        els.searchInput.removeAttribute('aria-activedescendant');
      }
    }
  }

  function hideSearchResults() {
    if (els.searchResults) {
      els.searchResults.hidden = true;
      els.searchResults.innerHTML = '';
    }
    searchActiveIndex = -1;
    if (els.searchInput) {
      els.searchInput.setAttribute('aria-expanded', 'false');
      els.searchInput.removeAttribute('aria-activedescendant');
    }
  }

  function renderSearchResults() {
    if (!els.searchInput || !els.searchResults) {
      return;
    }

    var query = els.searchInput.value.trim();
    if (!query) {
      hideSearchResults();
      return;
    }

    var results = collectSearchResults(query);
    searchActiveIndex = -1;

    if (!results.length) {
      els.searchResults.innerHTML =
        '<div class="search-empty">No matches for “' + escapeHTML(query) + '”.</div>';
    } else {
      els.searchResults.innerHTML = results
        .map(function (result, index) {
          return (
            '<button type="button" class="search-result" id="search-option-' + index + '" role="option" aria-selected="false" data-view="' + escapeHTML(result.view) + '" data-id="' + escapeHTML(result.id) + '">' +
            '<span class="search-result-type">' + escapeHTML(result.label) + '</span>' +
            '<span class="search-result-title">' + escapeHTML(result.title) + '</span>' +
            '<span class="search-result-meta">' + escapeHTML(result.meta) + '</span>' +
            '</button>'
          );
        })
        .join('');
    }

    els.searchResults.hidden = false;
    els.searchInput.setAttribute('aria-expanded', 'true');
    els.searchInput.removeAttribute('aria-activedescendant');
  }

  function openSearchResult(view, id) {
    if (!view) {
      return;
    }

    hideSearchResults();

    if (els.searchInput) {
      els.searchInput.value = '';
      els.searchInput.blur();
    }

    navigate(view);

    if (id) {
      window.setTimeout(function () {
        var selector = '#view-' + view + ' [data-id="' + String(id).replace(/"/g, '\\"') + '"]';
        var target = document.querySelector(selector);
        if (!target) {
          return;
        }
        target.classList.add('is-highlighted');
        if (target.scrollIntoView) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        window.setTimeout(function () {
          target.classList.remove('is-highlighted');
        }, 1900);
      }, 80);
    }
  }

  function isMobileNav() {
    return !!(window.matchMedia && window.matchMedia('(max-width: 960px)').matches);
  }

  function syncSidebarState() {
    if (!els.sidebar) {
      return;
    }
    var open = els.sidebar.classList.contains('open');
    if (isMobileNav() && !open) {
      els.sidebar.setAttribute('aria-hidden', 'true');
      els.sidebar.setAttribute('inert', '');
    } else {
      els.sidebar.removeAttribute('aria-hidden');
      els.sidebar.removeAttribute('inert');
    }
  }

  function setSidebarOpen(open) {
    if (!els.sidebar) {
      return;
    }

    els.sidebar.classList.toggle('open', open);
    document.body.classList.toggle('nav-open', open);

    if (els.overlay) {
      if (open) {
        els.overlay.hidden = false;
        window.requestAnimationFrame(function () {
          els.overlay.classList.add('visible');
        });
      } else {
        els.overlay.classList.remove('visible');
        els.overlay.hidden = true;
      }
    }

    if (els.menuToggle) {
      els.menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    syncSidebarState();
  }

  function navigate(viewId, options) {
    options = options || {};
    var target = document.getElementById('view-' + viewId);
    if (!target) {
      return false;
    }

    CampusSync.currentView = viewId;

    els.views.forEach(function (view) {
      var isActive = view.dataset.view === viewId;
      view.classList.toggle('active', isActive);
      if (isActive) {
        view.removeAttribute('hidden');
      } else {
        view.setAttribute('hidden', '');
      }
    });

    els.navLinks.forEach(function (link) {
      var isActive = link.dataset.view === viewId;
      link.classList.toggle('active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    var mod = CampusSync.modules[viewId];
    if (mod && typeof mod.render === 'function') {
      try {
        mod.render();
      } catch (err) {
        reportUnexpectedError('failed to render "' + viewId + '"', err);
      }
    }

    var title = VIEW_TITLES[viewId] || viewId;
    if (els.pageTitle) {
      els.pageTitle.textContent = title;
    }
    document.title = 'CampusSync — ' + title;

    if (options.updateHash !== false) {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#' + viewId);
      } else {
        window.location.hash = viewId;
      }
    }

    setSidebarOpen(false);

    if (options.focus !== false) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      var heading = target.querySelector('h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        try {
          heading.focus({ preventScroll: true });
        } catch (err) {
          heading.focus();
        }
      } else {
        var main = document.getElementById('main-content');
        if (main) {
          main.focus();
        }
      }
    }

    return true;
  }

  var lastErrorToast = 0;

  function reportUnexpectedError(context, err) {
    console.error('CampusSync: ' + context, err);
    var now = Date.now();
    if (now - lastErrorToast < 4000) {
      return;
    }
    lastErrorToast = now;
    showToast('Something went wrong. Please try again or refresh the page.', 'error');
  }

  function checkStorageAvailability() {
    if (!CampusSync.Storage || typeof CampusSync.Storage.isAvailable !== 'function') {
      return;
    }
    if (CampusSync.Storage.isAvailable()) {
      return;
    }

    var main = document.getElementById('main-content');
    if (!main) {
      return;
    }

    var banner = document.createElement('div');
    banner.className = 'alert-banner';
    banner.setAttribute('role', 'alert');
    banner.textContent =
      'Local storage is unavailable in this browser. You can keep working, but changes will only be kept for this session and will be lost when you close the tab.';
    main.insertBefore(banner, main.firstChild);
  }

  function applyProfile() {
    var profile = {};
    if (CampusSync.Storage && typeof CampusSync.Storage.get === 'function') {
      profile = CampusSync.Storage.get('profile', {}) || {};
    }

    var name = profile.name || 'Asha Menon';
    var program = profile.program || 'B.Tech CSE';
    var semester = profile.semester || 'Semester 5';
    var initials = name
      .trim()
      .split(/\s+/)
      .map(function (part) {
        return part.charAt(0);
      })
      .slice(0, 2)
      .join('')
      .toUpperCase();

    var nameEl = document.getElementById('profile-name');
    var metaEl = document.getElementById('profile-meta');
    var avatarEl = document.querySelector('#sidebar .avatar');

    if (nameEl) {
      nameEl.textContent = name;
    }
    if (metaEl) {
      metaEl.textContent = program + ' · ' + semester;
    }
    if (avatarEl) {
      avatarEl.textContent = initials || 'CS';
    }
  }

  function init() {
    cacheElements();
    syncSidebarState();
    checkStorageAvailability();

    if (window.matchMedia) {
      var navQuery = window.matchMedia('(max-width: 960px)');
      var handleNavQuery = function () {
        if (!navQuery.matches && els.sidebar && els.sidebar.classList.contains('open')) {
          setSidebarOpen(false);
        } else {
          syncSidebarState();
        }
      };
      if (navQuery.addEventListener) {
        navQuery.addEventListener('change', handleNavQuery);
      } else if (navQuery.addListener) {
        navQuery.addListener(handleNavQuery);
      }
    }

    var touchStartX = null;
    var touchStartY = null;

    document.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1) {
        return;
      }
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    }, { passive: true });

    document.addEventListener('touchend', function (event) {
      if (touchStartX === null || !event.changedTouches.length) {
        return;
      }
      var startX = touchStartX;
      var startY = touchStartY;
      var deltaX = event.changedTouches[0].clientX - startX;
      var deltaY = event.changedTouches[0].clientY - startY;
      touchStartX = null;
      touchStartY = null;

      if (Math.abs(deltaX) < 60 || Math.abs(deltaY) > 50 || !isMobileNav()) {
        return;
      }
      if (deltaX > 0 && startX <= 28 && !els.sidebar.classList.contains('open')) {
        setSidebarOpen(true);
      } else if (deltaX < 0 && els.sidebar.classList.contains('open')) {
        setSidebarOpen(false);
        if (els.menuToggle) {
          els.menuToggle.focus();
        }
      }
    }, { passive: true });

    window.addEventListener('error', function (event) {
      reportUnexpectedError('unexpected error', event.error || event.message);
    });
    window.addEventListener('unhandledrejection', function (event) {
      reportUnexpectedError('unhandled promise rejection', event.reason);
    });

    if (CampusSync.Storage && typeof CampusSync.Storage.migrate === 'function') {
      CampusSync.Storage.migrate();
    }
    if (CampusSync.Storage && typeof CampusSync.Storage.seedIfEmpty === 'function') {
      CampusSync.Storage.seedIfEmpty();
    }

    if (CampusSync.Storage && typeof CampusSync.Storage.onChange === 'function') {
      CampusSync.Storage.onChange(function () {
        var views = [CampusSync.currentView, 'dashboard'];
        var rendered = {};
        views.forEach(function (viewId) {
          if (!viewId || rendered[viewId]) {
            return;
          }
          rendered[viewId] = true;
          var mod = CampusSync.modules[viewId];
          if (mod && typeof mod.render === 'function') {
            try {
              mod.render();
            } catch (err) {
              reportUnexpectedError('failed to refresh "' + viewId + '" after an external change', err);
            }
          }
        });
      });
    }

    applyProfile();
    applyTheme(getPreferences().theme);

    if (els.topbarDate) {
      els.topbarDate.textContent = formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long' });
    }

    if (els.themeToggle) {
      els.themeToggle.addEventListener('click', toggleTheme);
    }

    if (els.searchInput) {
      els.searchInput.addEventListener('input', renderSearchResults);
      els.searchInput.addEventListener('focus', function () {
        if (els.searchInput.value.trim()) {
          renderSearchResults();
        }
      });
      els.searchInput.addEventListener('keydown', function (event) {
        var buttons = getSearchButtons();
        if (event.key === 'ArrowDown') {
          if (!buttons.length) {
            return;
          }
          event.preventDefault();
          setSearchActive(searchActiveIndex < buttons.length - 1 ? searchActiveIndex + 1 : 0);
        } else if (event.key === 'ArrowUp') {
          if (!buttons.length) {
            return;
          }
          event.preventDefault();
          setSearchActive(searchActiveIndex > 0 ? searchActiveIndex - 1 : buttons.length - 1);
        } else if (event.key === 'Enter') {
          var chosen = searchActiveIndex >= 0 && buttons[searchActiveIndex] ? buttons[searchActiveIndex] : buttons[0];
          if (chosen) {
            event.preventDefault();
            openSearchResult(chosen.dataset.view, chosen.dataset.id);
          }
        } else if (event.key === 'Escape') {
          hideSearchResults();
          els.searchInput.blur();
        }
      });
    }

    if (els.searchResults) {
      els.searchResults.addEventListener('click', function (event) {
        var button = event.target.closest ? event.target.closest('.search-result') : null;
        if (button) {
          openSearchResult(button.dataset.view, button.dataset.id);
        }
      });
    }

    document.addEventListener('click', function (event) {
      if (!event.target.closest || !event.target.closest('.global-search')) {
        hideSearchResults();
      }
    });

    els.navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        navigate(link.dataset.view);
      });
    });

    if (els.menuToggle) {
      els.menuToggle.addEventListener('click', function () {
        var willOpen = !els.sidebar.classList.contains('open');
        setSidebarOpen(willOpen);
        if (
          willOpen &&
          els.sidebarClose &&
          window.matchMedia &&
          window.matchMedia('(max-width: 960px)').matches
        ) {
          els.sidebarClose.focus();
        }
      });
    }

    if (els.sidebarClose) {
      els.sidebarClose.addEventListener('click', function () {
        setSidebarOpen(false);
        if (els.menuToggle) {
          els.menuToggle.focus();
        }
      });
    }

    if (els.overlay) {
      els.overlay.addEventListener('click', function () {
        setSidebarOpen(false);
        if (els.menuToggle) {
          els.menuToggle.focus();
        }
      });
    }

    document.addEventListener('click', function (event) {
      var trigger = event.target.closest ? event.target.closest('[data-goto]') : null;
      if (trigger) {
        navigate(trigger.dataset.goto);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && els.sidebar && els.sidebar.classList.contains('open')) {
        setSidebarOpen(false);
        if (els.menuToggle) {
          els.menuToggle.focus();
        }
        return;
      }

      if (
        event.key === 'Tab' &&
        isMobileNav() &&
        els.sidebar &&
        els.sidebar.classList.contains('open')
      ) {
        var focusable = Array.prototype.slice
          .call(els.sidebar.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
          .filter(function (item) {
            return item.offsetParent !== null;
          });
        if (focusable.length) {
          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
        return;
      }

      var target = event.target;
      var tag = target && target.tagName ? target.tagName.toLowerCase() : '';
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || !!(target && target.isContentEditable);

      if ((event.key === '/' && !typing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
        if (els.searchInput) {
          event.preventDefault();
          els.searchInput.focus();
          els.searchInput.select();
        }
      }
    });

    Object.keys(CampusSync.modules).forEach(function (id) {
      var mod = CampusSync.modules[id];
      if (mod && typeof mod.init === 'function') {
        try {
          mod.init();
        } catch (err) {
          reportUnexpectedError('failed to initialise "' + id + '"', err);
        }
      }
    });

    var initialView = (window.location.hash || '').replace(/^#/, '');
    if (!initialView || !document.getElementById('view-' + initialView)) {
      initialView = 'dashboard';
    }
    navigate(initialView, { updateHash: false, focus: false });
  }

  CampusSync.navigate = navigate;
  CampusSync.setSidebarOpen = setSidebarOpen;
  CampusSync.applyProfile = applyProfile;
  CampusSync.applyTheme = applyTheme;
  CampusSync.getPreferences = getPreferences;
  CampusSync.savePreferences = savePreferences;
  CampusSync.collectSearchResults = collectSearchResults;
  CampusSync.reportUnexpectedError = reportUnexpectedError;

  document.addEventListener('DOMContentLoaded', init);
})();
