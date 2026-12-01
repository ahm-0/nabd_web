/* مختبر التخصصات: مواقع وأدوات تفاعلية حسب التخصص الجامعي تُفتح داخل التطبيق */
(() => {
  'use strict';
  const SPEC = {
    medicine: ['الطب البشري', 'fa-user-doctor', '#ef4444', '#f97316'],
    dentistry: ['طب الأسنان', 'fa-tooth', '#06b6d4', '#3b82f6'],
    pharmacy: ['الصيدلة', 'fa-pills', '#10b981', '#14b8a6'],
    engineering: ['الهندسة', 'fa-gears', '#f59e0b', '#ef4444'],
    it: ['المعلوماتية والبرمجة', 'fa-laptop-code', '#6366f1', '#8b5cf6'],
    geography: ['الجغرافيا', 'fa-earth-asia', '#22c55e', '#0ea5e9'],
    science: ['العلوم', 'fa-flask', '#a855f7', '#ec4899'],
    math: ['الرياضيات', 'fa-square-root-variable', '#3b82f6', '#6366f1'],
    architecture: ['العمارة', 'fa-building', '#d97706', '#b45309'],
    general: ['عام', 'fa-layer-group', '#64748b', '#475569']
  };
  const KEY = 'nabd_uni_labs_v1';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BUILT = (window.LAB_MODELS || []).map(m => ({ id: 'b:' + m.id, mid: m.id, title: m.title, description: m.desc, icon: m.icon, c1: m.c1, c2: m.c2, specs: m.specs || [], kind: m.kind === '2d' ? '2D' : '3D' }));
  let rows = [], cur = 'all', viewer = null;
  try { rows = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch { rows = []; }

  function chips() {
    const present = Object.keys(SPEC).filter(k => rows.some(r => r.specialty === k) || BUILT.some(b => b.specs.includes(k)));
    $('#ulChips').innerHTML = ['all', ...present].map(k => `<button type="button" class="ul-chip ${k === cur ? 'on' : ''}" data-k="${k}"><i class="fa-solid ${k === 'all' ? 'fa-border-all' : SPEC[k][1]}"></i>${k === 'all' ? 'الكل' : SPEC[k][0]}</button>`).join('');
  }
  function cards() {
    const list = rows.filter(r => cur === 'all' || r.specialty === cur);
    const own = BUILT.filter(b => cur === 'all' || b.specs.includes(cur)).map(b => `<a class="ul-card ul-own" href="lab3d.html?m=${esc(b.mid)}"><span class="ul-ico" style="--c1:${b.c1};--c2:${b.c2}"><i class="fa-solid ${esc(b.icon)}"></i></span><span class="ul-txt"><b>${esc(b.title)}</b><small>${esc(b.description)}</small><span class="ul-tag">من تصميم نبض التفوق · ${b.kind} تفاعلي</span></span></a>`).join('');
    $('#ulGrid').innerHTML = own + (list.length ? list.map(r => { const s = SPEC[r.specialty] || SPEC.general; return `<button type="button" class="ul-card" data-id="${esc(r.id)}"><span class="ul-ico" style="--c1:${s[2]};--c2:${s[3]}"><i class="fa-solid ${esc(r.icon || s[1])}"></i></span><span class="ul-txt"><b>${esc(r.title)}</b>${r.description ? `<small>${esc(r.description)}</small>` : ''}<span class="ul-tag">${s[0]} · ${r.open_mode === 'browser' ? 'يُفتح بنافذة مستقلة' : 'يُفتح داخل التطبيق'}</span></span></button>`; }).join('') : (own ? '' : '<div class="ul-empty">لا توجد أدوات في هذا التخصص بعد.</div>'));
  }
  function render() { chips(); cards(); }

  function openExternal(url) {
    try { const B = window.Capacitor?.Plugins?.Browser; if (B?.open) return B.open({ url }); } catch { /* تجاهل */ }
    window.open(url, '_blank', 'noopener');
  }
  function closeViewer(fromPop) {
    if (!viewer) return; viewer.remove(); viewer = null; document.documentElement.style.overflow = '';
    if (!fromPop && history.state?.ulv) history.back();
  }
  function openTool(r) {
    if (r.open_mode === 'browser') return openExternal(r.url);
    closeViewer();
    const v = document.createElement('div'); v.className = 'ul-viewer'; viewer = v;
    v.innerHTML = `<div class="ul-vbar"><button type="button" data-a="close" aria-label="رجوع"><i class="fa-solid fa-arrow-right"></i></button><b>${esc(r.title)}</b><button type="button" data-a="reload" aria-label="إعادة تحميل"><i class="fa-solid fa-rotate-right"></i></button><button type="button" data-a="ext" aria-label="فتح في نافذة مستقلة"><i class="fa-solid fa-up-right-from-square"></i></button></div><div class="ul-vframe"><iframe title="${esc(r.title)}" allow="fullscreen; xr-spatial-tracking; accelerometer; gyroscope; clipboard-write; autoplay" allowfullscreen referrerpolicy="no-referrer-when-downgrade" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-modals allow-downloads"></iframe><div class="ul-vload"><div class="ul-spin"></div><span>جارٍ فتح ${esc(r.title)}...</span></div><div class="ul-vhint" hidden><i class="fa-solid fa-circle-info"></i><span>إن لم يظهر الموقع فقد يمنع الفتح داخل التطبيق.</span><button type="button" data-a="ext">فتح بنافذة مستقلة</button></div></div>`;
    document.body.appendChild(v); document.documentElement.style.overflow = 'hidden';
    const fr = v.querySelector('iframe'), load = v.querySelector('.ul-vload'), hint = v.querySelector('.ul-vhint');
    const t = setTimeout(() => { hint.hidden = false; }, 9000);
    fr.addEventListener('load', () => { load.hidden = true; clearTimeout(t); setTimeout(() => { hint.hidden = false; }, 2500); setTimeout(() => { hint.hidden = true; }, 9000); });
    fr.src = r.url;
    try { history.pushState({ ulv: 1 }, ''); } catch { /* تجاهل */ }
    v.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'close') closeViewer();
      else if (b.dataset.a === 'ext') openExternal(r.url);
      else if (b.dataset.a === 'reload') { load.hidden = false; hint.hidden = true; fr.src = r.url; }
    });
  }
  window.addEventListener('popstate', () => closeViewer(true));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeViewer(); });
  document.addEventListener('click', e => {
    const c = e.target.closest('.ul-chip'); if (c) { cur = c.dataset.k; render(); return; }
    const k = e.target.closest('.ul-card'); if (k) { const r = rows.find(x => x.id === k.dataset.id); if (r) openTool(r); }
  });

  render();
  const start = () => {
    const c = window.nabdSupabase; if (!c) { if (!rows.length) $('#ulGrid').innerHTML = '<div class="ul-empty">تعذر التحميل. تحقق من الاتصال.</div>'; return; }
    c.rpc('uni_labs_list').then(r => {
      if (r.error || !Array.isArray(r.data)) { if (!rows.length) $('#ulGrid').innerHTML = '<div class="ul-empty">تعذر التحميل. تحقق من الاتصال.</div>'; return; }
      rows = r.data; try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch { /* تجاهل */ }
      if (cur !== 'all' && !rows.some(x => x.specialty === cur)) cur = 'all'; render();
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
