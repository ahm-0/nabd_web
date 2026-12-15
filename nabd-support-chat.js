/* تفاعلات إيموجي على رسائل الدعم (للطالب وللمشرف). الضغط المطوّل أو النقر المزدوج على فقاعة يفتح شريط التفاعلات.
   تُحفظ في الخادم عند توفره (support_react)، وإلا محلياً على الجهاز. */
(() => {
  'use strict';
  const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
  const store = { thread: null, client: null, myId: null, onReply: null, map: {} }; // map[mid] = [{emoji,user}]
  const LS = 'nabd_support_reactions';
  const readLocal = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch { return {}; } };
  const writeLocal = v => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch { /* تجاهل */ } };

  const bubbleOf = el => el.querySelector(':scope > .wc-bubble, :scope > div') || el;
  function paint() {
    document.querySelectorAll('[data-mid]').forEach(msg => {
      const host = bubbleOf(msg); host.querySelector(':scope > .wc-rx')?.remove();
      const list = store.map[msg.dataset.mid] || []; if (!list.length) return;
      const counts = {}; list.forEach(r => { counts[r.emoji] = (counts[r.emoji] || 0) + 1; });
      const chip = document.createElement('div'); chip.className = 'wc-rx';
      chip.innerHTML = Object.entries(counts).map(([e, n]) => `<span class="${list.some(r => r.emoji === e && r.user === store.myId) ? 'is-mine' : ''}">${e}${n > 1 ? `<b>${n}</b>` : ''}</span>`).join('');
      host.appendChild(chip);
    });
  }
  async function load() {
    const local = readLocal(); store.map = {};
    Object.entries(local).forEach(([mid, emoji]) => { store.map[mid] = [{ emoji, user: store.myId }]; });
    if (store.client && store.thread) {
      try {
        const { data, error } = await store.client.rpc('support_get_reactions', { p_thread_id: store.thread });
        if (!error && Array.isArray(data)) { store.map = {}; data.forEach(r => { (store.map[r.message_id] ||= []).push({ emoji: r.emoji, user: r.user_id }); }); }
      } catch { /* نبقى على المحلي */ }
    }
    paint();
  }
  async function react(mid, emoji) {
    const list = store.map[mid] || []; const mine = list.find(r => r.user === store.myId);
    const next = mine && mine.emoji === emoji ? null : emoji;
    store.map[mid] = list.filter(r => r.user !== store.myId).concat(next ? [{ emoji: next, user: store.myId }] : []); paint();
    let saved = false;
    if (store.client) { try { const { error } = await store.client.rpc('support_react', { p_message_id: mid, p_emoji: emoji }); saved = !error; } catch { /* محلي */ } }
    if (!saved) { const local = readLocal(); if (next) local[mid] = next; else delete local[mid]; writeLocal(local); }
  }
  let picker = null;
  const closePicker = () => { picker?.remove(); picker = null; };
  function openPicker(msg) {
    closePicker();
    picker = document.createElement('div'); picker.className = 'wc-picker'; picker.setAttribute('role', 'toolbar');
    picker.innerHTML = EMOJIS.map(e => `<button type="button" data-rx="${e}" aria-label="تفاعل ${e}">${e}</button>`).join('') + (store.onReply ? '<button type="button" data-rx-reply aria-label="رد"><i class="fa-solid fa-reply"></i></button>' : '');
    document.body.appendChild(picker);
    const r = msg.getBoundingClientRect(); const w = picker.offsetWidth;
    picker.style.top = `${Math.max(70, r.top - 54)}px`; picker.style.left = `${Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8)}px`;
    picker.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rx) void react(msg.dataset.mid, b.dataset.rx); else if (store.onReply) store.onReply(msg);
      closePicker();
    });
  }
  let timer = null, startX = 0, startY = 0;
  document.addEventListener('pointerdown', e => {
    const msg = e.target.closest('[data-mid]:not([data-mid=""])'); if (!msg || e.target.closest('.wc-picker')) { if (!e.target.closest('.wc-picker')) closePicker(); return; }
    startX = e.clientX; startY = e.clientY; clearTimeout(timer); timer = setTimeout(() => openPicker(msg), 450);
  });
  document.addEventListener('pointermove', e => { if (timer && (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10)) { clearTimeout(timer); timer = null; } });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { clearTimeout(timer); timer = null; }));
  document.addEventListener('dblclick', e => { const msg = e.target.closest('[data-mid]:not([data-mid=""])'); if (msg) openPicker(msg); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-mid]')) e.preventDefault(); });
  window.addEventListener('scroll', closePicker, true);

  window.NabdSupportReactions = {
    configure(opts = {}) { Object.assign(store, { client: opts.client ?? store.client, thread: opts.thread ?? store.thread, myId: opts.myId ?? store.myId, onReply: opts.onReply ?? store.onReply }); return load(); },
    refresh: paint
  };
})();

/* صفحة الدعم والمساعدة: تحسينات الكتابة والرجوع واقتراحات سريعة */
(() => {
  'use strict';
  const form = document.getElementById('supportChatForm');
  if (!form) return;
  const input = form.querySelector('textarea[name="message"]');
  const send = form.querySelector('button[type="submit"]');
  const category = form.querySelector('select[name="category"]');
  const messages = document.getElementById('supportChatMessages');

  /* زر الرجوع يعود للصفحة التي جاء منها الطالب (الإعدادات أو الملف الشخصي) */
  const back = document.querySelector('.support-chat-back');
  if (back) back.addEventListener('click', event => {
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.origin === location.origin && history.length > 1) { event.preventDefault(); history.back(); }
    } catch { /* يبقى الرابط الافتراضي */ }
  });

  if (input && send) {
    const sync = () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 120) + 'px';
      send.disabled = !input.value.trim();
    };
    input.addEventListener('input', sync);
    form.addEventListener('submit', () => setTimeout(() => { input.style.height = 'auto'; sync(); }, 0));
    sync();
  }

  /* اقتراحات سريعة عند عدم وجود رسائل بعد */
  const SUGGESTIONS = [
    ['مشكلة بتسجيل الدخول', 'مشكلة تقنية'],
    ['استفسار عن الاشتراك', 'استفسار عام'],
    ['مساعدة بدراستي', 'مساعدة دراسية'],
    ['اقتراح لتطوير التطبيق', 'اقتراح تطوير']
  ];
  const paintSuggestions = () => {
    const empty = messages && messages.querySelector('.support-chat-empty');
    if (!empty || empty.querySelector('.support-suggestions') || !input) return;
    const wrap = document.createElement('div');
    wrap.className = 'support-suggestions';
    SUGGESTIONS.forEach(([label, cat]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.textContent = label;
      chip.addEventListener('click', () => {
        if (category) category.value = cat;
        input.value = label + ': ';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
      });
      wrap.appendChild(chip);
    });
    empty.appendChild(wrap);
  };
  if (messages) {
    paintSuggestions();
    new MutationObserver(paintSuggestions).observe(messages, { childList: true });
  }
})();

/* الدعم والمساعدة بنمط الدردشة: سحب للرد + إرسال فوري بلا انتظار + تفاعلات مفعّلة */
(() => {
  'use strict';
  const form = document.getElementById('supportChatForm');
  const messages = document.getElementById('supportChatMessages');
  if (!form || !messages) return;
  const input = form.querySelector('textarea[name="message"]');
  const category = form.querySelector('select[name="category"]');
  const quoteBar = document.getElementById('supportQuote');
  const quoteName = document.getElementById('supportQuoteName');
  const quoteText = document.getElementById('supportQuoteText');
  let quote = null;

  const clearQuote = () => { quote = null; if (quoteBar) quoteBar.hidden = true; };
  document.getElementById('supportQuoteClear')?.addEventListener('click', clearQuote);
  const setQuote = (text, who) => {
    quote = { text, who };
    if (quoteName) quoteName.textContent = 'الرد على ' + who;
    if (quoteText) quoteText.textContent = text;
    if (quoteBar) quoteBar.hidden = false;
    input?.focus();
  };

  /* السحب على أي رسالة للرد عليها، مثل قسم الدردشة */
  let press = null;
  messages.addEventListener('pointerdown', event => {
    const row = event.target.closest('.support-message');
    if (!row) { press = null; return; }
    press = { row, x: event.clientX, y: event.clientY, dx: 0, swiping: false };
  });
  messages.addEventListener('pointermove', event => {
    if (!press) return;
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (!press.swiping && (Math.abs(dy) > 10 || Math.abs(dx) > 10)) {
      if (Math.abs(dx) > Math.abs(dy) * 1.4) press.swiping = true;
      else { press = null; return; }
    }
    if (press.swiping) {
      press.dx = dx;
      press.row.style.transform = `translateX(${Math.max(-72, Math.min(72, dx * 0.6))}px)`;
    }
  });
  const endSwipe = () => {
    if (!press) return;
    const p = press; press = null;
    if (!p.swiping) return;
    p.row.style.transition = 'transform .18s';
    p.row.style.transform = '';
    setTimeout(() => { p.row.style.transition = ''; }, 200);
    if (Math.abs(p.dx) >= 60) {
      const text = (p.row.querySelector('p')?.textContent || '').trim();
      if (text) {
        try { navigator.vibrate?.(8); } catch { /* غير مدعوم */ }
        setQuote(text.replace(/^↩️ الرد على:.*\n\n/s, ''), p.row.classList.contains('admin') ? 'فريق الدعم' : 'رسالتك');
      }
    }
  };
  messages.addEventListener('pointerup', endSwipe);
  messages.addEventListener('pointercancel', endSwipe);

  /* تفعيل التفاعلات على رسائل الدعم (ضغط مطوّل أو نقر مزدوج) وحفظها بالخادم */
  (async () => {
    try {
      const client = window.nabdSupabase;
      if (!client || !window.NabdSupportReactions) return;
      const { data: sessionData } = await client.auth.getSession();
      const myId = sessionData?.session?.user?.id || 'me';
      const { data } = await client.rpc('support_get_my_thread');
      window.NabdSupportReactions.configure({ client, thread: data?.id || null, myId });
    } catch { /* تبقى التفاعلات محلية */ }
  })();

  /* إرسال فوري: تظهر الرسالة مباشرة ولا ننتظر الخادم ولا إعادة تحميل المحادثة */
  const timeNow = () => { try { return new Intl.DateTimeFormat('ar-SY', { hour: 'numeric', minute: '2-digit' }).format(new Date()); } catch { return ''; } };
  const appendBubble = text => {
    messages.querySelector('.support-chat-empty')?.remove();
    const row = document.createElement('article');
    row.className = 'support-message student is-pending';
    const box = document.createElement('div');
    const p = document.createElement('p'); p.textContent = text;
    const small = document.createElement('small'); small.textContent = timeNow() + ' · جارٍ الإرسال…';
    box.append(p, small); row.appendChild(box); messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
    return { row, small };
  };
  const deliver = async (text, cat, bubble) => {
    const client = window.nabdSupabase;
    try {
      if (!client) throw new Error('no-client');
      const { error } = await client.rpc('support_send_message', { p_category: cat, p_body: text });
      if (error) throw error;
      window.nabdPushNotify?.('support', text);
      bubble.row.classList.remove('is-pending', 'is-failed');
      bubble.small.innerHTML = '';
      bubble.small.append(document.createTextNode(timeNow() + ' '));
      const tick = document.createElement('i');
      tick.className = 'fa-solid fa-check-double';
      tick.style.cssText = 'color:#63dbab;font-size:9px';
      bubble.small.appendChild(tick);
    } catch {
      bubble.row.classList.remove('is-pending');
      bubble.row.classList.add('is-failed');
      bubble.small.textContent = 'تعذر الإرسال — اضغط لإعادة المحاولة';
      bubble.row.onclick = () => {
        bubble.row.onclick = null;
        bubble.row.classList.remove('is-failed');
        bubble.row.classList.add('is-pending');
        bubble.small.textContent = timeNow() + ' · جارٍ الإرسال…';
        void deliver(text, cat, bubble);
      };
    }
  };
  form.addEventListener('submit', event => {
    const raw = String(input?.value || '').trim();
    if (!raw) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const text = quote ? `↩️ الرد على: ${quote.text.slice(0, 180)}\n\n${raw}` : raw;
    const cat = String(category?.value || 'استفسار عام');
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    clearQuote();
    const bubble = appendBubble(text);
    void deliver(text, cat, bubble);
  }, true);
})();
