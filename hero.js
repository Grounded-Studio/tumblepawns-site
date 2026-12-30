// The living home page: pawns that look at your mouse, and the red one that runs down the page while you scroll.
// Only on the home page, and only with <html class="live"> (not for people who prefer less motion).
(function () {
  var root = document.documentElement, main = document.querySelector("main");
  var stage = document.getElementById("stage"), fin = document.getElementById("home-stage");
  if (!root.classList.contains("live") || !stage || !fin || !main.animate) return;
  if (navigator.connection && navigator.connection.saveData) { root.classList.remove("live"); return; }

  var small = Math.min(innerWidth, screen.width) < 700, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var TAU = Math.PI * 2, DIR = "/img/hero/", V = "?v=1";
  var nl = function () { return root.lang === "nl"; };
  var cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ez = function (x) { return x < .5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); };
  var arc = function (q) { return 4 * q * (1 - q); };
  var rnd = Math.random;

  // ---------------------------------------------------------------- pictures
  var img = {}, YN = small ? 9 : 17;
  function load(name) {
    return new Promise(function (ok, bad) {
      var i = new Image(); i.onload = function () { ok(); }; i.onerror = bad; i.src = DIR + name + ".webp" + V; img[name.replace("-s", "")] = i;
    });
  }
  // h = height of the pawn, (x, y) = its foot
  function pawn(g, c, yaw, pit, x, y, h, rot, sx, sy) {
    var i = img[c], s = c === "R" && !small ? 440 : 320, k = s / 640, ox = Math.round(108 * k), cw = Math.round(424 * k), ch = Math.round(386 * k);
    var rows = c === "S" ? 1 : 3, D = h / .95, u = D / s;
    var col = cl(Math.round((yaw + 60) / 120 * (YN - 1)), 0, YN - 1), row = rows === 1 ? 0 : cl(Math.round((pit + 18) / 20), 0, 2);
    g.save(); g.translate(x, y);
    if (rot) { g.translate(0, -h * .45); g.rotate(rot); g.translate(0, h * .45); }
    g.scale(sx || 1, sy || 1); g.translate(-D / 2, -D * .955);
    g.drawImage(i, 1, ch * rows + 1, s - 2, s - ch + 4, u, (ch - 5) * u, D - 2 * u, (s - ch + 4) * u);   // 1 pixel inside, or the neighbour shines through
    g.drawImage(i, col * cw + 1, row * ch + 2, cw - 2, ch - 3, (ox + 1) * u, 2 * u, (cw - 2) * u, (ch - 3) * u);
    g.restore();
  }
  function ellipse(g, x, y, rx, ry, f) { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  function shade(g, x, y, w) { ellipse(g, x, y, w, w * .27, "rgba(4,18,80,.28)"); }
  function disc(g, x, y, rx, gold) {
    var ry = rx * .25, d = rx * .09, n = 22;
    ellipse(g, x, y + d * 2, rx * 1.03, rx * .27, "rgba(4,18,80,.25)");
    ellipse(g, x, y + d, rx, ry, "#b9691c"); g.fillRect(x - rx, y, 2 * rx, d);
    ellipse(g, x, y, rx, ry, "#ffb74a"); ellipse(g, x, y - 2, rx * .93, ry * .9, gold ? "#ffd95e" : "#fff0d2");
    if (gold) return;
    var col = { 0: "#ef4f5f", 5: "#3a8bff", 11: "#ffc22e", 16: "#2fbf71" };
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU, w = rx * .075;
      g.save(); g.translate(x + Math.cos(a) * rx * .8, y - 2 + Math.sin(a) * ry * .76); g.scale(1, .42);
      g.fillStyle = col[i] || "#fff"; g.beginPath(); g.roundRect(-w, -w, 2 * w, 2 * w, w * .5); g.fill(); g.restore();
    }
  }

  // ---------------------------------------------------------------- the two stages
  function Stage(el, w, h, list) {
    this.el = el; this.w = w; this.h = h; this.cv = el.querySelector("canvas"); this.g = this.cv.getContext("2d"); this.seen = false;
    this.list = list.map(function (a) { return { c: a[0], x: a[1], y: a[2], h: a[3], yaw: 0, pit: 0, hop: 0, sq: 1 }; });
  }
  Stage.prototype.size = function () {
    var r = this.el.getBoundingClientRect(), m = main.getBoundingClientRect();
    this.k = r.width / this.w; this.x = r.left - m.left; this.y = r.top - m.top;
    var W = Math.round(r.width * DPR), H = Math.round(r.width * this.h / this.w * DPR);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
  };
  var A = new Stage(stage, 700, 712, [["Y", 462, 482, 235], ["G", 555, 520, 255], ["B", 165, 526, 270], ["R", 340, 582, 350]]);
  var B = new Stage(fin, 640, 456, [["G", 415, 258, 165], ["Y", 505, 288, 180], ["B", 130, 292, 190]]);
  var RED = A.list[3], HOME = { x: 320, y: 340, h: 270 };
  var CARDS = [["K1", 135, 165, 212, -.1], ["N5", 605, 210, 206, .12], ["K2", 495, 117, 187, .05], ["K3", 305, 110, 181, -.06]];
  var now = 0, bubble = null;

  function drawA() {
    var g = A.g, s = A.k * DPR; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, A.cv.width, A.cv.height); g.setTransform(s, 0, 0, s, 0, 0);
    disc(g, 350, 560, 325);
    var px = look.on ? (look.x / innerWidth - .5) : 0, py = look.on ? (look.y / innerHeight - .5) : 0;
    CARDS.forEach(function (c, i) {
      c.px = lerp(c.px || 0, px, .08); c.py = lerp(c.py || 0, py, .08);
      g.save(); g.translate(c[1] - c.px * (20 + i * 9), c[2] - c.py * (16 + i * 7) + Math.sin(now * 1.3 + i * 1.7) * 8);
      g.rotate(c[4] + Math.sin(now * .9 + i) * .05); g.drawImage(img[c[0]], -c[3] / 2, -c[3] / 2, c[3], c[3]); g.restore();
    });
    A.list.forEach(function (p) {
      if (p === RED && run.p !== -1) return;
      shade(g, p.x, p.y - p.h * .02, p.h * .3 * (1 - p.hop / 600));
      pawn(g, p.c, p.yaw, p.pit, p.x, p.y - p.hop, p.h, 0, 2 - p.sq, p.sq);
    });
    if (bubble) {
      var q = now - bubble.t, z = q < .15 ? q / .15 : q > .95 ? (1.1 - q) / .15 : 1;
      if (q > 1.1) { bubble = null; return; }
      g.save(); g.font = "800 30px Baloo, sans-serif"; var w = g.measureText(bubble.s).width + 40;
      g.translate(cl(bubble.x, w / 2 + 6, 694 - w / 2), bubble.y); g.scale(z, z); g.fillStyle = "#fff";
      g.beginPath(); g.roundRect(-w / 2, -52, w, 52, 20); g.fill(); g.beginPath(); g.moveTo(-10, -2); g.lineTo(0, 16); g.lineTo(12, -2); g.fill();
      g.fillStyle = "#1d3557"; g.textAlign = "center"; g.fillText(bubble.s, 0, -16); g.restore();
    }
  }
  function drawB() {
    var g = B.g, s = B.k * DPR; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, B.cv.width, B.cv.height); g.setTransform(s, 0, 0, s, 0, 0);
    disc(g, 320, 310, 305, true);
    B.list.forEach(function (p) { shade(g, p.x, p.y, p.h * .28); pawn(g, p.c, p.yaw, p.pit, p.x, p.y - p.hop, p.h); });
  }

  // ---------------------------------------------------------------- where everybody looks
  var look = { x: 0, y: 0, on: false, t: -9 }, glance = { x: .5, y: .5, t: 0 };
  function heads(st, dt) {
    var top = st.y + mainTop - scrollY, tx, ty, running = run.p !== -1;
    if (st === B || (running && now - look.t > 1.2)) { tx = run.x; ty = run.y - run.h - run.size * .6 + mainTop - scrollY; }
    else if (now - look.t < 4 && look.on) { tx = look.x; ty = look.y; }
    else {
      if (now > glance.t) { glance = { x: rnd(), y: .25 + rnd() * .6, t: now + 1.4 + rnd() * 2.2 }; }
      tx = glance.x * innerWidth; ty = glance.y * innerHeight;
    }
    st.list.forEach(function (p) {
      var hx = st.x + p.x * st.k, hy = top + (p.y - p.h * .75) * st.k, w = Math.min(innerWidth, 1500);
      var k = 1 - Math.pow(1 - (p.c === "R" ? .22 : p.c === "Y" ? .15 : .12), dt * 60);
      p.yaw += (cl((tx - hx) / (w * .0068), -60, 60) - p.yaw) * k;
      p.pit += (cl((ty - hy) / (innerHeight * .018), -18, 22) - p.pit) * k;
    });
  }

  // ---------------------------------------------------------------- the path of board squares
  var trail = document.createElement("div"); trail.className = "trail"; trail.setAttribute("aria-hidden", "true"); main.appendChild(trail);
  var P = [], TU = [], BO = 0, tile = 46, mainTop = 0, bombEl = null, bombAlive = true;
  var gaps = [].slice.call(document.querySelectorAll(".run-gap:not(.slim)")), slim = document.querySelector(".run-gap.slim");

  function layout() {
    var W = main.clientWidth, m = main.getBoundingClientRect(); mainTop = m.top + scrollY;
    A.size(); B.size();
    var strips = W < 1330, L = strips ? Math.max(28, Math.min(60, W * .072)) : Math.max(70, (W - 1300) / 2 + 8), R = W - L, step = W < 700 ? 44 : 62;
    tile = W < 700 ? 33 : 46; run.base = W < 700 ? 92 : 132;
    var top = function (e) { return e.getBoundingClientRect().top - m.top; };
    var mid = gaps.map(function (e) { return top(e) + e.offsetHeight / 2 + 14; }), D = strips ? innerHeight * .36 : 165, D2 = strips ? innerHeight * .16 : 165;   // strips: he is there before you are
    var hx = B.x + HOME.x * B.k, sec = document.getElementById("home"), fy = top(sec), seg;
    if (strips) {
      var ly = B.y + 6;
      seg = [[[R, mid[0]], [L, mid[0]]], [[L, mid[1]], [R, mid[1]]], [[R, mid[2]], [L, mid[2]]], [[R, ly], [Math.min(R - step * 2, hx + 130 * B.k), ly]]];
      if (slim && slim.offsetHeight) {   // one more line above the screenshots; the blog line then runs the other way
        var my = top(slim) + slim.offsetHeight / 2 + 14;
        seg.splice(2, 1, [[R, my], [L, my]], [[L, mid[2]], [R, mid[2]]]);
      }
    } else {
      var why = main.querySelector("[data-run=why]"), see = main.querySelector("[data-run=look]");
      seg = [[[Math.min(R - 120, A.x + 390 * A.k), mid[0]], [L, mid[0]], [L, mid[1]], [R, mid[1]], [R, top(why) + 430]],
             [[L, top(see) + 240], [L, mid[2]], [R, mid[2]], [R, fy + 120], [hx + 260 * B.k, fy + 120]]];
    }
    var old = P.length; P = []; TU = [];
    seg.forEach(function (pts, si) {
      var key = null;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), flat = a[1] === b[1];
        var next = pts[i + 1], k0 = flat ? a[1] - D : (key === null ? a[1] : key), k1 = flat ? b[1] + D2 : (next ? b[1] - D : b[1]);
        for (var j = i > 1 ? 1 : 0; j <= n; j++) P.push({ x: lerp(a[0], b[0], j / n), y: lerp(a[1], b[1], j / n), key: lerp(k0, k1, j / n) + mainTop });
        key = k1;
      }
      if (si < seg.length - 1) { TU.push(P.length - 1); P[P.length - 1].k = "tunnel"; }
    });
    TU.forEach(function (i) { P[i + 1].k = "tunnel"; }); P[0].k = "start"; BO = 0;
    P.forEach(function (p, i) { if (!BO && Math.abs(p.y - mid[1]) < 2 && p.x > W * (strips ? .42 : .5)) BO = i; }); P[BO].k = "trap";
    ["#ffc22e", "#2fbf71", "#3a8bff", "#ff9f0a"].forEach(function (c, i) { for (var j = 5 + i * 2; j < P.length; j += 9) if (!P[j].k) P[j].c = c; });
    // nobody runs before you scroll, and everybody gets home at the very end of the page
    var eye = innerHeight * .56, end = root.scrollHeight - innerHeight + eye - 50, N = P.length;
    P.forEach(function (p, i) { p.key = Math.min(Math.max(p.key, eye + 70 + i * 6), end - (N - 1 - i) * 6); });

    while (trail.firstChild) trail.removeChild(trail.firstChild);
    P.forEach(function (p) {
      var e = p.el = document.createElement("i"); e.className = "sq " + (p.k || ""); if (p.c) e.style.setProperty("--c", p.c);
      e.style.cssText += ";width:" + tile + "px;height:" + tile + "px;left:" + (p.x - tile / 2) + "px;top:" + (p.y - tile / 2) + "px"; trail.appendChild(e);
    });
    bombEl = document.createElement("div"); bombEl.className = "bomb"; bombEl.innerHTML = BOMB; var bs = W < 700 ? 74 : 116;
    bombEl.style.cssText = "width:" + bs + "px;height:" + bs + "px;left:" + (P[BO].x - bs / 2) + "px;top:" + (P[BO].y - bs * .8) + "px"; bombEl.hidden = !bombAlive; trail.appendChild(bombEl);
    trail.appendChild(run.shadow); trail.appendChild(run.cv);
    if (old && run.p >= 0) { run.p = run.p >= old ? N : cl(Math.round(run.p / old * N), 0, N - 1); }
    act = null; rest(); wake();
  }
  var BOMB = '<svg viewBox="0 0 120 120"><defs><radialGradient id="bo" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#8c93b8"/><stop offset=".35" stop-color="#3a3f5c"/><stop offset="1" stop-color="#12142a"/></radialGradient></defs><ellipse cx="60" cy="106" rx="36" ry="9" fill="#041250" fill-opacity=".3"/><g class="ball"><path d="M75 38q10-22 26-14" fill="none" stroke="#d9a45b" stroke-width="6" stroke-linecap="round"/><rect x="62" y="28" width="22" height="16" rx="3" transform="rotate(25 73 36)" fill="#2b2f49"/><circle cx="60" cy="70" r="36" fill="url(#bo)"/><circle class="hot" cx="60" cy="70" r="36" fill="#ff3b4e"/></g><path class="spark" d="M102 9l3 9 9-3-5 8 8 5-9 1 1 9-7-6-7 6 1-9-9-1 8-5-5-8 9 3z" fill="#ffd34d"/></svg>';

  // ---------------------------------------------------------------- the runner. p: -1 = on the first board, 0.. = square, P.length = home
  var run = { p: -1, s: 0, x: 0, y: 0, h: 0, base: 132, size: 132, yaw: 0, pit: 2, rot: 0, sq: 1, vis: 1, c: "R", box: 0, cv: document.createElement("canvas"), shadow: document.createElement("i") };
  run.cv.className = "runner"; run.shadow.className = "runner-shadow"; run.g = run.cv.getContext("2d");
  var act = null, party = -9, last = "";
  function at(s) {
    var i = cl(Math.floor(s), 0, P.length - 2), f = cl(s - i, 0, 1), a = P[i], b = P[i + 1];
    return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), dx: b.x - a.x, dy: b.y - a.y };
  }
  function heroSpot() { return { x: A.x + RED.x * A.k, y: A.y + RED.y * A.k, h: RED.h * A.k }; }
  function homeSpot() { return { x: B.x + HOME.x * B.k, y: B.y + HOME.y * B.k, h: HOME.h * B.k }; }
  function rest() {   // put the runner exactly where it belongs
    var q = run.p < 0 ? heroSpot() : run.p >= P.length ? homeSpot() : P[run.p];
    run.x = q.x; run.y = q.y; run.size = q.h || run.base; run.h = 0; run.rot = 0; run.sq = 1; run.vis = 1; run.c = "R"; marks();
  }
  function marks() { P.forEach(function (p, i) { p.el.classList.toggle("on", run.p >= 0 && i <= run.p); }); }
  function start(d, f, done) { act = { t: now, d: d, f: f, done: done }; f(0); }
  function target(ahead) {
    var y = scrollY + speed * (ahead || .3) + innerHeight * .56, n = P.length;
    if (y < P[0].key) return -1;
    if (y > P[n - 1].key + 25) return n;
    var a = 0, b = n - 1; while (a < b) { var m = (a + b + 1) >> 1; if (P[m].key <= y) a = m; else b = m - 1; }
    return a;
  }
  function leap(a, b, high, turn, to, end) {
    var far = Math.hypot(b.x - a.x, b.y - a.y);
    start(cl(far / 700, .55, .95), function (q) {
      run.x = lerp(a.x, b.x, q); run.y = lerp(a.y, b.y, q); run.size = lerp(a.h, b.h, ez(q)); run.h = high * arc(q); run.rot = turn * TAU * ez(q);
      run.yaw = lerp(run.yaw, b.x < a.x ? -30 : 30, .1); run.sq = q > .94 ? .87 : 1.02;
    }, function () { run.p = to; rest(); if (end) end(); });
  }
  function hop(to) {
    var from = run.p, n = Math.abs(to - from), dir = to > from ? 1 : -1;
    start(n > 1 ? .2 : .24, function (q) {
      var s = lerp(from, to, ez(q) * .55 + q * .45), p = at(s), flat = Math.abs(p.dx) > Math.abs(p.dy);
      run.x = p.x; run.y = p.y; run.h = run.base * (n > 1 ? .32 : .22) * arc(q); run.sq = q < .1 || q > .9 ? .9 : 1.04;
      var want = flat ? (p.dx * dir > 0 ? 45 : -45) : (p.x < main.clientWidth / 2 ? 15 : -15);
      run.yaw += (want - run.yaw) * .25; run.pit = flat ? 2 : dir > 0 ? 22 : -18; run.rot = flat ? Math.sign(p.dx * dir) * .1 : 0;
      var i = Math.round(s); if (P[i] && dir > 0) P[i].el.classList.add("on");
    }, function () { run.p = to; run.h = 0; run.sq = 1; run.rot = 0; marks(); });
  }
  function tunnel(to, plain) {
    var a = { x: run.x, y: run.y, h: run.size }, b = P[to], S = run.base;
    burst(a.x, a.y - 10, 8, ["#8a4dff", "#c9adff"], 200, 100);
    start(.26, function (q) { run.vis = 1 - ez(q); run.rot = q * 5; }, function () {
      run.vis = 0; run.p = to; marks();
      if (!plain) dots(a, b);
      start(plain ? .12 : .5, function (q) { run.x = b.x; run.y = b.y; run.size = S; }, function () {
        burst(b.x, b.y - 10, 18, ["#8a4dff", "#c9adff", "#fff"], 320, 300);
        start(.32, function (q) { run.vis = ez(q); run.rot = (1 - q) * -5; run.h = S * .5 * arc(q); }, rest);
      });
    });
  }
  function dots(a, b) {
    var n = cl(Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 40), 8, 60);
    for (var i = 0; i < n; i++) (function (q) {
      var e = document.createElement("i"); e.className = "dot"; e.style.left = lerp(a.x, b.x, ez(q)) + "px"; e.style.top = lerp(a.y, b.y, q) + "px"; trail.appendChild(e);
      e.animate([{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1)", offset: .25 }, { opacity: 0, transform: "scale(.2)" }], { duration: 480, delay: q * 520, fill: "both" }).onfinish = function () { e.remove(); };
    })(i / (n - 1));
  }
  function bomb() {
    var a = run.p, b = Math.min(BO + (main.clientWidth < 700 ? 2 : 4), P.length - 1), x0 = run.x;
    run.c = "S"; run.yaw = 45; bombEl.classList.add("lit");
    start(.7, function (q) { run.h = q < .3 ? 30 * Math.sin(q / .3 * Math.PI) : 0; run.x = x0 + (q > .3 ? Math.sin(now * 60) * 2 : 0); }, function () {
      var bang = false;
      start(.95, function (q) {
        var p = at(lerp(a, b, q)); run.x = p.x; run.y = p.y; run.h = run.base * 1.55 * arc(q); run.rot = TAU * ez(q); run.sq = q > .95 ? .86 : 1;
        if (q > .4 && !bang) { bang = true; bombAlive = false; bombEl.hidden = true; bombEl.classList.remove("lit"); boom(P[BO].x, P[BO].y - 26); }
      }, function () { run.p = b; rest(); });
    });
  }
  function decide() {
    var to = target(), p = run.p, n = P.length;
    if (to === p) return;
    var dir = to > p ? 1 : -1, far = Math.abs(to - p), b0 = BO - (main.clientWidth < 700 ? 2 : 3);
    var seen = function (y, m) { y += mainTop - scrollY; return y > 60 - m && y < innerHeight + m; }, q;
    var meet = bombAlive && p < b0 && to >= b0 && seen(P[BO].y, 0);   // the bomb is on screen: he should not miss that
    if (far > 40 || (far > 5 && !seen(run.y, 40))) {   // left behind: pop up again where you are looking
      q = meet ? b0 - 1 : cl(target(.8) - 2 * dir, 0, n - 1); if (q !== p) { tunnel(q, true); return; }
    }
    var stride = cl(Math.ceil(far / 3), 1, 6);
    if (dir > 0) {
      if (p === -1) { leap(heroSpot(), { x: P[0].x, y: P[0].y, h: run.base }, 190 * A.k, -1, 0, function () { burst(P[0].x, P[0].y, 12, ["#fff", "#bfe3ff"], 170, 300); }); return; }
      if (p === n - 1) { leap({ x: P[p].x, y: P[p].y, h: run.base }, homeSpot(), 140 * B.k + 20, -1, n, hooray); return; }
      if (TU.indexOf(p) >= 0) { tunnel(p + 1); return; }
      if (bombAlive && p === b0 && seen(P[BO].y, 0)) { bomb(); return; }
      q = Math.min(p + stride, to, n - 1);
      TU.concat(meet ? [b0] : []).forEach(function (s) { if (p < s && q > s) q = s; });
    } else {
      if (p === n) { leap(homeSpot(), { x: P[n - 1].x, y: P[n - 1].y, h: run.base }, 120 * B.k + 20, 1, n - 1); return; }
      if (p === 0) { leap({ x: P[0].x, y: P[0].y, h: run.base }, heroSpot(), 190 * A.k, 1, -1, function () { bombAlive = true; bombEl.hidden = false; }); return; }
      if (TU.indexOf(p - 1) >= 0) { tunnel(p - 1); return; }
      q = Math.max(p - stride, to, 0);
      TU.forEach(function (s) { if (p > s + 1 && q < s + 1) q = s + 1; });
    }
    hop(q);
  }
  function drawRun() {
    if (run.p === -1 && !act) { if (last !== "off") { run.cv.style.visibility = run.shadow.style.visibility = "hidden"; last = "off"; } return; }
    var box = Math.ceil(run.size * 1.5 / 40) * 40, key = [run.c, Math.round(run.yaw), Math.round(run.pit), run.size.toFixed(1), run.rot.toFixed(3), run.sq.toFixed(3), run.vis.toFixed(3)].join();
    if (box !== run.box) { run.box = box; run.cv.width = run.cv.height = box * DPR; run.cv.style.width = run.cv.style.height = box + "px"; last = ""; }
    if (key !== last) {
      if (last === "off" || last === "") run.cv.style.visibility = run.shadow.style.visibility = "visible";
      last = key; var g = run.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, run.cv.width, run.cv.height); g.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (run.vis > .01) pawn(g, run.c, run.yaw, run.pit, box / 2, box * .81, run.size, run.rot, (2 - run.sq) * run.vis, run.sq * run.vis);
    }
    var lift = run.size === run.base ? 8 : 0;
    run.cv.style.transform = "translate3d(" + (run.x - box / 2).toFixed(1) + "px," + (run.y + lift - run.h - box * .81).toFixed(1) + "px,0)";
    var w = run.size * .6 * run.vis * (1 - cl(run.h / 500, 0, .6));
    run.shadow.style.transform = "translate3d(" + run.x.toFixed(1) + "px," + (run.y + 4).toFixed(1) + "px,0) scale(" + (w / 100).toFixed(3) + ")";
  }
  function hooray() {
    party = now; var s = homeSpot();
    [-200, 0, 200].forEach(function (k) { burst(s.x + k * B.k, s.y - 260 * B.k, small ? 24 : 44, ["#ef4f5f", "#ffd34d", "#2fbf71", "#3a8bff", "#fff"], 480 * Math.max(B.k, .7), 700); });
  }

  // ---------------------------------------------------------------- confetti and the bang
  var fx = [];
  function layer(x, y, w, h, life, paint) {
    var c = document.createElement("canvas"); c.className = "fx"; c.width = w * DPR; c.height = h * DPR;
    c.style.cssText = "width:" + w + "px;height:" + h + "px;left:" + (x - w / 2) + "px;top:" + (y - h / 2) + "px"; trail.appendChild(c);
    fx.push({ c: c, g: c.getContext("2d"), t: now, life: life, w: w, h: h, paint: paint });
  }
  function bits(n, cols, v, g) {
    var o = []; for (var i = 0; i < n; i++) { var a = rnd() * TAU, u = v * (.3 + .7 * rnd()); o.push([Math.cos(a) * u, Math.sin(a) * u - v * .4, cols[i % cols.length], 6 + rnd() * 8, rnd() * 14 - 7, .7 + rnd() * .8, g]); }
    return o;
  }
  function paintBits(g, o, t) {
    o.forEach(function (p) { if (t > p[5]) return; var q = t / p[5]; g.save(); g.globalAlpha = 1 - q * q; g.translate(p[0] * t, p[1] * t + p[6] * t * t / 2); g.rotate(p[4] * t); g.fillStyle = p[2]; g.fillRect(-p[3] / 2, -p[3] / 2, p[3], p[3] * .65); g.restore(); });
  }
  function burst(x, y, n, cols, v, grav) { var o = bits(n, cols, v, grav), r = Math.min(900, v * 2.2 + 80); layer(x, y, r, r, 1.5, function (g, t) { paintBits(g, o, t); }); }
  function boom(x, y) {
    var S = main.clientWidth < 700 ? .52 : 1, o = bits(small ? 30 : 60, ["#ff7a1a", "#ffd34d", "#3b3f58", "#fff"], 560 * S, 900), word = nl() ? "BOEM!" : "BOOM!";
    layer(x, y, 860 * S, 760 * S, 1.6, function (g, t) {
      var q = t / 1.6, u, i, R = 230 * S;
      if (q < .3) { u = q / .3; g.globalAlpha = 1 - u; ellipse(g, 0, 0, R * (.3 + u), R * (.3 + u), "#fff"); g.globalAlpha = 1; }
      if (q < .6) {
        u = cl(q / .11, 0, 1) * (q > .43 ? 1 - (q - .43) / .17 : 1);
        [["#ff7a1a", 1], ["#ffd34d", .76], ["#fff6c9", .45]].forEach(function (l) {
          g.fillStyle = l[0]; g.beginPath();
          for (i = 0; i < 28; i++) { var a = i * Math.PI / 14 + .1, v = R * .8 * l[1] * u * (i % 2 ? .66 : 1 + .13 * Math.sin(i * 5)); g.lineTo(Math.cos(a) * v, Math.sin(a) * v); }
          g.fill();
        });
      }
      paintBits(g, o, t);
      u = cl(q / .13, 0, 1); var z = (u < 1 ? u * 1.25 : 1.25 - .25 * cl((q - .13) / .1, 0, 1)) * S;
      g.save(); g.globalAlpha = cl((1 - q) * 4, 0, 1); g.translate(0, -50 * S - q * 30); g.rotate(-.09); g.scale(z, z); g.font = "800 92px Baloo, sans-serif"; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 24;
      g.strokeStyle = "#7a0f22"; g.strokeText(word, 0, 30); g.fillStyle = "#fff"; g.fillText(word, 0, 30); g.restore();
    });
  }

  // ---------------------------------------------------------------- the clock: only runs while there is something to see
  var going = false, before = 0, speed = 0, lastY = 0;   // speed = how fast the page scrolls (pixels a second)
  function wake() { if (!going && ready) { going = true; before = performance.now(); lastY = scrollY; speed = 0; requestAnimationFrame(tick); } }
  function tick(t) {
    var dt = cl((t - before) / 1000, 0, .1); before = t; now += dt;
    if (dt) speed += (cl((scrollY - lastY) / dt, -2500, 2500) - speed) * .2; lastY = scrollY; if (Math.abs(speed) < 4) speed = 0;
    if (act) { var a = act, q = cl((now - a.t) / a.d, 0, 1); a.f(q); if (q >= 1) { act = null; if (a.done) a.done(); } }
    if (!act) decide();
    var settled = !act;
    if (settled && run.p >= 0) {   // standing still: look at the mouse, or at you
      var on = look.on && now - look.t < 3, hx = run.x, hy = run.y - run.size * .75 + mainTop - scrollY;
      var wy = on ? cl((look.x - hx) / 10, -60, 60) : (run.x < main.clientWidth / 2 ? 15 : -15), wp = on ? cl((look.y - hy) / 14, -18, 22) : 2;
      run.yaw += (wy - run.yaw) * .14; run.pit += (wp - run.pit) * .14;
      var w = now - party;
      if (run.p >= P.length && w < 2.5) { var u = w / .62 % 1; run.h = 60 * B.k * arc(u); run.yaw = Math.floor(w / .62) % 2 ? 15 : -15; } else run.h = 0;
      settled = Math.abs(wy - run.yaw) < .5 && Math.abs(wp - run.pit) < .5 && w > 2.6;
    }
    B.list.forEach(function (p, i) { var w = now - party - .35 - i * .18; p.hop = w > 0 && w < 1.8 ? 45 * arc(w / .6 % 1) : 0; });
    A.list.forEach(function (p) { if (p.j != null) { var u = (now - p.j) / .6; p.hop = u < 1 ? 80 * arc(u) : 0; p.sq = u < .1 || (u > .9 && u < 1) ? .93 : 1; if (u >= 1) p.j = null; } });
    if (A.seen) { heads(A, dt); drawA(); }
    if (B.seen) { heads(B, dt); drawB(); }
    drawRun();
    fx = fx.filter(function (f) {
      var u = now - f.t; if (u > f.life) { f.c.remove(); return false; }
      f.g.setTransform(1, 0, 0, 1, 0, 0); f.g.clearRect(0, 0, f.c.width, f.c.height); f.g.setTransform(DPR, 0, 0, DPR, f.w / 2 * DPR, f.h / 2 * DPR); f.paint(f.g, u); return true;
    });
    if (!settled || speed || A.seen || B.seen || fx.length) requestAnimationFrame(tick); else going = false;
  }

  // ---------------------------------------------------------------- mouse, finger, scrolling
  var ready = false, queued = 0;
  function relayout() { clearTimeout(queued); queued = setTimeout(function () { if (ready) layout(); }, 120); }
  function seeAt(e) { look.x = e.clientX; look.y = e.clientY; look.on = true; look.t = now; wake(); }
  function hit(e) {
    var r = A.cv.getBoundingClientRect(), x = (e.clientX - r.left) / A.k, y = (e.clientY - r.top) / A.k;
    for (var i = A.list.length - 1; i >= 0; i--) { var p = A.list[i]; if (p === RED && run.p !== -1) continue; if (Math.abs(x - p.x) < p.h * .3 && y < p.y && y > p.y - p.h) return p; }
    return null;
  }
  function begin() {
    ready = true; layout();
    var see = new IntersectionObserver(function (l) { l.forEach(function (e) { (e.target === stage ? A : B).seen = e.isIntersecting; }); wake(); });
    see.observe(stage); see.observe(fin);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("pointermove", seeAt, { passive: true }); addEventListener("pointerdown", seeAt, { passive: true });
    A.cv.addEventListener("pointermove", function (e) { A.cv.style.cursor = hit(e) ? "pointer" : ""; });
    A.cv.addEventListener("click", function (e) {
      var p = hit(e); if (!p || p.j != null) return;
      var say = nl() ? ["Hé!", "Boe!", "Pak me dan!", "Niet duwen!"] : ["Hey!", "Boo!", "Catch me!", "No pushing!"];
      p.j = now; p.n = (p.n == null ? A.list.indexOf(p) : p.n + 1) % say.length; bubble = { t: now, s: say[p.n], x: p.x + 20, y: p.y - p.h - 60 }; wake();
    });
    if (window.ResizeObserver) { var h = 0, w = 0; new ResizeObserver(function () { if (main.offsetHeight !== h || main.clientWidth !== w) { h = main.offsetHeight; w = main.clientWidth; relayout(); } }).observe(main); }
    addEventListener("resize", relayout);
    root.classList.add("live-on");
  }
  function go() {
    var s = small ? "-s" : "";
    Promise.all(["R", "B", "G", "Y", "S"].map(function (c) { return load(c + s); }).concat(CARDS.map(function (c) { return load(c[0]); })))
      .then(function () { return document.fonts ? document.fonts.load("800 40px Baloo") : 0; }).then(begin)
      .catch(function () { root.classList.remove("live"); });   // no pictures, no show: the still picture stays
  }
  if (document.readyState === "complete") go(); else addEventListener("load", go);
  window.__hero = { A: A, B: B, run: run, get P() { return P; }, get TU() { return TU; }, get BO() { return BO; }, get act() { return act; }, get going() { return going; }, get bomb() { return bombAlive; } };
})();
