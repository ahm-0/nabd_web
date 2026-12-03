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

  /* ---------- واجهة المكافآت ---------- */
  let ov = null, cat = [], me = null, tab = 'all';
  const KIND = { title: 'لقب', bubble: 'فقاعة', frame: 'إطار' };
  const SAMPLE = {
    b_teal: 'background:linear-gradient(135deg,#14b8a6,#0e7490);color:#fff', b_gold: 'background:linear-gradient(135deg,#fde68a,#f59e0b);color:#422006', b_violet: 'background:linear-gradient(135deg,#8b5cf6,#c026d3);color:#fff',
    b_fire: 'background:linear-gradient(135deg,#f97316,#dc2626);color:#fff', b_galaxy: 'background:radial-gradient(circle at 20% 20%,#4c1d95,#0f172a 70%);color:#e9d5ff'
  };
  const sample = it => it.kind === 'title' ? `<em class="ttl ${it.id}">${esc(it.name)}</em>` : it.kind === 'bubble' ? `<span class="bub" style="${SAMPLE[it.id] || ''}">مرحباً بالجميع 👋</span>` : `<span class="av2 fr-${it.id}">ن</span>`;
  const equipped = it => me && me[it.kind] === it.id;
  async function load() {
    const [a, b] = await Promise.all([c().rpc('rewards_catalog'), c().rpc('rewards_my')]);
    cat = a.data || []; const m = Array.isArray(b.data) ? b.data[0] : b.data; me = m || { total: 0, level: 1 };
  }
  function draw() {
    const lv = me.level, tot = me.total, lo = needFor(lv), hi = needFor(lv + 1), pct = Math.min(100, ((tot - lo) / (hi - lo)) * 100);
    const nxt = cat.find(x => x.min_level > lv);
    const eqT = cat.find(x => x.id === me.title), eqB = cat.find(x => x.id === me.bubble);
    const list = cat.filter(x => tab === 'all' || x.kind === tab);
    $('.rw-body', ov).innerHTML = `<section class="rw-me"><div class="rw-me-r"><div class="rw-av ${me.frame ? 'fr-' + me.frame : ''}">⭐</div><div><b>المستوى ${lv}</b><br><small>${tot} نقطة · يتبقى ${Math.max(0, hi - tot)} للمستوى ${lv + 1}</small></div></div><div class="rw-bar"><i style="width:${pct}%"></i></div>
      <div class="rw-prev">معاينتك: ${eqT ? `<em class="ttl ${eqT.id}">${esc(eqT.name)}</em>` : '<small>بلا لقب</small>'}</div></section>
      ${nxt ? `<div class="rw-next">🎁 جائزتك القادمة: <b>${esc(nxt.name)}</b> (${KIND[nxt.kind]}) عند المستوى ${nxt.min_level}، أي بعد ${Math.max(0, needFor(nxt.min_level) - tot)} نقطة.</div>` : '<div class="rw-next">🏆 فتحت كل المكافآت. أنت أسطورة!</div>'}
      <div class="rw-tabs">${[['all', 'الكل'], ['title', 'ألقاب'], ['bubble', 'فقاعات'], ['frame', 'إطارات']].map(([k, t]) => `<button type="button" class="${k === tab ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      ${list.map(it => { const un = lv >= it.min_level, on = equipped(it); return `<div class="rw-card ${un ? '' : 'lock'}"><div class="rw-lv">${un ? it.min_level : '🔒'}</div><div class="rw-tx"><b>${esc(it.name)}</b><small>${KIND[it.kind]} · ${un ? esc(it.descr || '') : `يُفتح عند المستوى ${it.min_level} (${needFor(it.min_level)} نقطة)`}</small><div class="rw-sample">${sample(it)}</div></div><button type="button" class="rw-btn ${on ? 'on' : ''}" data-id="${it.id}" data-kind="${it.kind}" ${un ? '' : 'disabled'}>${on ? '✓ مفعّل' : un ? 'تفعيل' : 'مقفل'}</button></div>`; }).join('')}`;
  }
  async function open() {
    if (!c()) return;
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'rw-ov'; ov.hidden = true;
      ov.innerHTML = '<div class="rw-top"><b>🎁 مكافآت المستويات</b><button class="rw-x" type="button" aria-label="إغلاق">✕</button></div><div class="rw-body"></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click', async e => {
        if (e.target.closest('.rw-x')) { ov.hidden = true; document.body.style.overflow = ''; return; }
        const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; draw(); return; }
        const b = e.target.closest('.rw-btn'); if (!b || b.disabled) return;
        const on = b.classList.contains('on'); b.disabled = true;
        try { const { error } = await c().rpc('rewards_equip', { p_kind: b.dataset.kind, p_id: on ? null : b.dataset.id }); if (error) throw error; me[b.dataset.kind] = on ? null : b.dataset.id; if (window.nabdSound) window.nabdSound.play('success'); cache.delete(myId); }
        catch { if (window.nabdSound) window.nabdSound.play('error'); }
        draw(); refreshMine();
      });
    }
    ov.hidden = false; document.body.style.overflow = 'hidden'; $('.rw-body', ov).innerHTML = '<div class="rw-next">جارٍ التحميل…</div>';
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
