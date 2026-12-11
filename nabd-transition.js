/* تأثير الانتقال بين الأقسام: تلاشٍ سريع للصفحة + مؤشر تحميل بلورة ثلج يظهر فقط إذا تأخر الانتقال */
(function () {
  'use strict';
  var el, timer;
  function make() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'navLoader'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="nl-ring"><i class="fa-regular fa-snowflake"></i></div><b>جارٍ التحميل…</b>';
    document.body.appendChild(el); return el;
  }
  function clear() { clearTimeout(timer); document.documentElement.classList.remove('nav-out', 'nav-wait'); }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !/\.html$/i.test(u.pathname) || (u.pathname === location.pathname)) return;
    make(); document.documentElement.classList.add('nav-out');
    clearTimeout(timer); timer = setTimeout(function () { document.documentElement.classList.add('nav-wait'); }, 260);
    setTimeout(clear, 8000); /* أمان: لا يبقى المؤشر إن لم يحدث الانتقال */
  }, true);
  addEventListener('pageshow', clear);
  addEventListener('pagehide', function () { clearTimeout(timer); });
})();
