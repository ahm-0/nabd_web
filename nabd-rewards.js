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

  /* ---------- واجهة المكافآت: برج المستويات (مسار عادي + مسار ذهبي) ---------- */
  let ov = null, sh = null, cat = [], me = null, claims = {}, sheetId = null, firstDraw = true, busy = false, toastT = null;
  const KIND = { title: 'لقب', bubble: 'فقاعة', frame: 'إطار', code: 'كود' };
  const TIERS = [[1, 'المبتدئ'], [3, 'المجتهد'], [5, 'المثابر'], [8, 'المتميّز'], [10, 'الماسي'], [13, 'النخبة'], [17, 'القمة'], [20, 'الأسطورة']];
  const tierOf = l => TIERS.filter(t => l >= t[0]).pop()[1];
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
  const tile = it => { const st = stateOf(it); return `<button type="button" class="rw-tile ${st}" data-open="${esc(it.id)}" aria-label="${esc(it.name)} - ${st === 'lock' ? 'مقفل' : st === 'eq' ? 'مفعّل' : 'متاح'}"><span class="rw-ico">${iconOf(it)}</span><span class="rw-tn">${esc(it.name)}</span>${st === 'eq' ? '<i class="rw-chk">✓</i>' : ''}${st === 'lock' ? '<i class="rw-lk">🔒</i>' : ''}</button>`; };

  function toast(msg, bad) {
    if (!ov) return; let t = $('.rw-toast', ov); if (!t) { t = document.createElement('div'); t.className = 'rw-toast'; ov.appendChild(t); }
    t.textContent = msg; t.className = 'rw-toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }
  async function load() {
    const [a, b, k] = await Promise.all([c().rpc('rewards_catalog'), c().rpc('rewards_my'), c().rpc('rewards_my_claims').then(r => r, () => ({ data: [] }))]);
    cat = (a.data || []).slice().sort((x, y) => x.min_level - y.min_level || x.sort - y.sort);
    const m = Array.isArray(b.data) ? b.data[0] : b.data; me = m || { total: 0, level: 1 };
    claims = {}; (k && k.data || []).forEach(r => { claims[r.reward_id] = r; });
  }
  function draw() {
    const body = $('.rw-body', ov), keep = body.scrollTop;
    const lv = me.level, tot = me.total, lo = needFor(lv), hi = needFor(lv + 1), pct = Math.min(100, Math.max(0, ((tot - lo) / (hi - lo)) * 100));
    const nxt = cat.find(x => x.min_level > lv), levels = [...new Set(cat.map(x => x.min_level))].sort((x, y) => x - y), nextLv = levels.find(l => l > lv);
    const rows = levels.map(l => {
      const on = lv >= l, its = cat.filter(x => x.min_level === l), fr = its.filter(x => x.track !== 'gold'), gd = its.filter(x => x.track === 'gold');
      return `<div class="rw-row ${on ? 'on' : ''} ${l === nextLv ? 'nx' : ''}" data-lv="${l}"><div class="rw-cell free">${fr.map(tile).join('')}</div><div class="rw-spine"><span class="rw-node">${on ? l : '🔒'}</span><span class="rw-tier">${esc(tierOf(l))}</span></div><div class="rw-cell gold">${gd.map(tile).join('')}</div></div>`;
    }).join('');
    body.innerHTML = `<section class="rw-hero"><div class="rw-hero-t"><h2>برج المكافآت</h2><p>ارتقِ بالمستويات لتفتح المكافآت. كل مكافأة تُفتح عند بلوغ مستواها.</p></div>
      <div class="rw-hero-lv"><div class="rw-av ${me.frame ? 'fr-' + esc(me.frame) : ''}">⭐</div><div class="rw-hero-in"><b>المستوى ${lv} · ${esc(tierOf(lv))}</b><div class="rw-bar"><i style="width:${pct}%"></i></div><small>${tot} نقطة · يتبقى ${Math.max(0, hi - tot)} للمستوى ${lv + 1}</small></div></div>
      ${nxt ? `<div class="rw-next">🎁 جائزتك القادمة: <b>${esc(nxt.name)}</b> (${KIND[nxt.kind] || ''}) عند المستوى ${nxt.min_level}، بعد ${Math.max(0, needFor(nxt.min_level) - tot)} نقطة.</div>` : '<div class="rw-next">🏆 فتحت كل المكافآت. أنت أسطورة!</div>'}</section>
      <div class="rw-cols"><span class="rw-tk free">المسار العادي</span><span class="rw-tk gold">المسار الذهبي ✨</span></div>
      <div class="rw-tower">${rows}</div>`;
    const cp = item('c_pro'); const gb = $('.rw-foot .rw-gold', ov); if (gb) gb.hidden = !cp;
    if (firstDraw) { firstDraw = false; const t = $('.rw-row.nx', body) || [...body.querySelectorAll('.rw-row')].pop(); if (t) body.scrollTop = Math.max(0, t.offsetTop - body.clientHeight / 2 + 60); }
    else body.scrollTop = keep;
    if (sheetId) drawSheet();
  }
  function drawSheet() {
    const it = item(sheetId); if (!it) return closeSheet();
    const st = stateOf(it), lv = me.level, cl = claims[it.id], perks = PERKS[it.id] || [];
    let act = '', extra = '';
    if (st === 'lock') act = `<button type="button" class="rw-btn big" disabled>🔒 يُفتح عند المستوى ${it.min_level}</button>`;
    else if (it.kind === 'code') {
      if (cl) { extra = `<div class="rw-codebox" dir="ltr"><b>${esc(cl.code)}</b><button type="button" data-copy="${esc(cl.code)}">نسخ</button></div>`; act = cl.redeemed ? '<button type="button" class="rw-btn big on" disabled>✓ تم تفعيل الاشتراك</button>' : `<button type="button" class="rw-btn big" data-redeem="${esc(cl.code)}">تفعيل الاشتراك الآن</button>`; }
      else act = '<button type="button" class="rw-btn big" data-claim="' + esc(it.id) + '">🎁 استلام الكود</button>';
    } else act = `<button type="button" class="rw-btn big ${st === 'eq' ? 'on' : ''}" data-equip="${esc(it.id)}">${st === 'eq' ? '✓ مفعّل (اضغط للإلغاء)' : 'تفعيل'}</button>`;
    const need = `<div class="rw-req ${lv >= it.min_level ? 'ok' : ''}">${lv >= it.min_level ? '✓ مفتوحة' : '🔒'} · المستوى ${it.min_level} (${needFor(it.min_level)} نقطة) · ${it.track === 'gold' ? 'المسار الذهبي' : 'المسار العادي'}</div>`;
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
  async function claim(id) {
    try { const { data, error } = await c().rpc('rewards_claim_code', { p_id: id }); if (error) throw error; claims[id] = { reward_id: id, code: data, redeemed: false }; play('success'); toast('تم استلام الكود 🎉'); }
    catch (e) { const m = String(e && e.message); play('error'); toast(/already_pro/.test(m) ? 'حسابك مشترك بـ PRO بالفعل، لا حاجة للكود.' : /locked/.test(m) ? 'هذه المكافأة ما زالت مقفلة.' : 'تعذر استلام الكود، حاول لاحقاً.', true); }
  }
  async function redeem(code) {
    try { const { error } = await c().rpc('pro_redeem', { p_code: code }); if (error) throw error; Object.values(claims).forEach(x => { if (x.code === code) x.redeemed = true; }); play('success'); toast('تم تفعيل اشتراك PRO 🎉'); }
    catch (e) { play('error'); toast(/invalid_code/.test(String(e && e.message)) ? 'الكود غير صالح أو مستخدم سابقاً.' : 'تعذر التفعيل، حاول لاحقاً.', true); }
  }
  async function equipBest() {
    const best = k => cat.filter(x => x.kind === k && me.level >= x.min_level).pop(); let n = 0;
    for (const k of ['title', 'bubble', 'frame']) { const it = best(k); if (it && !equipped(it)) { try { await equip(it); n++; } catch { /* */ } } }
    play(n ? 'success' : 'error'); toast(n ? `تم تفعيل ${n} من أفضل مكافآتك ✨` : 'أفضل مكافآتك مفعّلة بالفعل.'); refreshMine();
  }
  async function open() {
    if (!c()) return;
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'rw-ov'; ov.hidden = true;
      ov.innerHTML = '<div class="rw-top"><b>🏆 برج المكافآت</b><button class="rw-x" type="button" aria-label="إغلاق">✕</button></div><div class="rw-body"></div><div class="rw-foot"><button type="button" class="rw-fbtn rw-green" data-best>تفعيل أفضل مكافآتي</button><button type="button" class="rw-fbtn rw-gold" data-code hidden>🎟️ كود PRO</button></div><div class="rw-shbg" hidden></div>';
      document.body.appendChild(ov); sh = $('.rw-shbg', ov);
      ov.addEventListener('click', async e => {
        const T = x => e.target.closest(x);
        if (T('.rw-x')) { closeSheet(); ov.hidden = true; document.body.style.overflow = ''; return; }
        if (T('[data-close-sheet]') || (e.target === sh)) { closeSheet(); return; }
        const o = T('[data-open]'); if (o) { openSheet(o.dataset.open); return; }
        if (T('[data-code]')) { if (item('c_pro')) openSheet('c_pro'); return; }
        if (busy) return;
        const cp = T('[data-copy]'); if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copy); toast('تم نسخ الكود'); } catch { toast('انسخ الكود يدوياً', true); } return; }
        busy = true;
        try {
          if (T('[data-best]')) await equipBest();
          else if (T('[data-equip]')) { const it = item(T('[data-equip]').dataset.equip); try { await equip(it); play('success'); refreshMine(); } catch { play('error'); toast('تعذر تغيير المكافأة، حاول لاحقاً.', true); } }
          else if (T('[data-claim]')) await claim(T('[data-claim]').dataset.claim);
          else if (T('[data-redeem]')) await redeem(T('[data-redeem]').dataset.redeem);
          else return;
        } finally { busy = false; }
        draw();
      });
    }
    ov.hidden = false; document.body.style.overflow = 'hidden'; firstDraw = true; closeSheet(); $('.rw-body', ov).innerHTML = '<div class="rw-next">جارٍ التحميل…</div>';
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
