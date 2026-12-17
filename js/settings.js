(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var NOTIF_KEY = 'notifications';
  var PROFILE_KEY = 'profile';
  var LEAD_TIMES = ['15', '30', '60', '1440'];
  var TOGGLE_KEYS = ['assignmentReminders', 'attendanceAlerts', 'timetableReminders', 'weeklyDigest'];
  var NOTIFICATION_DEFAULTS = {
    assignmentReminders: true,
    attendanceAlerts: true,
    timetableReminders: true,
    weeklyDigest: false,
    leadTime: '60'
  };
  var PROFILE_DEFAULTS = {
    name: 'Asha Menon',
    email: 'asha.menon@campus.edu',
    program: 'B.Tech CSE',
    semester: 'Semester 5'
  };
  var els = {};

  function refreshDashboard() {
    var dashboard = CampusSync.modules.dashboard;
    if (dashboard && typeof dashboard.render === 'function') {
      dashboard.render();
    }
  }

  function showFieldError(element, message) {
    if (!element) {
      return;
    }
    if (message) {
      element.textContent = message;
      element.hidden = false;
    } else {
      element.textContent = '';
      element.hidden = true;
    }
  }

  /* ------------------------------------------------------------------------
     Notification preferences
     ------------------------------------------------------------------------ */

  function getNotifications() {
    var saved = CampusSync.Storage.get(NOTIF_KEY, null);
    var prefs = {};
    Object.keys(NOTIFICATION_DEFAULTS).forEach(function (key) {
      prefs[key] = NOTIFICATION_DEFAULTS[key];
    });

    if (saved && typeof saved === 'object') {
      TOGGLE_KEYS.forEach(function (key) {
        if (typeof saved[key] === 'boolean') {
          prefs[key] = saved[key];
        }
      });
      if (LEAD_TIMES.indexOf(String(saved.leadTime)) !== -1) {
        prefs.leadTime = String(saved.leadTime);
      }
    }

    return prefs;
  }

  function saveNotifications(prefs) {
    return CampusSync.Storage.set(NOTIF_KEY, prefs);
  }

  function readNotificationForm() {
    return {
      assignmentReminders: !!(els.notifyAssignments && els.notifyAssignments.checked),
      attendanceAlerts: !!(els.notifyAttendance && els.notifyAttendance.checked),
      timetableReminders: !!(els.notifyTimetable && els.notifyTimetable.checked),
      weeklyDigest: !!(els.notifyDigest && els.notifyDigest.checked),
      leadTime: els.notifyLead ? els.notifyLead.value : NOTIFICATION_DEFAULTS.leadTime
    };
  }

  function updateNotificationSummary(prefs) {
    if (!els.notificationSummary) {
      return;
    }
    var enabled = TOGGLE_KEYS.filter(function (key) {
      return prefs[key];
    }).length;
    els.notificationSummary.textContent = enabled + ' of ' + TOGGLE_KEYS.length + ' enabled';
  }

  function renderNotifications() {
    var prefs = getNotifications();
    if (els.notifyAssignments) {
      els.notifyAssignments.checked = prefs.assignmentReminders;
    }
    if (els.notifyAttendance) {
      els.notifyAttendance.checked = prefs.attendanceAlerts;
    }
    if (els.notifyTimetable) {
      els.notifyTimetable.checked = prefs.timetableReminders;
    }
    if (els.notifyDigest) {
      els.notifyDigest.checked = prefs.weeklyDigest;
    }
    if (els.notifyLead) {
      els.notifyLead.value = prefs.leadTime;
    }
    updateNotificationSummary(prefs);
    showFieldError(els.notificationError, '');
  }

  function handleNotificationSubmit(event) {
    event.preventDefault();

    var prefs = readNotificationForm();
    if (LEAD_TIMES.indexOf(prefs.leadTime) === -1) {
      showFieldError(els.notificationError, 'Please choose a valid reminder lead time.');
      return;
    }

    showFieldError(els.notificationError, '');

    if (!saveNotifications(prefs)) {
      showFieldError(els.notificationError, 'Unable to save preferences. Your browser storage may be unavailable.');
      return;
    }

    updateNotificationSummary(prefs);
    CampusSync.showToast('Notification preferences saved.', 'success');
  }

  function handleNotificationTest() {
    var prefs = readNotificationForm();
    var enabled = TOGGLE_KEYS.filter(function (key) {
      return prefs[key];
    }).length;

    if (!enabled) {
      CampusSync.showToast('All reminders are turned off. Enable at least one reminder first.', 'warning');
      return;
    }

    var labels = {
      '15': '15 minutes',
      '30': '30 minutes',
      '60': '1 hour',
      '1440': '1 day'
    };
    CampusSync.showToast(
      'Test reminder: ' + enabled + ' reminder type' + (enabled === 1 ? '' : 's') + ' active, ' + (labels[prefs.leadTime] || '1 hour') + ' before.',
      'success'
    );
  }

  /* ------------------------------------------------------------------------
     Settings: profile, appearance and data
     ------------------------------------------------------------------------ */

  function getProfile() {
    var saved = CampusSync.Storage.get(PROFILE_KEY, null);
    var profile = {};
    Object.keys(PROFILE_DEFAULTS).forEach(function (key) {
      profile[key] = PROFILE_DEFAULTS[key];
    });
    if (saved && typeof saved === 'object') {
      Object.keys(PROFILE_DEFAULTS).forEach(function (key) {
        if (typeof saved[key] === 'string' && saved[key].trim()) {
          profile[key] = saved[key];
        }
      });
    }
    return profile;
  }

  function renderThemeOptions() {
    var current = CampusSync.theme === 'dark' ? 'dark' : 'light';
    els.themeRadios.forEach(function (radio) {
      radio.checked = radio.value === current;
    });
  }

  function renderSettings() {
    var profile = getProfile();
    if (els.profileName) {
      els.profileName.value = profile.name;
    }
    if (els.profileEmail) {
      els.profileEmail.value = profile.email;
    }
    if (els.profileProgram) {
      els.profileProgram.value = profile.program;
    }
    if (els.profileSemester) {
      els.profileSemester.value = profile.semester;
    }
    renderThemeOptions();
    showFieldError(els.profileError, '');
  }

  function handleProfileSubmit(event) {
    event.preventDefault();

    var name = (els.profileName ? els.profileName.value : '').trim();
    var email = (els.profileEmail ? els.profileEmail.value : '').trim();
    var program = (els.profileProgram ? els.profileProgram.value : '').trim();
    var semester = (els.profileSemester ? els.profileSemester.value : '').trim();

    if (!name) {
      showFieldError(els.profileError, 'Please enter your full name.');
      if (els.profileName) {
        els.profileName.focus();
      }
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFieldError(els.profileError, 'Please enter a valid email address.');
      if (els.profileEmail) {
        els.profileEmail.focus();
      }
      return;
    }
    if (!program) {
      showFieldError(els.profileError, 'Please enter your programme.');
      if (els.profileProgram) {
        els.profileProgram.focus();
      }
      return;
    }
    if (!semester) {
      showFieldError(els.profileError, 'Please enter your semester.');
      if (els.profileSemester) {
        els.profileSemester.focus();
      }
      return;
    }

    showFieldError(els.profileError, '');

    var saved = CampusSync.Storage.set(PROFILE_KEY, {
      name: name,
      email: email,
      program: program,
      semester: semester
    });

    if (!saved) {
      showFieldError(els.profileError, 'Unable to save your profile. Your browser storage may be unavailable.');
      return;
    }

    if (typeof CampusSync.applyProfile === 'function') {
      CampusSync.applyProfile();
    }
    refreshDashboard();
    CampusSync.showToast('Profile updated.', 'success');
  }

  function handleThemeChange(event) {
    var input = event.target;
    if (!input || input.name !== 'theme-choice' || !input.checked) {
      return;
    }
    var value = input.value === 'dark' ? 'dark' : 'light';
    if (typeof CampusSync.savePreferences === 'function') {
      CampusSync.savePreferences({ theme: value });
    }
    if (typeof CampusSync.applyTheme === 'function') {
      CampusSync.applyTheme(value);
    }
  }

  function handleResetSampleData() {
    if (!window.confirm('Reset all CampusSync data to the sample workspace? This cannot be undone.')) {
      return;
    }

    if (!CampusSync.Storage.clear()) {
      CampusSync.showToast('Unable to reset sample data. Your browser storage may be unavailable.', 'error');
      return;
    }
    CampusSync.Storage.seedIfEmpty();

    if (typeof CampusSync.applyProfile === 'function') {
      CampusSync.applyProfile();
    }
    if (typeof CampusSync.getPreferences === 'function' && typeof CampusSync.applyTheme === 'function') {
      CampusSync.applyTheme(CampusSync.getPreferences().theme);
    }

    Object.keys(CampusSync.modules).forEach(function (id) {
      var mod = CampusSync.modules[id];
      if (mod && typeof mod.render === 'function') {
        try {
          mod.render();
        } catch (err) {
          if (typeof CampusSync.reportUnexpectedError === 'function') {
            CampusSync.reportUnexpectedError('failed to refresh "' + id + '" after reset', err);
          } else {
            console.error('CampusSync: failed to refresh "' + id + '" after reset.', err);
          }
        }
      }
    });

    renderSettings();
    renderNotifications();
    refreshDashboard();
    CampusSync.showToast('Sample workspace restored.', 'success');
  }

  /* ------------------------------------------------------------------------
     About
     ------------------------------------------------------------------------ */

  function renderAbout() {
    var profile = getProfile();
    var versionEl = document.getElementById('about-version');
    var nameEl = document.getElementById('about-profile-name');
    var emailEl = document.getElementById('about-profile-email');
    var programEl = document.getElementById('about-profile-program');
    var semesterEl = document.getElementById('about-profile-semester');

    if (versionEl) {
      versionEl.textContent = CampusSync.VERSION || '1.0.0';
    }
    if (nameEl) {
      nameEl.textContent = profile.name || '—';
    }
    if (emailEl) {
      emailEl.textContent = profile.email || '—';
    }
    if (programEl) {
      programEl.textContent = profile.program || '—';
    }
    if (semesterEl) {
      semesterEl.textContent = profile.semester || '—';
    }
  }

  /* ------------------------------------------------------------------------
     Module registration
     ------------------------------------------------------------------------ */

  function initNotifications() {
    els.notificationForm = document.getElementById('notification-form');
    els.notifyAssignments = document.getElementById('notify-assignments');
    els.notifyAttendance = document.getElementById('notify-attendance');
    els.notifyTimetable = document.getElementById('notify-timetable');
    els.notifyDigest = document.getElementById('notify-digest');
    els.notifyLead = document.getElementById('notify-lead');
    els.notificationError = document.getElementById('notification-error');
    els.notificationSummary = document.getElementById('notification-summary');
    els.notificationTest = document.getElementById('notification-test');

    if (els.notificationForm) {
      els.notificationForm.addEventListener('submit', handleNotificationSubmit);
    }
    if (els.notificationTest) {
      els.notificationTest.addEventListener('click', handleNotificationTest);
    }
  }

  function initSettings() {
    els.profileForm = document.getElementById('profile-form');
    els.profileName = document.getElementById('profile-input-name');
    els.profileEmail = document.getElementById('profile-input-email');
    els.profileProgram = document.getElementById('profile-input-program');
    els.profileSemester = document.getElementById('profile-input-semester');
    els.profileError = document.getElementById('profile-error');
    els.resetSampleData = document.getElementById('reset-sample-data');
    els.themeRadios = Array.prototype.slice.call(document.querySelectorAll('input[name="theme-choice"]'));

    if (els.profileForm) {
      els.profileForm.addEventListener('submit', handleProfileSubmit);
    }
    if (els.resetSampleData) {
      els.resetSampleData.addEventListener('click', handleResetSampleData);
    }
    els.themeRadios.forEach(function (radio) {
      radio.addEventListener('change', handleThemeChange);
    });
  }

  var initialised = false;

  function init() {
    if (initialised) {
      return;
    }
    initialised = true;
    initNotifications();
    initSettings();
  }

  CampusSync.registerModule('notifications', {
    init: init,
    render: renderNotifications
  });

  CampusSync.registerModule('settings', {
    init: init,
    render: renderSettings
  });

  CampusSync.registerModule('about', {
    init: function () {},
    render: renderAbout
  });
})();
