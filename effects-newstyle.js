/* effects-newstyle.js — the 5 interactive effects adapted to the dark
   dive style (see new_style_rollout.py header for the adaptation
   notes). Ripple is gold; liquid-glass header lives in the sample
   CSS (.topbar.solid); follow-text tracks the dive headline;
   photo trail uses the new listing/gallery markup; book-flip is
   unchanged. */
/* Interactive effects — shared by index + listing pages.
   Vanilla JS, no libraries, no external requests. All effects respect
   prefers-reduced-motion. Ripple, trail and follow-text also work on touch,
   so they show on phones as well as desktops. */
(function () {
  'use strict';
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia('(pointer: fine)').matches;
  var DEMO = /[?&]demo\b/.test(location.search);
  var FLIP_HOLD = /[?&]flip\b/.test(location.search);

  /* ---------- 1. POND RIPPLE ---------- */
  (function ripple() {
    if (RM) return;
    var cv = document.createElement('canvas');
    cv.className = 'fx-ripple-canvas';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    var ripples = [], raf = null, lastMove = 0;
    function size() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(innerWidth * d);
      cv.height = Math.floor(innerHeight * d);
      cv.style.width = innerWidth + 'px';
      cv.style.height = innerHeight + 'px';
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    size();
    window.addEventListener('resize', size);
    function add(x, y) {
      if (ripples.length >= 6) ripples.shift();
      ripples.push({ x: x, y: y, r: 6, a: 0.45 });
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ripples = ripples.filter(function (p) {
        p.r += 2.2; p.a -= 0.0075;
        if (p.a <= 0) return false;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(201,163,92,' + p.a.toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.62, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(201,163,92,' + (p.a * 0.55).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        return true;
      });
      raf = ripples.length ? requestAnimationFrame(tick) : null;
      if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
    document.addEventListener('mousemove', function (e) {
      var now = Date.now();
      if (now - lastMove < 70) return;
      lastMove = now;
      add(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return; /* mouse already ripples on move */
      add(e.clientX, e.clientY);
    }, { passive: true });
    if (DEMO) setTimeout(function () { add(innerWidth / 2, innerHeight / 2); }, 500);
  })();

  /* ---------- 3. FOLLOW TEXT (dive headline lines, else the page h1) ---------- */
  (function followText() {
    if (RM) return;
    var lines = Array.prototype.slice.call(document.querySelectorAll('#headline1,#headline2'));
    var mainH1 = null;
    if (!lines.length) {
      mainH1 = document.querySelector('main h1');
      if (!mainH1) return;
    }
    var letters = [];
    function splitEl(el) {
      var text = el.textContent;
      el.innerHTML = '';
      var out = [];
      text.split(' ').forEach(function (word, wi) {
        if (wi) el.appendChild(document.createTextNode(' '));
        var w = document.createElement('span');
        w.className = 'ft-word';
        word.split('').forEach(function (ch) {
          var s = document.createElement('span');
          s.className = 'ft-letter';
          s.textContent = ch;
          w.appendChild(s);
          out.push(s);
        });
        el.appendChild(w);
      });
      return out;
    }
    function resplit() {
      letters = [];
      if (lines.length) {
        lines.forEach(function (el) { letters = letters.concat(splitEl(el)); });
      } else if (mainH1) {
        letters = splitEl(mainH1);
      }
    }
    resplit();
    /* the dive engine swaps headline text on chapter change — re-split then */
    document.addEventListener('dive-chapter', resplit);
    var raf = null, mx = -9999, my = -9999;
    function apply() {
      raf = null;
      letters.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var dx = mx - cx, dy = my - cy;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130 && d > 1) {
          var f = (1 - d / 130);
          var tx = (dx / d) * 3 * f, ty = (dy / d) * 3 * f;
          var rot = Math.max(-6, Math.min(6, (dx / d) * 6 * f));
          el.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) rotate(' + rot.toFixed(2) + 'deg)';
        } else {
          el.style.transform = '';
        }
      });
    }
    function queue(x, y) {
      mx = x; my = y;
      if (!raf) raf = requestAnimationFrame(apply);
    }
    document.addEventListener('mousemove', function (e) { queue(e.clientX, e.clientY); }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (t) queue(t.clientX, t.clientY);
    }, { passive: true });
    document.addEventListener('touchend', function () { queue(-9999, -9999); }, { passive: true });
    if (DEMO) setTimeout(function () {
      var el = lines[0] || mainH1;
      if (!el) return;
      var r = el.getBoundingClientRect();
      queue(r.left + r.width * 0.3, r.top + r.height * 0.5);
      setTimeout(function () { queue(-9999, -9999); }, 1200);
    }, 700);
  })();

  /* ---------- 4. PHOTO TRAIL (index only: hero + listings grid) ---------- */
  (function photoTrail() {
    if (RM) return;
    var zones = [];
    var hero = document.querySelector('.hero');
    var grid = document.querySelector('#listingsGrid') || document.querySelector('.more-grid') || document.querySelector('.gal');
    if (hero) zones.push(hero);
    if (grid) zones.push(grid);
    if (!zones.length) return;
    var srcs = [];
    /* use .src (the attribute), not currentSrc: lazy images below the fold
       have no currentSrc yet at parse time, but their src is always present */
    document.querySelectorAll('.listing-card .listing-photo img, .gal-slide img, .mini .mthumb img').forEach(function (im) {
      if (im.src) srcs.push(im.src);
    });
    if (!srcs.length) return;
    var alive = 0, lastX = -999, lastY = -999, lastT = 0, idx = 0;
    var header = document.querySelector('.topbar');
    function inZone(e) {
      var t = e.target;
      if (t.closest && t.closest('a,button,input,textarea,form,select')) return false;
      if (header && e.clientY <= header.getBoundingClientRect().bottom) return false;
      return zones.some(function (z) {
        var r = z.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      });
    }
    function spawn(x, y) {
      if (alive >= 8) return;
      var im = document.createElement('img');
      im.className = 'fx-trail';
      im.src = srcs[idx++ % srcs.length];
      im.alt = '';
      im.style.left = (x - 36) + 'px';
      im.style.top = (y - 36) + 'px';
      im.style.transform = 'rotate(' + ((Math.random() * 14) - 7).toFixed(1) + 'deg) scale(.9)';
      document.body.appendChild(im);
      alive++;
      requestAnimationFrame(function () {
        im.style.opacity = '0';
        im.style.transform += ' scale(1.05)';
      });
      setTimeout(function () { im.remove(); alive--; }, 650);
    }
    document.addEventListener('mousemove', function (e) {
      var now = Date.now();
      if (now - lastT < 90) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (dx * dx + dy * dy < 1600) return;
      if (!inZone(e)) return;
      lastT = now; lastX = e.clientX; lastY = e.clientY;
      spawn(e.clientX, e.clientY);
    }, { passive: true });
    /* touch: photo copies follow the finger while dragging over hero/listings */
    document.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (!t) return;
      var now = Date.now();
      if (now - lastT < 90) return;
      var dx = t.clientX - lastX, dy = t.clientY - lastY;
      if (dx * dx + dy * dy < 1600) return;
      if (!inZone({ clientX: t.clientX, clientY: t.clientY, target: t.target })) return;
      lastT = now; lastX = t.clientX; lastY = t.clientY;
      spawn(t.clientX, t.clientY);
    }, { passive: true });
    if (DEMO) setTimeout(function () {
      var r = (grid || hero).getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = Math.min(innerHeight - 120, r.top + 120);
      for (var i = 0; i < 5; i++) {
        (function (k) { setTimeout(function () { spawn(cx - 80 + k * 40, cy); }, k * 90); })(i);
      }
    }, 900);
  })();

  /* ---------- 5. BOOK FLIP GALLERY (listing pages) ---------- */
  (function bookFlip() {
    var main = document.querySelector('.gal-main');
    if (!main) return;
    var slides = Array.prototype.slice.call(document.querySelectorAll('.gal-slide'));
    var dots = Array.prototype.slice.call(document.querySelectorAll('.dot'));
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('.gthumb'));
    if (slides.length < 2) return;
    var cur = (typeof window.cur === 'number') ? window.cur : 0;
    var busy = false, timer = null;
    function setOn(n) {
      slides.forEach(function (s, i) { s.classList.toggle('on', i === n); });
      dots.forEach(function (d, i) { d.classList.toggle('on', i === n); });
      thumbs.forEach(function (t, i) { t.classList.toggle('on', i === n); });
    }
    function instant(n) {
      slides.forEach(function (s) { s.classList.remove('flip-next', 'flip-prev'); });
      cur = ((n % slides.length) + slides.length) % slides.length;
      window.cur = cur;
      setOn(cur);
    }
    function show(n, hold) {
      var target = ((n % slides.length) + slides.length) % slides.length;
      if (target === cur) return;
      if (busy) { instant(target); return; }
      var dir = target > cur ? 1 : -1;
      /* wrap-around via arrows keeps the arrow's direction */
      if (target === 0 && cur === slides.length - 1) dir = 1;
      if (target === slides.length - 1 && cur === 0) dir = -1;
      var out = slides[cur], inn = slides[target];
      if (RM) { instant(target); return; }
      busy = true;
      cur = target;
      window.cur = cur;
      inn.classList.add('on');
      dots.forEach(function (d, i) { d.classList.toggle('on', i === cur); });
      thumbs.forEach(function (t, i) { t.classList.toggle('on', i === cur); });
      out.classList.add(dir > 0 ? 'flip-next' : 'flip-prev');
      if (hold) return; /* demo freeze: hold the page mid-turn */
      timer = setTimeout(function () {
        out.classList.remove('flip-next', 'flip-prev', 'on');
        busy = false;
      }, 620);
    }
    /* replace the page's original galShow/galMove (same names, same callers) */
    window.galShow = function (n) { show(n, false); };
    window.galMove = function (d) { show(cur + (d > 0 ? 1 : -1), false); };
    if (DEMO) setTimeout(function () { show(1, FLIP_HOLD); }, 800);
  })();
})();
