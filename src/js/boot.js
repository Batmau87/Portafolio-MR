/* RVL/OS: pantalla de arranque. Pide una interacción (encender), muestra el registro y deja elegir idioma. */
(function () {
  'use strict';
  var D = document, W = window, html = D.documentElement, ov = D.getElementById('bootov');
  if (!ov) return;
  if (html.classList.contains('nb')) { ov.parentNode.removeChild(ov); return; }
  var fx = W.RVLFX, RVL = W.RVL || {};
  var qs = function (s) { return ov.querySelector(s); };
  var pageLang = ov.getAttribute('data-lang') || 'es';
  var chosen = pageLang;
  if (pageLang === 'es') {
    try {
      var s = localStorage.getItem('rvl-lang');
      chosen = s || ((navigator.language || '').toLowerCase().indexOf('en') === 0 ? 'en' : 'es');
    } catch (e) {}
  }
  var langBtns = Array.prototype.slice.call(ov.querySelectorAll('[data-lang]'));
  function paintLang() { langBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === chosen ? 'true' : 'false'); }); }
  paintLang();
  langBtns.forEach(function (b) { b.addEventListener('click', function () { chosen = b.getAttribute('data-lang'); paintLang(); if (fx) fx.sfx.tick(); }); });

  /* efectos propios de la pantalla (los de la página esperan a que termine) */
  if (fx) fx.scan(ov);

  /* parallax suave con el mouse */
  var layers = Array.prototype.slice.call(ov.querySelectorAll('.layer'));
  var K = { rays: [-10, -6], aurora: [-24, -12], near: [40, 22] };
  ov.addEventListener('mousemove', function (e) {
    if (fx) fx.halo({ currentTarget: ov, clientX: e.clientX, clientY: e.clientY });
    var mx = (e.clientX / W.innerWidth - 0.5) * 2, my = (e.clientY / W.innerHeight - 0.5) * 2;
    layers.forEach(function (l) {
      var k = K[l.getAttribute('data-l')];
      if (k) l.style.transform = 'translate3d(' + (mx * k[0]).toFixed(1) + 'px,' + (my * k[1]).toFixed(1) + 'px,0)';
    });
  }, { passive: true });

  var tube = qs('#btube'), pct = qs('#bpct'), phase = 'idle', t1 = 0, raf = 0;
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function progress() {
    var start = performance.now() + 900, dur = 4600;
    (function step(now) {
      var p = Math.max(0, Math.min(1, (now - start) / dur)), e = ease(p);
      tube.style.width = (e * 100).toFixed(1) + '%';
      pct.textContent = Math.round(e * 100) + '%';
      if (p < 1 && phase === 'boot') raf = requestAnimationFrame(step);
    })(performance.now());
  }
  function setPhase(p) {
    phase = p;
    ov.classList.remove('idle', 'boot', 'ready');
    ov.classList.add(p);
  }
  function power() {
    if (phase !== 'idle') return;
    if (fx) fx.sfx.power();
    setPhase('boot');
    progress();
    t1 = setTimeout(function () {
      setPhase('ready');
      var b = qs('#benter'); if (b) b.focus({ preventScroll: true });
    }, 6300);
  }
  function enter() {
    clearTimeout(t1); cancelAnimationFrame(raf);
    try { sessionStorage.setItem('rvl-boot', '1'); localStorage.setItem('rvl-lang', chosen); } catch (e) {}
    if (chosen !== pageLang) { W.location.href = ov.getAttribute('data-home-' + chosen); return; }
    html.classList.add('nb');
    html.classList.remove('boot-lock');
    ov.classList.add('out');
    if (RVL.start) RVL.start();
    setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 800);
  }
  qs('#bpower').addEventListener('click', power);
  qs('#benter').addEventListener('click', enter);
  qs('#bskip').addEventListener('click', enter);
  D.addEventListener('keydown', function (e) {
    if (!ov.parentNode || e.target.closest && e.target.closest('.eg-term')) return;
    if (e.key === 'Escape') enter();
    else if (e.key === 'Enter' && phase === 'idle' && D.activeElement === D.body) power();
  });
})();
