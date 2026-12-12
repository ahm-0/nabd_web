/* تفضيلات التطبيق: مفاتيح تشغيل/إيقاف تُحفظ على الجهاز وتُطبَّق كصنف على <html> */
(function () {
  var de = document.documentElement, P = ['ai', 'exam', 'slides', 'desc', 'badges', 'lb', 'vib', 'press', 'trans'];
  function get(k) { try { return localStorage.getItem('nabd_pref_' + k) !== '0'; } catch (e) { return true; } }
  function apply(k, v) { de.classList.toggle('pref-no-' + k, !v); }
  P.forEach(function (k) { apply(k, get(k)); });
  window.nabdPref = { get: get, set: function (k, v) { try { localStorage.setItem('nabd_pref_' + k, v ? '1' : '0'); } catch (e) {} apply(k, v); } };
  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('input[data-pref]'), function (el) {
      var k = el.getAttribute('data-pref'); el.checked = get(k);
      el.addEventListener('change', function () { window.nabdPref.set(k, el.checked); });
    });
  });
})();
