/* scene: a hand-rolled WebGL particle field that morphs between shapes as you scroll. */
(function () {
  "use strict";
  var AB = window.AB;
  var TAU = Math.PI * 2;

  /* ---------- deterministic randomness, so shapes look the same every visit ---------- */
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- shapes: each returns N points in roughly a unit-radius volume ---------- */
  function build(n, fn) {
    var out = new Float32Array(n * 3);
    var r = rng(1999), order = shuffled(n);
    for (var i = 0; i < n; i++) {
      var p = fn(i, i / n, r), at = order[i] * 3;
      out[at] = p[0]; out[at + 1] = p[1]; out[at + 2] = p[2];
    }
    return out;
  }

  /* Store points in a fixed random order, so that drawing only the first part
     (which slow devices do) thins a shape evenly instead of cutting pieces off. */
  var orders = {};
  function shuffled(n) {
    if (!orders[n]) {
      var r = rng(7919), list = [], i, j, swap;
      for (i = 0; i < n; i++) list.push(i);
      for (i = n - 1; i > 0; i--) { j = (r() * (i + 1)) | 0; swap = list[i]; list[i] = list[j]; list[j] = swap; }
      orders[n] = list;
    }
    return orders[n];
  }

  function onSphere(r, radius) {
    var z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z);
    return [Math.cos(a) * s * radius, z * radius, Math.sin(a) * s * radius];
  }

  var shapes = {
    /* a wrinkled "mind" with two orbit rings */
    mind: function (n) {
      return build(n, function (i, t, r) {
        if (t < 0.78) {
          var j = i / (n * 0.78);
          var y = 1 - 2 * j, s = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963;
          var x = Math.cos(a) * s, z = Math.sin(a) * s;
          var w = 0.8 + 0.09 * Math.sin(7 * x + 4 * y) * Math.sin(6 * z - 3 * y) + 0.05 * Math.sin(13 * y + 9 * x);
          return [x * w, y * w * 0.92, z * w];
        }
        if (t < 0.82) return onSphere(r, 0.34 * Math.cbrt(r()));
        var ring = t < 0.91 ? 0 : 1;
        var th = r() * TAU, rad = (ring ? 1.32 : 1.14) + (r() - 0.5) * 0.035;
        var tilt = ring ? -0.5 : 1.15;
        var px = Math.cos(th) * rad, pz = Math.sin(th) * rad;
        return [px, pz * Math.sin(tilt) + (r() - 0.5) * 0.02, pz * Math.cos(tilt)];
      });
    },
    /* double helix, because this chapter is about the human */
    helix: function (n) {
      return build(n, function (i, t, r) {
        var h = r() * 2.4 - 1.2, a = h * 3.6;
        if (r() < 0.74) {
          var o = r() < 0.5 ? 0 : Math.PI;
          return [Math.cos(a + o) * 0.52 + (r() - 0.5) * 0.07, h, Math.sin(a + o) * 0.52 + (r() - 0.5) * 0.07];
        }
        var rung = Math.round(h * 9) / 9, b = rung * 3.6, k = r() * 2 - 1;
        return [Math.cos(b) * 0.52 * k, rung, Math.sin(b) * 0.52 * k];
      });
    },
    /* an agent graph: nodes joined by edges */
    graph: function (n) {
      var r0 = rng(7), nodes = [[0, 0, 0]], edges = [], k, j;
      for (k = 0; k < 13; k++) {
        var y = 1 - (2 * (k + 0.5)) / 13, s = Math.sqrt(1 - y * y), a = k * 2.399963, d = 0.9 + r0() * 0.3;
        nodes.push([Math.cos(a) * s * d, y * d, Math.sin(a) * s * d]);
      }
      for (k = 1; k < nodes.length; k++) {
        if (k % 2) edges.push([0, k]);
        for (j = 0; j < 2; j++) edges.push([k, 1 + ((k + 2 + j * 3) % 13)]);
      }
      return build(n, function (i, t, r) {
        if (t < 0.5) {
          var id = i % nodes.length, c = nodes[id], p = onSphere(r, (id ? 0.085 : 0.2) * Math.sqrt(r()));
          return [c[0] + p[0], c[1] + p[1], c[2] + p[2]];
        }
        var e = edges[i % edges.length], A = nodes[e[0]], B = nodes[e[1]], u = r();
        return [AB.lerp(A[0], B[0], u), AB.lerp(A[1], B[1], u), AB.lerp(A[2], B[2], u)];
      });
    },
    /* a tunnel through time */
    tunnel: function (n) {
      return build(n, function (i, t, r) {
        var z = r() * 5 - 3.6, a = r() * TAU;
        if (r() < 0.7) z = Math.round(z * 3.2) / 3.2;
        else a = (Math.round((a / TAU) * 14) / 14) * TAU + z * 0.35;
        var rad = 1.15 + (r() - 0.5) * 0.04;
        return [Math.cos(a) * rad, Math.sin(a) * rad, z];
      });
    },
    /* a cube inside a cube */
    cube: function (n) {
      return build(n, function (i, t, r) {
        var s = t < 0.68 ? 0.82 : 0.4;
        var u = r() * 2 - 1, a = r() < 0.5 ? -1 : 1, b = r() < 0.5 ? -1 : 1, axis = (r() * 3) | 0;
        var p = [a, b, b];
        if (r() < 0.65) { p = axis === 0 ? [u, a, b] : axis === 1 ? [a, u, b] : [a, b, u]; }
        else { var v = r() * 2 - 1, q = Math.round(u * 3) / 3; p = axis === 0 ? [a, q, v] : axis === 1 ? [q, a, v] : [q, v, a]; }
        return [p[0] * s, p[1] * s, p[2] * s];
      });
    },
    /* torus knot */
    knot: function (n) {
      return build(n, function (i, t, r) {
        var a = r() * TAU, p = 2, q = 3;
        var rad = 0.68 + 0.3 * Math.cos(q * a);
        var c = [rad * Math.cos(p * a), rad * Math.sin(p * a), 0.4 * Math.sin(q * a)];
        var j = onSphere(r, 0.13 * Math.sqrt(r()));
        return [c[0] + j[0], c[1] + j[1], c[2] + j[2]];
      });
    },
    galaxy: function (n) {
      return build(n, function (i, t, r) {
        var d = Math.pow(r(), 0.7) * 1.55, arm = (i % 3) * (TAU / 3);
        var a = arm + d * 3.1 + (r() - 0.5) * 0.55;
        return [Math.cos(a) * d, (r() - 0.5) * 0.22 * (1.6 - d), Math.sin(a) * d];
      });
    },
    /* rolling dot-matrix floor */
    wave: function (n) {
      var cols = Math.ceil(Math.sqrt(n * 1.8)), rows = Math.ceil(n / cols);
      return build(n, function (i) {
        var x = ((i % cols) / (cols - 1)) * 4 - 2;
        var z = (Math.floor(i / cols) / (rows - 1)) * 2.4 - 1.2;
        return [x, Math.sin(x * 3.1 + z * 1.7) * 0.14 + Math.cos(z * 4.3 - x) * 0.1 - 0.35, z];
      });
    },
    heart: function (n) {
      return build(n, function (i, t, r) {
        var a = r() * TAU, f = r() < 0.7 ? 1 : Math.sqrt(r());
        var x = 16 * Math.pow(Math.sin(a), 3);
        var y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        var depth = (r() - 0.5) * 0.42 * Math.sqrt(Math.max(0, 1 - f * f * 0.8));
        return [(x / 15) * f, (y / 15) * f + 0.1, depth];
      });
    },
    /* "hi :)" sampled from a 2D canvas */
    hi: function (n) {
      var c = document.createElement("canvas");
      c.width = 360; c.height = 180;
      var g = c.getContext("2d", { willReadFrequently: true });
      if (!g) return shapes.heart(n);
      g.fillStyle = "#fff";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "800 140px 'Bricolage Grotesque', system-ui, sans-serif";
      g.fillText("hi :)", 180, 92);
      var data = g.getImageData(0, 0, 360, 180).data, pts = [];
      for (var y = 0; y < 180; y += 2) for (var x = 0; x < 360; x += 2) if (data[(y * 360 + x) * 4 + 3] > 128) pts.push(x, y);
      if (!pts.length) return shapes.heart(n);
      return build(n, function (i, t, r) {
        var k = ((r() * pts.length) / 2) | 0;
        return [(pts[k * 2] + r() * 2 - 181) / 115, (90 - pts[k * 2 + 1] + r() * 2) / 115, (r() - 0.5) * 0.18];
      });
    }
  };

  /* x/y: screen offset in clip space (desktop), mx/my: small screens.
     a/ma: opacity. spin: radians per second (0 = face forward and sway). */
  var looks = {
    mind:   { x: 0.46, y: 0.00, mx: 0, my: 0.46, s: 1.00, ms: 0.92, a: 0.95, ma: 0.85, spin: 0.16, tilt: 0.18, c1: [0.84, 1.0, 0.39], c2: [0.36, 0.86, 0.98] },
    helix:  { x: 0.66, y: 0.00, mx: 0.45, my: 0, s: 0.95, ms: 0.8, a: 0.55, ma: 0.25, spin: 0.35, tilt: 0.1, c1: [1.0, 0.54, 0.4], c2: [1.0, 0.82, 0.4] },
    graph:  { x: -0.40, y: -0.05, mx: 0, my: 0.1, s: 1.05, ms: 0.9, a: 0.42, ma: 0.24, spin: 0.12, tilt: 0.25, c1: [0.36, 0.86, 0.98], c2: [0.65, 0.55, 1.0] },
    tunnel: { x: 0.30, y: 0.00, mx: 0, my: 0, s: 1.15, ms: 1.0, a: 0.34, ma: 0.22, spin: 0, tilt: 0, c1: [0.65, 0.55, 1.0], c2: [0.84, 1.0, 0.39] },
    cube:   { x: 0.62, y: 0.35, mx: 0.35, my: 0.5, s: 0.7, ms: 0.65, a: 0.5, ma: 0.28, spin: 0.28, tilt: 0.55, c1: [0.36, 0.86, 0.98], c2: [0.84, 1.0, 0.39] },
    knot:   { x: 0.58, y: 0.25, mx: 0.2, my: 0.45, s: 0.85, ms: 0.75, a: 0.55, ma: 0.28, spin: 0.3, tilt: 0.45, c1: [1.0, 0.82, 0.4], c2: [1.0, 0.54, 0.4] },
    galaxy: { x: 0.0, y: -0.12, mx: 0, my: -0.05, s: 1.45, ms: 1.0, a: 0.36, ma: 0.3, spin: 0.1, tilt: 0.7, c1: [0.65, 0.55, 1.0], c2: [0.36, 0.86, 0.98] },
    wave:   { x: 0.0, y: -0.35, mx: 0, my: -0.3, s: 1.5, ms: 1.2, a: 0.42, ma: 0.3, spin: 0, tilt: 0.42, c1: [0.84, 1.0, 0.39], c2: [0.2, 0.75, 0.55] },
    heart:  { x: 0.35, y: 0.0, mx: 0, my: 0.2, s: 0.95, ms: 0.85, a: 0.9, ma: 0.7, spin: 0, tilt: 0.05, c1: [1.0, 0.38, 0.5], c2: [1.0, 0.7, 0.45] },
    hi:     { x: 0.0, y: 0.5, mx: 0, my: 0.52, s: 0.85, ms: 0.8, a: 0.95, ma: 0.9, spin: 0, tilt: 0, c1: [0.84, 1.0, 0.39], c2: [1.0, 0.54, 0.4] }
  };

  var VS = [
    "attribute vec3 aFrom; attribute vec3 aTo; attribute vec4 aSeed;",
    "uniform float uTime, uMix, uAspect, uIntro, uSize, uScaleA, uScaleB, uBurst, uPush;",
    "uniform mat3 uRotA, uRotB; uniform vec2 uOffA, uOffB, uPointer, uBurstAt;",
    "varying float vTone; varying float vFade;",
    "const float CAM = 3.4; const float F = 2.1;",
    "vec3 place(vec3 p, mat3 r, float s, vec2 off) {",
    "  vec3 q = r * (p * s);",
    "  float d = max(CAM - q.z, 0.35);",
    "  vec2 sc = q.xy * F / d; sc.x /= uAspect;",
    "  return vec3(sc + off, d);",
    "}",
    "void main() {",
    "  float t = smoothstep(aSeed.x * 0.4, 0.6 + aSeed.x * 0.4, uMix);",
    "  vec3 wob = 0.014 * vec3(sin(uTime * 1.3 + aSeed.y * 40.0), cos(uTime * 1.1 + aSeed.z * 40.0), sin(uTime * 0.9 + aSeed.w * 40.0));",
    "  vec3 a = place(aFrom + wob, uRotA, uScaleA, uOffA);",
    "  vec3 b = place(aTo + wob, uRotB, uScaleB, uOffB);",
    "  vec3 c = mix(a, b, t);",
    "  float arc = sin(t * 3.14159265);",
    "  float ang = aSeed.y * 6.2831853 + uTime * 0.6;",
    "  c.xy += vec2(cos(ang) / uAspect, sin(ang)) * arc * (0.08 + aSeed.z * 0.22);",
    "  float e = 1.0 - pow(1.0 - clamp(uIntro * 1.5 - aSeed.w * 0.5, 0.0, 1.0), 3.0);",
    "  vec2 far = vec2(cos(aSeed.z * 6.2831853), sin(aSeed.z * 6.2831853)) * (1.4 + aSeed.y * 1.6);",
    "  c.xy = mix(far, c.xy, e);",
    "  vec2 away = (c.xy - uPointer) * vec2(uAspect, 1.0);",
    "  float len = length(away) + 0.0001;",
    "  float push = pow(1.0 - clamp(len / 0.34, 0.0, 1.0), 2.0) * uPush;",
    "  c.xy += (away / len) * push * 0.2 / vec2(uAspect, 1.0);",
    "  vec2 kick = (c.xy - uBurstAt) * vec2(uAspect, 1.0);",
    "  float kl = length(kick) + 0.0001;",
    "  c.xy += (kick / kl) * uBurst * (0.15 + aSeed.y * 0.7) * (1.0 - clamp(kl / 1.6, 0.0, 1.0)) / vec2(uAspect, 1.0);",
    "  gl_Position = vec4(c.xy, 0.0, 1.0);",
    "  float spark = step(0.975, aSeed.z);",
    "  gl_PointSize = uSize * (0.7 + aSeed.y * 1.1 + spark * 2.4) * (3.4 / c.z);",
    "  vTone = clamp(aSeed.w * 0.7 + (c.y + 0.6) * 0.3, 0.0, 1.0);",
    "  vFade = clamp(1.5 - c.z * 0.27, 0.12, 1.0) * (0.65 + 0.35 * sin(uTime * 2.0 + aSeed.x * 60.0) * spark + 0.35 * (1.0 - spark));",
    "}"
  ].join("\n");

  var FS = [
    "precision mediump float;",
    "uniform vec3 uColorA, uColorB; uniform float uAlpha;",
    "varying float vTone; varying float vFade;",
    "void main() {",
    "  float d = length(gl_PointCoord - 0.5);",
    "  float a = smoothstep(0.5, 0.05, d) * vFade * uAlpha;",
    "  if (a < 0.004) discard;",
    "  vec3 col = mix(uColorA, uColorB, vTone) + smoothstep(0.18, 0.0, d) * 0.35;",
    "  gl_FragColor = vec4(col * a, a);",
    "}"
  ].join("\n");

  var STAR_VS = [
    "attribute vec3 aStar; uniform float uScroll, uSize, uTime; uniform vec2 uLook; varying float vA;",
    "void main() {",
    "  float z = aStar.z;",
    "  vec2 p = aStar.xy;",
    "  p.y = mod(p.y + uScroll * (0.15 + z * 0.75) + 1.0, 2.0) - 1.0;",
    "  p += uLook * z * 0.06;",
    "  gl_Position = vec4(p, 0.0, 1.0);",
    "  gl_PointSize = uSize * (0.4 + z * z * 1.7);",
    "  vA = (0.18 + z * 0.5) * (0.75 + 0.25 * sin(uTime * 1.5 + aStar.x * 90.0));",
    "}"
  ].join("\n");

  var STAR_FS = [
    "precision mediump float; varying float vA;",
    "void main() {",
    "  float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA;",
    "  gl_FragColor = vec4(vec3(0.72, 0.78, 1.0) * a, a);",
    "}"
  ].join("\n");

  function init() {
    var canvas = AB.$("#gl");
    var held = null, centre = 0; /* the summoned shape, and how far it has moved to centre stage */
    var gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, powerPreference: "high-performance" });
    var api = (AB.scene = { ok: false, override: null, party: 0, focus: 0, burst: function () {}, names: Object.keys(shapes) });
    /* force a shape, and float it in front of the page for a moment like a hologram */
    api.show = function (name) {
      api.override = name;
      api.focus = name && AB.motion ? 3.5 : 0;
      if (name) held = name;
      document.documentElement.classList.toggle("hologram", api.focus > 0);
    };
    if (!gl) { document.documentElement.classList.add("no-gl"); return; }

    var small = Math.min(window.screen.width, window.innerWidth) < 760;
    var weak = (navigator.hardwareConcurrency || 4) <= 4;
    var N = small ? 6500 : weak ? 9000 : 16000;
    var STARS = small ? 260 : 600;
    var drawCount = N;

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader error");
      return s;
    }
    function program(vs, fs, uniforms, attribs) {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      attribs.forEach(function (name, i) { gl.bindAttribLocation(p, i, name); });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link error");
      var u = {};
      uniforms.forEach(function (name) { u[name] = gl.getUniformLocation(p, name); });
      return { p: p, u: u };
    }
    function buffer(data) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    }

    var main, star, buffers, seedBuf, starBuf, dpr = 1;

    function setup() {
      main = program(VS, FS, ["uTime", "uMix", "uAspect", "uIntro", "uSize", "uScaleA", "uScaleB", "uBurst", "uPush", "uRotA", "uRotB", "uOffA", "uOffB", "uPointer", "uBurstAt", "uColorA", "uColorB", "uAlpha"], ["aFrom", "aTo", "aSeed"]);
      star = program(STAR_VS, STAR_FS, ["uScroll", "uSize", "uTime", "uLook"], ["aStar"]);
      buffers = {};
      var r = rng(42), seeds = new Float32Array(N * 4), i;
      for (i = 0; i < seeds.length; i++) seeds[i] = r();
      seedBuf = buffer(seeds);
      var s = new Float32Array(STARS * 3);
      for (i = 0; i < STARS; i++) { s[i * 3] = r() * 2 - 1; s[i * 3 + 1] = r() * 2 - 1; s[i * 3 + 2] = r(); }
      starBuf = buffer(s);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      resize();
    }

    function shapeBuffer(name) {
      if (!buffers[name]) buffers[name] = buffer(shapes[name](N));
      return buffers[name];
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75);
      var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }

    /* ---------- which shapes are on stage, from scroll position ---------- */
    var sections = [];
    function measure() {
      resize();
      sections = AB.$$("[data-shape]").map(function (el) {
        var top = el.getBoundingClientRect().top + window.scrollY;
        return { name: el.getAttribute("data-shape"), top: top, bottom: top + el.offsetHeight };
      });
    }
    function stage() {
      if (!sections.length) return { a: "mind", b: "mind", t: 0 };
      var vh = AB.view.h, c = AB.view.y + vh * 0.5, band = vh * 0.42;
      for (var i = 0; i < sections.length - 1; i++) {
        var edge = sections[i + 1].top;
        if (c < edge - band) return { a: sections[i].name, b: sections[i].name, t: 0 };
        if (c < edge + band) return { a: sections[i].name, b: sections[i + 1].name, t: (c - edge + band) / (band * 2) };
      }
      var last = sections[sections.length - 1].name;
      return { a: last, b: last, t: 0 };
    }

    /* ---------- drag, tap, burst ---------- */
    var drag = { on: false, x: 0, y: 0, yaw: 0, pitch: 0, vy: 0, vp: 0, moved: 0 };
    var burst = 0, burstAt = [0, 0];
    api.burst = function (x, y, power) { burstAt = [x, y]; burst = power || 1; };
    var interactive = "a,button,input,textarea,label,.console,.term,.globe,.commit,.stat,canvas[data-art]";

    window.addEventListener("pointerdown", function (e) {
      if (e.button > 0 || (e.target.closest && e.target.closest(interactive))) return;
      drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0;
    }, { passive: true });
    window.addEventListener("pointermove", function (e) {
      if (!drag.on) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.vy = dx * 0.006; drag.yaw += drag.vy;
      if (e.pointerType === "mouse") { drag.vp = dy * 0.004; drag.pitch += drag.vp; }
      if (drag.moved > 8 && e.pointerType === "mouse") document.documentElement.classList.add("dragging");
    }, { passive: true });
    function release(e) {
      if (drag.on && drag.moved < 8 && e.type === "pointerup" && AB.motion) {
        api.burst((e.clientX / AB.view.w) * 2 - 1, 1 - (e.clientY / AB.view.h) * 2, 1);
      }
      drag.on = false;
      document.documentElement.classList.remove("dragging");
    }
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    function rotation(yaw, pitch, out) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
      /* column-major Rx * Ry */
      out[0] = cy;  out[1] = sx * sy;  out[2] = -cx * sy;
      out[3] = 0;   out[4] = cx;       out[5] = sx;
      out[6] = sy;  out[7] = -sx * cy; out[8] = cx * cy;
      return out;
    }

    var rotA = new Float32Array(9), rotB = new Float32Array(9);
    var intro = 0, mixNow = 0, from = "mind", to = "mind", forced = false, returning = false, slow = 0, frames = 0;

    function render(time, dt) {
      if (!api.ok || document.hidden) return;
      /* decide which two shapes to blend. Scrolling drives it, unless a shape
         was forced from the terminal, in which case we morph to it and back. */
      var st = stage();
      var ease = AB.motion ? 1 - Math.pow(0.0008, dt) : 1;
      if (api.override) {
        if (to !== api.override) { from = mixNow > 0.5 ? to : from; to = api.override; mixNow = 0; }
        forced = true;
        mixNow += (1 - mixNow) * ease;
      } else if (forced) {
        forced = false; returning = true;
        from = to; to = st.t > 0.5 ? st.b : st.a; mixNow = 0;
      } else if (returning) {
        mixNow += (1 - mixNow) * ease;
        if (mixNow > 0.985) returning = false;
      } else if (from !== st.a || to !== st.b) {
        from = st.a; to = st.b; mixNow = st.t;
      } else {
        mixNow += (st.t - mixNow) * ease;
      }

      intro = AB.motion ? Math.min(1, intro + dt / 2.4) : 1;
      burst *= Math.pow(0.06, dt);
      if (!drag.on) {
        drag.vy *= Math.pow(0.08, dt); drag.yaw += drag.vy;
        drag.pitch *= Math.pow(0.35, dt);
      }
      drag.pitch = AB.clamp(drag.pitch, -1, 1);

      var A = looks[from], B = looks[to];
      var w = AB.view.w, h = AB.view.h;
      /* wide: room to put shapes beside the text. Portrait tablets stack them instead. */
      var wide = (w >= 900 && (w > 1100 || w >= h)) || w > h * 1.5;
      var roomy = wide && w >= 900, short = wide && h <= 520;
      var aspect = canvas.width / Math.max(1, canvas.height);
      var fit = Math.min(1, aspect * 1.25);
      var px = AB.motion ? AB.pointer.sx : 0, py = AB.motion ? AB.pointer.sy : 0;

      function angle(L) { return (L.spin ? time * L.spin : Math.sin(time * 0.45) * 0.28) + px * 0.35 + drag.yaw; }
      rotation(angle(A), A.tilt - py * 0.18 + drag.pitch, rotA);
      rotation(angle(B), B.tilt - py * 0.18 + drag.pitch, rotB);

      var m = AB.smooth(mixNow);
      /* behind single-column text, everything but the hero object stays faint */
      function opacity(name) {
        if (name === "hi" && !wide && h <= 720) return 0.26; /* no spare room: sit quietly behind the words */
        return (name === "mind" ? wide : roomy) ? looks[name].a : looks[name].ma;
      }
      var alpha = AB.lerp(opacity(from), opacity(to), m);
      var centred = api.override && api.focus > 0;
      centre += ((centred ? 1 : 0) - centre) * (AB.motion ? 1 - Math.pow(0.004, dt) : 1);
      if (api.focus > 0) {
        api.focus -= dt;
        if (api.focus <= 0) document.documentElement.classList.remove("hologram");
      }
      alpha = AB.lerp(alpha, 0.95, centre);
      var hue = api.party > 0 ? time * 2.4 : 0;
      if (api.party > 0) { api.party -= dt; alpha = Math.max(alpha, 0.9); }
      function colour(i, k) {
        var v = AB.lerp(A[k][i], B[k][i], m);
        return hue ? 0.6 + 0.4 * Math.sin(hue + i * 2.1 + (k === "c2" ? 2 : 0)) : v;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(star.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.uniform1f(star.u.uScroll, AB.motion ? (AB.view.y / AB.view.h) * 0.22 : 0);
      gl.uniform1f(star.u.uSize, dpr * 1.6);
      gl.uniform1f(star.u.uTime, time);
      gl.uniform2f(star.u.uLook, -px, -py);
      gl.drawArrays(gl.POINTS, 0, STARS);

      var fromBuf = shapeBuffer(from), toBuf = shapeBuffer(to);
      var u = main.u;
      gl.useProgram(main.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, fromBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, toBuf); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);

      /* the hero object drifts up with the page on small screens, so it never covers the text */
      var lift = function (name) { return !wide && name === "mind" ? Math.min(0.8, (AB.view.y / AB.view.h) * 1.4) : 0; };
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uMix, mixNow);
      gl.uniform1f(u.uAspect, aspect);
      gl.uniform1f(u.uIntro, intro);
      gl.uniform1f(u.uSize, dpr * (small ? 1.55 : 1.75) * AB.clamp(AB.view.h / 850, 0.8, 1.4));
      /* where each shape sits. On short landscape screens "hi" moves beside the text. */
      function place(name) {
        var L = looks[name], beside = short && name === "hi";
        var x = beside ? 0.55 : wide ? L.x : L.mx, y = beside ? 0 : (wide ? L.y : L.my) + lift(name);
        var c = name === held ? centre : 0;
        return { x: AB.lerp(x, 0, c), y: AB.lerp(y, 0, c), s: (beside ? 0.6 : wide ? L.s : L.ms) * fit };
      }
      var pa = place(from), pb = place(to);
      gl.uniform1f(u.uScaleA, pa.s);
      gl.uniform1f(u.uScaleB, pb.s);
      gl.uniform2f(u.uOffA, pa.x, pa.y);
      gl.uniform2f(u.uOffB, pb.x, pb.y);
      gl.uniformMatrix3fv(u.uRotA, false, rotA);
      gl.uniformMatrix3fv(u.uRotB, false, rotB);
      gl.uniform2f(u.uPointer, AB.pointer.sx, AB.pointer.sy);
      gl.uniform1f(u.uPush, AB.motion && AB.pointer.active ? 1 : 0);
      gl.uniform1f(u.uBurst, burst);
      gl.uniform2f(u.uBurstAt, burstAt[0], burstAt[1]);
      gl.uniform3f(u.uColorA, colour(0, "c1"), colour(1, "c1"), colour(2, "c1"));
      gl.uniform3f(u.uColorB, colour(0, "c2"), colour(1, "c2"), colour(2, "c2"));
      gl.uniform1f(u.uAlpha, alpha);
      gl.drawArrays(gl.POINTS, 0, drawCount);

      /* shed particles on devices that can't keep up */
      if (AB.motion && frames < 240) {
        frames++;
        if (dt > 0.034) slow++;
        if (frames === 240 && slow > 110) drawCount = Math.round(N * 0.55);
      }
    }

    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); api.ok = false; });
    canvas.addEventListener("webglcontextrestored", function () { setup(); api.ok = true; });

    try { setup(); api.ok = true; }
    catch (e) { document.documentElement.classList.add("no-gl"); window.console.warn(e); return; }

    /* the text shape depends on the web font */
    if (document.fonts && document.fonts.load) {
      document.fonts.load("800 140px 'Bricolage Grotesque'").then(function () { delete buffers.hi; }, function () {});
    }

    AB.onResize(measure);
    AB.onFrame(render);
  }

  AB.shapes = shapes;
  AB.inits.push(init);
})();
