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
  /* يضبط فئة واحدة بالبادئة المطلوبة فقط إن تغيّرت (لا حذف/إضافة بلا داعٍ حتى لا يحدث وميض) */
  const apply = (node, cls, pre) => {
    if (!node) return; const want = cls ? pre + cls : '', cur = [...node.classList].filter(x => x.startsWith(pre));
    if (cur.length === (want ? 1 : 0) && (!want || cur[0] === want)) return;
    cur.forEach(x => node.classList.remove(x)); if (want) node.classList.add(want);
  };
  /* الفقاعات المتحركة: نثبّت طور الحركة على الساعة حتى لا تعود من البداية كلما أُعيد رسم الرسالة */
  const PERIOD = { b_aurora: 6, b_royal: 3.4 };
  const phase = (bub, id) => { if (!bub) return; const t = PERIOD[id]; if (t) bub.style.setProperty('--bd', '-' + ((Date.now() / 1000) % t).toFixed(2) + 's'); else bub.style.removeProperty('--bd'); };
  const collect = () => {
    const items = [];
    document.querySelectorAll('.av[data-av]').forEach(el => items.push(['av', el, el.dataset.av]));
    document.querySelectorAll('.row[data-sid]').forEach(el => items.push(['row', el, el.dataset.sid]));
    document.querySelectorAll('.pt-row[data-uid],.pt-pod[data-uid]').forEach(el => items.push(['pt', el, el.dataset.uid]));
    if (myId) { const pa = document.getElementById('profileAvatar'); if (pa) items.push(['me', pa, myId]); }
    return items;
  };
  function decorate(k, el, r) {
    if (k === 'av') apply(el, r.frame, 'fr-');
    else if (k === 'row') { const bub = $('.bubble', el); apply(bub, r.bubble, 'bb-'); phase(bub, r.bubble); const w = $('.who-name', el); if (w && !w.querySelector('[data-ttl]') && r.title) w.insertAdjacentHTML('beforeend', chip(r)); }
    else if (k === 'pt') { apply($('.pt-av', el), r.frame, 'fr-'); const b = $('.nm b', el); if (b && !b.querySelector('[data-ttl]') && r.title) b.insertAdjacentHTML('beforeend', chip(r)); }
    else if (k === 'me') {
      /* صورة الملف قد تكون <img> (لا يقبل رسم إطار فوقه)، لذلك نضع الإطار على الحلقة المحيطة بها */
      const host = el.closest('.pf-ring') || el; if (host !== el) apply(el, null, 'fr-');
      apply(host, r.frame, 'fr-');
      const n = document.getElementById('profileName'); if (n && !n.querySelector('[data-ttl]') && r.title) n.insertAdjacentHTML('beforeend', chip(r));
    }
  }
  /* تمريرة فورية من الذاكرة المؤقتة: تُنفَّذ قبل أن يرسم المتصفح الإطار التالي فلا يظهر العنصر بلا تنسيقه لحظةً */
  function paintNow() {
    const miss = new Set();
    collect().forEach(([k, el, id]) => { const r = cache.get(id); if (r) decorate(k, el, r); else if (!cache.has(id) && id) miss.add(id); });
    return miss;
  }
  function paint() { const miss = paintNow(); if (miss.size) fetchFor([...miss]).then(paintNow); }
  const schedule = () => { paintNow(); clearTimeout(timer); timer = setTimeout(paint, 160); };
  async function init() {
    try { const { data } = await c().auth.getSession(); myId = data && data.session && data.session.user.id; } catch { /* تجاهل */ }
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    schedule();
  }

  /* ---------- واجهة المكافآت: شريط أفقي واحد (مسار PRO علوي + مسار مجاني سفلي) يُحمَّل تدريجياً عند السحب ---------- */
  let ov = null, sh = null, cat = [], me = null, claims = {}, isPro = false, sheetId = null, busy = false, toastT = null, shown = 0, levels = [], who = { name: 'الطالب', av: 'ن' };
  const KIND = { title: 'لقب', bubble: 'فقاعة', frame: 'إطار', code: 'كود' };
  const TIERS = [[1, 'المبتدئ'], [3, 'المجتهد'], [5, 'المثابر'], [8, 'المتميّز'], [10, 'الماسي'], [13, 'النخبة'], [17, 'القمة'], [20, 'الأسطورة']];
  const tierOf = l => TIERS.filter(t => l >= t[0]).pop()[1];
  const RAR = { f_conq: ['خرافي', 'myth'], f_elite: ['أسطوري', 'leg'], f_flame: ['أسطوري', 'leg'], f_gold: ['ملحمي', 'epic'], f_pulse: ['ملحمي', 'epic'], f_diamond: ['ملحمي', 'epic'], f_horns: ['ملحمي', 'epic'], f_shield: ['نادر', 'rare'], f_silver: ['نادر', 'rare'] };
  const rarOf = it => RAR[it.id] || (it.min_level >= 20 ? ['أسطوري', 'leg'] : it.min_level >= 13 ? ['ملحمي', 'epic'] : it.min_level >= 5 ? ['نادر', 'rare'] : ['عادي', 'com']);
  /* مزايا كل نوع (مطبّقة فعلياً: التطبيق يرسمها في الدردشة العامة والخاصة ولوحة الشرف والملف الشخصي) */
  const PERKS_KIND = {
    frame: ['يظهر للجميع في الدردشة العامة والخاصة', 'يظهر في لوحة الشرف', 'يظهر في ملفك الشخصي'],
    bubble: ['تُستخدم في الدردشة العامة والخاصة', 'تظهر لكل من يرى رسائلك'],
    title: ['يظهر بجانب اسمك في الدردشة ولوحة الشرف والملف الشخصي'],
    code: ['كود تفعيل اشتراك PRO مجاني', 'يُستلم مرة واحدة لكل حساب', 'يفعّل قسماً واحداً: الإنكليزية أو العلوم']
  };
  const item = id => cat.find(x => x.id === id);
  const equipped = it => me && me[it.kind] === it.id;
  const stateOf = it => me.level < it.min_level ? 'lock' : (it.track === 'pro' && !isPro) ? 'pro' : it.kind === 'code' ? (claims[it.id] ? 'eq' : 'open') : equipped(it) ? 'eq' : 'open';
  const FR = x => `rw-fav fr-${esc(x)}`;
  const iconOf = it => it.kind === 'bubble' ? `<span class="bubble bb-${esc(it.id)} rw-mini">Aa</span>`
    : it.kind === 'frame' ? `<span class="${FR(it.id)}">ن</span>`
    : it.kind === 'title' ? `<span class="rw-tico ttl ${esc(it.id)}">🎖️</span>` : '<span class="rw-tico rw-code">🎟️</span>';
  const bigPreview = it => it.kind === 'bubble' ? `<span class="bubble bb-${esc(it.id)} rw-pbub">مرحباً بالجميع 👋</span>`
    : it.kind === 'frame' ? `<span class="${FR(it.id)} rw-fav-lg">ن</span>`
    : it.kind === 'title' ? `<em class="ttl ${esc(it.id)} rw-ttl-lg">${esc(it.name)}</em>` : '<span class="rw-code-lg">🎟️</span>';
  const pickBest = k => cat.filter(x => x.kind === k && stateOf(x) !== 'lock' && stateOf(x) !== 'pro').pop();
  function toClaim() {
    const out = [];
    ['title', 'bubble', 'frame'].forEach(k => { if (!me[k]) { const it = pickBest(k); if (it) out.push(it); } });
    const cp = item('c_pro'); if (cp && me.level >= cp.min_level && !claims[cp.id]) out.push(cp);
    return out;
  }
  function card(it) {
    const st = stateOf(it), r = rarOf(it);
    const pill = st === 'lock' ? `<span class="rw-pill lock">🔒 م${it.min_level}</span>`
      : st === 'pro' ? '<span class="rw-pill pro">👑 PRO</span>'
      : st === 'eq' ? '<span class="rw-pill done">✓ ' + (it.kind === 'code' ? 'مستلم' : 'مفعّل') + '</span>'
      : `<button type="button" class="rw-pill go" data-act="${it.kind === 'code' ? 'claim' : 'equip'}" data-id="${esc(it.id)}">${it.kind === 'code' ? 'استلام' : 'تفعيل'}</button>`;
    return `<div class="rw-it ${st}" role="button" tabindex="0" data-open="${esc(it.id)}" aria-label="${esc(it.name)}"><i class="rw-rb ${r[1]}"></i><span class="rw-ico">${iconOf(it)}</span><b class="rw-tn">${esc(it.name)}</b>${pill}</div>`;
  }
  function gridHTML() {
    const cols = levels.slice(0, shown), nextLv = levels.find(l => l > me.level);
    let h = `<div class="rw-bg b1" style="grid-row:1;grid-column:1/-1"></div><div class="rw-bg b3" style="grid-row:3;grid-column:1/-1"></div>
      <div class="rw-lane l1" style="grid-row:1;grid-column:1"><b>👑 نبض PRO</b><small>${isPro ? 'مفعّل ✓' : '🔒 للمشتركين'}</small></div>
      <div class="rw-lane l2" style="grid-row:2;grid-column:1"><small>المستوى</small></div>
      <div class="rw-lane l3" style="grid-row:3;grid-column:1"><b>🎁 المجاني</b><small>حسب المستوى</small></div>`;
    cols.forEach((l, i) => {
      const c = i + 2, on = me.level >= l, its = cat.filter(x => x.min_level === l);
      h += `<div class="rw-cell" style="grid-row:1;grid-column:${c}">${its.filter(x => x.track === 'pro').map(card).join('')}</div>`
        + `<div class="rw-mid ${on ? 'on' : ''} ${l === nextLv ? 'nx' : ''}" style="grid-row:2;grid-column:${c}"><b class="rw-node">${l}</b></div>`
        + `<div class="rw-cell" style="grid-row:3;grid-column:${c}">${its.filter(x => x.track !== 'pro').map(card).join('')}</div>`;
    });
    return h;
  }
  const colN = l => Math.max(1, cat.filter(x => x.min_level === l && x.track === 'pro').length, cat.filter(x => x.min_level === l && x.track !== 'pro').length);
  function paintGrid(strip) {
    const g = $('.rw-grid', strip), keep = strip.scrollLeft;
    g.style.gridTemplateColumns = '84px ' + levels.slice(0, shown).map(l => (colN(l) * 84 + 8) + 'px').join(' '); g.innerHTML = gridHTML(); strip.scrollLeft = keep;
  }
  function more(strip) {
    const remain = strip.scrollWidth - strip.clientWidth - Math.abs(strip.scrollLeft);
    if (remain < 280 && shown < levels.length) { shown = Math.min(levels.length, shown + 5); paintGrid(strip); }
  }
  function toast(msg, bad) {
    if (!ov) return; let t = $('.rw-toast', ov); if (!t) { t = document.createElement('div'); t.className = 'rw-toast'; ov.appendChild(t); }
    t.textContent = msg; t.className = 'rw-toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }
  async function load() {
    const [a, b, k, pr] = await Promise.all([c().rpc('rewards_catalog'), c().rpc('rewards_my'), c().rpc('rewards_my_claims').then(r => r, () => ({ data: [] })), c().rpc('rewards_is_pro').then(r => r, () => ({ data: false }))]);
    cat = (a.data || []).slice().sort((x, y) => x.min_level - y.min_level || x.sort - y.sort);
    const m = Array.isArray(b.data) ? b.data[0] : b.data; me = m || { total: 0, level: 1 };
    claims = {}; (k && k.data || []).forEach(r => { claims[r.reward_id] = r; }); isPro = !!(pr && pr.data === true);
    levels = [...new Set(cat.map(x => x.min_level))].sort((x, y) => x - y);
    const nx = levels.findIndex(l => l > me.level); shown = Math.min(levels.length, Math.max(8, (nx < 0 ? levels.length : nx) + 5));
    const pa = document.getElementById('profileAvatar'), pn = document.getElementById('profileName');
    if (pa) who.av = pa.tagName === 'IMG' ? `<img src="${esc(pa.currentSrc || pa.src)}" alt="">` : (pa.innerHTML || 'ن'); if (pn) { const cl = pn.cloneNode(true); cl.querySelectorAll('[data-ttl]').forEach(x => x.remove()); who.name = cl.textContent.trim() || 'الطالب'; }
  }
  function draw(first) {
    const body = $('.rw-body', ov), old = $('.rw-strip', ov), keepX = old ? old.scrollLeft : 0, keepY = body.scrollTop;
    const lv = me.level, tot = me.total, lo = needFor(lv), hi = needFor(lv + 1), pct = Math.min(100, Math.max(0, ((tot - lo) / (hi - lo)) * 100)), pend = toClaim();
    const ttl = me.title && item(me.title) ? `<em class="ttl ${esc(me.title)}">${esc(item(me.title).name)}</em>` : '';
    body.innerHTML = `<section class="rw-me"><span class="rw-fav rw-fav-xl ${me.frame ? 'fr-' + esc(me.frame) : ''}">${who.av}</span>
      <div class="rw-me-in"><b class="rw-nm">${esc(who.name)}${ttl}</b><div class="rw-lvrow"><i class="rw-lvb">المستوى ${lv}</i><small>${esc(tierOf(lv))}</small></div>
      <div class="rw-bar"><i style="width:${pct}%"></i></div><small class="rw-rem">${tot.toLocaleString('en-US')} نقطة · باقي ${Math.max(0, hi - tot).toLocaleString('en-US')} نقطة للمستوى ${lv + 1}</small></div></section>
      <div class="rw-bar2"><button type="button" class="rw-all" data-all ${pend.length ? '' : 'disabled'}>استلام الكل <i>${pend.length}</i></button><span class="rw-hint">اسحب الشريط لاستعراض المستويات ←</span></div>
      ${isPro ? '' : '<div class="rw-note">👑 المسار العلوي لمشتركي <b>نبض PRO</b> · كود اشتراك مجاني عند المستوى 20</div>'}
      <div class="rw-strip" tabindex="-1"><div class="rw-grid"></div></div>`;
    const strip = $('.rw-strip', body); paintGrid(strip);
    if (first) { const t = $('.rw-mid.nx', strip) || [...strip.querySelectorAll('.rw-mid.on')].pop(); if (t) t.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    else { strip.scrollLeft = keepX; body.scrollTop = keepY; }
    if (sheetId) drawSheet();
  }
  function drawSheet() {
    const it = item(sheetId); if (!it) return closeSheet();
    const st = stateOf(it), lv = me.level, cl = claims[it.id], perks = PERKS_KIND[it.kind] || [], r = rarOf(it);
    let act = '', extra = '';
    if (st === 'lock') act = `<button type="button" class="rw-btn big" disabled>🔒 يُفتح عند المستوى ${it.min_level}</button>`;
    else if (st === 'pro') act = '<button type="button" class="rw-btn big" disabled>👑 لمشتركي نبض PRO فقط</button><a class="rw-link" href="english.html">كيف أشترك في PRO؟</a>';
    else if (it.kind === 'code') {
      if (cl) {
        extra = `<div class="rw-codebox" dir="ltr"><b>${esc(cl.code)}</b><button type="button" data-copy="${esc(cl.code)}">نسخ</button></div>`;
        act = cl.redeemed ? '<button type="button" class="rw-btn big on" disabled>✓ تم تفعيل الاشتراك</button>' : `<div class="rw-two"><button type="button" class="rw-btn" data-redeem="${esc(cl.code)}" data-prod="english">فعّله للإنكليزية</button><button type="button" class="rw-btn" data-redeem="${esc(cl.code)}" data-prod="science">فعّله للعلوم</button></div>`;
      } else act = `<button type="button" class="rw-btn big" data-claim="${esc(it.id)}">🎁 استلام الكود</button>`;
    } else act = `<button type="button" class="rw-btn big ${st === 'eq' ? 'on' : ''}" data-equip="${esc(it.id)}">${st === 'eq' ? '✓ مفعّل (اضغط للإلغاء)' : 'تفعيل'}</button>`;
    const need = `<div class="rw-req ${lv >= it.min_level ? 'ok' : ''}">${lv >= it.min_level ? '✓ مفتوحة' : '🔒'} · المستوى ${it.min_level} (${needFor(it.min_level)} نقطة) · ${it.track === 'pro' ? '👑 مسار نبض PRO' : 'المسار المجاني'}</div>`;
    sh.innerHTML = `<div class="rw-sh"><button type="button" class="rw-sh-x" data-close-sheet aria-label="إغلاق">✕</button><div class="rw-sh-pv">${bigPreview(it)}</div><h3>${esc(it.name)}</h3><small><span class="rw-rar ${r[1]}">${r[0]}</span> ${KIND[it.kind] || ''}</small><p>${esc(it.descr || '')}</p>${perks.length ? `<ul class="rw-perks">${perks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${need}${extra}${act}</div>`;
    sh.hidden = false;
  }
  function openSheet(id) { sheetId = id; drawSheet(); }
  function closeSheet() { sheetId = null; if (sh) { sh.hidden = true; sh.innerHTML = ''; } }
  const play = n => { try { window.nabdSound && window.nabdSound.play(n); } catch { /* */ } };
  const errMsg = e => { const m = String(e && e.message); return /pro_required/.test(m) ? 'هذه المكافأة لمشتركي نبض PRO فقط.' : /locked/.test(m) ? 'هذه المكافأة ما زالت مقفلة.' : 'تعذر التفعيل، حاول لاحقاً.'; };
  function patchMine(it) {
    if (!myId) return; const cur = cache.get(myId) || { user_id: myId }, on = me[it.kind] === it.id;
    const next = { ...cur }; next[it.kind] = on ? it.id : null; if (it.kind === 'title') next.title_name = on ? it.name : null; cache.set(myId, next);
  }
  async function equip(it) {
    const on = equipped(it);
    const { error } = await c().rpc('rewards_equip', { p_kind: it.kind, p_id: on ? null : it.id }); if (error) throw error;
    me[it.kind] = on ? null : it.id; patchMine(it);
  }
  async function claim(id, quiet) {
    try { const { data, error } = await c().rpc('rewards_claim_code', { p_id: id }); if (error) throw error; claims[id] = { reward_id: id, code: data, redeemed: false }; if (!quiet) { play('success'); toast('تم استلام الكود 🎉'); } return true; }
    catch (e) { const m = String(e && e.message); if (!quiet) { play('error'); toast(/already_pro/.test(m) ? 'حسابك مشترك بـ PRO في القسمين، لا حاجة للكود.' : errMsg(e), true); } return false; }
  }
  async function redeem(code, prod) {
    try { const { error } = await c().rpc('pro_redeem', { p_code: code, p_product: prod }); if (error) throw error; isPro = true; Object.values(claims).forEach(x => { if (x.code === code) x.redeemed = true; }); play('success'); toast('تم تفعيل اشتراك PRO 🎉'); }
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
      ov.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('rw-strip')) more(e.target); }, true);
      ov.addEventListener('click', async e => {
        const T = x => e.target.closest(x);
        if (T('.rw-x')) { closeSheet(); ov.hidden = true; document.body.style.overflow = ''; return; }
        if (T('[data-close-sheet]') || (e.target === sh)) { closeSheet(); return; }
        const cp = T('[data-copy]'); if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copy); toast('تم نسخ الكود'); } catch { toast('انسخ الكود يدوياً', true); } return; }
        const pill = T('[data-act]'), o = T('[data-open]');
        if (!pill && !T('[data-all]') && !T('[data-equip]') && !T('[data-claim]') && !T('[data-redeem]')) { if (o) openSheet(o.dataset.open); return; }
        if (busy) return;
        busy = true;
        try {
          if (T('[data-all]')) await claimAll();
          else if (pill) { const it = item(pill.dataset.id); if (pill.dataset.act === 'claim') await claim(it.id); else { try { await equip(it); play('success'); refreshMine(); } catch (er) { play('error'); toast(errMsg(er), true); } } }
          else if (T('[data-equip]')) { const it = item(T('[data-equip]').dataset.equip); try { await equip(it); play('success'); refreshMine(); } catch (er) { play('error'); toast(errMsg(er), true); } }
          else if (T('[data-claim]')) await claim(T('[data-claim]').dataset.claim);
          else if (T('[data-redeem]')) await redeem(T('[data-redeem]').dataset.redeem, T('[data-redeem]').dataset.prod);
        } finally { busy = false; }
        draw();
      });
      ov.addEventListener('keydown', e => { const o = e.target.closest && e.target.closest('.rw-it'); if (o && (e.key === 'Enter' || e.key === ' ') && e.target === o) { e.preventDefault(); openSheet(o.dataset.open); } });
    }
    ov.hidden = false; document.body.style.overflow = 'hidden'; closeSheet(); $('.rw-body', ov).innerHTML = '<div class="rw-next">جارٍ التحميل…</div>';
    try { await load(); draw(true); } catch { $('.rw-body', ov).innerHTML = '<div class="rw-next">تعذر تحميل المكافآت. سجّل الدخول وحاول لاحقاً.</div>'; }
  }
  function refreshMine() { const n = document.getElementById('profileName'); if (n) n.querySelectorAll('[data-ttl]').forEach(x => x.remove()); schedule(); }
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
