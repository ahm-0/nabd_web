(() => {
  'use strict';
  const $ = s => document.querySelector(s), SECS = window.SCI2_SECTIONS || [], KEY = 'nabd_sci2';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const snd = n => { if (window.nabdSound) window.nabdSound.play(n); };
  const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch { /* */ } };
  const fresh = () => ({ done: {} });            // done[id] = نجوم 1..3
  let st = (() => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.done ? o : fresh(); } catch { return fresh(); } })();
  const FREE = 10;   // أول 10 مراحل مجانية في كل قسم
  let isPro = false; try { isPro = localStorage.getItem('nabd_en_pro') === '1'; } catch { /* */ }
  const setPro = v => { isPro = !!v; try { localStorage.setItem('nabd_en_pro', v ? '1' : '0'); } catch { /* */ } };
  const PRO = { title: 'نبض التفوق PRO', tagline: 'افتح كل مراحل مخططات العلوم دون حدود', price: '2 دولار', pay: 'شام كاش', whatsapp: '963956783552', whatsappShow: '+963956783552',
    about: [['🎓', 'قسم البكالوريا العلمي', 'يحوي كافة رسمات كتاب العلوم للبكالوريا العلمي: الجهاز العصبي والحواس والغدد الصم والفيروسات والنباتات والتكاثر والجنين، كل رسمة مرحلة تسمّي أجزاءها بنفسك.'], ['🧠', 'تدرّب على الرسمات كما في الامتحان', 'الرسمة تظهر بأرقام فقط، وتكتب اسم كل رقم، مع تلميحات ومحاولات محدودة لتثبّت المعلومة.'], ['📘', 'قسم التاسع', 'سيضاف قريباً ضمن الاشتراك نفسه.']],
    perks: ['فتح كل مراحل مخططات العلوم في كل الأقسام', 'تسمية الأجزاء بالكتابة مع تلميح وحل ومحاولات محدودة', 'نجوم لكل مرحلة وتتبّع تقدّمك على حسابك', 'نقاط تُضاف إلى لوحة الشرف عند إكمال كل رسمة', 'الاشتراك نفسه يفتح مراحل تعلّم الإنكليزية أيضاً'],
    how: 'تكلفة تفعيل PRO هي 2 دولار فقط. يمكنك الدفع عن طريق شام كاش، ثم تواصل مع المطور عبر واتساب لطلب كود التفعيل، وأدخله في الخانة أدناه لتفعيل PRO.' };
  const toast = m => { const t = document.createElement('div'); t.className = 's2-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
  let syncUid = null, tmr = 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } clearTimeout(tmr); if (syncUid) tmr = setTimeout(push, 1200); };
  async function push() { const c = window.nabdSupabase; if (!c || !syncUid) return; try { await c.rpc('progress_save', { p_key: 'sci', p_data: st }); } catch { /* */ } }
  (async () => {
    const c = window.nabdSupabase; if (!c || !c.auth) return;
    try {
      const { data: ss } = await c.auth.getSession(), uid = ss && ss.session && ss.session.user && ss.session.user.id; if (!uid) return;
      const { data: srv, error } = await c.rpc('progress_get', { p_key: 'sci' }); if (error) return;
      let last = null; try { last = localStorage.getItem('nabd_sci_uid'); } catch { /* */ }
      const base = !last || last === uid ? st : fresh(), o = fresh(), a = base.done || {}, b = (srv && srv.done) || {};
      new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { o.done[k] = Math.max(a[k] || 0, b[k] || 0); });
      st = o; try { localStorage.setItem('nabd_sci_uid', uid); } catch { /* */ }
      syncUid = uid; save(); push(); render();
    } catch { /* */ }
  })();

  (async () => { const c = window.nabdSupabase; if (!c) return; try { const { data, error } = await c.rpc('pro_status'); if (!error && typeof data === 'boolean' && data !== isPro) { setPro(data); render(); } } catch { /* */ } })();

  /* مطابقة الأسماء العربية */
  const norm = s => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^ء-يa-z0-9 ]/gi, ' ').toLowerCase().split(/\s+/).filter(Boolean).map(w => w.length > 3 && w.startsWith('ال') ? w.slice(2) : w).join(' ');
  function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  function match(input, ans) {
    const x = norm(input); if (!x) return false;
    return String(ans).split('|').some(alt => { const y = norm(alt); if (x === y) return true; const tol = y.length >= 12 ? 2 : y.length >= 5 ? 1 : 0; return tol && Math.abs(x.length - y.length) <= tol && lev(x, y) <= tol; });
  }
  const show1 = a => String(a).split('|')[0];

  let tab = 'sci', sec = null, L = null;
  const all = () => SECS.flatMap(s => s.items), totalStars = () => Object.values(st.done).reduce((a, b) => a + b, 0);
  const TABS = [['sci', 'بكالوريا علمي'], ['nine', 'تاسع'], ['pro', 'PRO']];
  function render() {
    $('#s2Tabs').innerHTML = TABS.map(([k, n]) => `<button type="button" class="s2-tab ${tab === k ? 'on' : ''} ${k === 'pro' ? 'gold' : ''}" data-tab="${k}">${k === 'pro' ? '<i class="fa-solid fa-crown"></i> ' : ''}${n}</button>`).join('');
    const stats = $('#s2Stats'), v = $('#s2View');
    if (tab === 'sci') {
      stats.hidden = false; const n = all().length, d = Object.keys(st.done).filter(k => all().some(x => x.id === k)).length;
      stats.innerHTML = `<div class="s2-st"><i>✅</i><b>${d} / ${n}</b><small>رسمة محلولة</small></div><div class="s2-st"><i>⭐</i><b>${totalStars()}</b><small>نجمة</small></div><div class="s2-st"><i>🎯</i><b>${n ? Math.round(d / n * 100) : 0}%</b><small>الإنجاز</small></div>`;
      $('#s2Sub').textContent = sec ? sec.title : 'بكالوريا علمي · اختر القسم';
      v.innerHTML = sec ? secView(sec) : secList();
    } else if (tab === 'nine') {
      stats.hidden = true; $('#s2Sub').textContent = 'الصف التاسع';
      v.innerHTML = '<div class="s2-soon"><div style="font-size:54px">📘</div><h3>مخططات التاسع</h3><p>قيد الإضافة، ستظهر رسومات كتاب التاسع هنا قريباً.</p></div>';
    } else {
      stats.hidden = true; $('#s2Sub').textContent = 'اشتراك PRO'; v.innerHTML = proView(); bindPro();
    }
  }
  function proView() {
    const wa = 'https://wa.me/' + PRO.whatsapp + '?text=' + encodeURIComponent('مرحباً، أريد كود تفعيل PRO لتطبيق نبض التفوق');
    return `<div class="s2-pw"><div class="pro-hero"><div class="pro-crown">👑</div><h2>${esc(PRO.title)}</h2><p>${esc(PRO.tagline)}</p>${isPro ? '<span class="pro-on">✓ PRO مفعّل على حسابك</span>' : ''}</div>
      ${PRO.about.map(([ic, t, d]) => `<div class="pro-box pro-sec"><span>${ic}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`).join('')}
      <div class="pro-box"><b>ماذا تحصل عليه؟</b><ul>${PRO.perks.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="pro-box"><b>تكلفة التفعيل: ${esc(PRO.price)}</b><p>الدفع عن طريق <b>${esc(PRO.pay)}</b></p><p>${esc(PRO.how)}</p>
        <a class="pro-wa" href="${wa}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> اطلب كود التفعيل عبر واتساب</a><p dir="ltr" class="pro-num">${esc(PRO.whatsappShow)}</p></div>
      ${isPro ? '' : `<div class="pro-box pro-pay"><b>الدفع عبر شام كاش</b><img class="pro-qr" src="shamcash-qr.jpg" alt="باركود حساب شام كاش" width="260" loading="lazy"><button type="button" class="pro-save" id="proSave"><i class="fa-solid fa-download"></i> حفظ الصورة في المعرض</button>
        <b style="margin-top:14px;display:block">خطوات تفعيل مخططات العلوم PRO</b><ol class="pro-steps"><li>احفظ صورة حساب شام كاش أو خذ لقطة شاشة للباركود أعلاه.</li><li>افتح تطبيق شام كاش وحوّل مبلغ <b>2 دولار</b> عبر الباركود أعلاه.</li><li>تواصل مع المشرف عبر واتساب وشارك إشعار التحويل للحصول على رمز تفعيل PRO.</li><li>أدخل الرمز في الخانة أدناه ثم اضغط «تفعيل».</li></ol></div>
      <div class="pro-box"><b>لديك كود تفعيل؟</b><div class="pro-code"><input id="proCode" type="text" inputmode="latin" autocomplete="off" autocapitalize="characters" placeholder="أدخل الكود هنا" dir="ltr"><button type="button" id="proGo">تفعيل</button></div><p id="proMsg" class="pro-msg"></p></div>`}</div>`;
  }
  function bindPro() {
    const go = $('#proGo'); if (go) go.onclick = redeem;
    const sv = $('#proSave'); if (sv) sv.onclick = async () => {
      try { const r = await fetch('shamcash-qr.jpg'), b = await r.blob(), f = new File([b], 'shamcash-nabd.jpg', { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'باركود شام كاش' }); return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'shamcash-nabd.jpg'; document.body.appendChild(a); a.click(); a.remove(); toast('تم حفظ الصورة');
      } catch (e) { if (!e || e.name !== 'AbortError') toast('اضغط مطولاً على الصورة ثم اختر «حفظ الصورة»'); } };
  }
  async function redeem() {
    const inp = $('#proCode'), msg = $('#proMsg'), code = (inp.value || '').trim(), c = window.nabdSupabase;
    if (code.length < 6) { msg.textContent = 'أدخل الكود كاملاً'; msg.className = 'pro-msg bad'; return; }
    if (!c) { msg.textContent = 'تعذر الاتصال، تأكد من الإنترنت وسجّل الدخول'; msg.className = 'pro-msg bad'; return; }
    msg.textContent = 'جارٍ التفعيل…'; msg.className = 'pro-msg';
    try { const { error } = await c.rpc('pro_redeem', { p_code: code }); if (error) throw error; setPro(true); snd('success'); render(); toast('تم تفعيل PRO 🎉'); }
    catch (e) { msg.textContent = /invalid_code/.test(String(e && e.message)) ? 'الكود غير صحيح أو مستخدم سابقاً' : /not_authenticated/.test(String(e && e.message)) ? 'سجّل الدخول أولاً' : 'تعذر التفعيل، حاول لاحقاً'; msg.className = 'pro-msg bad'; snd('error'); }
  }
  function secList() {
    return '<div class="s2-secs">' + SECS.map(s => { const d = s.items.filter(x => st.done[x.id]).length, p = s.items.length ? Math.round(d / s.items.length * 100) : 0; return `<button type="button" class="s2-sec" data-sec="${s.id}" style="--c:${s.color}"><span class="s2-sec-i">${s.icon}</span><span class="s2-sec-t"><b>${esc(s.title)}</b><small>${d} / ${s.items.length} رسمة</small><span class="s2-bar2"><i style="width:${p}%"></i></span></span><i class="fa-solid fa-chevron-left"></i></button>`; }).join('') + '</div>';
  }
  function secView(s) {
    const nxt = s.items.findIndex((x, j) => !st.done[x.id] && (j < FREE || isPro)), d = s.items.length - s.items.filter(x => !st.done[x.id]).length;
    return `<div class="s2-head"><button type="button" data-back="1"><i class="fa-solid fa-arrow-right"></i> الأقسام</button><b>${s.icon} ${esc(s.title)}</b></div><div class="s2-prog" style="--c:${s.color}"><span>${d} / ${s.items.length} مرحلة</span><span class="s2-bar2"><i style="width:${Math.round(d / s.items.length * 100)}%"></i></span></div><div class="s2-path" style="--c:${s.color}">` + s.items.map((it, i) => { const k = st.done[it.id] || 0, lk = i >= FREE && !isPro; return (i === FREE && !isPro ? `<button type="button" class="s2-prob" data-pro="1"><span>👑</span><b>PRO · باقي المراحل</b><small>فعّل PRO لفتح ${s.items.length - FREE} مرحلة</small><span class="s2-probtn">فعّل PRO</span></button>` : '') + `<button type="button" class="s2-st2 ${k ? 'done' : ''} ${i === nxt && !lk ? 'next' : ''} ${lk ? 'lock' : ''}" ${lk ? 'data-pro="1"' : ''} data-i="${i}"><span class="s2-node">${lk ? '<i class="fa-solid fa-lock"></i>' : k ? '✓' : i + 1}</span><span class="s2-sti"><small>المرحلة ${i + 1}${i === nxt && !lk ? ' · ابدأ من هنا' : ''}${lk ? ' · PRO' : ''}</small><b>${esc(it.title)}</b><small>${it.ans.length} أجزاء</small></span><span class="s2-stars">${[1, 2, 3].map(q => `<i class="${q <= k ? 'on' : ''}">★</i>`).join('')}</span></button>`; }).join('') + '</div>';
  }
  $('#s2Tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; sec = null; render(); } });
  $('#s2View').addEventListener('click', e => {
    if (e.target.closest('[data-pro]')) { tab = 'pro'; sec = null; render(); window.scrollTo(0, 0); return; }
    const s = e.target.closest('[data-sec]'); if (s) { sec = SECS.find(x => x.id === s.dataset.sec); render(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-back]')) { sec = null; render(); return; }
    const c = e.target.closest('[data-i]'); if (c && sec) open(sec, +c.dataset.i);
  });

  /* شاشة الحل */
  const ov = document.createElement('div'); ov.className = 's2-ov'; ov.hidden = true; document.body.appendChild(ov);
  const MAXTRY = 3, MAXHINT = 3;
  function open(s, i) {
    if (i >= FREE && !isPro) { tab = 'pro'; sec = null; render(); return; }
    const it = s.items[i]; L = { s, i, it, tries: 0, hints: 0, ok: new Set(), rev: new Set(), over: false };
    ov.hidden = false; document.body.style.overflow = 'hidden'; body();
  }
  function lives() { return '❤'.repeat(Math.max(0, MAXTRY - L.tries)) + '🤍'.repeat(Math.min(MAXTRY, L.tries)); }
  function body(msg, cls) {
    const it = L.it;
    ov.innerHTML = `<div class="s2-top"><button class="s2-x" type="button" data-a="x" aria-label="إغلاق">✕</button><b>${esc(it.title)}</b><span class="s2-lives" id="s2L">${lives()}</span></div>
      <div class="s2-body"><div class="s2-fix"><div class="s2-imgw" id="s2W"><img class="s2-img" src="${it.img}" alt="${esc(it.title)}"></div><button type="button" class="s2-zoom" data-a="zoom">🔍 تكبير الرسمة</button>${it.note ? `<div class="s2-note">ℹ️ ${esc(it.note)}</div>` : ''}</div><div class="s2-scroll"><div class="s2-rows">${it.ans.map((a, k) => `<div><div class="s2-row"><span class="s2-n">${k + 1}</span><input class="s2-in" data-k="${k}" type="text" inputmode="text" autocomplete="off" autocapitalize="off" placeholder="اسم الجزء رقم ${k + 1}" ${L.ok.has(k) || L.rev.has(k) || L.over ? 'readonly' : ''} value="${L.ok.has(k) || L.rev.has(k) ? esc(show1(a)) : ''}"></div><div class="s2-hintline" id="s2h${k}"></div></div>`).join('')}</div><div class="s2-msg ${cls || ''}" id="s2M">${msg || ''}</div></div></div>
      <div class="s2-foot"><button class="s2-btn s2-hint" type="button" data-a="hint" ${L.over ? 'disabled' : ''}>💡 تلميح (${MAXHINT - L.hints})</button><button class="s2-btn s2-chk" type="button" data-a="chk" ${L.over ? 'disabled' : ''}>تحقق</button><button class="s2-btn s2-sol" type="button" data-a="sol" ${L.over ? 'disabled' : ''}>الحل</button></div>`;
    ov.querySelectorAll('.s2-in').forEach(inp => { const k = +inp.dataset.k; if (L.ok.has(k)) inp.classList.add('ok'); if (L.rev.has(k)) inp.classList.add('rev'); });
  }
  function close() { ov.hidden = true; document.body.style.overflow = ''; L = null; render(); }
  function check() {
    if (L.over) return; const ins = [...ov.querySelectorAll('.s2-in')]; let right = 0, wrong = 0, empty = 0;
    ins.forEach(inp => { const k = +inp.dataset.k; if (L.ok.has(k) || L.rev.has(k)) return; const v = inp.value.trim(); if (!v) { empty++; inp.classList.remove('bad'); return; } if (match(v, L.it.ans[k])) { L.ok.add(k); inp.classList.remove('bad'); inp.classList.add('ok'); inp.readOnly = true; right++; } else { inp.classList.add('bad'); wrong++; } });
    if (L.ok.size + L.rev.size === L.it.ans.length) return finish(true);
    if (!wrong && !right) { $('#s2M').textContent = 'اكتب أسماء الأجزاء أولاً'; $('#s2M').className = 's2-msg bad'; return; }
    L.tries++; $('#s2L').textContent = lives(); snd(wrong ? 'error' : 'on'); vib(wrong ? [40, 30, 40] : 20);
    if (L.tries >= MAXTRY) { revealAll(); return finish(false); }
    $('#s2M').textContent = wrong ? `${right ? 'أصبت ' + right + ' وأخطأت ' + wrong : 'أخطأت ' + wrong}، تبقّى ${MAXTRY - L.tries} محاولات` : `أحسنت! أصبت ${right}، أكمل الباقي`; $('#s2M').className = 's2-msg ' + (wrong ? 'bad' : 'ok');
  }
  function revealAll() { L.it.ans.forEach((a, k) => { if (!L.ok.has(k)) L.rev.add(k); }); }
  function hint() {
    if (L.over) return; if (L.hints >= MAXHINT) { $('#s2M').textContent = 'استنفدت التلميحات'; $('#s2M').className = 's2-msg bad'; return; }
    const ins = [...ov.querySelectorAll('.s2-in')], pick = ins.find(i => { const k = +i.dataset.k; return !L.ok.has(k) && !L.rev.has(k) && !i.dataset.h; }); if (!pick) return;
    const k = +pick.dataset.k, a = show1(L.it.ans[k]), words = a.split(' '); pick.dataset.h = 1; L.hints++;
    $('#s2h' + k).textContent = '💡 ' + words.map(w => w.slice(0, 2) + '…').join(' ') + ` (${words.length} ${words.length > 1 ? 'كلمات' : 'كلمة'}، ${a.replace(/ /g, '').length} حرفاً)`;
    ov.querySelector('[data-a=hint]').textContent = `💡 تلميح (${MAXHINT - L.hints})`; snd('tap');
  }
  function solution() { if (L.over) return; revealAll(); finish(false); }
  async function finish(win) {
    L.over = true; const it = L.it, stars = !win ? 0 : (L.tries <= 1 && L.hints === 0 && L.rev.size === 0) ? 3 : (L.tries <= 2 && L.hints <= 1) ? 2 : 1;
    let pts = '', first = false;
    if (win) { first = !st.done[it.id]; st.done[it.id] = Math.max(st.done[it.id] || 0, stars); save(); const aw = window.nabdPoints && window.nabdPoints.award; const r = first && aw ? await aw('science_' + it.id) : 0; pts = r > 0 ? `+${r} نقطة أُضيفت للوحة الشرف 🏆` : r === -1 ? 'سجّل الدخول لتحصل على نقاط لوحة الشرف' : first ? 'وصلت للحد اليومي من النقاط' : 'أعدت الرسمة، النقاط تُمنح لأول إكمال فقط'; snd('success'); vib([40, 30, 80]); }
    else { snd('error'); }
    body(); const rows = it.ans.map((a, k) => `<div class="s2-row" style="margin:6px 0"><span class="s2-n">${k + 1}</span><b>${esc(show1(a))}</b></div>`).join('');
    ov.querySelector('.s2-foot').innerHTML = `<button class="s2-btn s2-chk" type="button" data-a="x">${win ? 'متابعة' : 'إغلاق'}</button>${!win ? '<button class="s2-btn s2-hint" type="button" data-a="again">أعد المحاولة</button>' : (L.s.items[L.i + 1] && (L.i + 1 < FREE || isPro) ? '<button class="s2-btn s2-hint" type="button" data-a="next">الرسمة التالية</button>' : '')}`;
    $('#s2M').className = 's2-msg ' + (win ? 'ok' : 'bad'); $('#s2M').innerHTML = (win ? `<div class="s2-done"><div class="big">${['', '🥉', '🥈', '🥇'][stars]}</div><b>أحسنت! أكملت الرسمة</b><div class="s2-stars">${[1, 2, 3].map(q => `<i class="${q <= stars ? 'on' : ''}">★</i>`).join('')}</div><p>${pts}</p></div>` : 'هذا هو الحل، راجعه ثم أعد المحاولة') + (win ? '' : `<div style="text-align:right;margin-top:10px">${rows}</div>`);
    ov.querySelector('.s2-scroll').scrollTop = 1e5;
  }
  ov.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'); if (!a || !L) return;
    switch (a.dataset.a) { case 'x': close(); break; case 'zoom': { const w = $('#s2W'); w.classList.toggle('z'); a.textContent = w.classList.contains('z') ? '🔍 تصغير الرسمة' : '🔍 تكبير الرسمة'; break; } case 'chk': check(); break; case 'hint': hint(); break; case 'sol': if (confirm('هل تريد رؤية الحل؟ لن تُحتسب الرسمة كمكتملة.')) solution(); break; case 'again': open(L.s, L.i); break; case 'next': open(L.s, L.i + 1); break; }
  });
  ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('s2-in')) { e.preventDefault(); check(); } });
  render();
})();
