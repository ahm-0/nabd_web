/* أنيميشن تفعيل PRO (يُستخدم في تعلّم الإنكليزية ورسمات العلوم) */
(() => {
  'use strict';
  window.nabdProFx = function (section) {
    try {
      const old = document.getElementById('proFx'); if (old) old.remove();
      const o = document.createElement('div'); o.id = 'proFx'; o.setAttribute('role', 'status');
      const cols = ['#d9bd7e', '#f1e0b0', '#2e9b6a', '#4cc08a', '#fff'];
      let bits = ''; for (let i = 0; i < 46; i++) { const a = Math.random() * 360, d = 110 + Math.random() * 190, s = 6 + Math.random() * 8, c = cols[i % cols.length], t = (Math.random() * .25).toFixed(2); bits += `<i style="--x:${Math.round(Math.cos(a * Math.PI / 180) * d)}px;--y:${Math.round(Math.sin(a * Math.PI / 180) * d)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;width:${s}px;height:${s * (Math.random() > .5 ? 1 : 2.2)}px;background:${c};animation-delay:${t}s"></i>`; }
      o.innerHTML = `<div class="pfx-card"><div class="pfx-ring"></div><div class="pfx-ring r2"></div><div class="pfx-crown">👑</div><div class="pfx-burst">${bits}</div><h2>تم تفعيل PRO</h2><p>${section || ''}</p><button type="button" class="pfx-ok">رائع!</button></div>`;
      document.body.appendChild(o);
      const close = () => { o.classList.add('out'); setTimeout(() => o.remove(), 300); };
      o.querySelector('.pfx-ok').onclick = close; o.addEventListener('click', e => { if (e.target === o) close(); });
      setTimeout(close, 5200);
      if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
    } catch { /* تجاهل */ }
  };
})();
