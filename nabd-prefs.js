/* تفضيلات التطبيق: تُحفظ على الجهاز وتُطبَّق كأصناف/خصائص على <html> */
(function () {
  var de = document.documentElement, LS = window.localStorage;
  var DEF = { flip: false };            /* القيمة الافتراضية لباقي المفاتيح: مفعّل */
  var P = ['ai', 'exam', 'slides', 'desc', 'badges', 'lb', 'vib', 'press', 'trans', 'recent', 'flip'];
  function rd(k, d) { try { var v = LS.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function wr(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function get(k) { var v = rd('nabd_pref_' + k, null); return v === null ? (k in DEF ? DEF[k] : true) : v !== '0'; }
  function apply(k, v) { de.classList.toggle('pref-no-' + k, !v); }
  P.forEach(function (k) { apply(k, get(k)); });

  /* اللون */
  var accent = rd('nabd_accent', 'green');
  if (!/^(blue|purple|rose|orange)$/.test(accent)) accent = 'green';
  if (accent !== 'green') { de.setAttribute('data-accent', accent); var accentLink = document.createElement('link'); accentLink.rel = 'stylesheet'; accentLink.href = 'accent-' + accent + '.css'; document.head.appendChild(accentLink); }
  /* حجم الخط */
  var fs = parseInt(rd('nabd_fs', '100'), 10); if (!(fs >= 90 && fs <= 125)) fs = 100;
  function applyFs(v) { de.style.zoom = v === 100 ? '' : String(v / 100); }
  applyFs(fs);
  /* شكل الأقسام وحجم البطاقات */
  var SEG = { home_layout: { key: 'nabd_home_layout', def: 'grid', cls: { list: 'home-list' } }, card_size: { key: 'nabd_card_size', def: 'cozy', cls: { compact: 'card-compact' } } };
  function applySeg(n, v) { var s = SEG[n]; Object.keys(s.cls).forEach(function (o) { de.classList.toggle(s.cls[o], v === o); }); }
  Object.keys(SEG).forEach(function (n) { applySeg(n, rd(SEG[n].key, SEG[n].def)); });

  window.nabdPref = { get: get, set: function (k, v) { wr('nabd_pref_' + k, v ? '1' : '0'); apply(k, v); } };

  document.addEventListener('DOMContentLoaded', function () {
    var q = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
    q('input[data-pref]').forEach(function (el) { var k = el.getAttribute('data-pref'); el.checked = get(k); el.addEventListener('change', function () { window.nabdPref.set(k, el.checked); }); });
    q('[data-accent-choice]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-accent-choice') === accent);
      b.addEventListener('click', function () { wr('nabd_accent', b.getAttribute('data-accent-choice')); location.reload(); });
    });
    var r = document.getElementById('fsRange'), pv = document.querySelector('.st-fs-prev');
    if (r) { r.value = fs; r.addEventListener('input', function () { var v = +r.value; wr('nabd_fs', String(v)); applyFs(v); }); }
    q('[data-seg]').forEach(function (b) {
      var n = b.getAttribute('data-seg'), v = b.getAttribute('data-val'), s = SEG[n];
      b.classList.toggle('active', rd(s.key, s.def) === v);
      b.addEventListener('click', function () { wr(s.key, v); applySeg(n, v); q('[data-seg="' + n + '"]').forEach(function (x) { x.classList.toggle('active', x === b); }); });
    });
    if (document.body.getAttribute('data-page') === 'home') home();
  });

  function home() {
    /* آخر ما فتحته */
    var KEY = 'nabd_recent', list = [];
    try { list = JSON.parse(rd(KEY, '[]')) || []; } catch (e) { list = []; }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.nx-tile,.nx-core'); if (!a) return;
      var t = a.querySelector('b'), ic = a.querySelector('.nx-ico i'); if (!t || !a.getAttribute('href')) return;
      var it = { h: a.getAttribute('href'), t: t.textContent.trim(), i: ic ? ic.className : 'fa-solid fa-star' };
      list = [it].concat(list.filter(function (x) { return x.h !== it.h; })).slice(0, 4); wr(KEY, JSON.stringify(list));
    }, true);
    var grid = document.querySelector('.nx-grid');
    if (grid && list.length) {
      var head = grid.previousElementSibling, box = document.createElement('section');
      box.className = 'hx-recent'; box.setAttribute('aria-label', 'آخر ما فتحته');
      var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      box.innerHTML = '<h3><i class="fa-solid fa-clock-rotate-left"></i> آخر ما فتحته</h3><div>' + list.map(function (x) { return '<a href="' + esc(x.h) + '"><i class="' + esc(x.i) + '"></i><span>' + esc(x.t) + '</span></a>'; }).join('') + '</div>';
      (head && head.classList.contains('nx-sec-h') ? head : grid).insertAdjacentElement('beforebegin', box);
    }
    /* التقليب التلقائي للمكثفات */
    var tr = document.getElementById('nxTrack'), t0 = 0;
    if (tr) setInterval(function () {
      if (!get('flip') || document.hidden || Date.now() - t0 < 6000) return;
      var n = tr.children.length, w = tr.clientWidth; if (n < 2 || !w) return;
      var rtl = getComputedStyle(tr).direction === 'rtl', i = Math.round(Math.abs(tr.scrollLeft) / w);
      tr.scrollTo({ left: (rtl ? -1 : 1) * ((i + 1) % n) * w, behavior: 'smooth' });
    }, 4500);
    if (tr) ['touchstart', 'pointerdown', 'wheel'].forEach(function (ev) { tr.addEventListener(ev, function () { t0 = Date.now(); }, { passive: true }); });
  }
})();
