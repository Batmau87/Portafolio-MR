/* RVL fx: metal liquido (metaballs con reflejo cromado y ruido fractal) en un canvas WebGL.
   Uso: <canvas data-liquid data-preset="orbit|drip"></canvas>  y  RVLFX.scan() */
(function () {
  if (window.RVLFX) return;
  var N = 16;
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';
  var FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 uRes;uniform float uTime;uniform vec3 uB[16];',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return v;}',
    'vec3 env(vec3 r){',
    ' float y=r.y+0.28*r.x;',
    ' float sky=smoothstep(-0.14,0.14,y);',
    ' vec3 col=mix(vec3(0.07,0.09,0.22),vec3(0.86,0.9,0.99),sky);',
    ' col=mix(col,vec3(0.16,0.2,0.75),smoothstep(0.3,1.0,-y)*0.45);',
    ' col+=vec3(1.0)*smoothstep(0.11,0.0,abs(r.x-0.38+0.2*r.y))*smoothstep(-0.05,0.5,y)*0.95;',
    ' col+=vec3(0.45,0.55,1.0)*smoothstep(0.10,0.0,abs(y+0.42))*0.75;',
    ' col*=0.62+0.38*smoothstep(-1.0,1.0,r.z);',
    ' return col;}',
    'void main(){',
    ' vec2 p=(gl_FragCoord.xy-0.5*uRes)/(0.5*uRes.y);',
    ' vec2 w=vec2(fbm(p*3.0+uTime*0.12),fbm(p*3.0+vec2(7.3,2.1)-uTime*0.1))-0.5;',
    ' vec2 q=p+0.05*w;',
    ' float f=0.0;vec2 g=vec2(0.0);',
    ' for(int i=0;i<16;i++){',
    '  vec3 b=uB[i];',
    '  if(b.z>0.0){vec2 d=q-b.xy;float d2=dot(d,d)+0.0004;float r2=b.z*b.z;f+=r2/d2;g+=-2.0*r2*d/(d2*d2);}',
    ' }',
    ' float px=2.0/uRes.y;',
    ' float gl=max(length(g)*px,0.002);',
    ' float cover=smoothstep(1.0-gl,1.0+gl,f);',
    ' float ga=(1.0-cover)*pow(clamp(f,0.0,1.0),3.0)*0.42;',
    ' vec3 col=vec3(0.0);',
    ' if(cover>0.0){',
    '  vec2 gn=g/max(length(g),1e-5);',
    '  float m=1.0/sqrt(max(f-1.0,0.02));',
    '  vec3 n=normalize(vec3(-gn*min(m,6.0),1.0));',
    '  vec2 mic=vec2(fbm(p*9.0+uTime*0.2),fbm(p*9.0+vec2(31.0,5.0)-uTime*0.17))-0.5;',
    '  n=normalize(n+vec3(mic*0.24+w*0.3,0.0));',
    '  vec3 r=vec3(2.0*n.z*n.x,2.0*n.z*n.y,2.0*n.z*n.z-1.0);',
    '  col=env(r);',
    '  float rim=1.0-n.z;',
    '  col=mix(col,vec3(0.04,0.05,0.42),smoothstep(0.55,0.97,rim)*0.8);',
    '  vec3 L=normalize(vec3(-0.45,0.65,0.62));',
    '  float spec=pow(max(dot(reflect(-L,n),vec3(0.0,0.0,1.0)),0.0),70.0);',
    '  col+=vec3(1.0)*spec*1.1;',
    ' }',
    ' gl_FragColor=vec4(col*cover+vec3(0.18,0.22,0.95)*ga,cover+ga);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      if (window.console) console.warn('[RVLFX] shader: ' + gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  /* presets: llenan hasta 16 gotas (x, y, radio) en coordenadas donde y va de -1 a 1 y x de -asp a asp */
  var PRESETS = {
    /* gotas recursivas: cada gota grande tiene 2 medianas y cada mediana 2 pequenas */
    orbit: function (t, asp, push, o) {
      var bl = o.blobs || [{ u: 0.36, v: 0.52, r: 0.34 }, { u: 0.74, v: 0.42, r: 0.22 }];
      for (var i = 0; i < bl.length; i++) {
        var b = bl[i];
        var cx = (b.u * 2 - 1) * asp + 0.05 * Math.sin(t * 0.5 + i * 2.1);
        var cy = b.v * 2 - 1 + 0.06 * Math.cos(t * 0.43 + i * 1.3);
        var r = b.r * (1 + 0.04 * Math.sin(t * 0.9 + i));
        push(cx, cy, r);
        for (var s = 0; s < 2; s++) {
          var a = t * (0.55 + 0.12 * i) * (s ? -1 : 1) + i * 2.4 + s * Math.PI;
          var dist = r * (2.15 + 0.6 * Math.sin(t * 0.7 + s * 2 + i));
          var sx = cx + Math.cos(a) * dist, sy = cy + Math.sin(a) * dist * 0.8;
          var rm = r * 0.34 * (0.92 + 0.14 * Math.sin(t * 1.1 + s + i));
          push(sx, sy, rm);
          for (var q = 0; q < 2; q++) {
            var a2 = t * (1.5 + 0.3 * q) * (q ? -1 : 1) + s * 1.7 + q * Math.PI;
            var d2 = rm * (2.1 + 0.6 * Math.sin(t * 1.3 + q * 2 + s));
            push(sx + Math.cos(a2) * d2, sy + Math.sin(a2) * d2, rm * 0.38);
          }
        }
      }
    },
    /* goteo: del techo cae metal a un charco que se acumula abajo */
    drip: function (t, asp, push) {
      var us = [0.1, 0.3, 0.5, 0.7, 0.9], i, x;
      for (i = 0; i < 5; i++) {
        x = (us[i] * 2 - 1) * asp;
        push(x, 1.1, 0.17 + 0.02 * Math.sin(t * 0.8 + i * 1.7));
      }
      for (i = 0; i < 5; i++) {
        x = (us[i] * 2 - 1) * asp + 0.05 * Math.sin(t * 0.6 + i);
        push(x, -1.14 + 0.03 * Math.sin(t * 0.9 + i * 2), 0.24 + 0.03 * Math.sin(t * 0.7 + i));
      }
      for (i = 0; i < 5; i++) {
        var ph = (t * 0.17 + i * 0.37) % 1;
        var y = 0.9 - ph * ph * 2.4;
        var grow = Math.min(1, ph / 0.22);
        x = (us[i] * 2 - 1) * asp;
        push(x, y, (0.06 + 0.02 * Math.sin(i * 3.1)) * grow);
      }
    }
  };

  function liquid(canvas, opt) {
    opt = opt || {};
    var attrs = { alpha: true, premultipliedAlpha: true, antialias: false };
    var gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
    if (!gl) return null;
    var vs = compile(gl, gl.VERTEX_SHADER, VS), fs = compile(gl, gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, 'uRes'),
      uTime = gl.getUniformLocation(prog, 'uTime'),
      uB = gl.getUniformLocation(prog, 'uB[0]');
    var preset = PRESETS[opt.preset] || PRESETS.orbit;
    var balls = new Float32Array(N * 3);
    var host = canvas.parentElement || canvas;
    var m = { x: 0, y: 0, r: 0, tr: 0, tx: 0, ty: 0 };
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var freeze = opt.freeze != null ? opt.freeze : reduced ? 3.1 : null;
    var t0 = (window.performance || Date).now();
    var visible = true, dead = false;

    function onMove(e) {
      var rc = canvas.getBoundingClientRect();
      if (!rc.width || !rc.height) return;
      var nx = (e.clientX - rc.left) / rc.width, ny = (e.clientY - rc.top) / rc.height;
      var inside = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
      m.tx = (nx * 2 - 1) * (rc.width / rc.height);
      m.ty = -(ny * 2 - 1);
      m.tr = inside ? 0.1 : 0;
    }
    function onLeave() { m.tr = 0; }
    if (!reduced) {
      host.addEventListener('pointermove', onMove);
      host.addEventListener('pointerleave', onLeave);
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(canvas);
    }

    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return false;
      var d = Math.min(window.devicePixelRatio || 1, 1.5);
      if (w * h * d * d > 1.4e6) d = Math.sqrt(1.4e6 / (w * h));
      var W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      return true;
    }

    function draw(t) {
      if (!size()) return;
      var asp = canvas.width / canvas.height, k = 0;
      balls.fill(0);
      function push(x, y, r) { if (k < N) { balls[k * 3] = x; balls[k * 3 + 1] = y; balls[k * 3 + 2] = r; k++; } }
      preset(t, asp, push, opt);
      m.x += (m.tx - m.x) * 0.18; m.y += (m.ty - m.y) * 0.18; m.r += (m.tr - m.r) * 0.12;
      if (m.r > 0.004) { k = Math.min(k, N - 1); push(m.x, m.y, m.r); }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform3fv(uB, balls);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function frame(now) {
      if (dead) return;
      if (!canvas.isConnected) { dead = true; return; }
      if (visible && !(window.document && document.hidden)) {
        draw(((now || (window.performance || Date).now()) - t0) / 1000 * (opt.speed || 1) + (opt.offset || 0));
      }
      requestAnimationFrame(frame);
    }
    if (freeze != null) { draw(freeze); setTimeout(function () { draw(freeze); }, 120); }
    else requestAnimationFrame(frame);
    return { stop: function () { dead = true; } };
  }


  /* ---------- ondas tipo XMB (canvas 2D, funciona sin WebGL) ---------- */
  function waves(canvas, opt) {
    opt = opt || {};
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var t0 = (window.performance || Date).now(), visible = true, dead = false, W = 0, H = 0, d = 1;
    // cintas de cromo liquido: cada una es una banda con varias capas sombreadas segun su inclinacion
    var B = [
      { y: 0.60, amp: 0.10, f: 1.1, s: 0.30, th: 0.17, a: 0.9, sh: 0.0 },
      { y: 0.52, amp: 0.12, f: 0.8, s: -0.22, th: 0.12, a: 0.75, sh: 1.3 },
      { y: 0.68, amp: 0.07, f: 1.7, s: 0.38, th: 0.07, a: 0.8, sh: 2.1 },
      { y: 0.44, amp: 0.09, f: 1.4, s: -0.30, th: 0.05, a: 0.6, sh: 3.4 }
    ];
    // rampa de reflejo: negro azulado, azul del logo, blanco, plata, gris
    var STOPS = [
      [0.00, 4, 6, 20], [0.14, 20, 30, 120], [0.30, 120, 140, 255], [0.42, 245, 248, 255],
      [0.52, 150, 158, 178], [0.64, 8, 10, 28], [0.78, 190, 198, 222], [0.90, 40, 52, 170], [1.00, 4, 6, 20]
    ];
    function ramp(u) {
      u = u - Math.floor(u);
      for (var i = 1; i < STOPS.length; i++) {
        if (u <= STOPS[i][0]) {
          var p = STOPS[i - 1], q = STOPS[i], k = (u - p[0]) / (q[0] - p[0]);
          k = k * k * (3 - 2 * k);
          return [p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k, p[3] + (q[3] - p[3]) * k];
        }
      }
      return [4, 6, 20];
    }
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(canvas);
    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return false;
      d = Math.min(window.devicePixelRatio || 1, 1.25);
      var nw = Math.round(w * d), nh = Math.round(h * d);
      if (canvas.width !== nw || canvas.height !== nh) { canvas.width = nw; canvas.height = nh; }
      W = nw; H = nh;
      return true;
    }
    function draw(t) {
      if (!size()) return;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineJoin = 'round';
      var seg = Math.max(36, Math.round(W / 14)), L = 22;
      for (var k = 0; k < B.length; k++) {
        var b = B[k], i, j, yT = [], yB = [], sl = [];
        for (i = 0; i <= seg; i++) {
          var x = i / seg, ph = x * Math.PI * 2 * b.f + t * b.s + b.sh;
          var yy = b.y + b.amp * Math.sin(ph) + b.amp * 0.45 * Math.sin(ph * 2.3 - t * b.s * 1.4);
          var dy = b.amp * Math.cos(ph) * Math.PI * 2 * b.f + b.amp * 0.45 * Math.cos(ph * 2.3 - t * b.s * 1.4) * Math.PI * 4.6 * b.f;
          var th = b.th * (0.6 + 0.4 * Math.sin(ph * 0.7 + t * 0.25 + b.sh));
          yT.push(yy * H); yB.push((yy + th) * H); sl.push(dy * 0.18);
        }
        var dx = W / seg, bg = [5, 7, 26], gain = 0.45 + 0.55 * b.a;
        // capas de arriba hacia abajo, cada una pinta hasta el fondo de la cinta: sin costuras
        for (j = 0; j < L; j++) {
          var u0 = j / L, m = (j + 0.5) / L, edge = Math.pow(Math.sin(m * Math.PI), 0.6);
          var g = ctx.createLinearGradient(0, 0, W, 0);
          for (i = 0; i <= seg; i += 3) {
            var ii = Math.min(i, seg);
            var c = ramp(m * 0.92 + sl[ii] * 0.35 + 0.08 * Math.sin(ii * 0.12 + t * 0.6 + b.sh));
            var f = gain * (0.15 + 0.85 * edge);
            g.addColorStop(ii / seg, 'rgb(' + ((bg[0] + (c[0] - bg[0]) * f) | 0) + ',' + ((bg[1] + (c[1] - bg[1]) * f) | 0) + ',' + ((bg[2] + (c[2] - bg[2]) * f) | 0) + ')');
          }
          ctx.beginPath();
          for (i = 0; i <= seg; i++) {
            var yy2 = yT[i] + (yB[i] - yT[i]) * u0;
            if (i === 0) ctx.moveTo(0, yy2); else ctx.lineTo(i * dx, yy2);
          }
          for (i = seg; i >= 0; i--) ctx.lineTo(i * dx, yB[i]);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();
        }
        // brillo especular en el borde superior y halo azul suave
        ctx.beginPath();
        ctx.moveTo(0, yT[0]);
        for (i = 1; i <= seg; i++) ctx.lineTo(i * dx, yT[i]);
        ctx.strokeStyle = 'rgba(235,240,255,' + (0.55 * b.a).toFixed(3) + ')';
        ctx.lineWidth = 1.4 * d;
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(111,124,255,' + (0.18 * b.a).toFixed(3) + ')';
        ctx.lineWidth = 9 * d;
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    function frame(now) {
      if (dead) return;
      if (!canvas.isConnected) { dead = true; return; }
      if (visible && !(window.document && document.hidden)) draw(((now || (window.performance || Date).now()) - t0) / 1000 * (opt.speed || 1) + 4);
      requestAnimationFrame(frame);
    }
    if (reduced) { draw(5); setTimeout(function () { draw(5); }, 150); }
    else requestAnimationFrame(frame);
    return { stop: function () { dead = true; } };
  }

  /* ---------- grano analogico: una textura de ruido que se mueve a saltos ---------- */
  function grain(el) {
    var c = document.createElement('canvas');
    c.width = c.height = 160;
    var x = c.getContext('2d');
    if (!x) return;
    var id = x.createImageData(160, 160), i, v;
    for (i = 0; i < id.data.length; i += 4) {
      v = (Math.random() * 255) | 0;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
      id.data[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    el.style.backgroundImage = 'url(' + c.toDataURL('image/png') + ')';
  }

  /* ---------- sonidos sinteticos (apagados por defecto) ---------- */
  var ac = null, sndOn = false;
  function actx() {
    if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
    if (ac && ac.state === 'suspended' && ac.resume) ac.resume();
    return ac;
  }
  function blip(f1, f2, dur, vol) {
    if (!sndOn) return;
    var c = actx();
    if (!c) return;
    var t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  var sfx = {
    set: function (v) { sndOn = !!v; if (sndOn) { actx(); blip(520, 980, 0.2, 0.12); } },
    tick: function () { blip(980, 1320, 0.06, 0.045); },
    click: function () { blip(320, 760, 0.14, 0.09); },
    power: function () { blip(140, 900, 0.5, 0.12); }
  };

  /* ---------- interaccion tactil ---------- */
  function tilt(e) {
    var el = e.currentTarget, r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    if (!el._in) { el._in = 1; sfx.tick(); }
    el.style.setProperty('--rx', ((0.5 - py) * 6).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((px - 0.5) * 8).toFixed(2) + 'deg');
    el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
  }
  function untilt(e) {
    var el = e.currentTarget;
    el._in = 0;
    el.style.removeProperty('--rx');
    el.style.removeProperty('--ry');
  }
  function halo(e) {
    var root = e.currentTarget, h = root.querySelector('.halo');
    if (!h) return;
    var r = root.getBoundingClientRect(), sc = root.offsetWidth ? r.width / root.offsetWidth : 1;
    h.style.transform = 'translate(' + ((e.clientX - r.left) / sc).toFixed(0) + 'px,' + ((e.clientY - r.top) / sc).toFixed(0) + 'px)';
    h.style.opacity = '1';
  }

  function scan(root) {
    var list = (root || document).querySelectorAll('canvas[data-liquid]');
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.getAttribute('data-lm')) continue;
      c.setAttribute('data-lm', '1');
      var o = {};
      try { o = JSON.parse(c.getAttribute('data-opt') || '{}'); } catch (e) { o = {}; }
      o.preset = c.getAttribute('data-preset') || 'orbit';
      var fr = c.getAttribute('data-freeze');
      if (fr != null) o.freeze = parseFloat(fr);
      liquid(c, o);
    }
    var wl = (root || document).querySelectorAll('canvas[data-waves]');
    for (var j = 0; j < wl.length; j++) {
      if (wl[j].getAttribute('data-wv')) continue;
      wl[j].setAttribute('data-wv', '1');
      waves(wl[j], {});
    }
    var gl2 = (root || document).querySelectorAll('[data-grain]');
    for (var q = 0; q < gl2.length; q++) {
      if (gl2[q].getAttribute('data-gr')) continue;
      gl2[q].setAttribute('data-gr', '1');
      grain(gl2[q]);
    }
  }

  window.RVLFX = { liquid: liquid, waves: waves, grain: grain, sfx: sfx, tilt: tilt, untilt: untilt, halo: halo, scan: scan };
})();
