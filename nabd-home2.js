/* تأثير الضغط (موجة + اهتزاز خفيف) لكل بطاقات الواجهة الرئيسية */
(function () {
  'use strict';
  var SEL = '.nx-tile,.nx-core,.nx-slide,.nx-exam,.hx-ai,.nx-lb,.nx-vip a';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || e.target.closest('.nx-zoom')) return;
    el.classList.add('is-pressed');
    var off = function () { el.classList.remove('is-pressed'); };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { el.addEventListener(t, off, { once: true }); });
    if (reduce) return;
    var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
    var s = document.createElement('span');
    s.className = 'fx-ripple';
    s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    el.appendChild(s);
    setTimeout(function () { s.remove(); }, 650);
    try { navigator.vibrate && navigator.vibrate(8); } catch (x) { /* غير مدعوم */ }
  }, { passive: true });
})();
