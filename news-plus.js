/* الأخبار: اجعل آخر منشور ملاصقاً لشريط الكتابة بلا فراغ */
(function () {
  if (document.body.getAttribute('data-page') !== 'news') return;
  var raf = 0;
  function fit() {
    raf = 0;
    var d = document.getElementById('newsComposerDock'), sh = document.querySelector('.news-shell');
    if (!d || !sh) return;
    var r = d.getBoundingClientRect();
    if (!r.height || getComputedStyle(d).display === 'none') return;
    var px = Math.max(0, Math.round(innerHeight - r.top)) + 4;
    document.documentElement.style.setProperty('--nw-dock', px + 'px');
  }
  function sched() { if (!raf) raf = requestAnimationFrame(fit); }
  window.addEventListener('resize', sched); window.addEventListener('orientationchange', sched); window.addEventListener('pageshow', sched);
  document.addEventListener('DOMContentLoaded', sched);
  var d = document.getElementById('newsComposerDock');
  if (d && window.ResizeObserver) new ResizeObserver(sched).observe(d);
  if (d && window.MutationObserver) new MutationObserver(sched).observe(d, { attributes: true, subtree: true, childList: true });
  setTimeout(sched, 400); setTimeout(sched, 1500); sched();
})();
