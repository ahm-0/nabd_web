/* تأثير الثلج: ندف وبلورات متعددة الطبقات + وميض + انفجار بلورات عند اللمس */
(function () {
  'use strict';
  var KEY = 'nabd_snow';
  var on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* تجاهل */ }
  window.nabdSnowSet = function (v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* تجاهل */ } on = !!v; apply(); };
  window.nabdSnowOn = function () { return on; };
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) on = false;

  var cv, ctx, W = 0, H = 0, dpr = 1, flakes = [], bursts = [], raf = 0, last = 0, wind = 0, windT = 0, sprites = {};
  var N = Math.min(12, Math.max(7, Math.round(innerWidth / 34))); // v170: ندف أقل لسلاسة التنقل
  var TINTS = ['255,255,255', '226,242,255', '255,247,226'];

  function crystal(size, tint) {            // بلورة سداسية الأذرع تُرسم مرة واحدة كصورة جاهزة
    var key = size + tint + dpr; if (sprites[key]) return sprites[key];
    var q = Math.max(2, Math.ceil(dpr)), c = document.createElement('canvas'), s = Math.ceil((size * 2 + 6) * q); c.width = c.height = s; c.dataset.q = q;
    var g = c.getContext('2d'); g.scale(q, q); g.translate(s / q / 2, s / q / 2); g.strokeStyle = 'rgba(' + tint + ',.95)'; g.lineCap = 'round';
    g.shadowColor = 'rgba(190,225,255,.9)'; g.shadowBlur = size * .35; g.lineWidth = Math.max(1.1, size / 8);
    for (var i = 0; i < 6; i++) {
      g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -size);
      g.moveTo(0, -size * .55); g.lineTo(size * .28, -size * .8); g.moveTo(0, -size * .55); g.lineTo(-size * .28, -size * .8);
      g.moveTo(0, -size * .28); g.lineTo(size * .16, -size * .42); g.moveTo(0, -size * .28); g.lineTo(-size * .16, -size * .42);
      g.stroke(); g.restore();
    }
    return (sprites[key] = c);
  }
  function dot(size) {
    var key = 'd' + size; if (sprites[key]) return sprites[key];
    var c = document.createElement('canvas'), s = Math.ceil(size * 4); c.width = c.height = s; var g = c.getContext('2d');
    var gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s); return (sprites[key] = c);
  }
  function make(initial) {
    var layer = Math.random(), far = layer < .5, mid = layer >= .5 && layer < .85;
    var isCrystal = true;
    var size = far ? 5 + Math.random() * 2 : mid ? 8 + Math.random() * 3 : 12 + Math.random() * 7; size = Math.round(size);
    return {
      x: Math.random() * W, y: initial ? Math.random() * H : -20, r: size, crystal: isCrystal, tint: TINTS[(Math.random() * 3) | 0],
      vy: (far ? 18 : mid ? 32 : 46) + Math.random() * 22, sway: 8 + Math.random() * 22, ph: Math.random() * 6.28, fr: .4 + Math.random() * .9,
      rot: Math.random() * 6.28, vr: (Math.random() - .5) * (isCrystal ? 1.2 : 0), a: far ? .55 : mid ? .8 : .92, tw: Math.random() * 6.28
    };
  }
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(x, y) {
    if (bursts.length > 40) return;
    for (var i = 0; i < 9; i++) {
      var a = (i / 9) * 6.283 + Math.random() * .5, sp = 60 + Math.random() * 90;
      bursts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, r: 4 + Math.random() * 4, life: 0, max: .7 + Math.random() * .4, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 5, tint: TINTS[(Math.random() * 3) | 0] });
    }
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    ctx.clearRect(0, 0, W, H);
    windT += dt; wind = Math.sin(windT * .25) * 14 + Math.sin(windT * .09) * 8;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt; f.ph += f.fr * dt; f.x += (Math.sin(f.ph) * f.sway + wind) * dt; f.rot += f.vr * dt; f.tw += dt * 3;
      if (f.y > H + 20 || f.x < -30 || f.x > W + 30) { flakes[i] = make(false); flakes[i].x = Math.random() * W; continue; }
      ctx.globalAlpha = f.a * (f.crystal ? .75 + .25 * Math.sin(f.tw) : 1);
      if (f.crystal) {
        var s = crystal(Math.round(f.r), f.tint), h = s.width / s.dataset.q / 2;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.drawImage(s, -h, -h, h * 2, h * 2); ctx.restore();
      } else { var d = dot(Math.round(f.r)), q = d.width / 2; ctx.drawImage(d, f.x - q, f.y - q); }
    }
    for (var j = bursts.length - 1; j >= 0; j--) {
      var b = bursts[j]; b.life += dt; if (b.life > b.max) { bursts.splice(j, 1); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 120 * dt; b.vx *= .985; b.rot += b.vr * dt;
      var k = 1 - b.life / b.max, sp = crystal(Math.round(b.r), b.tint), hh = sp.width / sp.dataset.q / 2;
      ctx.globalAlpha = k; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(.6 + k * .5, .6 + k * .5); ctx.drawImage(sp, -hh, -hh, hh * 2, hh * 2); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function start() { if (raf || !on) return; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; if (ctx) ctx.clearRect(0, 0, W, H); }
  function apply() { document.documentElement.classList.toggle('snow-on', on); if (cv) cv.style.display = on ? '' : 'none'; if (on) start(); else stop(); }

  function init() {
    cv = document.createElement('canvas'); cv.id = 'nabdSnow'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    ctx = cv.getContext('2d'); resize();
    for (var i = 0; i < N; i++) flakes.push(make(true));
    addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    var tx = 0, ty = 0, tt = 0;
    document.addEventListener('pointerdown', function (e) { tx = e.clientX; ty = e.clientY; tt = performance.now(); }, { passive: true });
    document.addEventListener('pointerup', function (e) {
      if (!on || performance.now() - tt > 350 || Math.abs(e.clientX - tx) > 10 || Math.abs(e.clientY - ty) > 10) return;
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return; burst(e.clientX, e.clientY);
    }, { passive: true });
    var sw = document.getElementById('nabdSnowSwitch');
    if (sw) { sw.checked = on; sw.addEventListener('change', function () { window.nabdSnowSet(sw.checked); }); }
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
