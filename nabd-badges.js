/* عدّادات الرسائل غير المقروءة على زرّي الأخبار والدردشة (مثل واتساب) — حالة القراءة محفوظة في قاعدة البيانات لكل مستخدم وتتحدث لحظياً */
(() => {
  'use strict';
  const NK = 'nabd_news_seen', CK = 'nabd_chat_seen', UK = 'nabd_seen_uid';
  const get = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* تجاهل */ } };
  let counts = { news: 0, chat: 0, chatPublic: 0, chatPrivate: 0 }, busy = false, uid = null, chan = null, timer = null;
  const page = () => document.body?.dataset.page || '';
  const fmt = n => (n > 99 ? '99+' : String(n));
  function paint() {
    const targets = { news: 'a[href="news.html"]', chat: 'a[href="chat.html"]' };
    Object.keys(targets).forEach(key => {
      document.querySelectorAll(`#bottomNav ${targets[key]}`).forEach(link => {
        if (key === 'chat' && page() === 'chat') return; // صفحة الدردشة لها عدّادها الخاص
        let b = link.querySelector(':scope > .nb-badge');
        const n = counts[key];
        if (!n) { b?.remove(); return; }
        if (!b) { b = document.createElement('b'); b.className = 'nb-badge'; link.appendChild(b); }
        if (b.textContent !== fmt(n)) b.textContent = fmt(n);
      });
    });
  }
  const client = () => window.nabdSupabase;
  async function session() { const c = client(); if (!c) return null; const { data } = await c.auth.getSession(); return data?.session || null; }
  /* قراءة العدّادات من الخادم (المصدر الوحيد للحقيقة) */
  async function refresh() {
    if (busy || document.hidden) return; const c = client(); if (!c) return;
    busy = true;
    try {
      const s = await session(); if (!s) return;
      if (uid !== s.user.id) { uid = s.user.id; if (get(UK) !== uid) { set(UK, uid); try { localStorage.removeItem(NK); localStorage.removeItem(CK); } catch { /* تجاهل */ } } startRealtime(); syncPushSubscription(); }
      else if (Date.now() - (window.__nabdPushSyncAt || 0) > 300000) { window.__nabdPushSyncAt = Date.now(); syncPushSubscription(); }
      const { data, error } = await c.rpc('nabd_unread_counts_v2'); if (error) return;
      const r = Array.isArray(data) ? data[0] : data; if (!r) return;
      /* مرآة محلية لوقت آخر قراءة (يستعملها فاصل «رسائل غير مقروءة» دون انتظار الشبكة) */
      if (r.news_since && (!get(NK) || r.news_since > get(NK))) set(NK, r.news_since);
      if (r.chat_since && (!get(CK) || r.chat_since > get(CK))) set(CK, r.chat_since);
      counts.news = page() === 'news' ? 0 : Number(r.news) || 0;
      counts.chatPublic = Number(r.chat_public) || 0; counts.chatPrivate = Number(r.chat_private) || 0;
      counts.chat = counts.chatPublic + counts.chatPrivate;
      paint();
      if (page() !== 'news' && !sessionStorage.getItem('nabd_news_pre')) { sessionStorage.setItem('nabd_news_pre', '1'); const nr = await c.rpc('news_list_posts', { p_limit: 40 }); if (!nr.error && Array.isArray(nr.data)) { try { localStorage.setItem('nabd_news_raw', JSON.stringify(nr.data)); } catch { /* تجاهل */ } } }
    } catch { /* تجاهل */ } finally { busy = false; }
  }
  const soon = (ms = 350) => { clearTimeout(timer); timer = setTimeout(refresh, ms); };
  /* تحديث لحظي: يزيد العدّاد فوراً ثم يصحّحه من الخادم */
  function startRealtime() {
    const c = client(); if (!c || chan || !uid) return;
    try {
      chan = c.channel('nabd-badges-' + uid)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'news_posts' }, p => { if (p.new?.author_id !== uid && p.new?.is_published !== false && page() !== 'news') { counts.news += 1; paint(); } soon(); })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'public_chat_messages' }, p => { if (p.new?.sender_id !== uid && page() !== 'chat') { counts.chatPublic += 1; counts.chat += 1; paint(); } maybeNotify('public', p.new); soon(); })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'private_chat_messages' }, p => { if (p.new?.sender_id !== uid && page() !== 'chat') { counts.chatPrivate += 1; counts.chat += 1; paint(); } maybeNotify('private', p.new); soon(); })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'private_chat_messages' }, () => soon(200))
        .subscribe(status => { if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { try { c.removeChannel(chan); } catch { /* تجاهل */ } chan = null; setTimeout(startRealtime, 4000); } });
    } catch { chan = null; }
  }

  /* ===== إشعارات الجوال لرسائل الدردشة الخاصة والعامة ===== */
  const NP = 'nabd_notif_private', NG = 'nabd_notif_public';
  const notifOn = k => get(k) !== '0';
  async function showNotif(title, body, tag) {
    try {
      if (window.NabdAndroid?.notify) { window.NabdAndroid.notify(title, String(body || '').slice(0, 160)); return; }
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const opts = { body: String(body || '').slice(0, 120) || 'رسالة جديدة', icon: 'assets/icons/icon-192.png', badge: 'assets/icons/icon-192.png', tag, renotify: true, dir: 'rtl', lang: 'ar', data: { url: 'chat.html' } };
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.showNotification) await reg.showNotification(title, opts);
      else new Notification(title, opts);
    } catch { /* تجاهل */ }
  }
  const maybeNotify = (kind, row) => {
    if (!row || row.sender_id === uid || row.deleted_at) return;
    if (kind === 'private' && !notifOn(NP)) return;
    if (kind === 'public' && !notifOn(NG)) return;
    if (page() === 'chat' && !document.hidden) return; // داخل الدردشة: لا إشعار
    showNotif(kind === 'private' ? 'رسالة خاصة جديدة — نبض التفوق' : 'رسالة جديدة في الدردشة العامة', row.body, 'nabd-chat-' + kind);
  };
  window.nabdNotif = {
    get: () => ({ private: notifOn(NP), public: notifOn(NG), permission: ('Notification' in window ? Notification.permission : 'unsupported') }),
    async set(kind, on) {
      set(kind === 'private' ? NP : NG, on ? '1' : '0');
      if (on && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { /* تجاهل */ } }
      return window.nabdNotif.get();
    }
  };
  /* زر الجرس + لوحة التفعيل/الإيقاف في صفحة الدردشة */
  function notifUI() {
    if (page() !== 'chat' || document.getElementById('nabdNotifBtn')) return;
    const bar = document.querySelector('.list-pane .topbar'); if (!bar) return;
    const btn = document.createElement('button');
    btn.id = 'nabdNotifBtn'; btn.type = 'button'; btn.className = 'icon-btn'; btn.setAttribute('aria-label', 'إشعارات الدردشة');
    btn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>';
    bar.insertBefore(btn, document.getElementById('searchToggle'));
    const panel = document.createElement('div');
    panel.id = 'nabdNotifPanel'; panel.hidden = true;
    panel.style.cssText = 'position:fixed;top:64px;inset-inline-start:12px;z-index:9999;background:var(--panel,#fff);color:inherit;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:14px 16px;width:min(300px,88vw);font:600 14px Cairo,system-ui,sans-serif';
    const row = (kind, label) => '<label style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0">' + label + '<input type="checkbox" data-notif="' + kind + '" style="width:20px;height:20px;accent-color:#2ab37c"></label>';
    panel.innerHTML = '<b style="display:block;margin-bottom:4px">إشعارات الدردشة على الجوال</b>' + row('private', 'الرسائل الخاصة') + row('public', 'الدردشة العامة') + '<button id="nabdNotifAllow" type="button" hidden style="width:100%;margin-top:8px;padding:10px;border:0;border-radius:12px;background:#2ab37c;color:#fff;font:700 14px Cairo,system-ui,sans-serif;cursor:pointer">تفعيل إشعارات الجوال</button>' + '<small id="nabdNotifHint" style="display:block;opacity:.75;margin-top:6px"></small>';
    document.body.appendChild(panel);
    const sync = () => {
      const st = window.nabdNotif.get();
      panel.querySelectorAll('[data-notif]').forEach(i => { i.checked = st[i.dataset.notif]; });
      panel.querySelector('#nabdNotifHint').textContent = st.permission === 'denied' ? 'الإشعارات محظورة من إعدادات المتصفح، فعّلها من هناك.' : st.permission === 'default' ? 'المفاتيح مفعّلة، بس لازم تسمح بالإشعارات من الزر فوق حتى توصلك.' : st.permission === 'unsupported' ? 'متصفحك ما بيدعم إشعارات الجوال.' : 'تصلك الإشعارات وأنت خارج الدردشة.';
      const allow = panel.querySelector('#nabdNotifAllow'); if (allow) allow.hidden = st.permission !== 'default';
    };
    panel.querySelector('#nabdNotifAllow')?.addEventListener('click', async () => { try { await Notification.requestPermission(); } catch { /* تجاهل */ } sync(); });
    btn.addEventListener('click', () => { panel.hidden = !panel.hidden; if (!panel.hidden) sync(); });
    panel.addEventListener('change', async e => { const i = e.target.closest('[data-notif]'); if (i) { await window.nabdNotif.set(i.dataset.notif, i.checked); sync(); } });
    document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) panel.hidden = true; });
  }

  /* ===== ربط OneSignal بالمستخدم + طلب إرسال إشعار دفع من الخادم ===== */
  let pushSyncTimers = [];
  async function syncPushSubscription(attempt = 0) {
    try {
      const c = client(); if (!c || !uid) return;
      try { window.NabdAndroid?.setUserId?.(uid); } catch { /* تجاهل */ }
      let id = window.NativeOneSignalId || '';
      try { id = id || window.NabdAndroid?.getOneSignalId?.() || window.AppBridge?.getOneSignalId?.() || ''; } catch { /* تجاهل */ }
      if (!id) {
        if (attempt < 5) pushSyncTimers.push(setTimeout(() => syncPushSubscription(attempt + 1), 1500 * (attempt + 1)));
        return;
      }
      const now = new Date().toISOString();
      await c.from('user_push_subscriptions').upsert({ user_id: uid, onesignal_id: id, subscription_id: id, platform: 'android', last_seen_at: now, updated_at: now }, { onConflict: 'user_id,onesignal_id' });
    } catch {
      if (attempt < 5) pushSyncTimers.push(setTimeout(() => syncPushSubscription(attempt + 1), 2000 * (attempt + 1)));
    }
  }
  window.nabdPushNotify = async (kind, body, threadId) => {
    const payload = { kind, body: String(body || '').slice(0, 200), thread_id: threadId || null };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const c = client(); if (!c?.functions) throw new Error('client-not-ready');
        const s = await session(); if (!s) throw new Error('session-not-ready');
        const { error } = await c.functions.invoke('send-chat-notification', { body: payload });
        if (!error) return true;
        throw error;
      } catch {
        if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 700 * (attempt + 1)));
      }
    }
    return false;
  };
  const markRead = (scope, iso) => { const c = client(); if (!c) return; Promise.resolve(c.rpc('read_state_set', { p_scope: scope, p_at: iso })).then(() => soon(150)).catch(() => {}); };
  window.nabdBadges = {
    refresh,
    clear(key) { counts[key] = 0; paint(); },
    /* آخر خبر ظهر فعلاً على الشاشة: يبقى ما بعده غير مقروء */
    seenNews(iso) { iso = iso || new Date().toISOString(); if (!get(NK) || iso > get(NK)) set(NK, iso); markRead('news', iso); counts.news = 0; paint(); },
    seenChat(iso) { iso = iso || new Date().toISOString(); if (!get(CK) || iso > get(CK)) set(CK, iso); markRead('chat_public', iso); paint(); },
    counts: () => ({ ...counts })
  };
  const start = () => {
    const nav = document.getElementById('bottomNav');
    if (nav) new MutationObserver(paint).observe(nav, { childList: true });
    notifUI();
    setTimeout(refresh, 250);
    setInterval(refresh, 30000); /* شبكة أمان إن انقطع الاتصال اللحظي */
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    window.addEventListener('online', refresh);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  const st = document.createElement('style');
  st.textContent = '#bottomNav a,#bottomNav .bottom-link{position:relative}.nb-badge{position:absolute;top:2px;inset-inline-start:calc(50% + 4px);min-width:18px;height:18px;padding:0 5px;border-radius:99px;font:800 10.5px/18px Cairo,system-ui,sans-serif;text-align:center;color:#fff;background:#25d366;box-shadow:0 0 0 2px var(--panel,#fff);pointer-events:none}';
  document.head.appendChild(st);
})();
