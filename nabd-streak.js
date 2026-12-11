/* سلسلة أيام الالتزام: تُسجَّل كل يوم يفتح فيه الطالب التطبيق، وتُعرض كبطاقة في الملف الشخصي */
(function () {
  var KEY = 'nabd_active_days', AR = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
  var fmt = function (d) { try { return d.toLocaleDateString('en-CA'); } catch (e) { return d.toISOString().slice(0, 10); } };
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function mark() { try { var s = new Set(load()); s.add(fmt(new Date())); localStorage.setItem(KEY, JSON.stringify(Array.from(s).sort().slice(-400))); } catch (e) {} }
  function stats() {
    var days = new Set(load()), cur = 0, d = new Date();
    if (!days.has(fmt(d))) d.setDate(d.getDate() - 1);
    while (days.has(fmt(d))) { cur++; d.setDate(d.getDate() - 1); }
    var arr = Array.from(days).sort(), best = 0, run = 0, prev = null;
    arr.forEach(function (s) { var t = new Date(s + 'T12:00:00'); if (prev && Math.round((t - prev) / 864e5) === 1) run++; else run = 1; if (run > best) best = run; prev = t; });
    var week = []; for (var i = 6; i >= 0; i--) { var x = new Date(); x.setDate(x.getDate() - i); week.push({ on: days.has(fmt(x)), today: i === 0, l: AR[x.getDay()] }); }
    return { current: cur, best: best, total: days.size, week: week };
  }
  mark(); window.nabdStreak = stats;
  function card() {
    if (document.body.getAttribute('data-page') !== 'profile') return;
    var head = document.querySelector('.pf-head'); if (!head) return;
    var s = stats(), el = document.getElementById('pfStreak');
    if (!el) { el = document.createElement('section'); el.id = 'pfStreak'; el.className = 'pf-streak'; head.insertAdjacentElement('afterend', el); }
    var msg = s.current >= 7 ? 'التزام رائع، استمر!' : s.current >= 2 ? 'حافظ على السلسلة، لا تكسرها!' : 'افتح التطبيق كل يوم لتبني سلسلتك';
    el.innerHTML = '<div class="pfs-top"><span class="pfs-fire">🔥</span><div class="pfs-n"><b>' + s.current + '</b><small>' + (s.current === 1 ? 'يوم' : 'أيام') + ' متتالية</small></div><div class="pfs-side"><span>أطول سلسلة <b>' + s.best + '</b></span><span>إجمالي الأيام <b>' + s.total + '</b></span></div></div><div class="pfs-week">' +
      s.week.map(function (w) { return '<i class="' + (w.on ? 'on ' : '') + (w.today ? 'today' : '') + '"><u>' + (w.on ? '🔥' : '') + '</u><em>' + w.l + '</em></i>'; }).join('') + '</div><p>' + msg + '</p>';
    var b = document.getElementById('profileStreak'); if (b) b.textContent = s.current;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', card); else card();
  window.addEventListener('pageshow', card);
})();
