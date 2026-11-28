/* مؤثرات التنقل: اتجاه الانتقال، شريط تقدّم، تموّج على شريط التنقل */
(() => {
  'use strict';
  const ORDER = { 'chat.html': 1, 'index.html': 3, '': 3, 'news.html': 4, 'profile.html': 5 };
  const idx = u => { try { const p = new URL(u, location.href).pathname.split('/').pop(); return ORDER[p]; } catch { return undefined; } };
  const dirOf = (from, to) => { const a = idx(from), b = idx(to); if (a == null || b == null || a === b) return ''; return b > a ? 'next' : 'prev'; };
  addEventListener('pageswap', e => { try { if (e.activation?.entry?.url) document.documentElement.dataset.fx = dirOf(location.href, e.activation.entry.url); } catch { /* تجاهل */ } });
  addEventListener('pagereveal', e => { try { const from = navigation.activation?.from?.url; document.documentElement.dataset.fx = from ? dirOf(from, location.href) : ''; } catch { /* تجاهل */ } });
  const bar = document.createElement('div'); bar.id = 'fxBar'; document.documentElement.appendChild(bar);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    const nav = e.target.closest && e.target.closest('.bottom-nav .bottom-link');
    if (nav) { const r = nav.getBoundingClientRect(), s = document.createElement('span'); const d = Math.max(r.width, r.height); s.className = 'fx-ripple'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; nav.appendChild(s); setTimeout(() => s.remove(), 600); }
    if (!a || e.defaultPrevented || a.target === '_blank' || e.metaKey || e.ctrlKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
    requestAnimationFrame(() => bar.classList.add('on'));
  }, true);
  /* تسريع التنقل: جلب مسبق للصفحات الأساسية، وعند لمس أي رابط داخلي */
  const pf = new Set();
  const prefetch = href => { try { const u = new URL(href, location.href); if (u.origin !== location.origin || pf.has(u.pathname) || u.pathname === location.pathname || !/\.html$|\/$/.test(u.pathname)) return; pf.add(u.pathname); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.pathname; document.head.appendChild(l); } catch { /* تجاهل */ } };
  const hint = e => { const a = e.target.closest && e.target.closest('a[href]'); if (a) prefetch(a.href); };
  document.addEventListener('touchstart', hint, { passive: true, capture: true });
  document.addEventListener('mouseover', hint, { passive: true, capture: true });
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  idle(() => ['index.html', 'news.html', 'chat.html', 'profile.html'].forEach(prefetch), { timeout: 3000 });
  addEventListener('pageshow', () => bar.classList.remove('on'));
})();
