/* core: shared namespace, one animation loop, motion preference. */
(function () {
  "use strict";

  var AB = (window.AB = window.AB || {});

  AB.$ = function (s, el) { return (el || document).querySelector(s); };
  AB.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  AB.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  AB.lerp = function (a, b, t) { return a + (b - a) * t; };
  AB.smooth = function (t) { t = AB.clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* storage can throw in private windows */
  AB.store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var saved = AB.store.get("ab-motion");
  AB.motion = saved ? saved === "on" : !reduceQuery.matches;
  AB.fine = window.matchMedia("(pointer: fine)").matches;

  AB.view = { w: window.innerWidth, h: window.innerHeight, y: window.scrollY };
  /* pointer in -1..1, y up. "s" values are smoothed. */
  AB.pointer = { x: 0, y: 0, sx: 0, sy: 0, active: false };

  var frames = [];
  var resizes = [];
  AB.onFrame = function (fn) { frames.push(fn); };
  AB.onResize = function (fn) { resizes.push(fn); };
  AB.inits = [];

  var last = 0;
  var clock = 0;
  function tick(now) {
    var dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    if (AB.motion) clock += dt;
    AB.view.y = window.scrollY;
    var k = 1 - Math.pow(0.002, dt);
    AB.pointer.sx += (AB.pointer.x - AB.pointer.sx) * k;
    AB.pointer.sy += (AB.pointer.y - AB.pointer.sy) * k;
    for (var i = 0; i < frames.length; i++) frames[i](clock, dt);
    window.requestAnimationFrame(tick);
  }

  AB.measure = function () {
    AB.view.w = window.innerWidth;
    AB.view.h = window.innerHeight;
    AB.view.y = window.scrollY;
    for (var i = 0; i < resizes.length; i++) resizes[i]();
  };

  AB.toast = function (msg) {
    var el = AB.$("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    window.clearTimeout(AB.toast.t);
    AB.toast.t = window.setTimeout(function () { el.classList.remove("show"); }, 3200);
  };

  AB.start = function () {
    document.documentElement.classList.toggle("still", !AB.motion);
    AB.inits.forEach(function (init) {
      /* one broken toy must not take the page down */
      try { init(); } catch (e) { window.console.error(e); }
    });

    window.addEventListener("pointermove", function (e) {
      AB.pointer.x = (e.clientX / AB.view.w) * 2 - 1;
      AB.pointer.y = 1 - (e.clientY / AB.view.h) * 2;
      AB.pointer.active = true;
    }, { passive: true });
    function pointerGone() { AB.pointer.active = false; }
    document.documentElement.addEventListener("pointerleave", pointerGone);
    window.addEventListener("pointercancel", pointerGone, { passive: true });
    window.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") pointerGone(); }, { passive: true });

    var pending = 0;
    function queueMeasure() {
      window.cancelAnimationFrame(pending);
      pending = window.requestAnimationFrame(AB.measure);
    }
    window.addEventListener("resize", queueMeasure);
    window.addEventListener("load", queueMeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueMeasure);
    if (window.ResizeObserver) new ResizeObserver(queueMeasure).observe(AB.$("#main"));

    AB.measure();
    window.requestAnimationFrame(tick);
  };
})();
