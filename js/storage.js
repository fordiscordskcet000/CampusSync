(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var PREFIX = 'campussync:';

  function normalizeFallback(fallback) {
    return fallback === undefined ? null : fallback;
  }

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

  var Storage = {
    prefix: PREFIX,

    key: function (name) {
      return PREFIX + name;
    },

    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(PREFIX + key);
        if (raw === null) {
          return normalizeFallback(fallback);
        }
        return JSON.parse(raw);
      } catch (err) {
        console.warn('CampusSync: unable to read "' + key + '" from local storage.', err);
        return normalizeFallback(fallback);
      }
    },

    set: function (key, value) {
      try {
        window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
        return true;
      } catch (err) {
        console.warn('CampusSync: unable to save "' + key + '" to local storage.', err);
        return false;
      }
    },

    remove: function (key) {
      try {
        window.localStorage.removeItem(PREFIX + key);
        return true;
      } catch (err) {
        console.warn('CampusSync: unable to remove "' + key + '" from local storage.', err);
        return false;
      }
    },

    clear: function () {
      try {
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
        return true;
      } catch (err) {
        console.warn('CampusSync: unable to clear local storage.', err);
        return false;
      }
    },

    isAvailable: function () {
      try {
        var probe = PREFIX + '__probe__';
        window.localStorage.setItem(probe, '1');
        window.localStorage.removeItem(probe);
        return true;
      } catch (err) {
        return false;
      }
    }
  };

  /* ------------------------------------------------------------------------
     Sample workspace for Asha Menon
     ------------------------------------------------------------------------ */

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
        if (window.localStorage.getItem(Storage.key(key)) === null) {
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
