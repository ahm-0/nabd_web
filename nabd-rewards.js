/* مكافآت المستويات: واجهة التقدم والجوائز + تطبيق الألقاب والإطارات وألوان الفقاعات في كل مكان */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), c = () => window.nabdSupabase;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  const lvl = t => Math.floor(Math.sqrt(t / 30)) + 1, needFor = l => 30 * (l - 1) * (l - 1);
  const cache = new Map(), pending = new Set(); let timer = null, myId = null;

  /* ---------- تطبيق المكافآت على الصفحة ---------- */
  async function fetchFor(ids) {
    const need = ids.filter(i => !cache.has(i) && !pending.has(i)); if (!need.length || !c()) return;
    need.forEach(i => pending.add(i));
    try {
      const { data } = await c().rpc('rewards_for_users', { p_user_ids: need });
      need.forEach(i => cache.set(i, null)); (data || []).forEach(r => cache.set(r.user_id, r));
    } catch { need.forEach(i => cache.set(i, null)); }
    need.forEach(i => pending.delete(i));
  }
  const chip = r => r && r.title ? `<em class="ttl ${esc(r.title)}" data-ttl>${esc(r.title_name || '')}</em>` : '';
  function paint() {
    const ids = new Set(), mark = (el, id) => { if (id) ids.add(id); return id; };
    const items = [];
    document.querySelectorAll('.av[data-av]').forEach(el => items.push(['av', el, el.dataset.av]));
    document.querySelectorAll('.row[data-sid]').forEach(el => items.push(['row', el, el.dataset.sid]));
    document.querySelectorAll('.pt-row[data-uid]').forEach(el => items.push(['pt', el, el.dataset.uid]));
    if (myId) { const pa = document.getElementById('profileAvatar'); if (pa) items.push(['me', pa, myId]); }
    items.forEach(([, , id]) => mark(0, id));
    fetchFor([...ids]).then(() => {
      items.forEach(([k, el, id]) => {
        const r = cache.get(id); if (!r) return;
        const apply = (node, cls, pre) => { if (!node) return; [...node.classList].filter(x => x.startsWith(pre)).forEach(x => node.classList.remove(x)); if (cls) node.classList.add(pre + cls); };
        if (k === 'av') apply(el, r.frame, 'fr-');
        else if (k === 'row') { apply($('.bubble', el), r.bubble, 'bb-'); const w = $('.who-name', el); if (w && !w.querySelector('[data-ttl]') && r.title) w.insertAdjacentHTML('beforeend', chip(r)); }
        else if (k === 'pt') { apply($('.pt-av', el), r.frame, 'fr-'); const b = $('.nm b', el); if (b && !b.querySelector('[data-ttl]') && r.title) b.insertAdjacentHTML('beforeend', chip(r)); }
        else if (k === 'me') { apply(el, r.frame, 'fr-'); const n = document.getElementById('profileName'); if (n && !n.querySelector('[data-ttl]') && r.title) n.insertAdjacentHTML('beforeend', chip(r)); }
      });
    });
  }
  const schedule = () => { clearTimeout(timer); timer = setTimeout(paint, 160); };
  async function init() {
    try { const { data } = await c().auth.getSession(); myId = data && data.session && data.session.user.id; } catch { /* تجاهل */ }
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    schedule();
  }

  /* ---------- واجهة المكافآت: بطاقة المستوى + بطاقات مكافآت قابلة للسحب (مسار أساسي / مكافآت النخبة) ---------- */
  let ov = null, sh = null, cat = [], me = null, claims = {}, isPro = false, track = 'free', sheetId = null, busy = false, toastT = null;
  const KIND = { title: 'لقب', bubble: 'فقاعة', frame: 'إطار', code: 'كود' };
  const TIERS = [[1, 'المبتدئ'], [3, 'المجتهد'], [5, 'المثابر'], [8, 'المتميّز'], [10, 'الماسي'], [13, 'النخبة'], [17, 'القمة'], [20, 'الأسطورة']];
  const tierOf = l => TIERS.filter(t => l >= t[0]).pop()[1];
  const rarityOf = l => l >= 20 ? ['أسطوري', 'leg'] : l >= 13 ? ['ملحمي', 'epic'] : l >= 5 ? ['نادر', 'rare'] : ['عادي', 'com'];
  const BAND = 5;
  /* مزايا المكافآت الجديدة (كلها مطبّقة فعلياً في الواجهة) */
  const PERKS = {
    f_elite: ['حلقة ذهبية مزدوجة حول صورتك', 'توهّج نابض متحرك بشكل مستمر', 'تظهر في الشات والمتصدرين والملف الشخصي'],
    b_royal: ['شكل فقاعة مميز بحدود ذهبية وتاج صغير', 'لمعة متحركة تعبر رسائلك', 'تظهر لكل من يرى رسائلك'],
    b_aurora: ['تدرّج ألوان الشفق المتحرك', 'تظهر لكل من يرى رسائلك'],
    t_pro: ['لقب حصري بجانب اسمك في الشات والمتصدرين'],
    c_pro: ['اشتراك PRO كامل على حسابك', 'يُستلم مرة واحدة فقط لكل حساب', 'يمكنك تفعيله فوراً من نفس الشاشة']
  };
  const item = id => cat.find(x => x.id === id);
  const equipped = it => me && me[it.kind] === it.id;
  const stateOf = it => me.level < it.min_level ? 'lock' : it.kind === 'code' ? (claims[it.id] ? 'eq' : 'open') : equipped(it) ? 'eq' : 'open';
  const iconOf = it => it.kind === 'bubble' ? `<span class="bubble bb-${esc(it.id)} rw-mini">Aa</span>`
    : it.kind === 'frame' ? `<span class="rw-fav fr-${esc(it.id)}">ن</span>`
    : it.kind === 'title' ? `<span class="rw-tico ttl ${esc(it.id)}">🎖️</span>` : '<span class="rw-tico rw-code">🎟️</span>';
  const bigPreview = it => it.kind === 'bubble' ? `<span class="bubble bb-${esc(it.id)} rw-pbub">مرحباً بالجميع 👋</span>`
    : it.kind === 'frame' ? `<span class="rw-fav rw-fav-lg fr-${esc(it.id)}">ن</span>`
    : it.kind === 'title' ? `<em class="ttl ${esc(it.id)} rw-ttl-lg">${esc(it.name)}</em>` : '<span class="rw-code-lg">🎟️</span>';
  /* المكافآت التي تنتظر الاستلام: أول عنصر مفتوح من كل نوع لم تفعّل منه شيئاً، وكود PRO غير المستلم */
  function toClaim() {
    const out = [];
    ['title', 'bubble', 'frame'].forEach(k => { if (!me[k]) { const it = cat.filter(x => x.kind === k && me.level >= x.min_level).pop(); if (it) out.push(it); } });
    const cp = item('c_pro'); if (cp && me.level >= cp.min_level && !claims[cp.id] && !isPro) out.push(cp);
    return out;
  }
  function card(it) {
    const st = stateOf(it), r = rarityOf(it.min_level);
    const pill = st === 'lock' ? `<span class="rw-pill lock">🔒 المستوى ${it.min_level}</span>`
      : st === 'eq' ? `<span class="rw-pill done">✅ ${it.kind === 'code' ? 'مستلمة' : 'مفعّلة'}</span>`
      : (it.kind === 'code' && isPro) ? '<span class="rw-pill lock">لديك PRO</span>'
      : `<button type="button" class="rw-pill go" data-act="${it.kind === 'code' ? 'claim' : 'equip'}" data-id="${esc(it.id)}">${it.kind === 'code' ? '🎁 استلام' : 'تفعيل'}</button>`;
    return `<div class="rw-card ${st} ${it.track === 'gold' ? 'gold' : ''}" role="button" tabindex="0" data-open="${esc(it.id)}" aria-label="${esc(it.name)}"><span class="rw-rar ${r[1]}">${r[0]}</span><span class="rw-ico">${iconOf(it)}</span><b class="rw-tn">${esc(it.name)}</b><small class="rw-cl">المستوى ${it.min_level}</small>${pill}</div>`;
  }
  function toast(msg, bad) {
    if (!ov) return; let t = $('.rw-toast', ov); if (!t) { t = document.createElement('div'); t.className = 'rw-toast'; ov.appendChild(t); }
    t.textContent = msg; t.className = 'rw-toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }
  async function load() {
    const [a, b, k, pr] = await Promise.all([c().rpc('rewards_catalog'), c().rpc('rewards_my'), c().rpc('rewards_my_claims').then(r => r, () => ({ data: [] })), c().rpc('pro_status').then(r => r, () => ({ data: false }))]);
    cat = (a.data || []).slice().sort((x, y) => x.min_level - y.min_level || x.sort - y.sort);
    const m = Array.isArray(b.data) ? b.data[0] : b.data; me = m || { total: 0, level: 1 };
    claims = {}; (k && k.data || []).forEach(r => { claims[r.reward_id] = r; }); isPro = !!(pr && pr.data === true);
  }
  function draw() {
    const body = $('.rw-body', ov), keep = body.scrollTop;
    const lv = me.level, tot = me.total, lo = needFor(lv), hi = needFor(lv + 1), pct = Math.min(100, Math.max(0, ((tot - lo) / (hi - lo)) * 100));
    const nxt = cat.find(x => x.min_level > lv), pend = toClaim();
    const list = cat.filter(x => (x.track === 'gold') === (track === 'gold')), maxL = list.reduce((m, x) => Math.max(m, x.min_level), 1);
    let bands = '';
    for (let st = 1; st <= maxL; st += BAND) {
      const en = st + BAND - 1, its = list.filter(x => x.min_level >= st && x.min_level <= en); if (!its.length) continue;
      const f = Math.min(100, Math.max(0, ((lv - st + 1) / BAND) * 100));
      bands += `<div class="rw-band"><div class="rw-scroll">${its.map(card).join('')}</div><div class="rw-line"><b class="rw-dot ${lv >= st ? 'on' : ''}">${st}</b><span class="rw-ln"><i style="width:${f}%"></i></span><b class="rw-dot ${lv >= en ? 'on' : ''}">${en}</b></div></div>`;
    }
    body.innerHTML = `<section class="rw-panel"><div class="rw-head"><b class="rw-lvl">المستوى ${lv}</b><span class="rw-pts">${tot.toLocaleString('en-US')} نقطة</span><span class="rw-tag">${esc(tierOf(lv))}</span></div>
      <div class="rw-acts"><button type="button" class="rw-all" data-all ${pend.length ? '' : 'disabled'}>استلام الكل <i>${pend.length}</i></button></div>
      <div class="rw-prog"><b class="rw-pn on">${lv}</b><span class="rw-bar"><i style="width:${pct}%"></i></span><b class="rw-pn">${lv + 1}</b></div>
      <p class="rw-rem">باقي ${Math.max(0, hi - tot).toLocaleString('en-US')} نقطة للمستوى ${lv + 1} • ${nxt ? `التالية: ${esc(nxt.name)} (م${nxt.min_level})` : 'أنت في أعلى رتبة 👑'}</p>
      <div class="rw-tabs"><button type="button" class="${track === 'free' ? 'on' : ''}" data-tab="free">المسار الأساسي</button><button type="button" class="gold ${track === 'gold' ? 'on' : ''}" data-tab="gold">👑 مكافآت النخبة</button><span class="rw-hint">اسحب لاستعراض المستويات ←</span></div>
      ${bands || '<div class="rw-next">لا توجد مكافآت في هذا المسار بعد.</div>'}</section>`;
    body.scrollTop = keep;
    if (sheetId) drawSheet();
  }
  function drawSheet() {
    const it = item(sheetId); if (!it) return closeSheet();
    const st = stateOf(it), lv = me.level, cl = claims[it.id], perks = PERKS[it.id] || [];
    let act = '', extra = '';
    if (st === 'lock') act = `<button type="button" class="rw-btn big" disabled>🔒 يُفتح عند المستوى ${it.min_level}</button>`;
    else if (it.kind === 'code') {
      if (cl) { extra = `<div class="rw-codebox" dir="ltr"><b>${esc(cl.code)}</b><button type="button" data-copy="${esc(cl.code)}">نسخ</button></div>`; act = cl.redeemed ? '<button type="button" class="rw-btn big on" disabled>✓ تم تفعيل الاشتراك</button>' : `<button type="button" class="rw-btn big" data-redeem="${esc(cl.code)}">تفعيل الاشتراك الآن</button>`; }
      else if (isPro) act = '<button type="button" class="rw-btn big" disabled>حسابك مشترك بـ PRO بالفعل</button>';
      else act = '<button type="button" class="rw-btn big" data-claim="' + esc(it.id) + '">🎁 استلام الكود</button>';
    } else act = `<button type="button" class="rw-btn big ${st === 'eq' ? 'on' : ''}" data-equip="${esc(it.id)}">${st === 'eq' ? '✓ مفعّل (اضغط للإلغاء)' : 'تفعيل'}</button>`;
    const need = `<div class="rw-req ${lv >= it.min_level ? 'ok' : ''}">${lv >= it.min_level ? '✓ مفتوحة' : '🔒'} · المستوى ${it.min_level} (${needFor(it.min_level)} نقطة) · ${it.track === 'gold' ? 'مكافآت النخبة' : 'المسار الأساسي'}</div>`;
    sh.innerHTML = `<div class="rw-sh"><button type="button" class="rw-sh-x" data-close-sheet aria-label="إغلاق">✕</button><div class="rw-sh-pv">${bigPreview(it)}</div><h3>${esc(it.name)}</h3><small>${KIND[it.kind] || ''}</small><p>${esc(it.descr || '')}</p>${perks.length ? `<ul class="rw-perks">${perks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${need}${extra}${act}</div>`;
    sh.hidden = false;
  }
  function openSheet(id) { sheetId = id; drawSheet(); }
  function closeSheet() { sheetId = null; if (sh) { sh.hidden = true; sh.innerHTML = ''; } }
  const play = n => { try { window.nabdSound && window.nabdSound.play(n); } catch { /* */ } };
  async function equip(it) {
    const on = equipped(it);
    const { error } = await c().rpc('rewards_equip', { p_kind: it.kind, p_id: on ? null : it.id }); if (error) throw error;
    me[it.kind] = on ? null : it.id; cache.delete(myId);
  }
  async function claim(id, quiet) {
    try { const { data, error } = await c().rpc('rewards_claim_code', { p_id: id }); if (error) throw error; claims[id] = { reward_id: id, code: data, redeemed: false }; if (!quiet) { play('success'); toast('تم استلام الكود 🎉'); } return true; }
    catch (e) { const m = String(e && e.message); if (/already_pro/.test(m)) isPro = true; if (!quiet) { play('error'); toast(/already_pro/.test(m) ? 'حسابك مشترك بـ PRO بالفعل، لا حاجة للكود.' : /locked/.test(m) ? 'هذه المكافأة ما زالت مقفلة.' : 'تعذر استلام الكود، حاول لاحقاً.', true); } return false; }
  }
  async function redeem(code) {
    try { const { error } = await c().rpc('pro_redeem', { p_code: code }); if (error) throw error; isPro = true; Object.values(claims).forEach(x => { if (x.code === code) x.redeemed = true; }); play('success'); toast('تم تفعيل اشتراك PRO 🎉'); }
    catch (e) { play('error'); toast(/invalid_code/.test(String(e && e.message)) ? 'الكود غير صالح أو مستخدم سابقاً.' : 'تعذر التفعيل، حاول لاحقاً.', true); }
  }
  async function claimAll() {
    let n = 0;
    for (const it of toClaim()) { if (it.kind === 'code') { if (await claim(it.id, true)) n++; } else { try { await equip(it); n++; } catch { /* */ } } }
    play(n ? 'success' : 'error'); toast(n ? `تم استلام ${n} من مكافآتك ✨` : 'لا توجد مكافآت جديدة للاستلام.', !n); refreshMine();
  }
  async function open() {
    if (!c()) return;
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'rw-ov'; ov.hidden = true;
      ov.innerHTML = '<div class="rw-top"><b>🏆 مكافآت المستويات</b><button class="rw-x" type="button" aria-label="إغلاق">✕</button></div><div class="rw-body"></div><div class="rw-shbg" hidden></div>';
      document.body.appendChild(ov); sh = $('.rw-shbg', ov);
      ov.addEventListener('click', async e => {
        const T = x => e.target.closest(x);
        if (T('.rw-x')) { closeSheet(); ov.hidden = true; document.body.style.overflow = ''; return; }
        if (T('[data-close-sheet]') || (e.target === sh)) { closeSheet(); return; }
        const tb = T('[data-tab]'); if (tb) { track = tb.dataset.tab; draw(); return; }
        const cp = T('[data-copy]'); if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copy); toast('تم نسخ الكود'); } catch { toast('انسخ الكود يدوياً', true); } return; }
        const pill = T('[data-act]'), o = T('[data-open]');
        if (!pill && !T('[data-all]') && !T('[data-equip]') && !T('[data-claim]') && !T('[data-redeem]')) { if (o) openSheet(o.dataset.open); return; }
        if (busy) return;
        busy = true;
        try {
          if (T('[data-all]')) await claimAll();
          else if (pill) { const it = item(pill.dataset.id); if (pill.dataset.act === 'claim') await claim(it.id); else { try { await equip(it); play('success'); refreshMine(); } catch { play('error'); toast('تعذر التفعيل، حاول لاحقاً.', true); } } }
          else if (T('[data-equip]')) { const it = item(T('[data-equip]').dataset.equip); try { await equip(it); play('success'); refreshMine(); } catch { play('error'); toast('تعذر تغيير المكافأة، حاول لاحقاً.', true); } }
          else if (T('[data-claim]')) await claim(T('[data-claim]').dataset.claim);
          else if (T('[data-redeem]')) await redeem(T('[data-redeem]').dataset.redeem);
        } finally { busy = false; }
        draw();
      });
      ov.addEventListener('keydown', e => { const o = e.target.closest && e.target.closest('.rw-card'); if (o && (e.key === 'Enter' || e.key === ' ') && e.target === o) { e.preventDefault(); openSheet(o.dataset.open); } });
    }
    ov.hidden = false; document.body.style.overflow = 'hidden'; closeSheet(); $('.rw-body', ov).innerHTML = '<div class="rw-next">جارٍ التحميل…</div>';
    try { await load(); draw(); } catch { $('.rw-body', ov).innerHTML = '<div class="rw-next">تعذر تحميل المكافآت. سجّل الدخول وحاول لاحقاً.</div>'; }
  }
  function refreshMine() { cache.delete(myId); const n = document.getElementById('profileName'); if (n) n.querySelectorAll('[data-ttl]').forEach(x => x.remove()); schedule(); }
  window.nabdRewards = { open };

  /* ---------- ربط شريط المستوى في الملف الشخصي ---------- */
  function wireProfile() {
    const card = document.getElementById('pfLevel'); if (!card) return;
    if (!card.querySelector('.pf-rw-btn')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pf-rw-btn'; b.innerHTML = '<i class="fa-solid fa-gift"></i><span>مكافآتك وجوائز المستويات</span><i class="fa-solid fa-chevron-left"></i>'; const ref = card.querySelector('.pf-ladder'); ref ? ref.after(b) : card.appendChild(b); }
    card.addEventListener('click', e => { if (e.target.closest('a,.pf-how,.pf-tasks,#pfTasks')) return; if (e.target.closest('.pf-rw-btn,.pf-level-top,.pf-bar,.pf-level-next,.pf-ladder')) open(); });
  }
  const go = () => { init(); wireProfile(); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();
