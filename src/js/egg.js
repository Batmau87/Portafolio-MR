/* RVL easter eggs. Self-contained: injects its own CSS and DOM, no dependencies.
   Secrets (keep this list out of the site):
   - type "rvl" (or press F2, ` or ~)  -> hidden terminal. `help` shows a few commands, there are more.
   - Konami code (up up down down left right left right B A) -> chrome rain + cheat toast
   - Helldivers "Reinforce" stratagem (up down right left up) -> drop pod
   - click the logo (not a link) 5 times fast -> crack in the chrome
   - 60 s idle with the tab focused -> bouncing logo screensaver, with a corner-hit bonus
   - between 00:00 and 05:59 -> night shift note
   - leave the tab -> the title changes
   - open the browser console -> a message for developers
   - click empty space -> chrome droplet ripple */
(function () {
  if (window.RVLEGG) return;
  var CFG = window.RVL || {};
  var ROOT = CFG.root || '';
  var HOME = CFG.home || ROOT;
  var LOGO = ROOT + 'img/rvl-logo-1200.webp';
  var doc = document, body = function () { return doc.body || doc.documentElement; };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MONO = '"IBM Plex Mono",ui-monospace,Consolas,monospace';

  // ---------- estilos
  var css = [
    '.eg-toast{position:fixed;left:50%;bottom:44px;transform:translate(-50%,18px);z-index:2147483000;pointer-events:none;opacity:0;padding:12px 22px;border-radius:999px;font:500 12px/1.4 ' + MONO + ';letter-spacing:.14em;text-transform:uppercase;color:#eef1f6;background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,.08) 48%,rgba(0,0,0,.3) 52%,rgba(255,255,255,.1));border:1px solid rgba(255,255,255,.32);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 10px 40px rgba(20,20,138,.55);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);transition:opacity .35s,transform .35s;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}',
    '.eg-toast.on{opacity:1;transform:translate(-50%,0)}',
    '.eg-term{position:fixed;left:0;right:0;bottom:0;height:46vh;min-height:260px;max-height:440px;z-index:2147483100;display:flex;flex-direction:column;background:rgba(3,3,6,.93);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid rgba(111,124,255,.6);box-shadow:0 -20px 80px rgba(60,72,230,.35);font:13px/1.6 ' + MONO + ';color:#cfd5ff;transform:translateY(102%);transition:transform .38s cubic-bezier(.2,.8,.2,1)}',
    '.eg-term.on{transform:none}',
    '.eg-term .bar{display:flex;justify-content:space-between;padding:8px 18px;color:#7c86ff;font-size:11px;letter-spacing:.16em;text-transform:uppercase;border-bottom:1px solid rgba(111,124,255,.25)}',
    '.eg-term .out{flex:1;overflow:auto;padding:10px 18px;white-space:pre-wrap;word-break:break-word}',
    '.eg-term .out div{min-height:1.6em}',
    '.eg-term .out .e{color:#ff8fa3}.eg-term .out .m{color:#7c86ff}.eg-term .out .w{color:#fff}',
    '.eg-term .in{display:flex;gap:10px;padding:10px 18px 14px;border-top:1px solid rgba(111,124,255,.2)}',
    '.eg-term .in b{color:#6f7cff;font-weight:500;white-space:nowrap}',
    '.eg-term input{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;caret-color:#6f7cff;min-width:0}',
    '.eg-cat{display:block;margin:8px 0 10px;width:min(300px,70%);aspect-ratio:4/3;border:1px solid rgba(111,124,255,.55);border-radius:10px;overflow:hidden;background:linear-gradient(160deg,rgba(40,48,160,.35),rgba(3,3,6,.6));box-shadow:0 0 30px rgba(60,72,230,.3)}',
    '.eg-cat img{display:block;width:100%;height:100%;object-fit:cover}',
    '.eg-cat .ph{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;color:#9aa6ff;font-size:11px;letter-spacing:.14em;text-transform:uppercase}',
    '.eg-cat pre{margin:0;font:600 16px/1.15 ' + MONO + ';color:#eef1f6;text-shadow:0 0 12px rgba(111,124,255,.8);letter-spacing:0}',
    '.eg-rip{position:fixed;z-index:2147482000;pointer-events:none;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;border:1px solid rgba(220,228,255,.85);box-shadow:0 0 18px rgba(111,124,255,.7);animation:egRip .8s ease-out forwards}',
    '.eg-bead{position:fixed;z-index:2147482000;pointer-events:none;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fff,#c9d0e2 40%,#1a1f6a 80%);animation:egBead .9s cubic-bezier(.2,.7,.3,1) forwards}',
    '@keyframes egRip{to{transform:scale(7);opacity:0}}',
    '@keyframes egBead{to{transform:translate(var(--dx),var(--dy)) scale(.4);opacity:0}}',
    '.eg-rain{position:fixed;inset:0;z-index:2147482500;pointer-events:none}',
    '.eg-pod{position:fixed;top:-140px;z-index:2147482600;pointer-events:none;width:34px;height:92px;margin-left:-17px;border-radius:17px 17px 8px 8px;background:linear-gradient(90deg,#1a1f6a,#eef1f6 40%,#9aa1ae 60%,#0b0c11);box-shadow:0 0 40px rgba(111,124,255,.8)}',
    '.eg-pod::before{content:"";position:absolute;left:50%;bottom:100%;width:3px;height:240px;margin-left:-1.5px;background:linear-gradient(transparent,rgba(190,200,255,.85))}',
    '.eg-pod::after{content:"";position:absolute;left:50%;top:-6px;width:0;height:0;margin-left:-6px;border:6px solid transparent;border-bottom:12px solid #6f7cff;border-top:0}',
    '.eg-pod.fall{animation:egPod .9s cubic-bezier(.5,0,.9,.6) forwards}',
    '@keyframes egPod{to{top:calc(100% - 170px)}}',
    '.eg-tag{position:fixed;z-index:2147482600;pointer-events:none;font:500 11px ' + MONO + ';letter-spacing:.18em;text-transform:uppercase;color:#cfd5ff;transform:translateX(-50%);text-shadow:0 0 12px rgba(111,124,255,.9)}',
    '.eg-shake{animation:egShake .45s linear}',
    '@keyframes egShake{0%,100%{transform:none}15%{transform:translate(-7px,5px)}30%{transform:translate(6px,-6px)}45%{transform:translate(-5px,-3px)}60%{transform:translate(4px,5px)}80%{transform:translate(-2px,2px)}}',
    '.eg-glitch{animation:egGl .9s steps(2,end)}',
    '@keyframes egGl{0%,100%{filter:none;transform:none}10%{filter:hue-rotate(90deg) saturate(2.4);transform:translate(-6px,2px) skewX(6deg)}25%{filter:invert(1);transform:translate(8px,-3px)}40%{filter:hue-rotate(200deg) contrast(1.6);transform:translate(-3px,0) skewX(-8deg)}60%{filter:drop-shadow(8px 0 0 #f0f) drop-shadow(-8px 0 0 #0ff);transform:none}80%{filter:invert(1) hue-rotate(40deg);transform:translate(4px,2px)}}',
    '.eg-saver{position:fixed;inset:0;z-index:2147482900;background:rgba(2,2,6,.94);cursor:none}',
    '.eg-saver img{position:absolute;left:0;top:0;width:260px;height:auto;will-change:transform;filter:drop-shadow(0 0 30px rgba(111,124,255,.55))}',
    '.eg-flash{position:fixed;inset:0;z-index:2147483200;pointer-events:none;background:#fff;opacity:0;animation:egFlash .7s ease-out}',
    '@keyframes egFlash{0%{opacity:.8}100%{opacity:0}}'
  ].join('\n');
  function inject() {
    if (doc.getElementById('eg-css')) return;
    var s = doc.createElement('style'); s.id = 'eg-css'; s.textContent = css; (doc.head || body()).appendChild(s);
  }

  // ---------- utilidades
  var toastEl = null, toastT = 0;
  function toast(msg, ms) {
    inject();
    if (!toastEl) { toastEl = doc.createElement('div'); toastEl.className = 'eg-toast'; toastEl.setAttribute('role', 'status'); body().appendChild(toastEl); }
    toastEl.textContent = msg;
    void toastEl.offsetWidth;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 3200);
  }
  function flash() { inject(); var f = doc.createElement('div'); f.className = 'eg-flash'; body().appendChild(f); setTimeout(function () { f.remove(); }, 800); }
  function shake() {
    var b = body(); b.classList.remove('eg-shake'); void b.offsetWidth; b.classList.add('eg-shake');
    setTimeout(function () { b.classList.remove('eg-shake'); }, 500);
  }

  // ---------- lluvia de gotas de cromo
  function rain(count, ms) {
    inject();
    var c = doc.createElement('canvas'); c.className = 'eg-rain'; body().appendChild(c);
    var d = Math.min(window.devicePixelRatio || 1, 1.5), W = c.width = Math.round(innerWidth * d), H = c.height = Math.round(innerHeight * d);
    var ctx = c.getContext('2d'), balls = [], i, t0 = performance.now();
    for (i = 0; i < (count || 70); i++) {
      var r = (6 + Math.random() * 20) * d;
      balls.push({ x: Math.random() * W, y: -Math.random() * H * 0.8 - r, vx: (Math.random() - 0.5) * 120 * d, vy: Math.random() * 60 * d, r: r });
    }
    function frame(now) {
      var dt = Math.min(0.033, (now - (frame.p || now)) / 1000); frame.p = now;
      var age = now - t0, fade = age > ms - 900 ? Math.max(0, (ms - age) / 900) : 1;
      ctx.clearRect(0, 0, W, H); ctx.globalAlpha = fade;
      for (var k = 0; k < balls.length; k++) {
        var b = balls[k];
        b.vy += 1500 * d * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y + b.r > H) { b.y = H - b.r; b.vy *= -0.55; b.vx *= 0.9; if (Math.abs(b.vy) < 40 * d) b.vy = 0; }
        if (b.x < b.r || b.x > W - b.r) b.vx *= -1;
        var g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.05, b.x, b.y, b.r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.28, '#d6dcf0'); g.addColorStop(0.62, '#4a55d6'); g.addColorStop(0.86, '#0a0d3a'); g.addColorStop(1, '#030308');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = d; ctx.stroke();
      }
      if (age < ms) requestAnimationFrame(frame); else c.remove();
    }
    if (reduced) { setTimeout(function () { c.remove(); }, 1200); }
    requestAnimationFrame(frame);
  }

  // ---------- eggs
  function konami() {
    flash(); rain(80, 5200);
    toast('Cheat activated \u00b7 chrome rain \u00b7 +30 lives', 4200);
  }
  function reinforce() {
    inject();
    var x = 80 + Math.random() * (innerWidth - 160);
    var pod = doc.createElement('div'); pod.className = 'eg-pod'; pod.style.left = x + 'px'; body().appendChild(pod);
    void pod.offsetWidth; pod.classList.add('fall');
    toast('Reinforcements inbound', 2600);
    setTimeout(function () {
      shake(); flash();
      var tag = doc.createElement('div'); tag.className = 'eg-tag'; tag.style.left = x + 'px'; tag.style.top = (innerHeight - 214) + 'px'; tag.textContent = 'RVL-01 \u00b7 deployed'; body().appendChild(tag);
      beads(x, innerHeight - 90, 22);
      setTimeout(function () { pod.style.transition = 'opacity .8s'; pod.style.opacity = 0; tag.style.transition = 'opacity .8s'; tag.style.opacity = 0; }, 2200);
      setTimeout(function () { pod.remove(); tag.remove(); }, 3200);
    }, 900);
  }
  function beads(x, y, n) {
    inject();
    for (var i = 0; i < n; i++) {
      var b = doc.createElement('i'); b.className = 'eg-bead';
      var a = Math.random() * 6.283, v = 40 + Math.random() * 120;
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.style.setProperty('--dx', Math.cos(a) * v + 'px'); b.style.setProperty('--dy', Math.sin(a) * v - 30 + 'px');
      body().appendChild(b); (function (e) { setTimeout(function () { e.remove(); }, 1000); })(b);
    }
  }
  function ripple(x, y) {
    inject();
    var r = doc.createElement('i'); r.className = 'eg-rip'; r.style.left = x + 'px'; r.style.top = y + 'px'; body().appendChild(r);
    setTimeout(function () { r.remove(); }, 900);
    beads(x, y, 6);
  }
  function crack(img) {
    img.classList.remove('eg-glitch'); void img.offsetWidth; img.classList.add('eg-glitch');
    setTimeout(function () { img.classList.remove('eg-glitch'); }, 1000);
    flash(); rain(40, 3600);
    toast('You found a crack in the chrome', 3600);
  }

  // ---------- protector de pantalla (logo que rebota)
  var saver = null, raf = 0, idleT = 0, IDLE = 60000;
  function startSaver() {
    if (saver || reduced) return;
    if (!doc.hasFocus || !doc.hasFocus() || doc.visibilityState === 'hidden' || innerWidth < 700) return;
    inject();
    saver = doc.createElement('div'); saver.className = 'eg-saver';
    var im = doc.createElement('img'); im.src = LOGO; im.alt = ''; saver.appendChild(im); body().appendChild(saver);
    var x = 60, y = 60, vx = 170, vy = 120, last = 0, hit = 0;
    function step(now) {
      if (!saver) return;
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      var w = im.offsetWidth || 260, h = im.offsetHeight || 100, W = innerWidth, H = innerHeight, bx = false, by = false;
      x += vx * dt; y += vy * dt;
      if (x <= 0) { x = 0; vx = Math.abs(vx); bx = true; } else if (x + w >= W) { x = W - w; vx = -Math.abs(vx); bx = true; }
      if (y <= 0) { y = 0; vy = Math.abs(vy); by = true; } else if (y + h >= H) { y = H - h; vy = -Math.abs(vy); by = true; }
      if (bx && by) { hit++; toast('Corner. One in a million \u00b7 ' + hit + ' so far', 3000); flash(); }
      im.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
  }
  function stopSaver() { if (!saver) return; cancelAnimationFrame(raf); saver.remove(); saver = null; }
  function poke() { if (saver) stopSaver(); clearTimeout(idleT); idleT = setTimeout(startSaver, IDLE); }

  // ---------- terminal oculta
  var term = null, out = null, inp = null, hist = [], hi = 0, booting = 0;
  function line(txt, cls) { var d = doc.createElement('div'); if (cls) d.className = cls; d.textContent = txt; out.appendChild(d); out.scrollTop = out.scrollHeight; }
  function lines(arr, gap, cls, done) {
    var i = 0;
    (function next() { if (i >= arr.length) { if (done) done(); return; } line(arr[i++], cls); setTimeout(next, gap || 0); })();
  }
  function go(url) { line('redirecting...', 'm'); setTimeout(function () { try { window.location.assign(url); } catch (e) { window.location.href = url; } }, 350); }
  // foto de la gata: cuando llegue, poner la URL aqui (por ejemplo '/_blob/xxxx' o 'img/gata.webp')
  var CAT_IMG = CFG.cat || '';
  function showCat() {
    var box = doc.createElement('div'); box.className = 'eg-cat';
    if (CAT_IMG) {
      var im = doc.createElement('img'); im.src = CAT_IMG; im.alt = 'My cat'; box.appendChild(im);
    } else {
      var ph = doc.createElement('div'); ph.className = 'ph';
      var pre = doc.createElement('pre'); pre.textContent = ' /\\_/\\\n( o.o )\n > ^ <';
      var cap = doc.createElement('span'); cap.textContent = 'photo of the cat \u00b7 pending';
      ph.appendChild(pre); ph.appendChild(cap); box.appendChild(ph);
    }
    out.appendChild(box); out.scrollTop = out.scrollHeight;
    setTimeout(function () { line('meow.', 'm'); }, 250);
  }
  function contactLines() {
    var c = CFG.contact || {}, o = [];
    if (c.instagram) o.push('instagram  ' + c.instagram);
    if (c.youtube) o.push('youtube    ' + c.youtube);
    if (c.linkedin) o.push('linkedin   ' + c.linkedin);
    if (c.email) o.push('mail       ' + c.email);
    return o.length ? o : ['nothing here yet.'];
  }
  var FILES = {
    'secret.txt': ['RVL = the first letters of my surnames.', 'also: rebel.', 'a different style, on purpose.'],
    'contact.md': contactLines(),
    'readme.md': ['RVL by Mauricio Rivera', 'multimedia designer. games, vr, 3d.', 'the work comes first. the style is rebel.']
  };
  var CMD = {
    help: function () { lines(['commands:', '  whoami   ls   cat <file>   projects', '  contact  clear   exit   menu   home   reboot', '', 'there are more. try things.'], 0, 'm'); },
    whoami: function () { line('mauricio rivera // multimedia designer // quito, ec'); },
    ls: function () { line('projects/  skills/  contact.md  readme.md  secret.txt  cat.jpg'); },
    cat: function (a) {
      var n = (a[0] || '').toLowerCase();
      if (!n || n === 'cat' || n === 'gata' || n === 'cat.jpg' || n === 'gata.jpg' || n === 'cat.png') return showCat();
      var f = FILES[a[0]]; if (!f) return line('cat: ' + a[0] + ': no such file', 'e'); lines(f);
    },
    projects: function () { var p = CFG.projects || []; lines(p.length ? p.map(function (x, i) { return ('0' + (i + 1)).slice(-2) + '  ' + x; }) : ['no projects yet.']); },
    skills: function () { line((CFG.skills || []).join(' / ').toLowerCase() || 'games / vr / 3d / motion', 'm'); },
    contact: function () { lines(FILES['contact.md']); },
    clear: function () { out.textContent = ''; },
    exit: function () { closeTerm(); },
    menu: function () { go(HOME + '#top'); },
    home: function () { go(HOME); },
    reboot: function () { try { sessionStorage.removeItem('rvl-boot'); } catch (e) {} go(HOME); },
    date: function () { line(new Date().toString()); },
    uptime: function () { line('up since you arrived. no regrets.'); },
    echo: function (a) { line(a.join(' ')); },
    ping: function () { lines(['PING quito.ec: 56 data bytes', '64 bytes: time=0.4 ms', '64 bytes: time=0.3 ms', '--- 0% packet loss ---']); },
    coffee: function () { line('error 418: i am a teapot. but i respect the effort.', 'e'); },
    fortune: function () { var f = ['the work comes first.', 'rebel on purpose.', 'chrome with a reason.', 'scale and asymmetry, always.', 'motion needs hierarchy.', 'real data beats nice words.']; line(f[Math.floor(Math.random() * f.length)], 'm'); },
    printer: function () { lines(['elegoo neptune 4 plus: ready', 'nozzle 220C  bed 60C  layer 0.20 mm', 'status: waiting for your idea']); },
    rain: function () { rain(70, 4800); line('chrome rain started', 'm'); },
    signal: function (a) {
      var n = parseInt(a[0], 10); if (isNaN(n) || n < 0 || n > 100) return line('usage: signal <0-100>', 'e');
      var els = doc.querySelectorAll('.scr,.pg'); for (var i = 0; i < els.length; i++) els[i].style.setProperty('--k', n / 100);
      line('signal set to ' + n);
    },
    night: function () { nightNote(true); line('night shift forced', 'm'); },
    konami: function () { line('close, but you have to do it with the keyboard.', 'm'); },
    sudo: function (a) {
      var s = a.join(' ');
      if (s === 'hire me') {
        lines(['[sudo] password for recruiter: ********', 'verifying portfolio ............ ok', 'checking vibes ................. ok', 'compiling references ........... ok', 'ACCESS GRANTED', 'next step: write to ' + ((CFG.contact && CFG.contact.email) || 'mauricio') + '.'], 420, '', function () { rain(50, 3800); toast('Access granted \u00b7 write to Mauricio', 4200); });
      } else if (s.indexOf('rm -rf') === 0) { line('nice try. the portfolio is read-only. also i have backups.', 'e'); }
      else line('sudo: ' + (s || 'what do you want?') + ': you are not in the sudoers file. this incident will be reported.', 'e');
    }
  };
  function run(raw) {
    var v = raw.trim(); line('rvl@quito:~$ ' + raw, 'w'); if (!v) return;
    hist.push(v); hi = hist.length;
    var parts = v.split(/\s+/), c = parts.shift().toLowerCase();
    if (CMD.hasOwnProperty(c)) CMD[c](parts); else line(c + ': command not found. try "help".', 'e');
  }
  function buildTerm() {
    inject();
    term = doc.createElement('div'); term.className = 'eg-term'; term.setAttribute('role', 'dialog'); term.setAttribute('aria-label', 'Hidden terminal');
    term.innerHTML = '<div class="bar"><span>RVL/OS \u00b7 tty1</span><span>esc to close</span></div><div class="out"></div><div class="in"><b>rvl@quito:~$</b><input type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="command"></div>';
    body().appendChild(term);
    out = term.querySelector('.out'); inp = term.querySelector('input');
    inp.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { var v = inp.value; inp.value = ''; run(v); }
      else if (e.key === 'Escape') closeTerm();
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) inp.value = hist[--hi] || ''; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length) { hi++; inp.value = hist[hi] || ''; } }
      else if (e.key === 'Tab') { e.preventDefault(); var p = inp.value.toLowerCase(), k; if (p) for (k in CMD) if (k.indexOf(p) === 0) { inp.value = k + ' '; break; } }
    });
    inp.addEventListener('keyup', function (e) { e.stopPropagation(); });
    lines(['RVL/OS 1.0 // maintenance shell', 'type "help". press esc to leave.', ''], 120, 'm');
  }
  function openTerm() { if (!term) buildTerm(); void term.offsetWidth; term.classList.add('on'); setTimeout(function () { inp.focus(); }, 60); }
  function closeTerm() { if (term) { term.classList.remove('on'); if (doc.activeElement === inp) inp.blur(); } }
  function termOpen() { return term && term.classList.contains('on'); }

  // ---------- turno de noche
  function nightNote(force) {
    var h = new Date().getHours();
    if (!force && h > 5) return;
    try { if (!force && sessionStorage.getItem('rvl-night')) return; if (!force) sessionStorage.setItem('rvl-night', '1'); } catch (e) {}
    setTimeout(function () { toast(String(h < 10 ? '0' + h : h) + ':00 \u00b7 night shift \u00b7 something is watching', 5200); }, 2600);
  }

  // ---------- teclado
  var KON = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  var REIN = ['arrowup', 'arrowdown', 'arrowright', 'arrowleft', 'arrowup'];
  var keys = [], word = '', wordT = 0;
  function tailIs(seq) { if (keys.length < seq.length) return false; var o = keys.length - seq.length; for (var i = 0; i < seq.length; i++) if (keys[o + i] !== seq[i]) return false; return true; }
  doc.addEventListener('keydown', function (e) {
    poke();
    var t = e.target, tag = t && t.tagName;
    if (e.key === 'Escape' && termOpen()) { closeTerm(); return; }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'f2' || k === '`' || k === '~' || k === 'dead') { e.preventDefault(); if (termOpen()) closeTerm(); else openTerm(); return; }
    keys.push(k); if (keys.length > 12) keys.shift();
    if (tailIs(KON)) { keys.length = 0; konami(); return; }
    if (tailIs(REIN)) { keys.length = 0; reinforce(); return; }
    if (k.length === 1) {
      word = (word + k).slice(-3); clearTimeout(wordT); wordT = setTimeout(function () { word = ''; }, 1500);
      if (word === 'rvl') { word = ''; openTerm(); }
    }
  }, true);

  // ---------- clics
  var logoClicks = 0, logoT = 0;
  doc.addEventListener('click', function (e) {
    poke();
    var t = e.target; if (!t || !t.closest) return;
    var holder = t.closest('.logo,.elw,.endlogo');
    var img = (t.tagName === 'IMG' && t.src && t.src.indexOf('rvl-logo') > -1) ? t : (holder ? holder.querySelector('img') : null);
    if (img && !t.closest('a')) {
      logoClicks++; clearTimeout(logoT); logoT = setTimeout(function () { logoClicks = 0; }, 1600);
      if (logoClicks >= 5) { logoClicks = 0; crack(img); }
      return;
    }
    if (t.closest('a,button,input,label,select,textarea,summary,[role="button"],.eg-term,.cat,.it')) return;
    if (!reduced) ripple(e.clientX, e.clientY);
  }, true);
  ['mousemove', 'wheel', 'touchstart', 'scroll'].forEach(function (n) { doc.addEventListener(n, poke, { passive: true, capture: true }); });

  // ---------- varios
  var title0 = doc.title;
  doc.addEventListener('visibilitychange', function () {
    if (doc.visibilityState === 'hidden') { title0 = doc.title; doc.title = '\u2190 come back, the chrome is cooling'; }
    else doc.title = title0;
  });
  try {
    console.log('%c RVL ', 'background:#14148a;color:#eef1f6;font:600 18px monospace;padding:4px 10px;border-radius:4px', '\nLooking at the code? Good. Write to Mauricio.\nHint: type "rvl" anywhere on the page.');
  } catch (e) {}
  function init() { inject(); poke(); nightNote(false); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();

  window.RVLEGG = { konami: konami, reinforce: reinforce, rain: rain, terminal: openTerm, toast: toast, saver: startSaver };
})();
