/* شريط مستوى الطالب + نافذة «كيف تجمع النقاط؟» + مشاركة التطبيق */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const lvl = t => Math.floor(Math.sqrt(t / 30)) + 1, need = l => 30 * l * l;
  /* رتب المستويات: من البرونزي إلى «كونكر» وهي الأعلى. لكل رتبة لون وشعار خاص */
  const TIERS = [
    { k: 'bronze', n: 'برونزي', from: 1, c1: '#f0a56a', c2: '#a35a1f', glow: '#d98a4a' },
    { k: 'silver', n: 'فضي', from: 3, c1: '#f1f5fb', c2: '#8d9bb3', glow: '#b8c4d9' },
    { k: 'gold', n: 'ذهبي', from: 5, c1: '#ffe27a', c2: '#e39a0b', glow: '#f5b73b' },
    { k: 'plat', n: 'بلاتيني', from: 7, c1: '#aef3ee', c2: '#2aa6b5', glow: '#4fd6d0' },
    { k: 'diamond', n: 'ماسي', from: 10, c1: '#b6e3ff', c2: '#3b82f6', glow: '#5aaeff' },
    { k: 'elite', n: 'متفوق', from: 13, c1: '#d7b8ff', c2: '#7c3aed', glow: '#a875ff' },
    { k: 'master', n: 'مسيطر', from: 17, c1: '#ff9a8a', c2: '#dc2626', glow: '#ff5a4a' },
    { k: 'conq', n: 'كونكر', from: 22, c1: '#fff1a8', c2: '#ff3d81', glow: '#ffb02e' }
  ];
  const tierOf = l => { let r = TIERS[0]; for (const t of TIERS) if (l >= t.from) r = t; return r; };
  /* شعار مميز لكل رتبة (SVG) */
  const SHAPES = {
    bronze: '<path d="M32 6l20 7v16c0 14-8.5 23.5-20 29C20.500 52.500 12 43 12 29V13z"/><path class="in" d="M32 17l10 3.500v9c0 8-5 13.500-10 16.500-5-3-10-8.500-10-16.500v-9z"/>',
    silver: '<path d="M32 6l20 7v16c0 14-8.500 23.500-20 29C20.500 52.500 12 43 12 29V13z"/><path class="in" d="M32 15l3.500 8.500 9 .8-6.800 5.900 2.100 8.900L32 34.500l-7.800 4.600 2.100-8.900-6.800-5.900 9-.8z"/>',
    gold: '<path d="M32 5l7.500 15.500 17 2.300-12.400 11.900 3.100 16.900L32 43.500 16.800 51.600l3.100-16.900L7.500 22.800l17-2.300z"/><circle class="in" cx="32" cy="30" r="7"/>',
    plat: '<path d="M32 4l22 12.500v25L32 54 10 41.500v-25z"/><path class="in" d="M32 14l13 7.500v15L32 44l-13-7.500v-15z"/><path class="ln" d="M32 14v30M19 21.500l26 15M45 21.500l-26 15"/>',
    diamond: '<path d="M18 8h28l12 15-26 33L6 23z"/><path class="in" d="M6 23h52M24 8l-6 15 14 33 14-33-6-15"/>',
    elite: '<path d="M32 4l6 12 13-3-3 13 11 6-11 6 3 13-13-3-6 12-6-12-13 3 3-13-11-6 11-6-3-13 13 3z"/><circle class="in" cx="32" cy="29" r="9"/>',
    master: '<path d="M32 3c3 9 14 14 14 27 0 5-2 9-5 12 1-5-1-9-4-11 0 6-3 9-5 10 1-4 0-7-3-10-4 3-7 6-6 12-5-3-8-7-8-12C15 19 29 14 32 3z"/><path class="in" d="M32 26c4 4 7 7 7 12a7 7 0 01-14 0c0-5 3-8 7-12z"/>',
    conq: '<path d="M4 20l12 10 8-16 8 14 8-14 8 16 12-10-6 30H10z"/><rect class="in" x="10" y="52" width="44" height="6" rx="3"/><circle class="in" cx="32" cy="35" r="5"/>'
  };
  const emblem = (t, size) => `<svg class="emb emb-${t.k}" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><defs><linearGradient id="g_${t.k}${size}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.c1}"/><stop offset="1" stop-color="${t.c2}"/></linearGradient></defs><g fill="url(#g_${t.k}${size})" stroke="${t.c2}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round" class="shp">${SHAPES[t.k].replace(/class="in"/g, `fill="#fff" fill-opacity=".38" stroke="#fff" stroke-opacity=".7" stroke-width="1"`).replace(/class="ln"/g, 'fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.200"')}</g></svg>`;
  function paintLadder(cur) {
    const box = $('#pfLadder'); if (!box) return;
    box.innerHTML = TIERS.map(t => `<span class="lad ${t.k === cur.k ? 'on' : t.from > cur.from ? 'lock' : 'got'}" style="--tc:${t.glow}" title="${t.n} · من المستوى ${t.from}">${emblem(t, 28)}<small>${t.n}</small></span>`).join('');
  }
  const SHARE_TEXT = `🚀 تطبيق نبض التفوق – رفيقك الأول نحو النجاح!
هل أنت طالب تاسع، بكالوريا، أو جامعة؟ تطبيق نبض التفوق يجمع لك كل ما تحتاجه لتنظيم دراستك، متابعة عداد الامتحانات، التفاعل مع زملائك، والمنافسة على الصدارة!
📲 حمّل التطبيق الآن من متجر Google Play:
https://play.google.com/store/apps/details?id=com.nabdaltawafuq.app
🌐 أو إذا كان المتجر لا يعمل لديك، يمكنك التحميل مباشرة من موقعنا:
https://nabd0.github.io/app/`;
  const TASK_TEXT = {
    share_exam: `⏳ كم باقي على امتحاناتك؟ تابع عداد الامتحانات مباشرة في تطبيق نبض التفوق!
📲 حمّل التطبيق من Google Play:
https://play.google.com/store/apps/details?id=com.nabdaltawafuq.app
🌐 أو من موقعنا: https://nabd0.github.io/app/`,
    share_honor: `🏆 تنافس معي على لوحة الشرف في تطبيق نبض التفوق واجمع النقاط كل يوم!
📲 حمّل التطبيق من Google Play:
https://play.google.com/store/apps/details?id=com.nabdaltawafuq.app
🌐 أو من موقعنا: https://nabd0.github.io/app/`
  };
  const toast = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };
  async function loadLevel() {
    const c = window.nabdSupabase; if (!c) return;
    try {
      const { data: s } = await c.auth.getSession(); if (!s?.session) return;
      const { data } = await c.rpc('points_my_stats'); const m = Array.isArray(data) ? data[0] : data; const total = m?.total || 0, l = lvl(total), t = tierOf(l);
      const card = $('#pfLevel'); if (card) { card.dataset.tier = t.k; card.style.setProperty('--tc1', t.c1); card.style.setProperty('--tc2', t.c2); card.style.setProperty('--tg', t.glow); }
      $('#pfEmblem').innerHTML = emblem(t, 64) + `<b class="lv">${l}</b>`; $('#pfLvlNum').textContent = l;
      $('#pfTier').textContent = t.n; $('#pfLvlName').textContent = `المستوى ${l}`;
      $('#pfLvlPts').textContent = `${total} نقطة` + (m?.rank ? ` · الترتيب #${m.rank}` : '');
      const lo = need(l - 1), hi = need(l); $('#pfLvlBar').style.width = Math.min(100, ((total - lo) / (hi - lo)) * 100) + '%';
      $('#pfBarL').textContent = l; $('#pfBarR').textContent = l + 1;
      const nt = TIERS.find(x => x.from > l);
      $('#pfLvlNext').textContent = `باقي ${hi - total} نقطة للمستوى ${l + 1}` + (nt ? ` · رتبة ${nt.n} عند المستوى ${nt.from}` : ' · أنت في أعلى رتبة 👑');
      paintLadder(t);
    } catch { /* صامت */ }
  }
  /* صورة بطاقة التطبيق للمشاركة (نفس آلية مشاركة عداد الامتحان) */
  const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Arabic",Tahoma,Arial,sans-serif';
  async function cardDataUrl() {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1080; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 1080, 1080); g.addColorStop(0, '#071324'); g.addColorStop(1, '#1b3a8a'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1080);
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff';
    try { const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'assets/exam-card/emblem.webp'; }); x.drawImage(img, 390, 150, 300, 300); } catch { /* بدون شعار */ }
    x.font = `800 96px ${FONT}`; x.fillText('نبض التفوق', 540, 580);
    x.font = `600 46px ${FONT}`; x.fillStyle = '#cfe0ff'; x.fillText('رفيقك الأول نحو النجاح', 540, 660);
    x.font = `500 40px ${FONT}`; x.fillText('عداد الامتحانات • التفاعل • المنافسة على الصدارة', 540, 745);
    x.fillStyle = '#f59e0b'; x.beginPath(); x.roundRect(210, 840, 660, 110, 55); x.fill();
    x.fillStyle = '#2a1a00'; x.font = `800 44px ${FONT}`; x.fillText('حمّل الآن من Google Play', 540, 910);
    return cv.toDataURL('image/png');
  }
  const cap_ = n => window.Capacitor?.Plugins?.[n] || null;
  async function shareApp(fromTask, txt = SHARE_TEXT) {
    const P = fromTask ? null : window.nabdPoints, A = window.NabdAndroid;
    try {
      if (A?.shareText) { const w = P?.awardOnShareLeave('app_share'); try { await A.shareText(txt); } catch { w?.cancel(); } return; }
      if (A?.shareImage) { const w = P?.awardOnShareLeave('app_share'); try { await A.shareImage(await cardDataUrl(), 'نبض التفوق', txt); } catch { w?.cancel(); } return; }
      const shareP = cap_('Share'), fs = cap_('Filesystem');
      if (window.Capacitor?.isNativePlatform?.() && shareP?.share) {
        const w = P?.awardOnShareLeave('app_share');
        try {
          if (fs?.writeFile) { const d = await cardDataUrl(); const saved = await fs.writeFile({ path: `nabd-app-${Date.now()}.png`, data: d.split(',')[1], directory: 'CACHE', recursive: true }); if (saved?.uri) { await shareP.share({ title: 'نبض التفوق', text: txt, files: [saved.uri], dialogTitle: 'مشاركة التطبيق' }); return; } }
          await shareP.share({ title: 'نبض التفوق', text: txt, dialogTitle: 'مشاركة التطبيق' });
        } catch { w?.cancel(); }
        return;
      }
      if (navigator.share) {
        try {
          const blob = await (await fetch(await cardDataUrl())).blob(); const file = new File([blob], 'nabd-app.png', { type: 'image/png' });
          if (navigator.canShare?.({ files: [file] })) await navigator.share({ title: 'نبض التفوق', text: txt, files: [file] }); else await navigator.share({ title: 'نبض التفوق', text: txt });
          P?.award('app_share');
        } catch { /* إلغاء المشاركة = لا نقاط */ }
        return;
      }
    } catch { /* تابع للنسخ */ }
    try { await navigator.clipboard.writeText(txt); toast('تم نسخ نص المشاركة، الصقه في أي تطبيق.'); } catch { toast('تعذر فتح المشاركة.'); }
  }
  function openHow() {
    const modal = $('#modalContent'), backdrop = $('#modalBackdrop'); if (!modal || !backdrop) return;
    modal.innerHTML = `<div class="modal-head"><div><span class="eyebrow">النقاط</span><h3>كيف تجمع النقاط؟</h3></div><button class="close-modal" aria-label="إغلاق">×</button></div>
      <div class="pts-sheet"><p class="pts-sub">اضغط على أي مهمة لتنتقل إليها مباشرة:</p>
      <section class="pt-how"><div class="pt-how-grid-wrap"><div class="pt-how-grid"><a href="chat.html"><i class="fa-solid fa-comments"></i> المشاركة في الدردشة العامة <em>+1</em></a><a href="chat.html"><i class="fa-solid fa-heart"></i> التفاعل في الدردشة <em>+1</em></a><a href="news.html"><i class="fa-solid fa-message"></i> التعليق على منشورات الأخبار <em>+3</em></a><a href="news.html"><i class="fa-solid fa-thumbs-up"></i> التفاعل مع منشورات الأخبار <em>+1</em></a><a href="exam-countdown.html"><i class="fa-solid fa-share-nodes"></i> مشاركة عداد الامتحان <em>+10</em></a><a href="tests.html"><i class="fa-solid fa-clipboard-check"></i> إنهاء اختبار <em>+10</em></a><a href="index.html"><i class="fa-solid fa-door-open"></i> فتح التطبيق يوميًا <em>+5</em></a></div></div><a class="pts-big" href="#" id="ptsShareBig"><i class="fa-solid fa-share-nodes"></i><span><b>المساهمة في نشر التطبيق:</b> شارك رابط تحميل التطبيق في 10 مجموعات واتساب + مع 10 من أصدقائك + في 10 قنوات تليجرام، لتحصل على <em>+50 نقطة</em> (بشرط أن تجذب هذه المشاركات عمليات تحميل فعلية للتطبيق).</span></a></section><button type="button" class="pts-share" id="ptsShareApp"><i class="fa-solid fa-share-nodes"></i> مشاركة التطبيق</button></div>`;
    document.body.classList.add('sheet-open'); backdrop.classList.add('show');
    $('#ptsShareApp')?.addEventListener('click', () => shareApp());
    $('#ptsShareBig')?.addEventListener('click', e => { e.preventDefault(); shareApp(); });
  }

  /* ───────── المهام اليومية: مهمتان تتجددان عند منتصف الليل بتوقيت دمشق، ومكافأتها تُمنح مرة واحدة من الخادم ───────── */
  let tasks = [], tick = null;
  /* علم محلي: خرج المستخدم من التطبيق (left) ثم عاد (ret) — يخصّ مهمة ويومها */
  const fkey = (t, n) => 'nabd_task_' + n + '_' + t.task_key + '_' + String(t.next_reset || '').slice(0, 10);
  const flag = (t, n) => { try { return localStorage.getItem(fkey(t, n)) === '1'; } catch { return false; } };
  const setFlag = (t, n) => { try { localStorage.setItem(fkey(t, n), '1'); } catch { /* تجاهل */ } };
  const clearFlags = t => { try { localStorage.removeItem(fkey(t, 'left')); localStorage.removeItem(fkey(t, 'ret')); } catch { /* تجاهل */ } };
  const fmtLeft = ms => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return [h, m, s].map(n => String(n).padStart(2, '0')).join(':'); };
  const esc = x => String(x ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function paintTasks() {
    const box = $('#pfTasks'), list = $('#pfTasksList'); if (!box || !list) return;
    if (!tasks.length) { box.hidden = true; return; }
    box.hidden = false;
    list.innerHTML = tasks.map(t => {
      const done = t.claimed, ready = !done && t.started && (t.verify ? t.verified : flag(t, 'ret'));
      const pending = !done && t.started && !ready;
      const btn = done ? '<button type="button" disabled>مكتملة ✅</button>' : pending ? `<button type="button" class="pend" data-start="${esc(t.task_key)}">${t.verify ? 'اذهب للمهمة' : 'أكمل المهمة ثم عد'}</button>` : ready ? `<button type="button" class="claim" data-claim="${esc(t.task_key)}">استلم +${t.points}</button>` : `<button type="button" data-start="${esc(t.task_key)}">ابدأ</button>`;
      return `<div class="pf-task ${done ? 'done' : ''}"><span class="ti"><i class="${esc(/(^| )fa-(brands|solid|regular) /.test(t.icon) ? t.icon : 'fa-solid ' + t.icon)}"></i></span><span class="tt"><b>${esc(t.title)}</b><small>+${t.points} نقطة</small></span>${btn}</div>`;
    }).join('');
    updateTimer();
  }
  function updateTimer() {
    const el = $('#pfTasksTimer'); const reset = tasks[0]?.next_reset; if (!el || !reset) return;
    const left = new Date(reset) - Date.now();
    if (left <= 0) { el.textContent = 'تتجدد الآن…'; clearInterval(tick); tick = null; setTimeout(loadTasks, 1500); return; }
    el.textContent = 'تتجدد بعد ' + fmtLeft(left);
  }
  async function loadTasks() {
    const c = window.nabdSupabase; if (!c || !$('#pfTasks')) return;
    try {
      const { data: s } = await c.auth.getSession(); if (!s?.session) return;
      const { data, error } = await c.rpc('daily_tasks_today'); if (error || !Array.isArray(data)) return;
      tasks = data; paintTasks();
      clearInterval(tick); tick = setInterval(updateTimer, 1000);
    } catch { /* صامت */ }
  }
  /* تعليم أن المستخدم فتح المهمة (يشترط الخادم مرور ثوانٍ قبل الاستلام) ثم فتح الرابط/المشاركة */
  async function startTask(key) {
    const c = window.nabdSupabase, t = tasks.find(x => x.task_key === key); if (!c || !t) return;
    try { await c.rpc('daily_task_start', { p_key: key }); } catch { /* يعاد */ }
    t.started = true; clearFlags(t); sessionStorage.setItem('nabd_task_open', key); paintTasks();
    if (t.verify && t.url) { location.href = t.url; return; }
    if (t.kind === 'share') { await shareApp(true, TASK_TEXT[key] || SHARE_TEXT); return; }
    if (t.url) { try { window.open(t.url, '_blank', 'noopener'); } catch { location.href = t.url; } }
  }
  async function claimTask(key, btn) {
    const c = window.nabdSupabase, t = tasks.find(x => x.task_key === key); if (!c || !t) return;
    if (btn) btn.disabled = true;
    try {
      const { data, error } = await c.rpc('daily_task_claim', { p_key: key });
      if (error) { if (/too early/.test(error.message || '')) { toast('أكمل المهمة أولاً ثم عد لاستلام النقاط.'); } else toast('تعذر استلام النقاط الآن.'); if (btn) btn.disabled = false; return; }
      const r = Array.isArray(data) ? data[0] : data;
      t.claimed = true; paintTasks();
      if (r?.awarded) toast(`+${r.awarded} نقطة 🎉`);
      loadLevel(); /* تحديث شريط المستوى فوراً */
    } catch { toast('تعذر استلام النقاط الآن.'); if (btn) btn.disabled = false; }
  }
  document.addEventListener('click', e => {
    const st = e.target.closest('[data-start]'); if (st) { void startTask(st.dataset.start); return; }
    const cl = e.target.closest('[data-claim]'); if (cl) void claimTask(cl.dataset.claim, cl);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { tasks.forEach(t => { if (t.started && !t.claimed && !t.verify) setFlag(t, 'left'); }); return; }
    if (!tasks.length) return;
    tasks.forEach(t => { if (t.started && !t.claimed && !t.verify && flag(t, 'left')) setFlag(t, 'ret'); });
    if (tasks.some(t => t.verify && t.started && !t.claimed)) void loadTasks(); else { paintTasks(); updateTimer(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('#pfHowPoints')) openHow(); });
  { const go = () => { loadLevel(); loadTasks(); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); }
})();
