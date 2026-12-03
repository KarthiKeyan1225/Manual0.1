/* Solvere — small, dependency-free behaviour for every page */
(function () {
  "use strict";

  /* Header: thin line once the page scrolls */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  function setMenu(open) {
    document.body.classList.toggle("nav-open", open);
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.querySelector(".menu-label").textContent = open ? "Close" : "Menu";
    }
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("nav-open"));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) setMenu(false);
    });
  }

  /* Hero carousel */
  var hero = document.querySelector("[data-hero]");
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll(".hero-slide"));
    var dots = Array.prototype.slice.call(hero.querySelectorAll(".hero-dot"));
    var countEl = hero.querySelector(".count");
    var pauseBtn = hero.querySelector("[data-hero-pause]");
    var SLIDE_TIME = 7000;
    var current = 0;
    var timer = null;
    var startedAt = 0;
    var remaining = SLIDE_TIME;
    var paused = false;

    hero.style.setProperty("--slide-time", SLIDE_TIME / 1000 + "s");

    function pad(n) { return (n < 10 ? "0" : "") + n; }

    function playVideos(slide, play) {
      slide.querySelectorAll("video").forEach(function (v) {
        if (play) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }

    function schedule(ms) {
      clearTimeout(timer);
      if (paused) return;
      remaining = ms;
      startedAt = Date.now();
      timer = setTimeout(function () { go(current + 1); }, ms);
    }

    function go(i) {
      i = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === i;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", String(!on));
        s.querySelectorAll("a, button").forEach(function (el) { el.tabIndex = on ? 0 : -1; });
        playVideos(s, on && !paused);
      });
      dots.forEach(function (d, k) {
        d.classList.remove("is-active");
        d.classList.toggle("is-done", k < i);
        d.setAttribute("aria-current", k === i ? "true" : "false");
      });
      var dot = dots[i];
      if (dot) { void dot.offsetWidth; dot.classList.add("is-active"); }
      if (countEl) countEl.textContent = pad(i + 1) + " / " + pad(slides.length);
      current = i;
      schedule(SLIDE_TIME);
    }

    function setPaused(p) {
      paused = p;
      hero.classList.toggle("is-paused", p);
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", String(p));
        pauseBtn.setAttribute("aria-label", p ? "Play the slideshow" : "Pause the slideshow");
        pauseBtn.querySelector(".i-pause").style.display = p ? "none" : "";
        pauseBtn.querySelector(".i-play").style.display = p ? "" : "none";
      }
      if (p) {
        clearTimeout(timer);
        remaining = Math.max(400, remaining - (Date.now() - startedAt));
        playVideos(slides[current], false);
      } else {
        playVideos(slides[current], true);
        schedule(remaining);
      }
    }

    hero.querySelector("[data-hero-prev]").addEventListener("click", function () { go(current - 1); });
    hero.querySelector("[data-hero-next]").addEventListener("click", function () { go(current + 1); });
    dots.forEach(function (d, k) { d.addEventListener("click", function () { go(k); }); });
    if (pauseBtn) pauseBtn.addEventListener("click", function () { setPaused(!paused); });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { clearTimeout(timer); playVideos(slides[current], false); }
      else if (!paused) { playVideos(slides[current], true); schedule(SLIDE_TIME); }
    });

    go(0);
  }

  /* Tabs (solutions, roles) */
  document.querySelectorAll("[data-tabs]").forEach(function (group) {
    var tabs = Array.prototype.slice.call(group.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t, false); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") n = tabs[0];
        if (e.key === "End") n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* Card rail arrows */
  document.querySelectorAll("[data-rail]").forEach(function (block) {
    var rail = block.querySelector(".rail");
    var prev = block.querySelector("[data-rail-prev]");
    var next = block.querySelector("[data-rail-next]");
    if (!rail) return;
    function step() {
      var card = rail.querySelector(".card");
      return card ? card.getBoundingClientRect().width + 24 : 320;
    }
    function update() {
      var max = rail.scrollWidth - rail.clientWidth - 2;
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max;
    }
    if (prev) prev.addEventListener("click", function () { rail.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (next) next.addEventListener("click", function () { rail.scrollBy({ left: step(), behavior: "smooth" }); });
    rail.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  /* Background videos outside the hero: play only while on screen */
  var loops = document.querySelectorAll("video[data-autoplay]");
  if (loops.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { var p = en.target.play(); if (p && p.catch) p.catch(function () {}); }
        else en.target.pause();
      });
    }, { threshold: 0.2 });
    loops.forEach(function (v) { io.observe(v); });
  }

  /* CNC page: simplified 2D toolpath preview that steps through the example program */
  document.querySelectorAll("[data-player]").forEach(function (root) {
    var svg = root.querySelector("svg");
    var lines = root.querySelectorAll(".code .ln");
    var pre = root.querySelector(".code pre");
    var tool = svg.querySelector(".tool");
    var toolCircle = tool.querySelector("circle");
    var contour = svg.querySelector(".contour");
    var holes = svg.querySelectorAll(".hole");
    var timeEl = root.querySelector("[data-time]");
    var lineEl = root.querySelector("[data-line]");
    var toolEl = root.querySelector("[data-tool]");
    var btn = root.querySelector("[data-play]");
    var R = 60, L = 2 * Math.PI * R;
    contour.style.strokeDasharray = L;

    var holePts = [[40, 0], [0, 40], [-40, 0], [0, -40]];
    /* ms = preview time, sec = estimated machine time for the line */
    var steps = [
      { line: 1, ms: 500, sec: 0 },
      { line: 2, ms: 500, sec: 0 },
      { line: 3, ms: 1000, sec: 6, tool: ["T1 10 mm mill", 5] },
      { line: 4, ms: 800, sec: 0.5, from: [0, 0], to: [0, -60] },
      { line: 5, ms: 500, sec: 0.3 },
      { line: 6, ms: 700, sec: 2.4, cut: true },
      { line: 7, ms: 4500, sec: 37.7, arc: true },
      { line: 8, ms: 500, sec: 0.3 },
      { line: 9, ms: 1000, sec: 6, tool: ["T2 8.5 mm drill", 4.25] },
      { line: 10, ms: 500, sec: 0.3 },
      { line: 11, ms: 1300, sec: 7.5, from: [0, -60], to: holePts[0], drill: 0 },
      { line: 12, ms: 1300, sec: 7.5, from: holePts[0], to: holePts[1], drill: 1 },
      { line: 13, ms: 1300, sec: 7.5, from: holePts[1], to: holePts[2], drill: 2 },
      { line: 14, ms: 1300, sec: 7.5, from: holePts[2], to: holePts[3], drill: 3 },
      { line: 15, ms: 600, sec: 0.3 },
      { line: 16, ms: 600, sec: 1 },
      { line: 17, ms: 2400, sec: 0 }
    ];

    function place(x, y) { tool.setAttribute("transform", "translate(" + x + " " + (-y) + ")"); }
    function fmtTime(s) {
      var m = Math.floor(s / 60), r = Math.floor(s % 60);
      return m + " min " + (r < 10 ? "0" : "") + r + " s";
    }
    function reset() {
      contour.style.strokeDashoffset = L;
      holes.forEach(function (h) { h.classList.remove("on"); });
      place(0, 0);
      toolCircle.setAttribute("r", 5);
      if (toolEl) toolEl.textContent = "—";
    }

    var idx = 0, stepStart = 0, done = 0, playing = false, visible = false, raf = 0, last = -1;

    function setLine(n) {
      if (n === last) return;
      lines.forEach(function (l, k) { l.classList.toggle("hl", k === n - 1); });
      var el = lines[n - 1];
      if (el && pre) {
        var top = el.offsetTop - pre.clientHeight / 2;
        pre.scrollTop = Math.max(0, top);
      }
      if (lineEl) lineEl.textContent = (n < 10 ? "0" : "") + n;
      last = n;
    }

    function frame(now) {
      if (!playing) return;
      if (!stepStart) stepStart = now;
      var s = steps[idx];
      var p = Math.min(1, (now - stepStart) / s.ms);
      setLine(s.line);
      tool.classList.toggle("is-cutting", !!(s.cut || s.arc || (s.drill !== undefined && p > 0.45)));
      if (s.tool && p > 0.5) { toolCircle.setAttribute("r", s.tool[1]); if (toolEl) toolEl.textContent = s.tool[0]; }
      if (s.from) {
        var q = s.drill !== undefined ? Math.min(1, p / 0.4) : p;
        place(s.from[0] + (s.to[0] - s.from[0]) * q, s.from[1] + (s.to[1] - s.from[1]) * q);
        if (s.drill !== undefined && p > 0.8) holes[s.drill].classList.add("on");
      }
      if (s.arc) {
        contour.style.strokeDashoffset = L * (1 - p);
        var a = (-90 - 360 * p) * Math.PI / 180;
        place(R * Math.cos(a), R * Math.sin(a));
      }
      if (timeEl) timeEl.textContent = fmtTime(done + s.sec * p);
      if (p >= 1) {
        done += s.sec; idx++; stepStart = now;
        if (idx >= steps.length) { idx = 0; done = 0; reset(); }
      }
      raf = requestAnimationFrame(frame);
    }

    function setPlaying(on) {
      playing = on && visible && !userPaused;
      cancelAnimationFrame(raf);
      if (playing) { stepStart = 0; raf = requestAnimationFrame(frame); }
    }

    var userPaused = !root.hasAttribute("data-autoplay");
    if (btn) btn.addEventListener("click", function () {
      userPaused = !userPaused;
      btn.setAttribute("aria-pressed", String(!userPaused));
      btn.textContent = userPaused ? "Play preview" : "Pause preview";
      setPlaying(true);
    });

    reset();
    setLine(1);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        setPlaying(true);
      }, { threshold: 0.25 }).observe(root);
    } else { visible = true; setPlaying(true); }
  });

  /* Device shot: fit the manual screen onto the tablet in the photo (perspective transform) */
  function solve8(A, b) {
    var n = 8, i, j, k;
    for (i = 0; i < n; i++) {
      var max = i;
      for (k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[max][i])) max = k;
      var t = A[i]; A[i] = A[max]; A[max] = t; var tb = b[i]; b[i] = b[max]; b[max] = tb;
      for (k = i + 1; k < n; k++) {
        var f = A[k][i] / A[i][i];
        for (j = i; j < n; j++) A[k][j] -= f * A[i][j];
        b[k] -= f * b[i];
      }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) {
      var s = b[i];
      for (j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = s / A[i][i];
    }
    return x;
  }
  function quadMatrix(w, h, dst) {
    var src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var X = src[i][0], Y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([X, Y, 1, 0, 0, 0, -X * u, -Y * u]); b.push(u);
      A.push([0, 0, 0, X, Y, 1, -X * v, -Y * v]); b.push(v);
    }
    var hm = solve8(A, b);
    return "matrix3d(" + [hm[0], hm[3], 0, hm[6], hm[1], hm[4], 0, hm[7], 0, 0, 1, 0, hm[2], hm[5], 0, 1].join(",") + ")";
  }
  document.querySelectorAll("[data-shot]").forEach(function (fig) {
    var scr = fig.querySelector(".shot-screen");
    var top = fig.querySelector(".shot-top");
    var parse = function (a) { return (fig.getAttribute(a) || "").split(" ").filter(Boolean).map(function (p) { return p.split(",").map(Number); }); };
    var quad = parse("data-quad"), mask = parse("data-mask");
    var RATIO = 1.5; /* the photo is 3:2 */
    function fit() {
      var W = fig.clientWidth, H = fig.clientHeight;
      if (!W || !H) return;
      var dw = Math.max(W, H * RATIO), dh = dw / RATIO, ox = (W - dw) * 0.35, oy = (H - dh) / 2; /* matches object-position: 35% 50% */
      var map = function (p) { return [ox + p[0] * dw, oy + p[1] * dh]; };
      scr.style.transform = quadMatrix(scr.offsetWidth, scr.offsetHeight, quad.map(map));
      if (top && mask.length) top.style.clipPath = "polygon(" + mask.map(function (p) { var m = map(p); return m[0].toFixed(1) + "px " + m[1].toFixed(1) + "px"; }).join(", ") + ")";
      fig.classList.add("is-ready");
    }
    fit();
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(fig);
    else window.addEventListener("resize", fit);
  });

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
