/* Opens the Programs menu on hover, and closes it on an outside click or Escape.
   The menu itself is a plain <details> element, so it still opens with a click,
   a tap or the keyboard without this file. */
(function () {
  'use strict';
  var groups = document.querySelectorAll('.nav__group');
  var desktop = window.matchMedia('(min-width: 1021px)'); // below this it is the phone menu

  groups.forEach(function (g) {
    var hovering = false;

    g.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || !desktop.matches) return;
      hovering = true;
      g.open = true;
    });

    g.addEventListener('pointerleave', function () {
      if (!hovering) return;
      hovering = false;
      g.open = false;
    });

    // Hover has already opened it, so a mouse click should not close it again.
    // Keyboard presses arrive as clicks with detail 0 and still toggle.
    g.querySelector('summary').addEventListener('click', function (e) {
      if (hovering && e.detail > 0) { e.preventDefault(); g.open = true; }
    });
  });

  document.addEventListener('click', function (e) {
    groups.forEach(function (g) { if (!g.contains(e.target)) g.open = false; });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    groups.forEach(function (g) {
      if (!g.open) return;
      g.open = false;
      g.querySelector('summary').focus();
    });
  });
})();
