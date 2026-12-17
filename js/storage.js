(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  var PREFIX = 'campussync:';

  function normalizeFallback(fallback) {
    return fallback === undefined ? null : fallback;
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
    }
  };

  CampusSync.Storage = Storage;
})();
