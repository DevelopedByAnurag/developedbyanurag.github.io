/* ui: parallax layers, pinned 3D stack, tilt, reveals, and small human touches. */
(function () {
  "use strict";
  var AB = window.AB;

  function parallax() {
    var layers = AB.$$("[data-speed]"), drifts = AB.$$("[data-drift]"), depths = AB.$$("[data-depth]");
    var ticker = AB.$("[data-ticker]"), bar = AB.$("#progress"), root = document.documentElement;
    var boxes = [], driftBoxes = [], tickerWidth = 0, max = 1, lastY = -1, tickerX = 0, lastScroll = 0;

    if (ticker) ticker.textContent = ticker.textContent.repeat(4);

    function docTop(el) {
      var y = 0;
      while (el) { y += el.offsetTop; el = el.offsetParent; }
      return y;
    }
    AB.onResize(function () {
      boxes = layers.map(function (el) { return { el: el, mid: docTop(el) + el.offsetHeight / 2, speed: parseFloat(el.getAttribute("data-speed")), hero: !!el.closest(".hero") }; });
      driftBoxes = drifts.map(function (el) { return { el: el, mid: docTop(el.parentElement), speed: parseFloat(el.getAttribute("data-drift")) }; });
      max = Math.max(1, document.body.scrollHeight - AB.view.h);
      if (ticker) tickerWidth = ticker.scrollWidth / 4;
      lastY = -1;
    });

    AB.onFrame(function (t, dt) {
      var y = AB.view.y, vh = AB.view.h, wide = AB.view.w >= 900;
      if (y !== lastY) bar.style.transform = "scaleX(" + AB.clamp(y / max, 0, 1) + ")";

      if (!AB.motion) {
        if (lastY !== -2) {
          layers.concat(drifts, depths).forEach(function (el) { el.style.transform = ""; el.style.opacity = ""; });
          lastY = -2;
        }
        return;
      }

      boxes.forEach(function (b) {
        /* hero layers start at rest, others rest when centred */
        var d = b.hero ? y : y + vh / 2 - b.mid;
        if (Math.abs(d) > vh * 2) return;
        var copy = b.el.classList.contains("hero-copy");
        var mx = copy ? 0 : AB.pointer.sx * b.speed * 40;
        var my = copy ? 0 : -AB.pointer.sy * b.speed * 30;
        var move = copy && !wide ? 0 : -d * b.speed;
        b.el.style.transform = "translate3d(" + mx.toFixed(1) + "px," + (move + my).toFixed(1) + "px,0)";
        if (copy) b.el.style.opacity = wide ? AB.clamp(1 - (y - vh * 0.25) / (vh * 0.6), 0, 1) : "";
      });

      driftBoxes.forEach(function (b) {
        var d = y + vh / 2 - b.mid;
        if (Math.abs(d) < vh * 2.5) b.el.style.transform = "translate3d(calc(-50% + " + (d * b.speed).toFixed(1) + "px),0,0)";
      });

      if (y < vh * 1.2) {
        depths.forEach(function (el) {
          var k = parseFloat(el.getAttribute("data-depth"));
          el.style.transform = "translate3d(" + (AB.pointer.sx * k * 9).toFixed(1) + "px," + (-AB.pointer.sy * k * 6).toFixed(1) + "px,0)";
        });
        root.style.setProperty("--sx", (-AB.pointer.sx).toFixed(3));
        root.style.setProperty("--sy", AB.pointer.sy.toFixed(3));
      }

      if (ticker && tickerWidth) {
        var velocity = Math.abs(y - lastScroll) / Math.max(dt, 0.001);
        tickerX = (tickerX + dt * (40 + Math.min(velocity * 0.18, 420))) % tickerWidth;
        ticker.style.transform = "translate3d(" + (-tickerX).toFixed(1) + "px,0,0)";
      }
      lastScroll = y;
      lastY = y;
    });
  }

  function pinned() {
    var section = AB.$("#agent"), stack = AB.$("#stack");
    if (!section || !stack) return;
    var steps = AB.$$(".step", section), plates = AB.$$(".plate", stack);
    var top = 0, range = 1, active = -1, shown = 0;

    AB.onResize(function () {
      top = section.getBoundingClientRect().top + window.scrollY;
      range = Math.max(1, section.offsetHeight - AB.view.h);
    });

    function activate(i) {
      if (i === active) return;
      active = i;
      steps.forEach(function (s, k) { s.classList.toggle("on", k === i); });
      plates.forEach(function (p, k) { p.classList.toggle("on", k === i); });
      stack.style.setProperty("--at", String(plates.length - 1 - i));
    }

    AB.onFrame(function (t, dt) {
      var p = AB.clamp((AB.view.y - top) / range, 0, 1);
      if (AB.view.y > top + range + AB.view.h || AB.view.y < top - AB.view.h) return;
      shown += (p - shown) * (AB.motion ? 1 - Math.pow(0.001, dt) : 1);
      activate(Math.min(steps.length - 1, Math.floor(p * steps.length)));
      var spread = AB.smooth((AB.view.y - top + AB.view.h * 0.55) / (AB.view.h * 0.9));
      stack.style.setProperty("--spread", spread.toFixed(3));
      stack.style.setProperty("--turn", (-52 + shown * 62 + (AB.motion ? AB.pointer.sx * 10 : 0)).toFixed(2) + "deg");
      stack.style.setProperty("--lean", (62 - shown * 8 + (AB.motion ? -AB.pointer.sy * 5 : 0)).toFixed(2) + "deg");
    });

    steps.forEach(function (s, i) {
      s.addEventListener("click", function () {
        window.scrollTo({ top: top + ((i + 0.5) / steps.length) * range, behavior: AB.motion ? "smooth" : "auto" });
      });
    });
  }

  function tilt() {
    if (!AB.fine) return;
    AB.$$(".tilt").forEach(function (card) {
      var amount = card.classList.contains("commit") ? 5 : 12;
      card.addEventListener("pointermove", function (e) {
        if (!AB.motion) return;
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((x - 0.5) * amount).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * amount).toFixed(2) + "deg");
        card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () {
        ["--rx", "--ry", "--gx", "--gy"].forEach(function (p) { card.style.removeProperty(p); });
      });
    });

    AB.$$(".magnetic").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        if (!AB.motion) return;
        var r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px " + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px";
      });
      b.addEventListener("pointerleave", function () { b.style.translate = ""; });
    });
  }

  function reveals() {
    var items = AB.$$(".reveal");
    function count(el) {
      var suffix = el.getAttribute("data-suffix") || "";
      if (!AB.motion) return;
      var start = performance.now();
      (function step(now) {
        var k = AB.clamp((now - start) / 1100, 0, 1);
        /* read the target each step: live GitHub data may update it mid-count */
        el.textContent = Math.round(Number(el.getAttribute("data-count")) * (1 - Math.pow(1 - k, 3))) + suffix;
        if (k < 1) window.requestAnimationFrame(step);
      })(start);
    }
    if (!("IntersectionObserver" in window)) { items.forEach(function (i) { i.classList.add("in"); }); AB.ready = true; return; }
    var io = new IntersectionObserver(function (entries) {
      var order = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = Math.min(order++ * 80, 400) + "ms";
        e.target.classList.add("in");
        AB.$$("[data-count]", e.target).forEach(count);
        io.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    items.forEach(function (i) { io.observe(i); });
    AB.ready = true; /* hidden content is now guaranteed to be revealed */

    /* highlight the nav link for the chapter on screen */
    var navs = AB.$$(".links, .dock");
    /* sections a menu doesn't list borrow the closest entry it does have */
    var stand = { agent: ["agent", "about"], play: ["agent", "about"], trophies: ["trophies", "quests"], toolbox: ["toolbox", "quests"] };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var wanted = stand[e.target.id] || [e.target.id];
        navs.forEach(function (nav) {
          var current = null;
          wanted.some(function (id) { current = AB.$('a[href="#' + id + '"]', nav); return current; });
          AB.$$("a", nav).forEach(function (a) {
            if (a === current) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      });
    }, { rootMargin: "-48% 0px -50% 0px" });
    AB.$$("main > section").forEach(function (s) { spy.observe(s); });
  }

  function humanTouches() {
    var year = AB.$("#year");
    if (year) year.textContent = String(new Date().getFullYear());

    var clock = AB.$("#clock");
    function showTime() {
      try {
        var now = new Date();
        var time = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
        var hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(now));
        var mood = hour < 6 ? "probably asleep" : hour < 11 ? "chai o’clock" : hour < 18 ? "probably shipping" : hour < 23 ? "side-quest hours" : "debugging, surely";
        clock.textContent = time + " IST, " + mood;
      } catch (e) { clock.textContent = "IST"; }
    }
    if (clock) { showTime(); window.setInterval(showTime, 30000); }

    var rotator = AB.$("#rotator");
    var lines = ["agents that pick the right skill", "retrieval that finds the right page", "guardrails that mask PII first", "tools with sensible boundaries", "backends that survive Mondays"];
    var line = 0, chars = lines[0].length, deleting = false;
    function type() {
      var wait = 45;
      if (AB.motion && !document.hidden) {
        chars += deleting ? -1 : 1;
        if (chars >= lines[line].length) { chars = lines[line].length; wait = deleting ? 45 : 2100; deleting = true; }
        else if (chars <= 0) { chars = 0; deleting = false; line = (line + 1) % lines.length; wait = 250; }
        else if (deleting) wait = 22;
        rotator.textContent = lines[line].slice(0, chars);
      } else wait = 600;
      window.setTimeout(type, wait);
    }
    if (rotator) { deleting = true; window.setTimeout(type, 2600); }

    var hint = AB.$("#spin-hint");
    if (hint && !AB.fine) hint.textContent = "swipe me sideways, or tap!";

    var toggle = AB.$("#motion");
    function paint() {
      toggle.textContent = "motion: " + (AB.motion ? "on" : "off");
      toggle.setAttribute("aria-pressed", String(!AB.motion));
      document.documentElement.classList.toggle("still", !AB.motion);
    }
    toggle.addEventListener("click", function () {
      AB.motion = !AB.motion;
      AB.store.set("ab-motion", AB.motion ? "on" : "off");
      paint();
      AB.measure();
    });
    paint();

    AB.$$(".flip").forEach(function (card) {
      card.addEventListener("click", function () {
        card.setAttribute("aria-pressed", String(card.getAttribute("aria-pressed") !== "true"));
      });
    });

    /* phone tilt drives the same parallax as the mouse */
    var button = AB.$("#tilt-btn");
    var Orientation = window.DeviceOrientationEvent;
    if (button && Orientation && !AB.fine) {
      button.hidden = false;
      var base = null;
      var onTilt = function (e) {
        if (e.gamma === null || e.beta === null) return;
        if (!base) base = { g: e.gamma, b: e.beta };
        AB.pointer.x = AB.clamp((e.gamma - base.g) / 25, -1, 1);
        AB.pointer.y = AB.clamp((base.b - e.beta) / 25, -1, 1);
      };
      button.addEventListener("click", function () {
        var ask = typeof Orientation.requestPermission === "function" ? Orientation.requestPermission() : Promise.resolve("granted");
        ask.then(function (state) {
          if (state !== "granted") { AB.toast("No problem, swiping works too."); return; }
          base = null;
          window.addEventListener("deviceorientation", onTilt);
          button.hidden = true;
          AB.toast("Now tilt your phone gently.");
        }).catch(function () { AB.toast("Tilt isn’t available here. Swiping works too."); });
      });
    }
  }

  /* fresh star counts from GitHub; the numbers in the HTML are the fallback */
  function liveStats() {
    if (!window.fetch || !("IntersectionObserver" in window)) return;
    var list = AB.$("#quest-list"), about = AB.$("#about");
    if (!list) return;
    var done = false;
    var io = new IntersectionObserver(function (entries) {
      if (done || !entries.some(function (e) { return e.isIntersecting; })) return;
      done = true; io.disconnect();
      window.fetch("https://api.github.com/users/DevelopedByAnurag/repos?per_page=100", { headers: { Accept: "application/vnd.github+json" } })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(String(r.status))); })
        .then(function (repos) {
          var stars = {};
          repos.forEach(function (repo) { stars[repo.name.toLowerCase()] = repo.stargazers_count; });
          AB.$$("[data-repo]").forEach(function (el) {
            var n = stars[el.getAttribute("data-repo").toLowerCase()];
            if (typeof n === "number") el.textContent = n > 0 ? "★ " + n : "";
          });
          var count = AB.$("[data-repos]");
          if (count && repos.length) { count.setAttribute("data-count", String(repos.length)); count.textContent = String(repos.length); }
        })
        .catch(function () { /* rate limited or offline: keep the fallback */ });
    }, { rootMargin: "600px" });
    io.observe(list);
    if (about) io.observe(about);
  }

  AB.inits.push(parallax, pinned, tilt, reveals, humanTouches, liveStats);
})();
