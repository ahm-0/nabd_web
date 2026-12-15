/* تنقّل سلس بين الأقسام: بلا شارة تحميل وبلا تعتيم.
   نجلب الصفحة مسبقاً عند أول لمس/مرور فوق الرابط فيبدأ الانتقال فوراً عند النقر. */
(function () {
  'use strict';
  var prefetched = {};
  function prefetch(href) {
    if (prefetched[href]) return;
    prefetched[href] = true;
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = href;
    document.head.appendChild(link);
  }
  function target(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
    var u;
    try { u = new URL(a.href, location.href); } catch (x) { return null; }
    if (u.origin !== location.origin || !/\.html$/i.test(u.pathname) || u.pathname === location.pathname) return null;
    u.hash = '';
    return u.href;
  }
  ['pointerdown', 'pointerover', 'touchstart'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var href = target(e);
      if (href) prefetch(href);
    }, { passive: true, capture: true });
  });
  /* تنظيف أي بقايا من نسخة سابقة كانت تعرض مؤشر التحميل */
  function clear() {
    document.documentElement.classList.remove('nav-out', 'nav-wait');
    var old = document.getElementById('navLoader');
    if (old) old.remove();
  }
  clear();
  addEventListener('pageshow', clear);
  // v170: جهّز صفحات الشريط السفلي وقت الخمول فيصبح التنقل بينها فورياً
  var idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 600); };
  idle(function () {
    document.querySelectorAll('#bottomNav a[href$=".html"], .bottom-nav a[href$=".html"]').forEach(function (a) {
      var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      if (u.origin === location.origin && u.pathname !== location.pathname) { u.hash = ''; prefetch(u.href); }
    });
  });
})();
