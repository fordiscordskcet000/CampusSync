(function () {
  'use strict';

  var CampusSync = (window.CampusSync = window.CampusSync || {});
  CampusSync.VERSION = '0.1.0';

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('app');
    if (root) {
      root.dataset.ready = 'true';
    }
  });
})();
