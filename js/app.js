(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  CampusSync.VERSION = '0.1.0';
  CampusSync.modules = CampusSync.modules || {};
  CampusSync.currentView = 'dashboard';

  var els = {};
  var VIEW_TITLES = {
    dashboard: 'Dashboard'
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
        console.error('CampusSync: failed to render "' + viewId + '".', err);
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
    }

    return true;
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

    if (CampusSync.Storage && typeof CampusSync.Storage.seedIfEmpty === 'function') {
      CampusSync.Storage.seedIfEmpty();
    }
    applyProfile();
    applyTheme(getPreferences().theme);

    if (els.topbarDate) {
      els.topbarDate.textContent = formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long' });
    }

    if (els.themeToggle) {
      els.themeToggle.addEventListener('click', toggleTheme);
    }

    els.navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        navigate(link.dataset.view);
      });
    });

    if (els.menuToggle) {
      els.menuToggle.addEventListener('click', function () {
        setSidebarOpen(!els.sidebar.classList.contains('open'));
      });
    }

    if (els.sidebarClose) {
      els.sidebarClose.addEventListener('click', function () {
        setSidebarOpen(false);
      });
    }

    if (els.overlay) {
      els.overlay.addEventListener('click', function () {
        setSidebarOpen(false);
      });
    }

    document.addEventListener('click', function (event) {
      var trigger = event.target.closest ? event.target.closest('[data-goto]') : null;
      if (trigger) {
        navigate(trigger.dataset.goto);
      }
    });

    Object.keys(CampusSync.modules).forEach(function (id) {
      var mod = CampusSync.modules[id];
      if (mod && typeof mod.init === 'function') {
        try {
          mod.init();
        } catch (err) {
          console.error('CampusSync: failed to initialise "' + id + '".', err);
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

  document.addEventListener('DOMContentLoaded', init);
})();
