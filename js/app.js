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

  function cacheElements() {
    els.sidebar = document.getElementById('sidebar');
    els.overlay = document.getElementById('sidebar-overlay');
    els.menuToggle = document.getElementById('menu-toggle');
    els.sidebarClose = document.getElementById('sidebar-close');
    els.navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link[data-view]'));
    els.views = Array.prototype.slice.call(document.querySelectorAll('.view[data-view]'));
    els.pageTitle = document.getElementById('page-title');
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

  function init() {
    cacheElements();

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

  document.addEventListener('DOMContentLoaded', init);
})();
