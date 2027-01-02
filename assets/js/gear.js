/* ==========================================================================
   AAEIO @ CU Boulder — hero particle gear.

   This is the ONLY JavaScript on the site. The mobile menu is still CSS-only,
   and this file is a progressive enhancement: every dot's base position lives
   in left/top in the CSS, so if this never runs you still get a correct, if
   motionless, gear. Nothing here is required to read or use the site.

   What it does, once per frame:
     - advances each gear's rotation
     - puts the cursor into each gear's rotating frame
     - for every dot, measures its own distance to the cursor, pushes it
       directly away with a squared falloff, swells it, and tints it

   Geometry is authored in a 530-unit square, each gear around its own hub, the
   same space the markup's --x / --y use, and scaled to pixels by `u`.
   ========================================================================== */
(function () {
  'use strict';

  var stage = document.querySelector('.gear-stage');
  if (!stage || !window.requestAnimationFrame) return;

  /* ---- tunables -------------------------------------------------------- */

  var DESIGN = 530;   // the authoring square
  var SWELL  = 0.7;   // extra scale on a dot sitting under the cursor
  var EASE   = 0.2;   // cursor smoothing per frame, 0..1
  var TINT   = 0.65;  // how far rim/hub dots tint toward gold at full strength

  // Meshed gears turn at the inverse ratio of their teeth, so the small gear's
  // speed is derived from the main one. Change MAIN_SPEED, not the ratio.
  var MAIN_SPEED = 7.5;   // degrees per second

  // cx / cy repeat --cx / --cy on .gear--main and .gear--small in site.css.
  var GEARS = [
    { sel: '.gear--main',  cx: -73,   cy: -73,   range: 82.5, force: 125, speed: MAIN_SPEED },
    { sel: '.gear--small', cx: 133.5, cy: 133.5, range: 76,   force: 110, speed: -MAIN_SPEED * 14 / 9 }
  ];

  var INK  = [18, 18, 18];
  var LIT  = [255, 255, 255];
  var GOLD = [94, 76, 30];

  /* ---- collect the particles ------------------------------------------- */

  var gears = [];

  GEARS.forEach(function (conf) {
    var el = stage.querySelector(conf.sel);
    if (!el) return;

    var dots = [];
    Array.prototype.forEach.call(el.querySelectorAll('.p'), function (p) {
      dots.push({
        el: p,
        x: parseFloat(p.style.getPropertyValue('--x')) || 0,
        y: parseFloat(p.style.getPropertyValue('--y')) || 0,
        pale: p.classList.contains('p--rim') || p.classList.contains('p--hub'),
        step: -1   // last tint bucket written, so we only touch colour on change
      });
    });

    if (dots.length) gears.push({ conf: conf, dots: dots, angle: 0 });
  });

  if (!gears.length) return;

  /* ---- pointer --------------------------------------------------------- */

  // Target and smoothed cursor, both in client pixels. Parked far away so
  // nothing is displaced until the pointer actually shows up.
  var FAR = 1e6;
  var targetX = FAR, targetY = FAR;
  var curX = FAR, curY = FAR;
  var seen = false;

  window.addEventListener('pointermove', function (e) {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!seen) { curX = targetX; curY = targetY; seen = true; }
  }, { passive: true });

  // Pointer gone: let the dots settle back rather than snapping.
  function release() { targetX = FAR; targetY = FAR; }
  document.addEventListener('pointerleave', release);
  window.addEventListener('blur', release);

  /* ---- only run when it is actually on screen --------------------------- */

  var visible = true;
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start();
    }, { rootMargin: '120px' }).observe(stage);
  }

  var reduce = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  /* ---- the loop --------------------------------------------------------- */

  var raf = 0;
  var last = 0;

  function mix(a, b, t) {
    return 'rgb(' +
      Math.round(a[0] + (b[0] - a[0]) * t) + ',' +
      Math.round(a[1] + (b[1] - a[1]) * t) + ',' +
      Math.round(a[2] + (b[2] - a[2]) * t) + ')';
  }

  function frame(now) {
    raf = 0;

    var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;

    var rect = stage.getBoundingClientRect();
    if (!rect.width) { start(); return; }

    var u = rect.width / DESIGN;          // pixels per design unit
    var hubX = rect.left + rect.width / 2;
    var hubY = rect.top + rect.height / 2;

    // Ease the cursor toward where it actually is.
    curX += (targetX - curX) * EASE;
    curY += (targetY - curY) * EASE;

    var i, g;
    for (i = 0; i < gears.length; i++) {
      g = gears[i];

      if (!reduce.matches) g.angle += g.conf.speed * dt;

      var rad = g.angle * Math.PI / 180;
      var cos = Math.cos(rad);
      var sin = Math.sin(rad);

      // This gear's hub, in client pixels.
      var gx = hubX + g.conf.cx * u;
      var gy = hubY + g.conf.cy * u;

      var range = g.conf.range * u;
      var force = g.conf.force * u;

      var dots = g.dots;
      for (var j = 0; j < dots.length; j++) {
        var d = dots[j];

        // base position rotated with the gear, in pixels from its hub
        var bx = d.x * u, by = d.y * u;
        var rx = bx * cos - by * sin;
        var ry = bx * sin + by * cos;

        // vector from the cursor to this dot
        var vx = gx + rx - curX;
        var vy = gy + ry - curY;
        var dist = Math.sqrt(vx * vx + vy * vy);

        var fall = dist < range ? (range - dist) / range : 0;
        var tx = rx - bx;
        var ty = ry - by;
        var scale = 1;

        if (fall > 0) {
          var f2 = fall * fall;
          var kick = f2 * force / (dist || 0.001);
          tx += vx * kick;
          ty += vy * kick;
          scale = 1 + f2 * SWELL;
        }

        d.el.style.transform =
          'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + scale.toFixed(3) + ')';

        // Colour is a separate write that forces a repaint, so only touch it
        // when the dot actually crosses into a new bucket.
        var step = (fall * 8) | 0;
        if (step !== d.step) {
          d.step = step;
          var t = step / 8;
          d.el.style.backgroundColor = t === 0
            ? ''
            : (d.pale ? mix(LIT, GOLD, t * TINT) : mix(INK, LIT, t));
        }
      }
    }

    start();
  }

  function start() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { last = 0; } else { start(); }
  });

  stage.classList.add('is-live');
  start();
})();
