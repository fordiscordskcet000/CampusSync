(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var PREFIX = 'campussync:';
  var META_KEY = 'meta';
  var SCHEMA_VERSION = 2;
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

  var memoryStore = {};
  var listeners = [];
  var persistent = (function probe() {
    try {
      var probeKey = PREFIX + '__probe__';
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return true;
    } catch (err) {
      return false;
    }
  })();

  /* ------------------------------------------------------------------------
     Low-level storage access with an in-memory fallback
     ------------------------------------------------------------------------ */

  function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function probeStorage() {
    try {
      var probeKey = PREFIX + '__probe__';
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      persistent = true;
      return true;
    } catch (err) {
      return false;
    }
  }

  function readRaw(fullKey) {
    if (persistent) {
      try {
        return window.localStorage.getItem(fullKey);
      } catch (err) {
        persistent = false;
        console.warn('CampusSync: local storage became unavailable while reading.', err);
      }
    }
    return hasOwn(memoryStore, fullKey) ? memoryStore[fullKey] : null;
  }

  function writeRaw(fullKey, raw) {
    if (persistent) {
      try {
        window.localStorage.setItem(fullKey, raw);
        return true;
      } catch (err) {
        persistent = false;
        console.warn('CampusSync: falling back to session memory for writes.', err);
      }
    }
    memoryStore[fullKey] = raw;
    return true;
  }

  function removeRaw(fullKey) {
    if (persistent) {
      try {
        window.localStorage.removeItem(fullKey);
      } catch (err) {
        persistent = false;
      }
    }
    if (hasOwn(memoryStore, fullKey)) {
      delete memoryStore[fullKey];
    }
  }

  function normalizeFallback(fallback) {
    return fallback === undefined ? null : fallback;
  }

  /* ------------------------------------------------------------------------
     Data normalizers — keep stored records consistent across versions
     ------------------------------------------------------------------------ */

  function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function asString(value, fallback) {
    if (typeof value === 'string') {
      return value;
    }
    if (value === null || value === undefined) {
      return fallback || '';
    }
    return String(value);
  }

  function oneOf(value, allowed, fallback) {
    return allowed.indexOf(value) !== -1 ? value : fallback;
  }

  function normalizeProfile(value) {
    var src = isObject(value) ? value : {};
    return {
      name: asString(src.name, 'Asha Menon').trim() || 'Asha Menon',
      email: asString(src.email, '').trim(),
      program: asString(src.program, 'B.Tech CSE').trim() || 'B.Tech CSE',
      semester: asString(src.semester, 'Semester 5').trim() || 'Semester 5'
    };
  }

  function normalizePreferences(value) {
    var src = isObject(value) ? value : {};
    return {
      theme: oneOf(src.theme, ['light', 'dark'], 'light')
    };
  }

  function normalizeNotifications(value) {
    var src = isObject(value) ? value : {};
    var leadTime = String(src.leadTime);
    if (['15', '30', '60', '1440'].indexOf(leadTime) === -1) {
      leadTime = '60';
    }
    function flag(key, fallback) {
      return typeof src[key] === 'boolean' ? src[key] : fallback;
    }
    return {
      assignmentReminders: flag('assignmentReminders', true),
      attendanceAlerts: flag('attendanceAlerts', true),
      timetableReminders: flag('timetableReminders', true),
      weeklyDigest: flag('weeklyDigest', false),
      leadTime: leadTime
    };
  }

  function normalizeAssignments(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    var seen = {};
    var list = [];
    value.forEach(function (item) {
      if (!isObject(item)) {
        return;
      }
      var title = asString(item.title, '').trim();
      if (!title) {
        return;
      }
      var id = asString(item.id, '').trim();
      if (!id || hasOwn(seen, id)) {
        id = 'asg-' + Date.now().toString(36) + '-' + list.length;
      }
      seen[id] = true;

      var dueDate = asString(item.dueDate, '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !CampusSync.parseISODate(dueDate)) {
        dueDate = '';
      }

      list.push({
        id: id,
        title: title,
        course: asString(item.course, 'General').trim() || 'General',
        dueDate: dueDate,
        priority: oneOf(item.priority, ['high', 'medium', 'low'], 'medium'),
        status: oneOf(item.status, ['pending', 'completed'], 'pending'),
        createdAt: asString(item.createdAt, '') || new Date().toISOString(),
        completedAt: item.completedAt ? asString(item.completedAt, null) : null
      });
    });
    return list;
  }

  function normalizeAttendance(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    var list = [];
    value.forEach(function (item) {
      if (!isObject(item)) {
        return;
      }
      var course = asString(item.course, '').trim();
      if (!course) {
        return;
      }
      var attended = Math.max(0, Math.floor(Number(item.attended) || 0));
      var total = Math.max(0, Math.floor(Number(item.total) || 0));
      if (total < attended) {
        total = attended;
      }
      list.push({
        id: asString(item.id, '').trim() || 'att-' + Date.now().toString(36) + '-' + list.length,
        course: course,
        attended: attended,
        total: total,
        updatedAt: asString(item.updatedAt, '') || new Date().toISOString()
      });
    });
    return list;
  }

  function normalizeTimetable(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    var list = [];
    value.forEach(function (item) {
      if (!isObject(item)) {
        return;
      }
      var day = oneOf(item.day, DAYS, null);
      var course = asString(item.course, '').trim();
      var start = asString(item.start, '');
      var end = asString(item.end, '');
      if (!day || !course || !TIME_PATTERN.test(start) || !TIME_PATTERN.test(end) || end <= start) {
        return;
      }
      list.push({
        id: asString(item.id, '').trim() || 'tt-' + Date.now().toString(36) + '-' + list.length,
        day: day,
        start: start,
        end: end,
        course: course,
        room: asString(item.room, '').trim(),
        createdAt: asString(item.createdAt, '') || new Date().toISOString()
      });
    });
    return list;
  }

  function normalizeNotes(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    var list = [];
    value.forEach(function (item) {
      if (!isObject(item)) {
        return;
      }
      var title = asString(item.title, '').trim();
      var body = asString(item.body, '').trim();
      if (!title && !body) {
        return;
      }
      list.push({
        id: asString(item.id, '').trim() || 'note-' + Date.now().toString(36) + '-' + list.length,
        title: title || 'Untitled note',
        course: asString(item.course, '').trim(),
        body: body,
        pinned: item.pinned === true,
        createdAt: asString(item.createdAt, '') || new Date().toISOString(),
        updatedAt: asString(item.updatedAt, '') || new Date().toISOString()
      });
    });
    return list;
  }

  var NORMALIZERS = {
    profile: normalizeProfile,
    preferences: normalizePreferences,
    notifications: normalizeNotifications,
    assignments: normalizeAssignments,
    attendance: normalizeAttendance,
    timetable: normalizeTimetable,
    notes: normalizeNotes
  };

  /* ------------------------------------------------------------------------
     Public storage API
     ------------------------------------------------------------------------ */

  var Storage = {
    prefix: PREFIX,
    schemaVersion: SCHEMA_VERSION,

    key: function (name) {
      return PREFIX + name;
    },

    isAvailable: function () {
      return probeStorage();
    },

    get: function (key, fallback) {
      var fullKey = PREFIX + key;
      var raw = readRaw(fullKey);
      if (raw === null) {
        return normalizeFallback(fallback);
      }

      var parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        console.warn('CampusSync: discarding corrupt value for "' + key + '".', err);
        removeRaw(fullKey);
        return normalizeFallback(fallback);
      }

      if (hasOwn(NORMALIZERS, key)) {
        var normalized = NORMALIZERS[key](parsed);
        try {
          var serialized = JSON.stringify(normalized);
          if (serialized !== raw) {
            writeRaw(fullKey, serialized);
          }
        } catch (err) {
          console.warn('CampusSync: unable to repair value for "' + key + '".', err);
        }
        return normalized;
      }

      return parsed;
    },

    set: function (key, value) {
      var payload = hasOwn(NORMALIZERS, key) ? NORMALIZERS[key](value) : value;
      try {
        var serialized = JSON.stringify(payload);
        if (serialized === undefined) {
          return false;
        }
        return writeRaw(PREFIX + key, serialized);
      } catch (err) {
        console.warn('CampusSync: unable to save "' + key + '" to local storage.', err);
        return false;
      }
    },

    remove: function (key) {
      removeRaw(PREFIX + key);
      return true;
    },

    clear: function () {
      try {
        if (persistent) {
          var keys = [];
          for (var i = 0; i < window.localStorage.length; i += 1) {
            var name = window.localStorage.key(i);
            if (name && name.indexOf(PREFIX) === 0) {
              keys.push(name);
            }
          }
          keys.forEach(function (name) {
            window.localStorage.removeItem(name);
          });
        }
        Object.keys(memoryStore).forEach(function (name) {
          if (name.indexOf(PREFIX) === 0) {
            delete memoryStore[name];
          }
        });
        return true;
      } catch (err) {
        console.warn('CampusSync: unable to clear local storage.', err);
        return false;
      }
    },

    migrate: function () {
      var meta = null;
      var rawMeta = readRaw(PREFIX + META_KEY);
      if (rawMeta !== null) {
        try {
          meta = JSON.parse(rawMeta);
        } catch (err) {
          meta = null;
        }
      }

      var currentVersion = isObject(meta) ? Number(meta.schemaVersion) || 0 : 0;
      if (currentVersion === SCHEMA_VERSION) {
        return false;
      }

      Object.keys(NORMALIZERS).forEach(function (key) {
        var fullKey = PREFIX + key;
        var raw = readRaw(fullKey);
        if (raw === null) {
          return;
        }
        try {
          var parsed = JSON.parse(raw);
          writeRaw(fullKey, JSON.stringify(NORMALIZERS[key](parsed)));
        } catch (err) {
          console.warn('CampusSync: dropping unreadable record set "' + key + '".', err);
          removeRaw(fullKey);
        }
      });

      writeRaw(
        PREFIX + META_KEY,
        JSON.stringify({ schemaVersion: SCHEMA_VERSION, migratedAt: new Date().toISOString() })
      );
      return true;
    },

    onChange: function (callback) {
      if (typeof callback !== 'function') {
        return function () {};
      }
      listeners.push(callback);
      return function unsubscribe() {
        listeners = listeners.filter(function (fn) {
          return fn !== callback;
        });
      };
    },

    notify: function (key, value, source) {
      listeners.slice().forEach(function (callback) {
        try {
          callback(key, value, source || 'local');
        } catch (err) {
          console.warn('CampusSync: storage listener failed.', err);
        }
      });
    }
  };

  window.addEventListener('storage', function (event) {
    if (!event.key || event.key.indexOf(PREFIX) !== 0) {
      return;
    }
    var key = event.key.slice(PREFIX.length);
    if (key === META_KEY) {
      return;
    }
    Storage.notify(key, Storage.get(key, null), 'external');
  });

  /* ------------------------------------------------------------------------
     Sample workspace for Asha Menon
     ------------------------------------------------------------------------ */

  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function offsetISO(days) {
    var date = new Date();
    date.setDate(date.getDate() + days);
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function timestamp(daysAgo) {
    var date = new Date();
    date.setDate(date.getDate() - (daysAgo || 0));
    return date.toISOString();
  }

  var SampleData = {
    profile: {
      name: 'Asha Menon',
      email: 'asha.menon@campus.edu',
      program: 'B.Tech CSE',
      semester: 'Semester 5'
    },

    preferences: {
      theme: 'light'
    },

    notifications: {
      assignmentReminders: true,
      attendanceAlerts: true,
      timetableReminders: true,
      weeklyDigest: false,
      leadTime: '60'
    },

    assignments: [
      {
        id: 'asg-sample-1',
        title: 'Operating Systems Lab 4',
        course: 'Operating Systems',
        dueDate: offsetISO(2),
        priority: 'high',
        status: 'pending',
        createdAt: timestamp(3)
      },
      {
        id: 'asg-sample-2',
        title: 'Database Normalization Worksheet',
        course: 'Database Systems',
        dueDate: offsetISO(4),
        priority: 'medium',
        status: 'pending',
        createdAt: timestamp(2)
      },
      {
        id: 'asg-sample-3',
        title: 'Computer Networks Quiz Prep',
        course: 'Computer Networks',
        dueDate: offsetISO(7),
        priority: 'low',
        status: 'pending',
        createdAt: timestamp(1)
      },
      {
        id: 'asg-sample-4',
        title: 'Software Engineering Case Study',
        course: 'Software Engineering',
        dueDate: offsetISO(-2),
        priority: 'medium',
        status: 'pending',
        createdAt: timestamp(8)
      },
      {
        id: 'asg-sample-5',
        title: 'Discrete Mathematics Assignment 3',
        course: 'Discrete Mathematics',
        dueDate: offsetISO(-5),
        priority: 'medium',
        status: 'completed',
        createdAt: timestamp(12)
      }
    ],

    attendance: [
      {
        id: 'att-sample-1',
        course: 'Operating Systems',
        attended: 26,
        total: 30,
        updatedAt: timestamp(1)
      },
      {
        id: 'att-sample-2',
        course: 'Database Systems',
        attended: 21,
        total: 28,
        updatedAt: timestamp(1)
      },
      {
        id: 'att-sample-3',
        course: 'Computer Networks',
        attended: 17,
        total: 24,
        updatedAt: timestamp(2)
      },
      {
        id: 'att-sample-4',
        course: 'Discrete Mathematics',
        attended: 22,
        total: 25,
        updatedAt: timestamp(2)
      }
    ],

    timetable: [
      {
        id: 'tt-sample-1',
        day: 'Monday',
        start: '09:00',
        end: '10:00',
        course: 'Operating Systems',
        room: 'Block A · 204',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-2',
        day: 'Monday',
        start: '10:00',
        end: '11:00',
        course: 'Discrete Mathematics',
        room: 'Block B · 112',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-3',
        day: 'Monday',
        start: '14:00',
        end: '16:00',
        course: 'Operating Systems Lab',
        room: 'Lab 3',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-4',
        day: 'Tuesday',
        start: '09:00',
        end: '10:00',
        course: 'Database Systems',
        room: 'Block C · 301',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-5',
        day: 'Tuesday',
        start: '11:00',
        end: '12:00',
        course: 'Computer Networks',
        room: 'Block A · 208',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-6',
        day: 'Wednesday',
        start: '09:00',
        end: '10:00',
        course: 'Operating Systems',
        room: 'Block A · 204',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-7',
        day: 'Wednesday',
        start: '10:00',
        end: '11:00',
        course: 'Discrete Mathematics',
        room: 'Block B · 112',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-8',
        day: 'Wednesday',
        start: '14:00',
        end: '16:00',
        course: 'Database Systems Lab',
        room: 'Lab 2',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-9',
        day: 'Thursday',
        start: '09:00',
        end: '10:00',
        course: 'Database Systems',
        room: 'Block C · 301',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-10',
        day: 'Thursday',
        start: '11:00',
        end: '12:00',
        course: 'Computer Networks',
        room: 'Block A · 208',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-11',
        day: 'Friday',
        start: '09:00',
        end: '10:00',
        course: 'Operating Systems',
        room: 'Block A · 204',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-12',
        day: 'Friday',
        start: '10:00',
        end: '11:00',
        course: 'Computer Networks',
        room: 'Block A · 208',
        createdAt: timestamp(10)
      },
      {
        id: 'tt-sample-13',
        day: 'Friday',
        start: '15:00',
        end: '16:00',
        course: 'Software Engineering Seminar',
        room: 'Block D · 105',
        createdAt: timestamp(10)
      }
    ],

    notes: [
      {
        id: 'note-sample-1',
        title: 'Deadlock recovery basics',
        course: 'Operating Systems',
        body: 'Four conditions for deadlock: mutual exclusion, hold and wait, no preemption and circular wait.\n\nRecovery options include process termination and resource preemption. The banker\'s algorithm avoids unsafe states.',
        pinned: true,
        createdAt: timestamp(4),
        updatedAt: timestamp(1)
      },
      {
        id: 'note-sample-2',
        title: 'Normalization quick reference',
        course: 'Database Systems',
        body: '1NF: atomic values\n2NF: no partial dependency\n3NF: no transitive dependency\nBCNF: every determinant is a candidate key',
        pinned: false,
        createdAt: timestamp(6),
        updatedAt: timestamp(2)
      },
      {
        id: 'note-sample-3',
        title: 'OSI layers mnemonic',
        course: 'Computer Networks',
        body: 'Please Do Not Throw Sausage Pizza Away — Physical, Data Link, Network, Transport, Session, Presentation, Application.',
        pinned: false,
        createdAt: timestamp(9),
        updatedAt: timestamp(3)
      }
    ]
  };

  Storage.seedIfEmpty = function () {
    var keys = ['profile', 'preferences', 'notifications', 'assignments', 'attendance', 'timetable', 'notes'];
    keys.forEach(function (key) {
      try {
        if (readRaw(Storage.key(key)) === null) {
          Storage.set(key, SampleData[key]);
        }
      } catch (err) {
        console.warn('CampusSync: unable to prepare sample data for "' + key + '".', err);
      }
    });
  };

  CampusSync.Storage = Storage;
  CampusSync.SampleData = SampleData;
})();
