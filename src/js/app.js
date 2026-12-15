/* RVL: comportamiento de la página. Señal, sonido, halo, inclinación, menú XMB y reloj. */
(function () {
  'use strict';
  var D = document, W = window, fx = W.RVLFX, RVL = W.RVL || {};
  var pg = D.querySelector('.pg');
  if (!pg) return;
  var html = D.documentElement;
  var qs = function (s, r) { return (r || D).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var store = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; };

  /* ---------- señal (efecto terminal) y sonido ---------- */
  var sig = qs('#sig'), snd = qs('#snd'), ov = D.getElementById('bootov');
  function setK(v) {
    pg.style.setProperty('--k', v);
    if (ov) ov.style.setProperty('--k', v);
  }
  if (sig) {
    var saved = store('rvl-sig');
    if (saved !== null && saved !== '') { sig.value = saved; setK(saved / 100); } else setK(0.7);
    sig.addEventListener('input', function () { setK(sig.value / 100); store('rvl-sig', sig.value); });
  } else setK(0.7);
  if (snd) {
    snd.addEventListener('click', function () {
      var on = snd.getAttribute('aria-pressed') !== 'true';
      snd.setAttribute('aria-pressed', on ? 'true' : 'false');
      snd.textContent = 'SND ' + (on ? 'on' : 'off');
      if (fx) fx.sfx.set(on);
    });
  }
  var lang = qs('#lang');
  if (lang) lang.addEventListener('click', function () { try { localStorage.setItem('rvl-lang', lang.getAttribute('hreflang')); } catch (e) {} });

  /* ---------- halo y brillo al tocar ---------- */
  if (fx) {
    pg.addEventListener('mousemove', function (e) { fx.halo(e); }, { passive: true });
    qa('.tl').forEach(function (el) {
      el.addEventListener('mousemove', fx.tilt, { passive: true });
      el.addEventListener('mouseleave', fx.untilt);
    });
  }

  /* ---------- arranque de los efectos ---------- */
  var booting = ov && !html.classList.contains('nb');
  RVL.start = function () { if (fx) fx.scan(); };
  W.RVL = RVL;
  if (!booting && fx) fx.scan();

  /* ---------- carruseles de imágenes ---------- */
  qa('[data-car]').forEach(function (car) {
    var track = qs('.car-track', car), slides = qa('.car-slide', track), th = qa('.car-th', car);
    var prev = qs('.car-btn.prev', car), next = qs('.car-btn.next', car), cnt = qs('.car-count b', car);
    var no = qs('.car-no', car), tx = qs('.car-tx', car), strip = qs('.car-thumbs', car);
    var n = slides.length, cur = 0;
    var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var pad2 = function (k) { return (k < 10 ? '0' : '') + k; };
    function set(i) {
      cur = i;
      th.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      if (cnt) cnt.textContent = pad2(i + 1);
      if (no) no.textContent = pad2(i + 1);
      if (tx) tx.textContent = th[i] ? th[i].getAttribute('aria-label') : '';
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === n - 1;
      var b = th[i];
      if (b && strip && strip.scrollTo) strip.scrollTo({ left: Math.max(0, b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2), behavior: reduce ? 'auto' : 'smooth' });
    }
    function go(i, user) {
      i = Math.max(0, Math.min(n - 1, i));
      if (user && fx && i !== cur) fx.sfx.tick();
      track.scrollTo({ left: i * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
      set(i);
    }
    var raf = 0;
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
        if (i !== cur && i >= 0 && i < n) set(i);
      });
    }, { passive: true });
    if (prev) prev.addEventListener('click', function () { go(cur - 1, true); });
    if (next) next.addEventListener('click', function () { go(cur + 1, true); });
    th.forEach(function (b, k) { b.addEventListener('click', function () { go(k, true); }); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1, true); }
      else if (e.key === 'Home') { e.preventDefault(); go(0, true); }
      else if (e.key === 'End') { e.preventDefault(); go(n - 1, true); }
    });
    W.addEventListener('resize', function () { track.scrollLeft = cur * track.clientWidth; });
  });

  /* ---------- menú XMB ---------- */
  var xmb = qs('.xmb');
  var raw = D.getElementById('rvl-menu');
  if (xmb && raw) initXmb();

  function initXmb() {
    var data;
    try { data = JSON.parse(raw.textContent); } catch (e) { return; }
    var catsEl = qs('.cats', xmb), itemsEl = qs('.items', xmb), cue = qs('.cue', xmb), info = qs('.info', xmb);
    var pv = qs('.pv', info), pvPath = qs('.pi path', info), pvT = qs('.pt', info), meta = qs('p.mono', info), h2 = qs('h2', info), desc = qs('p.d', info), open = qs('.gbtn', info);
    var catBtns = qa('.cat', catsEl);
    var st = { cat: 0, item: 0, touched: false };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var SVG = 'http://www.w3.org/2000/svg';
    var mq = W.matchMedia ? W.matchMedia('(max-width:860px)') : { matches: false };
    var stepUp, stepDown;

    function bg(ci, ii) {
      return 'linear-gradient(135deg, hsl(' + (214 + (((ci * 3 + ii) * 19) % 84)) + ' 58% 21%), hsl(' + (240 + (((ci * 3 + ii) * 19) % 70)) + ' 55% 6%) 72%)';
    }
    function tile(d) {
      var s = D.createElementNS(SVG, 'svg'), p = D.createElementNS(SVG, 'path');
      s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.appendChild(p);
      return s;
    }
    function ext(a, it) {
      if (it.ext) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); }
    }
    function buildItems() {
      var c = data[st.cat];
      itemsEl.textContent = '';
      c.items.forEach(function (it, n) {
        var a = D.createElement('a');
        a.className = 'it'; a.href = it.href; ext(a, it);
        var t = D.createElement('span'); t.className = 'tile glass'; t.appendChild(tile(c.d));
        var w = D.createElement('span'), h = D.createElement('h3'), sub = D.createElement('span');
        h.textContent = it.title; sub.className = 'sub mono'; sub.textContent = it.sub;
        w.appendChild(h); w.appendChild(sub); a.appendChild(t); a.appendChild(w);
        a.addEventListener('mouseenter', function () { pickItem(n, true); });
        a.addEventListener('click', function (e) {
          // En pantallas táctiles el primer toque selecciona; el segundo abre.
          if (st.item !== n) { e.preventDefault(); pickItem(n); }
        });
        itemsEl.appendChild(a);
      });
    }
    function paint() {
      var c = data[st.cat], ii = Math.min(st.item, c.items.length - 1), cur = c.items[ii];
      catsEl.style.transform = 'translateX(' + (-(st.cat * 168 + 75)) + 'px)';
      catBtns.forEach(function (b, n) {
        b.classList.toggle('on', n === st.cat);
        b.setAttribute('aria-pressed', n === st.cat ? 'true' : 'false');
      });
      itemsEl.style.transform = 'translateY(' + (-(ii * 104)) + 'px)';
      qa('.it', itemsEl).forEach(function (a, n) {
        a.classList.toggle('on', n === ii);
        a.classList.toggle('past', n < ii);
        a.tabIndex = (n < ii && !mq.matches) ? -1 : 0;
      });
      if (stepUp) { stepUp.disabled = ii === 0; stepDown.disabled = ii >= c.items.length - 1; stepUp.parentNode.style.display = c.items.length > 1 ? '' : 'none'; }
      if (mq.matches && catBtns[st.cat] && catsEl.scrollTo) {
        var b = catBtns[st.cat];
        catsEl.scrollTo({ left: Math.max(0, b.offsetLeft - (catsEl.clientWidth - b.offsetWidth) / 2), behavior: 'smooth' });
      }
      pv.style.background = bg(st.cat, ii);
      pvPath.setAttribute('d', c.d);
      pvT.textContent = c.label + ' · preview';
      meta.textContent = c.label + ' · ' + pad(ii + 1) + '/' + pad(c.items.length);
      h2.textContent = cur.title;
      desc.textContent = cur.desc;
      open.href = cur.href; ext(open, cur);
      if (st.touched && cue) cue.classList.add('gone');
    }
    function pickCat(n, fromUser) {
      if (n < 0 || n >= data.length) return;
      if (fromUser && fx) fx.sfx.click();
      st.cat = n; st.item = 0; if (fromUser) st.touched = true;
      buildItems(); paint();
    }
    function pickItem(n, hover) {
      var c = data[st.cat];
      if (n < 0 || n >= c.items.length || st.item === n) return;
      if (fx) fx.sfx.tick();
      st.item = n; st.touched = true; paint();
    }
    catBtns.forEach(function (b, n) { b.addEventListener('click', function () { pickCat(n, true); }); });

    /* botones para subir y bajar de item (escritorio; en móvil se ve la lista completa) */
    var stp = D.createElement('div'); stp.className = 'stp';
    function stepBtn(label, d) {
      var b = D.createElement('button'); b.type = 'button'; b.className = 'glass'; b.setAttribute('aria-label', label);
      var s = D.createElementNS(SVG, 'svg'), p = D.createElementNS(SVG, 'path');
      s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.appendChild(p); b.appendChild(s);
      stp.appendChild(b); return b;
    }
    stepUp = stepBtn(RVL.lang === 'en' ? 'Previous item' : 'Item anterior', 'M6 15l6-6 6 6');
    stepDown = stepBtn(RVL.lang === 'en' ? 'Next item' : 'Item siguiente', 'M6 9l6 6 6-6');
    stepUp.addEventListener('click', function () { pickItem(st.item - 1); });
    stepDown.addEventListener('click', function () { pickItem(st.item + 1); });
    xmb.insertBefore(stp, itemsEl);

    /* deslizar a los lados sobre la lista o el panel cambia de categoría */
    var sx = 0, sy = 0, sw = false;
    [itemsEl, info].forEach(function (el) {
      el.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; sw = e.touches.length === 1; }, { passive: true });
      el.addEventListener('touchend', function (e) {
        if (!sw) return; sw = false;
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) pickCat(st.cat + (dx < 0 ? 1 : -1), true);
      }, { passive: true });
    });
    xmb.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key;
      if (k === 'ArrowLeft') { e.preventDefault(); pickCat(st.cat - 1, true); }
      else if (k === 'ArrowRight') { e.preventDefault(); pickCat(st.cat + 1, true); }
      else if (k === 'ArrowDown') { e.preventDefault(); pickItem(st.item + 1); var a = qa('.it', itemsEl)[st.item]; if (a) a.focus({ preventScroll: true }); }
      else if (k === 'ArrowUp') { e.preventDefault(); pickItem(st.item - 1); var b = qa('.it', itemsEl)[st.item]; if (b) b.focus({ preventScroll: true }); }
    });
    buildItems(); paint();

    /* reloj */
    var clk = qs('.clk', xmb);
    if (clk) {
      var days = (RVL.lang === 'en') ? ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] : ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
      var tick = function () {
        var n = new Date();
        qs('b', clk).textContent = pad(n.getHours()) + ':' + pad(n.getMinutes());
        qs('span', clk).textContent = days[n.getDay()] + ' ' + pad(n.getDate()) + '/' + pad(n.getMonth() + 1) + ' · Quito, EC';
      };
      tick(); setInterval(tick, 20000);
    }
  }
})();
