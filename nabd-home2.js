/* تأثير الضغط (موجة + اهتزاز خفيف) لكل بطاقات الواجهة الرئيسية */
(function () {
  'use strict';
  var SEL = '.nx-tile,.nx-core,.nx-slide,.nx-exam,.hx-ai,.nx-lb,.nx-vip a';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MOVE = 8, DELAY = 60;
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || e.target.closest('.nx-zoom')) return;
    var sx = e.clientX, sy = e.clientY, cx = sx, cy = sy, done = false, shown = false;
    var timer = setTimeout(function () {
      if (done) return; shown = true; el.classList.add('is-pressed');
      if (reduce) return;
      var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
      var sp = document.createElement('span');
      sp.className = 'fx-ripple';
      sp.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (cx - r.left - d / 2) + 'px;top:' + (cy - r.top - d / 2) + 'px';
      el.appendChild(sp); setTimeout(function () { sp.remove(); }, 650);
    }, DELAY);
    function end() { done = true; clearTimeout(timer); el.classList.remove('is-pressed'); removeEventListener('pointermove', mv, true); removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true); }
    function mv(ev) { cx = ev.clientX; cy = ev.clientY; if (Math.abs(cx - sx) > MOVE || Math.abs(cy - sy) > MOVE) end(); }
    addEventListener('pointermove', mv, true); addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  }, { passive: true });
  /* اهتزاز خفيف فقط عند نقرة حقيقية (لا عند التمرير) */
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (el) { try { !document.documentElement.classList.contains('pref-no-vib') && navigator.vibrate && navigator.vibrate(8); } catch (x) { /* غير مدعوم */ } }
  }, true);
})();
