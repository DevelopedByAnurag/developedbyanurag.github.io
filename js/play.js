/* play: the toy agent, the tool globe, the terminal and the easter eggs. */
(function () {
  "use strict";
  var AB = typeof window !== "undefined" ? window.AB : {};

  /* ---------- toy agent (pure functions, covered by test/logic.test.js) ---------- */
  var MASKS = [
    ["EMAIL", /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi],
    ["AWS_KEY", /\bAKIA[0-9A-Z]{16}\b/g],
    ["CARD", /\b(?:\d[ -]?){15}\d\b/g],
    ["IP", /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g],
    /* with a country code the digits may be run together: +919000000000 */
    ["PHONE", /\+\d{1,3}[ -]?\d{5}[ -]?\d{5}\b|\b\d{5}[ -]?\d{5}\b|(?:\+\d{1,3}[ -]?)?\b\d{3}[ -]\d{3}[ -]\d{4}\b/g]
  ];

  function mask(input) {
    var spans = [];
    MASKS.forEach(function (rule) {
      var re = new RegExp(rule[1].source, rule[1].flags), m;
      while ((m = re.exec(input))) {
        var start = m.index, end = start + m[0].length;
        var clash = spans.some(function (s) { return start < s.end && end > s.start; });
        if (!clash) spans.push({ start: start, end: end, type: rule[0] });
      }
    });
    spans.sort(function (a, b) { return a.start - b.start; });
    var parts = [], at = 0;
    spans.forEach(function (s) {
      if (s.start > at) parts.push({ text: input.slice(at, s.start) });
      parts.push({ text: "<" + s.type + ">", type: s.type });
      at = s.end;
    });
    if (at < input.length) parts.push({ text: input.slice(at) });
    return { parts: parts, text: parts.map(function (p) { return p.text; }).join(""), count: spans.length };
  }

  var SKILLS = [
    { name: "identity.reset", about: "reset password unlock account login mfa access user sign in", tool: "open_reset_flow()" },
    { name: "docs.search", about: "find search document policy handbook guide wiki reimbursement travel leave knowledge", tool: "retrieve(top_k=5)" },
    { name: "ticket.create", about: "create file ticket issue bug incident report failing broken deploy pipeline", tool: "create_ticket(draft=True)" },
    { name: "ops.diagnose", about: "show error logs latency server metrics monitor trace debug cpu memory", tool: "query_logs(window='1h')" }
  ];

  function grams(s) {
    var v = {};
    (s.toLowerCase().replace(/<[a-z_]+>/g, " ").match(/[a-z]+/g) || []).forEach(function (w) {
      if (/^(the|a|an|and|for|me|my|is|it|to|of|on|in|please|when|since)$/.test(w)) return;
      var p = " " + w + " ";
      for (var i = 0; i < p.length - 2; i++) { var g = p.slice(i, i + 3); v[g] = (v[g] || 0) + 1; }
    });
    return v;
  }
  function cosine(a, b) {
    var dot = 0, na = 0, nb = 0, k;
    for (k in a) { na += a[k] * a[k]; if (b[k]) dot += a[k] * b[k]; }
    for (k in b) nb += b[k] * b[k];
    return na && nb ? dot / Math.sqrt(na * nb) : 0;
  }
  var THRESHOLD = 0.2;
  function route(text) {
    var q = grams(text);
    var ranked = SKILLS.map(function (s) { return { name: s.name, tool: s.tool, score: cosine(q, grams(s.about)) }; })
      .sort(function (a, b) { return b.score - a.score; });
    return { ranked: ranked, best: ranked[0].score >= THRESHOLD ? ranked[0] : null };
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = { mask: mask, route: route }; return; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function agent() {
    var form = AB.$("#agent-form"), input = AB.$("#agent-input");
    var masked = AB.$("#agent-masked"), scores = AB.$("#agent-scores"), trace = AB.$("#agent-trace");
    if (!form) return;
    var timers = [];

    function run(e) {
      if (e) e.preventDefault();
      timers.forEach(window.clearTimeout); timers = [];
      var raw = input.value.trim();
      if (!raw) { AB.toast("Type a request first."); return; }
      var m = mask(raw), r = route(m.text);
      masked.replaceChildren.apply(masked, m.parts.map(function (p) { return p.type ? el("mark", "", p.text) : document.createTextNode(p.text); }));
      scores.replaceChildren.apply(scores, r.ranked.map(function (s) {
        var li = el("li", r.best && s.name === r.best.name ? "win" : "");
        var bar = el("i");
        li.append(el("span", "", s.name), bar, el("b", "", s.score.toFixed(2)));
        window.requestAnimationFrame(function () { bar.style.setProperty("--v", String(Math.min(1, s.score * 1.6))); });
        return li;
      }));
      var steps = [
        ["ask", "received " + raw.length + " characters"],
        ["guard", m.count ? "masked " + m.count + " sensitive value" + (m.count > 1 ? "s" : "") : "nothing sensitive spotted"],
        ["route", r.best ? "matched " + r.best.name : "no skill above " + THRESHOLD.toFixed(2)],
        ["act", r.best ? r.best.tool + "  (pretend)" : "no tool called"],
        ["check", r.best ? "✔ confident enough, answering" : "✋ not sure, so I’d ask you to rephrase"]
      ];
      trace.replaceChildren();
      steps.forEach(function (s, i) {
        timers.push(window.setTimeout(function () {
          var li = el("li", s[0] === "check" && !r.best ? "warn" : "");
          li.append(el("b", "", s[0]), document.createTextNode(s[1]));
          trace.append(li);
          if (i === steps.length - 1 && AB.scene && AB.motion) AB.scene.burst(-0.4, 0, 0.6);
        }, AB.motion ? i * 260 : 0));
      });
    }

    form.addEventListener("submit", run);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) run(e); });
    AB.$$("[data-ex]", form).forEach(function (b) {
      b.addEventListener("click", function () { input.value = b.getAttribute("data-ex"); run(); });
    });
  }

  /* ---------- tool globe ---------- */
  var TOOLS = [
    ["LangGraph", "ai", "Production multi-agent systems at Okta."], ["LangChain", "ai", "LLM grounding at SAP, agent work since."], ["RAG", "ai", "Enterprise retrieval pipelines at Okta."], ["OpenAI", "ai", "Retrievers and assistants at Okta; an LLM proxy at SAP."], ["MCP", "ai", "Tools for models, over a shared protocol."], ["pgvector", "ai", "Embedding search for skill discovery and routing."], ["OpenSearch", "ai", "Embedding search behind the skill orchestrator."], ["Presidio", "ai", "PII masking before inference, at Okta."], ["spaCy", "ai", "Entity detection inside the redaction engine."], ["PyTorch", "ai", "Model work and experiments."], ["TensorFlow", "ai", "Model work, including early assistant experiments."], ["OpenCV", "ai", "Mask detection at SAP, and one invisibility cloak."], ["YOLO", "ai", "Real-time detection for mask and distancing pipelines."], ["ONNX", "ai", "Part of the SAP computer-vision pipelines."],
    ["Python", "lang", "My main language, from Pygame zombies to agent platforms."], ["Go", "lang", "Backend work, plus a 100-days-of-code run."], ["TypeScript", "lang", "Developer tooling and web work."], ["JavaScript", "lang", "Web interfaces, including this page."], ["SQL", "lang", "Because the data has to live somewhere."], ["C / C++", "lang", "Closest to the metal: an Arduino car."], ["Bash", "lang", "debkal, VNC setup, and many small rescues."],
    ["AWS SQS", "cloud", "Event-driven backend workflows at Okta."], ["Kendra", "cloud", "Enterprise search behind retrievers at Okta."], ["Terraform", "cloud", "Cloud infrastructure as code at Okta."], ["Docker", "cloud", "Packaging services so they run elsewhere too."], ["SAP AI Core", "cloud", "Training, serving and monitoring models at SAP."], ["Azure OpenAI", "cloud", "Hosted models, plus two Azure certifications."], ["Dynatrace", "cloud", "Telemetry for the Ariba monitoring dashboard."], ["ELK", "cloud", "Logs and incident tracking on the same dashboard."], ["CI/CD", "cloud", "Pipelines for Ariba engineering teams."],
    ["FastAPI", "build", "Typed APIs, including the Ariba dashboard backend."], ["Flask", "build", "Serving computer-vision models at SAP."], ["React", "build", "Ariba monitoring dashboard."], ["Angular", "build", "Also the Ariba monitoring dashboard."], ["RabbitMQ", "build", "Multi-threaded processing pipelines at SAP."], ["SAP HANA", "build", "Storage for the real-time vision pipelines."], ["CrateDB", "build", "Time-series style data for the dashboard."], ["PostgreSQL", "build", "The dependable one."]
  ];
  var COLOURS = { ai: "var(--lime)", lang: "var(--coral)", cloud: "var(--cyan)", build: "var(--violet)" };

  function globe() {
    var box = AB.$("#globe"), info = AB.$("#globe-info");
    if (!box) return;
    var nodes = TOOLS.map(function (t, i) {
      var y = 1 - (2 * (i + 0.5)) / TOOLS.length, s = Math.sqrt(1 - y * y);
      /* interleave categories around the sphere */
      var k = (i * 17) % TOOLS.length;
      var tool = TOOLS[k];
      var b = el("button", "tool", tool[0]);
      b.type = "button";
      b.style.setProperty("--c", COLOURS[tool[1]]);
      box.append(b);
      var node = { el: b, f: tool[1], x: Math.cos(i * 2.399963) * s, y: y, z: Math.sin(i * 2.399963) * s };
      b.addEventListener("click", function (e) {
        if (e.detail !== 0 && moved > 8) return; /* ignore the end of a drag, never a key press */
        nodes.forEach(function (n) { n.el.classList.toggle("picked", n === node); });
        info.replaceChildren(el("b", "", tool[0]), document.createTextNode(tool[2]));
        info.style.setProperty("--c", COLOURS[tool[1]]);
      });
      b.addEventListener("focus", function () {
        if (!b.matches(":focus-visible")) return;
        keyboard = true;
        targetYaw = Math.atan2(-node.x, node.z);
        targetPitch = Math.asin(AB.clamp(node.y, -0.9, 0.9));
      });
      b.addEventListener("blur", function () { keyboard = false; });
      return node;
    });

    var keyboard = false; /* true while a tool holds visible keyboard focus */
    var yaw = 0, pitch = -0.25, vy = 0.12, vp = 0, down = false, px = 0, py = 0, moved = 0, rx = 0, ry = 0, seen = true, targetYaw = null, targetPitch = null, dirty = true;
    box.addEventListener("pointerdown", function (e) { down = true; moved = 0; px = e.clientX; py = e.clientY; targetYaw = null; });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - px, dy = e.clientY - py;
      px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      vy = dx * 0.35; yaw += dx * 0.007; dirty = true;
      if (e.pointerType === "mouse") { vp = dy * 0.2; pitch = AB.clamp(pitch + dy * 0.005, -1.2, 1.2); }
    }, { passive: true });
    function up() { down = false; }
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    var hover = false;
    box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
    box.addEventListener("pointerleave", function () { hover = false; });

    AB.$$("#filters button").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-f");
        AB.$$("#filters button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        nodes.forEach(function (n) {
          var off = f !== "all" && n.f !== f;
          n.el.classList.toggle("dim", off);
          n.el.tabIndex = off ? -1 : 0;
        });
      });
    });

    AB.onResize(function () { rx = Math.max(0, box.clientWidth / 2 - 48); ry = Math.max(0, box.clientHeight / 2 - 26); dirty = true; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box);

    AB.onFrame(function (t, dt) {
      if (!seen) return;
      if (targetYaw !== null) {
        var d = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
        yaw += d * Math.min(1, dt * 8); pitch += (targetPitch - pitch) * Math.min(1, dt * 8);
        dirty = true;
        if (Math.abs(d) < 0.01) targetYaw = null;
      } else if (AB.motion && !down) {
        var idle = hover || keyboard ? 0 : 9;
        vy += (idle - vy) * Math.min(1, dt * 1.8); vp *= Math.pow(0.1, dt);
        yaw += vy * dt * 0.016; pitch = AB.clamp(pitch + vp * dt * 0.012, -1.2, 1.2);
        dirty = true;
      }
      if (!dirty) return;
      dirty = false;
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
      nodes.forEach(function (n) {
        var x = n.x * cy + n.z * sy, z1 = n.z * cy - n.x * sy;
        var y = n.y * cx - z1 * sx, z = n.y * sx + z1 * cx;
        var depth = (z + 1) / 2;
        n.el.style.transform = "translate(-50%,-50%) translate3d(" + (x * rx).toFixed(1) + "px," + (y * ry).toFixed(1) + "px,0) scale(" + (0.62 + depth * 0.5).toFixed(3) + ")";
        n.el.style.opacity = (0.22 + depth * 0.78).toFixed(2);
        n.el.style.zIndex = String(Math.round(depth * 100));
      });
    });
  }

  /* ---------- terminal ---------- */
  function party(message) {
    if (AB.scene && AB.motion) { AB.scene.party = 5; AB.scene.burst(0, 0, 1.4); }
    if (message) AB.toast(message);
  }
  function go(id) {
    var s = document.getElementById(id);
    if (s) s.scrollIntoView({ behavior: AB.motion ? "smooth" : "auto" });
    return !!s;
  }

  function terminal() {
    var out = AB.$("#term-out"), form = AB.$("#term-form"), input = AB.$("#term-in");
    if (!out) return;
    var history = [], at = 0, hiTimer = 0;
    var sections = ["home", "about", "agent", "play", "work", "quests", "trophies", "toolbox", "terminal", "hello"];

    function print(text, cls) {
      var line = el("div", cls || "", text);
      out.append(line);
      out.scrollTop = out.scrollHeight;
      return line;
    }
    function link(label, href) {
      var line = el("div"), a = el("a", "", label);
      a.href = href; a.target = "_blank"; a.rel = "noopener";
      line.append(a); out.append(line);
      out.scrollTop = out.scrollHeight;
    }

    var files = {
      "story.txt": "arduino car → invisibility cloak → jarvis → smart irrigation (SIH win)\n→ SAP Labs (vision, devtools, AI platforms) → Okta (agents).\nstill curious.",
      "values.yaml": "tools: explicit\nquality: evaluate the workflow, not only the answer\nsafety: constrain side effects, fail gracefully\nops: traces and recovery are part of the feature",
      ".secrets": "nice try. guardrails are on. 🔒"
    };

    var commands = {
      help: ["show this list", function () {
        Object.keys(commands).forEach(function (k) { if (commands[k][0]) print(k.padEnd(12) + commands[k][0]); });
        print("…and a few that aren’t listed.", "dim");
      }],
      whoami: ["who is this person", function () { print("Anurag Batra\nSDE-3, Agentic AI @ Okta · Delhi\nagents · retrieval · guardrails · backend systems"); }],
      ls: ["list files", function (a) { print((a === "-a" || a === "-la" ? ".secrets  " : "") + "story.txt  values.yaml"); }],
      cat: ["read a file: cat story.txt", function (a) { if (Object.prototype.hasOwnProperty.call(files, a)) print(files[a]); else print("cat: " + (a || "?") + ": no such file", "err"); }],
      stack: ["languages and systems", function () { print("python go typescript sql c++ bash\nlanggraph langchain rag mcp pgvector opensearch presidio\naws terraform docker fastapi pytorch opencv"); }],
      experience: ["career in four lines", function () { print("2026-now   Okta · SDE-3\n2024-2026  Okta · SDE-2\n2021-2024  SAP Labs · devtools, then AI Core + LLMs\n2020-2021  SAP Labs · computer vision"); }],
      quests: ["side projects", function () { ["Datscan", "debkal", "Harry-potter-cloth", "Jarvis", "Vision", "arduino-bluetooth-car", "Zombie-Kill", "VNCSETUP"].forEach(function (r) { link("→ " + r, "https://github.com/DevelopedByAnurag/" + r); }); }],
      contact: ["say hello", function () { link("linkedin.com/in/anuragbatra1999", "https://www.linkedin.com/in/anuragbatra1999/"); link("github.com/DevelopedByAnurag", "https://github.com/DevelopedByAnurag"); }],
      "goto": ["jump: goto quests", function (a) { if (sections.indexOf(a) < 0 || !go(a)) print("try: " + sections.join(" "), "err"); }],
      shape: ["morph the particles", function (a) {
        var names = AB.scene && AB.scene.ok ? AB.scene.names : [];
        if (!names.length) { print("3D isn’t available on this device.", "err"); return; }
        window.clearTimeout(hiTimer);
        if (a === "auto") { AB.scene.show(null); print("shape follows your scroll again."); return; }
        if (names.indexOf(a) < 0) { print("shapes: " + names.join(" ") + " auto", "err"); return; }
        AB.scene.show(a); print("morphing into " + a + ". (shape auto to undo)", "ok");
      }],
      clear: ["clear the screen", function () { out.replaceChildren(); }],
      /* unlisted */
      coffee: ["", function () { print("    ( (\n     ) )\n  ........\n  |      |]\n  \\      /\n   `----'\nbrewing… productivity +10", "ok"); }],
      sudo: ["", function (a) {
        if (/^hire\s+anurag/.test(a)) {
          print("[sudo] checking permissions… granted ✔", "ok"); link("→ open the offer channel (LinkedIn)", "https://www.linkedin.com/in/anuragbatra1999/"); party("Excellent decision.");
        } else print("guest is not in the sudoers file. this incident will be (lovingly) reported.", "err");
      }],
      rm: ["", function () { print("blocked by guardrails: destructive command. nice try 😄", "err"); }],
      party: ["", function () { party("🎉"); print("party mode for 5 seconds", "ok"); }],
      cloak: ["", function () {
        print("I solemnly swear that I am up to no good…", "ok");
        document.documentElement.classList.add("cloaked");
        window.setTimeout(function () { document.documentElement.classList.remove("cloaked"); AB.toast("Mischief managed."); }, 3500);
      }],
      hi: ["", function () { print("hey there 👋 good to have you here."); if (AB.scene && AB.scene.ok) { window.clearTimeout(hiTimer); AB.scene.show("heart"); hiTimer = window.setTimeout(function () { AB.scene.show(null); }, 3500); } }],
      exit: ["", function () { print("there is no escape, only `goto home`.", "dim"); }]
    };

    function exec(raw) {
      var rest = raw.trim();
      if (!rest) return;
      history.push(rest); at = history.length;
      print("➜ ~ " + rest, "cmd");
      var parts = rest.split(/\s+/), name = parts[0].toLowerCase(), args = parts.slice(1).join(" ").toLowerCase();
      if (Object.prototype.hasOwnProperty.call(commands, name)) commands[name][1](args);
      else print("zsh: command not found: " + name + "  (try help)", "err");
    }

    form.addEventListener("submit", function (e) { e.preventDefault(); exec(input.value); input.value = ""; });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        at = AB.clamp(at + (e.key === "ArrowUp" ? -1 : 1), 0, history.length);
        input.value = history[at] || "";
      } else if (e.key === "Tab" && input.value && !e.shiftKey) {
        /* complete only a partial word; otherwise Tab must move focus as usual */
        var typed = input.value;
        var hit = Object.keys(commands).filter(function (k) { return commands[k][0] && k !== typed && k.indexOf(typed) === 0; });
        if (hit.length) { e.preventDefault(); input.value = hit[0] + " "; }
      }
    });
    AB.$$("#term-chips button").forEach(function (b) { b.addEventListener("click", function () { exec(b.textContent); }); });

    print("Welcome, human. This shell runs only in your browser.", "dim");
    print("Type help, or tap a command below.", "dim");
  }

  function eggs() {
    var code = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"], pos = 0;
    window.addEventListener("keydown", function (e) {
      var k = (e.key || "").toLowerCase(); /* autofill fires keydown without a key */
      pos = k === code[pos] ? pos + 1 : k === code[0] ? 1 : 0;
      if (pos === code.length) { pos = 0; party("↑↑↓↓←→←→BA — a person of culture."); }
    });
    if (window.console) window.console.log("%c👋 Hello, curious one.", "font:700 16px monospace;color:#d7ff63", "\nYou read consoles. We should talk: https://www.linkedin.com/in/anuragbatra1999/");
  }

  AB.inits.push(agent, globe, terminal, eggs);
})();
