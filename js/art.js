/* art: a tiny living illustration for each side quest, drawn on a 320x180 canvas. */
(function () {
  "use strict";
  var AB = window.AB;
  var W = 320, H = 180, TAU = Math.PI * 2;
  var LIME = "#d7ff63", CYAN = "#5cdcfa", CORAL = "#ff8a66", AMBER = "#ffd166", VIOLET = "#a78bfa", DIM = "#2a2f4a";
  var MONO = "'JetBrains Mono', ui-monospace, monospace";

  function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); }
  function line(g, x1, y1, x2, y2, stroke, width) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = stroke; g.lineWidth = width || 1; g.stroke(); }
  function box(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function text(g, s, x, y, fill, size, align) { g.fillStyle = fill; g.font = "500 " + (size || 11) + "px " + MONO; g.textAlign = align || "left"; g.fillText(s, x, y); }

  var art = {
    datscan: function (g, t) {
      for (var i = 0; i < 12; i++) {
        var h = 25 + 55 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 0.7));
        box(g, 24 + i * 23, 150 - h, 14, h, i % 3 === 0 ? LIME : "#37508a");
      }
      g.beginPath();
      for (var x = 20; x <= 300; x += 6) g.lineTo(x, 62 + Math.sin(x * 0.03 + t) * 18 + Math.sin(x * 0.09 - t * 1.7) * 6);
      g.strokeStyle = CYAN; g.lineWidth = 2; g.stroke();
      var scan = 20 + ((t * 60) % 280);
      line(g, scan, 20, scan, 155, "rgba(215,255,99,.5)");
      circle(g, scan, 62 + Math.sin(scan * 0.03 + t) * 18 + Math.sin(scan * 0.09 - t * 1.7) * 6, 4, LIME);
      line(g, 20, 152, 300, 152, DIM);
    },
    debkal: function (g, t) {
      var rows = ["$ ./debkal.sh", "› detecting debian…  ok", "› adding kali repos… ok", "› fetching toolkit…", "› hardening ego…     ok", "✔ welcome to kali"];
      var n = (t * 14) % 190;
      rows.forEach(function (row, i) {
        var visible = Math.max(0, Math.floor(n - i * 22));
        text(g, row.slice(0, visible), 22, 34 + i * 20, i === 0 ? LIME : i === 5 ? CYAN : "#aab3d6", 12);
      });
      if (Math.floor(t * 2) % 2) box(g, 22, 150, 8, 13, LIME);
    },
    cloak: function (g, t, p) {
      for (var y = 0; y < 9; y++) for (var x = 0; x < 9; x++) box(g, x * 40 - (y % 2) * 20 + 1, y * 20 + 1, 38, 18, "#241c33");
      var cx = p.over ? p.x : 160 + Math.sin(t * 0.9) * 95;
      var cy = p.over ? p.y : 100 + Math.cos(t * 1.3) * 25;
      /* the wizard */
      circle(g, 160, 66, 20, "#f1c9a5");
      g.beginPath(); g.moveTo(130, 160); g.lineTo(146, 88); g.lineTo(174, 88); g.lineTo(190, 160); g.fillStyle = "#6b2335"; g.fill();
      g.strokeStyle = "#111"; g.lineWidth = 2;
      g.beginPath(); g.arc(152, 66, 6, 0, TAU); g.moveTo(174, 66); g.arc(168, 66, 6, 0, TAU); g.stroke();
      line(g, 158, 64, 162, 64, "#111", 2);
      line(g, 160, 50, 156, 57, CORAL, 2); line(g, 156, 57, 161, 57, CORAL, 2);
      /* inside the cloak, only the wall remains */
      g.save();
      g.beginPath();
      for (var a = 0; a <= TAU + 0.1; a += 0.25) {
        var r = 46 + Math.sin(a * 5 + t * 4) * 4;
        g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.15);
      }
      g.clip();
      for (var yy = 0; yy < 9; yy++) for (var xx = 0; xx < 9; xx++) box(g, xx * 40 - (yy % 2) * 20 + 1, yy * 20 + 1, 38, 18, "#2b2240");
      g.restore();
      g.beginPath(); g.ellipse(cx, cy, 47, 54, 0, 0, TAU); g.strokeStyle = "rgba(167,139,250,.75)"; g.setLineDash([3, 7]); g.lineWidth = 1.5; g.stroke(); g.setLineDash([]);
      text(g, "mischief managed", 160, 172, AMBER, 10, "center");
    },
    jarvis: function (g, t) {
      var cx = 160, cy = 90;
      for (var i = 0; i < 3; i++) {
        var r = 34 + i * 18, a = t * (i % 2 ? -0.9 : 0.7) + i;
        g.beginPath(); g.arc(cx, cy, r, a, a + 4.2 - i * 0.6); g.strokeStyle = i === 1 ? CYAN : "rgba(92,220,250,.45)"; g.lineWidth = 3 - i * 0.7; g.stroke();
      }
      circle(g, cx, cy, 16 + Math.sin(t * 6) * 3, "rgba(92,220,250,.85)");
      circle(g, cx, cy, 7, "#eafcff");
      for (var x = 14; x < 306; x += 7) {
        if (Math.abs(x - cx) < 82) continue;
        var h = 3 + Math.abs(Math.sin(x * 0.11 + t * 5) * Math.sin(x * 0.037 - t * 2)) * 38;
        box(g, x, cy - h / 2, 3, h, CYAN);
      }
    },
    vision: function (g, t, p) {
      var wx = p.over ? p.x : 160 + Math.sin(t * 0.8) * 40, wy = p.over ? p.y + 55 : 158;
      var pinch = 0.5 + 0.5 * Math.sin(t * 2);
      var tips = [[-62, -52], [-30, -104], [0, -116], [28, -105], [52, -82]];
      var pts = [];
      tips.forEach(function (tip, f) {
        var tx = tip[0], ty = tip[1] + Math.sin(t * 2.3 + f) * 5;
        if (f === 0) { tx += pinch * 18; ty -= pinch * 14; }
        if (f === 1) { tx -= pinch * 10; ty += pinch * 30; }
        var prev = [wx, wy];
        for (var j = 1; j <= 4; j++) {
          var k = j / 4, bow = Math.sin(k * Math.PI) * (f - 2) * 4;
          var pt = [wx + tx * k + bow, wy + ty * k];
          line(g, prev[0], prev[1], pt[0], pt[1], "rgba(215,255,99,.55)", 1.5);
          prev = pt; pts.push(pt);
        }
      });
      pts.push([wx, wy]);
      pts.forEach(function (q) { circle(g, q[0], q[1], 3, LIME); });
      g.strokeStyle = CORAL; g.lineWidth = 1; g.strokeRect(wx - 78, wy - 130, 150, 142);
      text(g, pinch > 0.8 ? "CLICK!" : "tracking 21 points", wx - 78, wy - 136, CORAL, 10);
    },
    car: function (g, t) {
      g.setLineDash([8, 8]);
      g.beginPath(); g.ellipse(190, 92, 100, 55, 0, 0, TAU); g.strokeStyle = DIM; g.lineWidth = 26; g.setLineDash([]); g.stroke();
      g.setLineDash([6, 8]); g.beginPath(); g.ellipse(190, 92, 100, 55, 0, 0, TAU); g.strokeStyle = "#56608c"; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
      var a = t * 1.5, x = 190 + Math.cos(a) * 100, y = 92 + Math.sin(a) * 55;
      var heading = Math.atan2(Math.cos(a) * 55, -Math.sin(a) * 100);
      g.save(); g.translate(x, y); g.rotate(heading);
      box(g, -15, -10, 8, 4, "#111"); box(g, 7, -10, 8, 4, "#111"); box(g, -15, 6, 8, 4, "#111"); box(g, 7, 6, 8, 4, "#111");
      box(g, -16, -7, 32, 14, CORAL); box(g, 2, -5, 7, 10, "#fff1");  circle(g, 15, -4, 2, AMBER); circle(g, 15, 4, 2, AMBER);
      g.restore();
      box(g, 24, 56, 38, 72, "#1b2040"); g.strokeStyle = CYAN; g.lineWidth = 1.5; g.strokeRect(24, 56, 38, 72);
      text(g, "▲", 43, 82, CYAN, 12, "center"); text(g, "◀ ▶", 43, 98, CYAN, 11, "center"); text(g, "▼", 43, 114, CYAN, 12, "center");
      for (var i = 0; i < 3; i++) {
        var w = ((t * 1.4 + i / 3) % 1);
        g.beginPath(); g.arc(62, 92, 6 + w * 34, -0.8, 0.8); g.strokeStyle = "rgba(92,220,250," + (1 - w).toFixed(2) + ")"; g.stroke();
      }
    },
    zombie: function (g, t) {
      line(g, 0, 150, 320, 150, "#2f4a35", 3);
      var cycle = (t * 0.28) % 1, zx = 300 - cycle * 190, hit = cycle > 0.86;
      var bob = Math.sin(t * 9) * 3;
      /* hero */
      box(g, 36, 96, 18, 34, CYAN); circle(g, 45, 84, 11, "#f1c9a5"); box(g, 52, 104, 22, 7, "#8891b8");
      box(g, 36, 130, 6, 20, "#42507e"); box(g, 48, 130, 6, 20, "#42507e");
      /* bullets */
      for (var i = 0; i < 3; i++) { var bx = 78 + ((t * 240 + i * 70) % 210); if (bx < zx - 8) box(g, bx, 106, 9, 3, AMBER); }
      if (!hit) {
        box(g, zx, 96 + bob, 18, 34, "#4f7a45"); circle(g, zx + 9, 84 + bob, 11, "#8fd16a");
        box(g, zx - 18, 102 + bob, 20, 6, "#8fd16a"); box(g, zx + 2, 130 + bob, 6, 20 - bob, "#33502f"); box(g, zx + 12, 130 + bob, 6, 20 - bob, "#33502f");
        circle(g, zx + 5, 82 + bob, 2, "#300"); circle(g, zx + 13, 82 + bob, 2, "#300");
      } else {
        var f = (cycle - 0.86) / 0.14;
        for (var k = 0; k < 18; k++) { var a = k * 0.35 + 3.3; box(g, zx + Math.cos(a) * f * 60, 110 + Math.sin(a) * f * 70 + f * f * 50, 5, 5, k % 2 ? "#8fd16a" : CORAL); }
        text(g, "+100", zx, 70 - f * 20, AMBER, 14, "center");
      }
      text(g, "SCORE " + String(Math.floor(t * 0.28) * 100).padStart(5, "0"), 300, 24, LIME, 11, "right");
    },
    vnc: function (g, t, p) {
      var cx = p.over ? AB.clamp(p.x * 0.4, 6, 105) : 58 + Math.sin(t * 1.3) * 40;
      var cy = p.over ? AB.clamp(p.y * 0.4, 6, 62) : 36 + Math.sin(t * 2.1) * 22;
      function screen(x, label, colour, dx, dy) {
        box(g, x, 40, 118, 80, "#141834"); g.strokeStyle = colour; g.lineWidth = 2; g.strokeRect(x, 40, 118, 80);
        box(g, x + 8, 50, 50, 30, "#2c3560"); box(g, x + 66, 74, 40, 34, "#2c3560"); box(g, x + 8, 50, 50, 6, colour);
        g.beginPath(); g.moveTo(x + dx, 40 + dy); g.lineTo(x + dx, 40 + dy + 14); g.lineTo(x + dx + 10, 40 + dy + 10); g.fillStyle = "#fff"; g.fill();
        box(g, x + 45, 122, 28, 8, "#333b63");
        text(g, label, x + 59, 148, colour, 10, "center");
      }
      screen(20, "your laptop", CYAN, cx, cy);
      screen(182, "debian box", LIME, cx, cy);
      for (var i = 0; i < 4; i++) circle(g, 141 + ((t * 45 + i * 10) % 40), 80, 2.5, AMBER);
      text(g, ":5901", 160, 98, "#8891b8", 9, "center");
    }
  };

  function init() {
    var items = AB.$$("canvas[data-art]").map(function (c) {
      var item = { c: c, g: c.getContext("2d"), draw: art[c.getAttribute("data-art")], seen: false, p: { x: 0, y: 0, over: false }, dirty: true };
      var linger = 0;
      function follow(e) {
        var r = c.getBoundingClientRect();
        window.clearTimeout(linger);
        item.p.x = ((e.clientX - r.left) / r.width) * W;
        item.p.y = ((e.clientY - r.top) / r.height) * H;
        item.p.over = true;
        item.dirty = true;
      }
      c.addEventListener("pointermove", follow, { passive: true });
      c.addEventListener("pointerdown", follow, { passive: true });
      c.addEventListener("pointerleave", function (e) {
        /* a finger "leaves" the instant it lifts, so keep its spot for a moment */
        linger = window.setTimeout(function () { item.p.over = false; item.dirty = true; }, e.pointerType === "mouse" ? 0 : 1600);
      });
      return item;
    }).filter(function (i) { return i.g && i.draw; });

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          items.forEach(function (i) { if (i.c === e.target) i.seen = e.isIntersecting; });
        });
      }, { rootMargin: "80px" });
      items.forEach(function (i) { io.observe(i.c); });
    } else items.forEach(function (i) { i.seen = true; });

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    items.forEach(function (i) { i.c.width = W * dpr; i.c.height = H * dpr; });

    var last = 0;
    AB.onFrame(function (t) {
      var now = performance.now();
      if (now - last < 32 || document.hidden) return; /* ~30fps is plenty */
      last = now;
      items.forEach(function (i) {
        if (!i.seen || (!AB.motion && !i.dirty)) return;
        i.dirty = false;
        i.g.setTransform(dpr, 0, 0, dpr, 0, 0);
        i.g.clearRect(0, 0, W, H);
        i.draw(i.g, AB.motion ? t : 6.4, i.p);
      });
    });
  }

  AB.inits.push(init);
})();
