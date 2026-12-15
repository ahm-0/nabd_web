/* تعلّم الإنكليزية: قسمان (التاسع/البكلوريا) بمراحل اختيار وتوصيل وتحديات وإنجازات، و20 مرحلة مجانية لكل قسم ثم PRO */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), SEC = window.EN_SECTIONS || {}, PRO = window.EN_PRO || {}, KEY = 'nabd_en_v2';
  const DICT = window.EN_DICT || {}; const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const todayS = () => new Date().toISOString().slice(0, 10);
  const fresh = () => ({ xp: 0, streak: { day: '', n: 0 }, done: { nine: {}, bac: {} }, ach: {}, daily: '', matches: 0 });
  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'), f = fresh(); return Object.assign(f, o, { done: Object.assign(f.done, o.done || {}) }); } catch { return fresh(); } };
  let isPro = false; try { isPro = localStorage.getItem('nabd_en_pro') === '1'; } catch { /* */ }
  const setPro = v => { isPro = !!v; try { localStorage.setItem('nabd_en_pro', v ? '1' : '0'); } catch { /* */ } };
  let st = load(); Object.keys(SEC).forEach(k => { st.done[k] = st.done[k] || {}; }); let syncUid = null, syncTmr = 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* تجاهل */ } clearTimeout(syncTmr); if (syncUid) syncTmr = setTimeout(push, 1200); };
  async function push() { const c = window.nabdSupabase; if (!c || !syncUid) return; try { await c.rpc('english_progress_save', { p_data: st }); } catch { /* سيُعاد لاحقاً */ } }
  function mergeProg(a, b) {
    const o = fresh(); a = a || {}; b = b || {};
    o.xp = Math.max(a.xp || 0, b.xp || 0); o.matches = Math.max(a.matches || 0, b.matches || 0); o.daily = [a.daily || '', b.daily || ''].sort().pop();
    const sa = a.streak || {}, sb = b.streak || {}; o.streak = (sa.day || '') > (sb.day || '') ? sa : (sb.day || '') > (sa.day || '') ? sb : ((sa.n || 0) >= (sb.n || 0) ? sa : sb); if (!o.streak.day) o.streak = { day: '', n: 0 };
    o.ach = Object.assign({}, b.ach || {}, a.ach || {});
    Object.keys(SEC).forEach(k => { const x = (a.done || {})[k] || {}, y = (b.done || {})[k] || {}, r = {}; new Set([...Object.keys(x), ...Object.keys(y)]).forEach(i => { r[i] = Math.max(x[i] || 0, y[i] || 0); }); o.done[k] = r; });
    return o;
  }
  (async () => {
    const c = window.nabdSupabase; if (!c || !c.auth) return;
    try {
      const { data: ss } = await c.auth.getSession(); const uid = ss && ss.session && ss.session.user && ss.session.user.id; if (!uid) return;
      const { data: srv, error } = await c.rpc('english_progress_get'); if (error) return;
      let last = null; try { last = localStorage.getItem('nabd_en_uid'); } catch { /* */ }
      st = !last || last === uid ? mergeProg(st, srv) : mergeProg(fresh(), srv);
      try { localStorage.setItem('nabd_en_uid', uid); } catch { /* */ }
      syncUid = uid; save(); push(); if (typeof show === 'function') show(view, cur);
    } catch { /* بلا اتصال */ }
  })();
  function bumpStreak() { const t = todayS(); if (st.streak.day === t) return; const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); st.streak = { day: t, n: st.streak.day === y ? st.streak.n + 1 : 1 }; }
  const level = () => Math.floor(st.xp / 60) + 1;
  const snd = n => { if (window.nabdSound) window.nabdSound.play(n); };

  /* ---- الصوت ---- */
  let voice = null;
  function pickVoice() { const v = (window.speechSynthesis && speechSynthesis.getVoices()) || []; voice = v.find(x => /^en[-_]US/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  let warned = false, ttsAudio = null;
  /* بديل صوتي عبر الإنترنت: WebView في التطبيق غالباً بلا speechSynthesis */
  function speakOnline(t, rate) {
    try {
      const chunks = String(t).match(/.{1,180}(\s|$)/g) || [String(t)];
      let i = 0;
      const next = () => {
        if (i >= chunks.length) return;
        const q = encodeURIComponent(chunks[i++].trim());
        const sources = [
          'https://dict.youdao.com/dictvoice?audio=' + q + '&type=2',
          'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=' + q
        ];
        let si = 0;
        const trySource = () => {
          if (si >= sources.length) { if (!warned) { warned = true; alert('تعذر تشغيل الصوت، تحقق من الاتصال بالإنترنت.'); } return; }
          ttsAudio = new Audio(sources[si++]);
          ttsAudio.playbackRate = rate && rate < 0.6 ? 0.65 : 1;
          ttsAudio.onended = next;
          ttsAudio.onerror = trySource;
          ttsAudio.play().catch(trySource);
        };
        trySource();
      };
      if (ttsAudio) { ttsAudio.pause(); }
      next();
    } catch { /* تجاهل */ }
  }
  function speak(t, rate) {
    if (!t) return;
    try { if (window.NabdAndroid?.speak && window.NabdAndroid.speak(String(t), rate || 0.85)) return; } catch { /* تجاهل */ }
    if (!('speechSynthesis' in window) || !voice) { speakOnline(t, rate); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = rate || 0.85; u.voice = voice;
      u.onerror = () => speakOnline(t, rate);
      speechSynthesis.speak(u);
    } catch { speakOnline(t, rate); }
  }
  let ac = null;
  function beep(ok) { if (window.nabdSound) { window.nabdSound.play(ok ? 'success' : 'error'); return; } try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination); o.type = 'sine'; const t = ac.currentTime; o.frequency.setValueAtTime(ok ? 660 : 220, t); if (ok) o.frequency.setValueAtTime(880, t + 0.1); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + (ok ? 0.28 : 0.35)); o.start(t); o.stop(t + 0.4); } catch { /* تجاهل */ } }

  const tap = t => String(t).split(/(\s+)/).map(p => /^\s+$/.test(p) ? p : `<span class="en-tw" data-w="${esc(p.replace(/[^A-Za-z']/g, '').toLowerCase())}">${esc(p)}</span>`).join('');
  const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch { /* تجاهل */ } };
  function pop(el) {
    const w = el.dataset.w; if (!w) return; speak(el.textContent.replace(/[^A-Za-z']/g, ''));
    let p = $('#enPop'); if (!p) { p = document.createElement('div'); p.id = 'enPop'; p.className = 'en-pop'; ov.appendChild(p); }
    const r = el.getBoundingClientRect(); p.innerHTML = `<b>${esc(el.textContent.replace(/[^A-Za-z']/g, ''))}</b> ${esc(DICT[w] || 'لا يوجد معنى مسجّل لهذه الكلمة بعد')}`;
    p.style.display = 'block'; p.style.top = Math.max(60, r.top - 54) + 'px'; p.style.left = Math.min(window.innerWidth - 220, Math.max(10, r.left + r.width / 2 - 100)) + 'px';
    clearTimeout(pop.t); pop.t = setTimeout(() => { p.style.display = 'none'; }, 2600);
  }
  function listen(word, done) {
    if (!SR) return done(null);
    let fin = false; const rec = new SR(); rec.lang = 'en-US'; rec.maxAlternatives = 5; rec.interimResults = false;
    const end = v => { if (fin) return; fin = true; try { rec.stop(); } catch { /* تجاهل */ } done(v); };
    rec.onresult = e => { const alts = [...e.results[0]].map(a => a.transcript.toLowerCase().replace(/[^a-z' ]/g, '').trim()), w = word.toLowerCase(); end(alts.some(a => a === w || a.includes(w) || (w.length > 3 && lev(a, w) <= 1))); };
    rec.onerror = () => end(null); rec.onnomatch = () => end(false); rec.onend = () => end(false);
    try { rec.start(); } catch { end(null); }
    setTimeout(() => end(false), 7000);
  }
  function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }


  const OWL = `<svg viewBox="0 0 120 130" width="96" height="104" aria-hidden="true"><ellipse cx="60" cy="124" rx="30" ry="5" fill="rgba(0,0,0,.12)"/><path d="M22 30L34 6l16 18M98 30L86 6 70 24" fill="#1e3a8a"/><ellipse cx="60" cy="74" rx="44" ry="48" fill="#2563eb"/><ellipse cx="60" cy="88" rx="30" ry="32" fill="#bfdbfe"/><path d="M34 90h12l6-10 8 18 7-14h19" fill="none" stroke="#2563eb" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="42" cy="52" r="17" fill="#fff"/><circle cx="78" cy="52" r="17" fill="#fff"/><g class="op"><circle cx="44" cy="54" r="8" fill="#0f172a"/><circle cx="47" cy="51" r="3" fill="#fff"/></g><g class="op"><circle cx="76" cy="54" r="8" fill="#0f172a"/><circle cx="79" cy="51" r="3" fill="#fff"/></g><path d="M54 62h12l-6 10z" fill="#f59e0b"/><path d="M14 80c-8 10-6 28 6 36 2-14 4-26-6-36zM106 80c8 10 6 28-6 36-2-14-4-26 6-36z" fill="#1d4ed8"/><path d="M22 28l38-14 38 14-38 14z" fill="#0f172a"/><path d="M98 30v16" stroke="#facc15" stroke-width="3"/><circle cx="98" cy="48" r="4" fill="#facc15"/></svg>`;

  /* ---------- الإنجازات ---------- */
  const doneCount = k => Object.keys(st.done[k] || {}).filter(i => !/^(ch|nch|ach)/.test(i) || true).length;
  const stagesDone = k => (SEC[k].path || []).filter(n => n.t !== 'ch' && st.done[k][n.id]).length;
  const totalStars = () => Object.values(st.done).reduce((s, d) => s + Object.values(d).reduce((a, b) => a + b, 0), 0);
  const wordsLearned = () => Object.keys(SEC).reduce((s, k) => s + (SEC[k].path || []).filter(n => n.t !== 'ch' && st.done[k][n.id]).reduce((a, n) => a + n.stage.words.length, 0), 0);
  const ACH = [
    ['first', '🌱', 'البداية', 'أكمل أول مرحلة', () => stagesDone('nine') + stagesDone('bac') >= 1],
    ['w50', '📚', 'خمسون كلمة', 'تعلّم 50 كلمة', () => wordsLearned() >= 50],
    ['w100', '🧠', 'مئة كلمة', 'تعلّم 100 كلمة', () => wordsLearned() >= 100],
    ['perfect', '💎', 'بلا أخطاء', 'أكمل مرحلة بثلاث نجوم', () => Object.values(st.done).some(d => Object.values(d).some(v => v === 3))],
    ['stars30', '⭐', 'جامع النجوم', 'اجمع 30 نجمة', () => totalStars() >= 30],
    ['s3', '🔥', 'ثلاثة أيام', 'تعلّم 3 أيام متتالية', () => st.streak.n >= 3],
    ['s7', '🏅', 'أسبوع متواصل', 'تعلّم 7 أيام متتالية', () => st.streak.n >= 7],
    ['match5', '🔗', 'ملك التوصيل', 'أنهِ 5 جولات توصيل', () => st.matches >= 5],
    ['ch1', '🏆', 'قاهر التحدي', 'اجتز أول تحدٍّ', () => Object.values(st.done).some(d => Object.keys(d).some(i => /ch\d/.test(i)))],
    ['ten', '🎖️', 'عشر مراحل', 'أكمل 10 مراحل', () => stagesDone('nine') + stagesDone('bac') >= 10],
    ['all', '👑', 'نهاية المجاني', 'أكمل كل المراحل المجانية في قسم', () => Object.keys(SEC).some(k => stagesDone(k) >= Math.min(SEC[k].free, SEC[k].stages.length) && SEC[k].stages.length >= SEC[k].free)]
  ];
  function checkAch() { const got = []; ACH.forEach(([id, ic, nm, , fn]) => { if (!st.ach[id] && fn()) { st.ach[id] = todayS(); got.push([ic, nm]); } }); if (got.length) save(); return got; }

  /* ---------- بناء المسار ---------- */
  function buildPath(k) {
    const s = SEC[k]; if (s.path) return s.path; const out = [];
    s.stages.forEach((stg, i) => {
      out.push({ id: stg.id, t: 'ls', n: i + 1, stage: stg, label: 'المرحلة ' + (i + 1), pro: i >= s.free });
      if ((i + 1) % 5 === 0) { const c = (i + 1) / 5; out.push({ id: s.prefix + 'ch' + c, t: 'ch', n: c, from: Math.max(0, i - 4), to: i, label: 'تحدي المراجعة', pro: i >= s.free }); }
    });
    s.path = out; return out;
  }
  Object.keys(SEC).forEach(buildPath);
  const unlockedAt = (k, i) => (!SEC[k].path[i].pro || isPro) && (i === 0 || !!st.done[k][SEC[k].path[i - 1].id]);
  const poolOf = k => SEC[k].all || (SEC[k].all = SEC[k].stages.flatMap(x => x.words));

  /* ---------- الواجهات ---------- */
  let view = 'path', cur = 'bac';
  const stat = (v, l) => `<div class="en-st"><b>${v}</b><span>${l}</span></div>`;
  const TABS = [['bac', 'أدبي'], ['sci', 'علمي'], ['nine', 'تاسع'], ['pro', 'PRO']];
  function tabs() { $('#enTabs').innerHTML = TABS.map(([k, n]) => `<button type="button" class="en-tab ${(k === 'pro' ? view === 'pro' : view === 'path' && cur === k) ? 'on' : ''} ${k === 'pro' ? 'gold' : ''}" data-tab="${k}">${k === 'pro' ? '<i class="fa-solid fa-crown"></i> ' : ''}${n}</button>`).join(''); }
  function head() {
    tabs();
    const box = $('#enStats');
    if (view === 'pro') { box.hidden = true; } else {
      box.hidden = false; const k = cur, total = SEC[k].stages.length, done = stagesDone(k), words = done * 5;
      box.innerHTML = `<span class="dp-s"><i>✅</i><b>${done}<small> / ${total}</small></b><em>مرحلة</em></span><span class="dp-s"><i>⚡</i><b>${st.xp}</b><em>نقطة</em></span><span class="dp-s"><i>🔥</i><b>${st.streak.n || 0}</b><em>نشاط</em></span><span class="dp-s"><i>📚</i><b>${words}</b><em>كلمة</em></span>`;
    }
    $('#enCurT').textContent = 'تعلّم الإنكليزية'; $('#enCurS').textContent = view === 'pro' ? 'اشتراك PRO' : SEC[cur].title;
  }
  function hub() {
    const card = k => { const s = SEC[k], p = SEC[k].stages, d = stagesDone(k); return `<button type="button" class="en-sec" data-go="${k}" style="--c:${s.color}"><span class="en-sec-i">${s.icon}</span><span class="en-sec-t"><b>${esc(s.title)}</b><small>${esc(s.sub)}</small><span class="en-sec-b"><i style="width:${Math.round(d / p.length * 100)}%"></i></span><small>${d} / ${p.length} مرحلة · ${poolOf(k).length} كلمة · أول ${s.free} مجانية</small></span><i class="fa-solid fa-chevron-left"></i></button>`; };
    const dOk = st.daily === todayS(), any = Object.keys(SEC).some(k => buildPath(k).some(n => st.done[k][n.id]));
    $('#enHub').innerHTML = `${card('bac')}${card('nine')}
      <button type="button" class="en-daily ${dOk ? 'ok' : ''}" data-daily="1"><span>🎯</span><span class="en-sec-t"><b>تحدي اليوم</b><small>${dOk ? 'أنجزته اليوم! عد غداً' : any ? '10 أسئلة من الكلمات التي تعلّمتها' : 'أكمل مرحلة أولاً لفتح التحدي'}</small></span></button>
      <button type="button" class="en-pro" data-pro="1"><span>👑</span><span class="en-sec-t"><b>${esc(PRO.title || 'PRO')}</b><small>${esc(PRO.tagline || '')}</small></span><i class="fa-solid fa-chevron-left"></i></button>`;
  }

  /* ---------- كلام البومة ---------- */
  const OWLK = { last: 'nabd_en_last_lesson', visit: 'nabd_en_last_visit' };
  const lsNum = k => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* */ } };
  const studentName = () => { try { const o = JSON.parse(localStorage.getItem('nabd_v3_student') || '{}'); return String(o.first || '').trim().split(/\s+/)[0] || 'يا بطل'; } catch { return 'يا بطل'; } };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const OWL_MSG = {
    call: n => [`أبداً.. وينك يا ${n}؟ تعال أدرس الإنكليزي 📚`, `وينك يا ${n}، تعال أدرس الإنكليزي`, `${n}.. تعال أدرس شوي، مرحلة وحدة بس 💪`, `يا ${n} الكلمات عم تشتاقلك، تعال 🥺`],
    guilt: n => ['والله بكرة رح تندم لأنك ما درستن 🙂💔', 'خلصنا تعال أدرس 😤', `${n}.. الامتحان ما بيستنى حدا ⏰`, 'كل كلمة بتحفظها اليوم علامة بكرة ✨', 'لا تخليني أزعل منك 🙂💔', 'دقيقتين بس وبترجع بطل 🦉'],
    scold: n => ['ارقد وحاج تطلع وتفوت 😡', `يا ${n} كل شوي طالع وفايت! ثبّت وادرس 😠`, 'ثبّت مكانك وادرس، مو تلف 😡', 'طلعت وفتت وما درست شي! 😤'],
    away: (n, d) => [`إذا ما رح تدرس رح ازعل 💔🙂`, `صرلك ${d} أيام ما فتت درس يا ${n}.. زعلانة منك 💔`, `رح أخبر المعلم إنك مو عم تدرس 😤`, `يا ${n} إذا ما رجعت تدرس رح أنقر على الشاشة لحتى تصحى 😠`],
    far: (n, d) => [`${n}!! صرلك ${d} أيام بلا دراسة؟! هاد آخر تحذير 😭`, `والله زعلت منك يا ${n}.. ${d} أيام وأنا لحالي هون 💔🙂`, 'إذا ما رح تدرس رح ازعل 💔🙂 وبكرة بتندم والله']
  };
  const ENTER = (() => {  // السياق يُحسب مرة واحدة عند الدخول للقسم
    const now = Date.now(), last = lsNum(OWLK.last), visit = lsNum(OWLK.visit), n = studentName(); lsSet(OWLK.visit, now);
    const away = last ? Math.floor((now - last) / 864e5) : 0;
    if (last && away >= 7) return pick(OWL_MSG.far(n, away));
    if (last && away >= 2) return pick(OWL_MSG.away(n, away));
    if (visit && now - visit < 4 * 60e3 && last < visit) return pick(OWL_MSG.scold(n));
    return pick(visit ? [...OWL_MSG.call(n), ...OWL_MSG.guilt(n)] : ['ابدأ!']);
  })();
  let enterUsed = false, lastTalk = '';
  function owlTalk(owl) {
    const bub = owl.querySelector('.en-bub'); let tm = 0;
    const say = (t, ms) => {
      bub.textContent = t; bub.classList.add('talk'); bub.style.transform = '';
      const r = bub.getBoundingClientRect(), W = window.innerWidth, dx = r.left < 8 ? 8 - r.left : r.right > W - 8 ? W - 8 - r.right : 0; if (dx) bub.style.transform = `translateX(${Math.round(dx)}px)`;
      clearTimeout(tm); tm = setTimeout(() => { bub.classList.remove('talk'); bub.style.transform = ''; bub.textContent = 'ابدأ!'; }, ms || 6500);
    };
    if (!enterUsed && ENTER !== 'ابدأ!') { enterUsed = true; setTimeout(() => say(ENTER, 7500), 700); } else enterUsed = true;
    owl.addEventListener('animationend', e => { if (e.animationName === 'owlHop') owl.classList.remove('hop'); });
    owl.addEventListener('click', () => {
      const n = studentName(), pool = [...OWL_MSG.call(n), ...OWL_MSG.guilt(n), ...OWL_MSG.scold(n)]; let t = pick(pool), g = 0; while (t === lastTalk && g++ < 6) t = pick(pool); lastTalk = t;
      owl.classList.remove('hop'); void owl.offsetWidth; owl.classList.add('hop'); try { navigator.vibrate && navigator.vibrate(25); } catch { /* */ } snd('tap'); say(t);
    });
  }
  function placeOwl(k, curIdx, nodes) {
    if (curIdx < 0) return;
    const owl = document.createElement('div'); owl.className = 'en-owl'; owl.innerHTML = `<div class="en-bub">ابدأ!</div>${OWL}`; nodes.appendChild(owl); owlTalk(owl);
    const pos = idx => { const w = nodes.querySelectorAll('.en-nw')[idx]; if (!w) return null; const nb = w.querySelector('.en-node'), r = nb.getBoundingClientRect(), n = nodes.getBoundingClientRect(), cx = r.left + r.width / 2 - n.left, left = cx >= n.width / 2 ? cx - r.width / 2 - 100 : cx + r.width / 2 + 14; return { left: Math.max(0, Math.min(n.width - 84, left)), top: r.top - n.top - 26 }; };
    const set = p => { owl.style.left = p.left + 'px'; owl.style.top = p.top + 'px'; };
    const cur = pos(curIdx); if (!cur) return; let prevIdx = -1; const SK = 'nabd_en_owl_' + k; try { prevIdx = +sessionStorage.getItem(SK); if (isNaN(prevIdx)) prevIdx = -1; } catch { /* */ }
    const prev = prevIdx >= 0 && prevIdx < curIdx ? pos(prevIdx) : null;
    if (prev) { owl.style.transition = 'none'; set(prev); void owl.offsetWidth; owl.style.transition = 'left .85s cubic-bezier(.45,.05,.3,1), top .85s cubic-bezier(.45,.05,.3,1)'; owl.classList.add('flying'); set(cur); setTimeout(() => owl.classList.remove('flying'), 900); } else { owl.style.transition = 'none'; set(cur); }
    try { sessionStorage.setItem(SK, String(curIdx)); } catch { /* */ }
    if (curIdx > 2) setTimeout(() => { owl.scrollIntoView({ block: 'center', behavior: prev ? 'smooth' : 'auto' }); }, prev ? 150 : 40); if (curIdx > 2) setTimeout(() => { if (!document.body.classList.contains('en-lesson')) owl.scrollIntoView({ block: 'center' }); }, prev ? 1100 : 350);
    if (!window.__owlLook) { window.__owlLook = true; const look = e => { const o = document.querySelector('.en-owl svg'); if (!o) return; const t = e.touches ? e.touches[0] : e, r = o.getBoundingClientRect(), dx = (t.clientX - (r.left + r.width / 2)) / 120, dy = (t.clientY - (r.top + r.height / 2)) / 160; o.style.setProperty('--px', Math.max(-5, Math.min(5, dx * 5)) + 'px'); o.style.setProperty('--py', Math.max(-3, Math.min(5, dy * 4 + 1)) + 'px'); }; window.addEventListener('pointermove', look, { passive: true }); window.addEventListener('touchstart', look, { passive: true }); window.addEventListener('scroll', () => { const o = document.querySelector('.en-owl svg'); if (o) { o.style.setProperty('--px', '0px'); o.style.setProperty('--py', '3px'); } }, { passive: true }); }
  }
  const OWLI = '<svg class="en-oi" viewBox="0 0 48 48" aria-hidden="true"><path d="M7 8l9 6h16l9-6v19c0 9-8 15-17 15S7 36 7 27z" fill="#fff"/><circle cx="17" cy="24" r="7.5" fill="var(--c)"/><circle cx="31" cy="24" r="7.5" fill="var(--c)"/><circle cx="17" cy="24" r="4" fill="#fff"/><circle cx="31" cy="24" r="4" fill="#fff"/><circle cx="18" cy="24.5" r="2" fill="#1f2937"/><circle cx="30" cy="24.5" r="2" fill="#1f2937"/><path d="M21.5 30h5l-2.5 5z" fill="#fbbf24"/></svg>';
  let pathAbort = null;
  function path(k) {
    if (pathAbort) { pathAbort.disconnect(); pathAbort = null; }
    const s = SEC[k], P = buildPath(k), offs = [0, 46, 70, 46, 0, -46, -70, -46], total = s.stages.length;
    if (!total) { $('#enPath').innerHTML = `<div class="dp-soon"><div>${OWL}</div><h3>${esc(s.title)}</h3><p>مفردات هذا القسم قيد الإضافة، ستظهر مراحله هنا قريباً.</p></div>`; return; }
    const curIdx = P.findIndex((x, i) => !st.done[k][x.id] && unlockedAt(k, i)), dOk = st.daily === todayS();
    const node = i => {
      const nd = P[i], open = unlockedAt(k, i), dn = !!st.done[k][nd.id], isCur = i === curIdx, o = offs[i % 8], stars = dn && nd.t !== 'ch' ? st.done[k][nd.id] : 0;
      let h = '';
      if (nd.pro && !isPro && !P[i - 1].pro) h += `<button type="button" class="dp-sub-card slim" data-pro="1"><span class="dp-crown"><i class="fa-solid fa-crown"></i></span><b>PRO · باقي المراحل</b><small>فعّل PRO لفتح ${total - s.free} مرحلة</small><span class="dp-btn">فعّل PRO</span></button>`;
      const ico = nd.t === 'ch' ? '<i class="fa-solid fa-trophy"></i>' : OWLI;
      const star3 = nd.t === 'ch' ? '' : `<span class="en-stars">${[1, 2, 3].map(q => `<i class="${q <= stars ? 'on' : ''}">★</i>`).join('')}</span>`;
      return h + `<div class="en-nw" style="transform:translateX(${o}px)"><button type="button" class="en-node dp ${nd.t} ${open ? '' : 'lock'} ${dn ? 'done' : ''}" style="--c:${nd.t === 'ch' ? '#a855f7' : s.color}" data-i="${i}" ${nd.pro && !isPro ? 'data-pro="1"' : ''} aria-label="${esc(nd.label)}">${open ? (dn ? '<i class="fa-solid fa-check"></i>' : ico) : '<i class="fa-solid fa-lock"></i>'}</button>${star3}<span class="en-node-l">${esc(nd.label)}</span></div>`;
    };
    const firstPro = P.findIndex(x => x.pro), CH = 36;
    let shown = Math.min(P.length, Math.max(isPro ? curIdx + 20 : (firstPro < 0 ? P.length : firstPro + 8), 24));
    const box = $('#enPath');
    box.innerHTML = `<button type="button" class="dp-daily ${dOk ? 'ok' : ''}" data-daily="1"><span>🎯</span><b>تحدي اليوم</b><small>${dOk ? 'أنجزته اليوم ✓' : 'مراجعة سريعة من كلماتك'}</small></button><div id="enNodes"></div><div id="enMore" style="height:1px"></div>`;
    const nodes = $('#enNodes'); let at = 0;
    const add = n => { let h = ''; for (; at < Math.min(n, P.length); at++) h += node(at); nodes.insertAdjacentHTML('beforeend', h); };
    add(shown);
    if (at < P.length && 'IntersectionObserver' in window) {
      pathAbort = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { add(at + CH); if (at >= P.length) { pathAbort.disconnect(); pathAbort = null; } } }, { rootMargin: '900px 0px' });
      pathAbort.observe($('#enMore'));
    } else add(P.length);
    placeOwl(k, curIdx, nodes);
  }
  /* تأثير الضغط على المرحلة: شرارات + قفزة + صوت */
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('#enPath .en-node:not(.lock)'); if (!b) return;
    b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
    const r = b.getBoundingClientRect(), box = document.createElement('div'); box.className = 'en-spark'; box.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
    box.innerHTML = Array.from({ length: 8 }, (_, q) => `<i style="--a:${q * 45}deg">✦</i>`).join(''); document.body.appendChild(box); setTimeout(() => box.remove(), 650);
    snd('tap'); vib(15);
  }, { passive: true });
  function pro() {
    const wa = 'https://wa.me/' + (PRO.whatsapp || '') + '?text=' + encodeURIComponent('مرحباً، أريد كود تفعيل PRO لتطبيق نبض التفوق');
    $('#enPro').innerHTML = `<div class="pro-hero"><div class="pro-crown">👑</div><h2>${esc(PRO.title || '')}</h2><p>${esc(PRO.tagline || '')}</p>${isPro ? '<span class="pro-on">✓ PRO مفعّل على حسابك</span>' : ''}</div>
      ${(PRO.about || []).map(([ic, t, d]) => `<div class="pro-box pro-sec"><span>${ic}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`).join('')}
      <div class="pro-box"><b>ماذا تحصل عليه؟</b><ul>${(PRO.perks || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="pro-box"><b>تكلفة التفعيل: ${esc(PRO.price || '')}</b><p>الدفع عن طريق <b>${esc(PRO.pay || '')}</b></p><p>${esc(PRO.how || '')}</p>
        <a class="pro-wa" href="${wa}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> اطلب كود التفعيل عبر واتساب</a><p dir="ltr" class="pro-num">${esc(PRO.whatsappShow || '')}</p></div>
      ${isPro ? '' : `<div class="pro-box pro-pay"><b>الدفع عبر شام كاش</b><img class="pro-qr" id="proQr" src="shamcash-qr.jpg" alt="باركود حساب شام كاش" width="260" loading="lazy"><button type="button" class="pro-save" id="proSave"><i class="fa-solid fa-download"></i> حفظ الصورة في المعرض</button>
        <b style="margin-top:14px;display:block">خطوات تفعيل تعلّم الإنكليزية PRO</b><ol class="pro-steps"><li>احفظ صورة حساب شام كاش أو خذ لقطة شاشة للباركود أعلاه.</li><li>افتح تطبيق شام كاش وحوّل مبلغ <b>2 دولار</b> عبر الباركود أعلاه.</li><li>تواصل مع المشرف عبر واتساب وشارك إشعار التحويل للحصول على رمز تفعيل PRO.</li><li>أدخل الرمز في الخانة أدناه ثم اضغط «تفعيل».</li></ol></div>`}
      ${isPro ? '' : `<div class="pro-box"><b>لديك كود تفعيل؟</b><div class="pro-code"><input id="proCode" type="text" inputmode="latin" autocomplete="off" autocapitalize="characters" placeholder="أدخل الكود هنا" dir="ltr"><button type="button" id="proGo">تفعيل</button></div><p id="proMsg" class="pro-msg"></p></div>`}
      <div class="pro-box"><b>ملاحظة</b><p>لكل قسم ميزاته وتفعيله المنفصل: اشتراك PRO هنا يفتح «تعلّم الإنكليزية» فقط، أما «رسمات العلوم» فلها اشتراك PRO مستقل.</p></div>`;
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
    try { const { error } = await c.rpc('pro_redeem', { p_code: code, p_product: 'english' }); if (error) throw error; setPro(true); snd('success'); show('pro'); window.nabdProFx && window.nabdProFx('تم فتح كل مراحل تعلّم الإنكليزية'); toast('تم تفعيل PRO 🎉'); }
    catch (e) { msg.textContent = /invalid_code/.test(String(e && e.message)) ? 'الكود غير صحيح أو مستخدم سابقاً' : /not_authenticated/.test(String(e && e.message)) ? 'سجّل الدخول أولاً' : 'تعذر التفعيل، حاول لاحقاً'; msg.className = 'pro-msg bad'; snd('error'); }
  }
  (async () => { const c = window.nabdSupabase; if (!c) return; try { const { data, error } = await c.rpc('pro_status', { p_product: 'english' }); if (!error && typeof data === 'boolean') { const was = isPro; setPro(data); if (was !== data) show(view, cur); } } catch { /* */ } })();
  function show(v, k) {
    view = v; cur = k || cur;
    $('#enHub').hidden = true; $('#enPath').hidden = v !== 'path'; $('#enPro').hidden = v !== 'pro';
    if (v === 'path') path(cur); else pro();
    head(); window.scrollTo(0, 0);
  }
  function route() { const h = location.hash.slice(1); if (SEC[h]) show('path', h); else if (h === 'pro') show('pro'); else show('path', 'bac'); }
  window.addEventListener('hashchange', route);
  $('#enBack').addEventListener('click', () => { location.href = 'index.html'; });
  $('#enTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) location.replace('#' + b.dataset.tab); });
  $('#enHub').addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { location.hash = g.dataset.go; return; }
    if (e.target.closest('[data-pro]')) { location.hash = 'pro'; return; }
    if (e.target.closest('[data-daily]')) daily();
  });
  $('#enPath').addEventListener('click', e => {
    if (e.target.closest('[data-daily]')) { daily(); return; }
    if (e.target.closest('[data-pro]')) { location.hash = 'pro'; return; }
    const b = e.target.closest('.en-node'); if (!b) return; const i = +b.dataset.i;
    if (b.classList.contains('lock')) { toast('أنهِ المرحلة السابقة أولاً'); return; } start(cur, i);
  });
  $('#enAch').addEventListener('click', () => achSheet());
  function toast(t) { const el = $('#toast'); if (!el) return alert(t); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2200); }
  function achSheet() {
    const o = $('#enAchOv') || Object.assign(document.createElement('div'), { id: 'enAchOv', className: 'en-ov' }); if (!o.parentNode) document.body.appendChild(o);
    o.hidden = false; document.body.style.overflow = 'hidden';
    o.innerHTML = `<div class="en-top"><button class="en-x" type="button" data-x="1">✕</button><b style="flex:1">🏆 إنجازاتك</b></div><div class="en-body"><div class="ach-grid">${ACH.map(([id, ic, nm, ds]) => `<div class="ach ${st.ach[id] ? 'on' : ''}"><i>${st.ach[id] ? ic : '🔒'}</i><b>${nm}</b><small>${ds}</small></div>`).join('')}</div></div>`;
    o.onclick = e => { if (e.target.closest('[data-x]')) { o.hidden = true; document.body.style.overflow = ''; } };
  }

  /* ---------- محرك الدرس ---------- */
  const ov = $('#enOv'); document.body.appendChild(ov); let L = null;
  const distract = (w, pool, key) => shuffle(pool.filter(x => x.en !== w.en && x[key] !== w[key])).slice(0, 3);
  const mc = (w, type, pool) => {
    if (type === 'en2ar') return { type: 'mc', w, q: `ما معنى «${w.en}»؟`, ans: w.ar, opts: shuffle([w.ar, ...distract(w, pool, 'ar').map(x => x.ar)]), ltr: false, say: false };
    if (type === 'ar2en') return { type: 'mc', w, q: `كيف تقول «${w.ar}» بالإنكليزية؟`, ans: w.en, opts: shuffle([w.en, ...distract(w, pool, 'en').map(x => x.en)]), ltr: true };
    return { type: 'mc', w, q: 'اختر الكلمة التي سمعتها', ans: w.en, opts: shuffle([w.en, ...distract(w, pool, 'en').map(x => x.en)]), ltr: true, listen: true };
  };
  const MT = ['en2ar', 'ar2en', 'listen'];
  const matchStep = ws => ({ type: 'match', pairs: ws.slice(0, 5), left: shuffle(ws.slice(0, 5)), right: shuffle(ws.slice(0, 5)) });
  function steps(k, i) {
    const nd = SEC[k].path[i], pool = poolOf(k);
    if (nd.t === 'ch') { const ws = SEC[k].stages.slice(nd.from, nd.to + 1).flatMap(x => x.words), pick = shuffle(ws); return { list: shuffle([...pick.slice(0, 8).map((w, q) => mc(w, MT[q % 3], pool)), matchStep(pick.slice(8, 12)), matchStep(pick.slice(12, 16))]), hearts: 3 }; }
    const w = nd.stage.words, cards = w.map(x => ({ type: 'card', w: x })), five = w.slice(0, 5);
    return { list: [...cards, ...shuffle(w).map(x => mc(x, 'en2ar', pool)), matchStep(shuffle(five)), matchStep(shuffle(five))], hearts: 0 };
  }
  function start(k, i) {
    const nd = SEC[k].path[i], s = steps(k, i);
    L = { k, i, nd, list: s.list, idx: 0, hearts: s.hearts, maxHearts: s.hearts, mistakes: 0, total: s.list.length, ans: false, sel: -1, daily: false };
    ov.hidden = false; document.body.classList.add('en-lesson'); document.body.style.overflow = 'hidden'; pushLesson(); step();
  }
  function daily() {
    const any = Object.keys(SEC).flatMap(k => buildPath(k).filter(n => n.t !== 'ch' && st.done[k][n.id]).flatMap(n => n.stage.words.map(w => ({ w, k }))));
    if (st.daily === todayS()) return toast('أنجزت تحدي اليوم! عد غداً 🌙'); if (!any.length) return toast('أكمل مرحلة واحدة أولاً لفتح التحدي');
    const pick = shuffle(any).slice(0, 12), pool = any.map(x => x.w), list = [...pick.slice(0, 7).map((x, q) => mc(x.w, MT[q % 3], pool)), ...(pick.length >= 8 ? [matchStep(pick.slice(7, 11).map(x => x.w))] : [])];
    L = { k: pick[0].k, i: -1, nd: { t: 'daily', id: 'daily' }, list, idx: 0, hearts: 3, maxHearts: 3, mistakes: 0, total: list.length, ans: false, sel: -1, daily: true };
    ov.hidden = false; document.body.classList.add('en-lesson'); document.body.style.overflow = 'hidden'; pushLesson(); step();
  }
  /* زر الرجوع (أندرويد/إيماءة) يغلق الدرس فقط ولا يُخرج من القسم */
  let lessonHist = false;
  const pushLesson = () => { if (!lessonHist) { try { history.pushState({ enLesson: 1 }, '', location.href); lessonHist = true; } catch { /* */ } } };
  window.addEventListener('popstate', () => { if (lessonHist) { lessonHist = false; if (!ov.hidden) close(true); } });
  function close(fromPop) { if (!fromPop && lessonHist) { lessonHist = false; try { history.back(); } catch { /* */ } } ov.hidden = true; document.body.classList.remove('en-lesson'); document.body.style.overflow = ''; if ('speechSynthesis' in window) speechSynthesis.cancel(); L = null; show(view); }
  function frame(inner, footer) {
    const pct = Math.round((L.idx / L.total) * 100);
    ov.innerHTML = `<div class="en-top"><button class="en-x" type="button" aria-label="إغلاق" data-a="x">✕</button><div class="en-bar"><i style="width:${pct}%"></i></div>${L.maxHearts ? `<div class="en-hearts">❤ ${L.hearts}</div>` : ''}</div><div class="en-body">${inner}</div><div class="en-foot" id="enFoot">${footer}</div>`;
  }
  function step() {
    if (L.idx >= L.list.length) return finish();
    const q = L.list[L.idx]; L.ans = false; L.sel = -1; L.mp = null;
    if (q.type === 'card') {
      const ex = q.w.ex ? `<div class="en-ex">${tap(q.w.ex)}</div><div class="en-hint">👆 اضغط أي كلمة في الجملة لمعرفة معناها</div><div class="en-exa">${esc(q.w.exAr)}</div>` : '';
      frame(`<div class="en-card"><div class="en-emo">${q.w.ic || '📝'}</div><div class="en-w">${esc(q.w.en)}</div><div><button type="button" class="en-spk" data-a="sp"><i class="fa-solid fa-volume-high"></i> استمع</button> <button type="button" class="en-spk en-slow" data-a="slow">🐢 ببطء</button></div><div class="en-m">${esc(q.w.ar)}</div>${ex}${q.w.ex ? '<button type="button" class="en-spk" style="background:#7c3aed;box-shadow:0 4px 0 #6d28d9" data-a="sp2"><i class="fa-solid fa-volume-high"></i> الجملة</button>' : ''}</div>`, '<button class="en-go" type="button" data-a="next">متابعة</button>');
      setTimeout(() => speak(q.w.en), 250); return;
    }
    if (q.type === 'speak') {
      frame(`<h3 class="en-q">انطق هذه الكلمة بصوتك</h3><div class="en-card"><div class="en-emo">${q.w.ic || '🎤'}</div><div class="en-w">${esc(q.w.en)}</div><div class="en-m">${esc(q.w.ar)}</div><button type="button" class="en-spk" data-a="sp"><i class="fa-solid fa-volume-high"></i> استمع أولاً</button><button type="button" class="en-mic" id="enMic" data-a="mic">🎤</button><div class="en-fb" id="enFb">اضغط الميكروفون وانطق الكلمة</div></div>`, '<button class="en-go" type="button" data-a="skip" style="background:#64748b;box-shadow:0 5px 0 #475569">تخطّي</button>');
      return;
    }
    if (q.type === 'match') {
      L.mp = { l: -1, r: -1, ok: new Set() };
      frame(`<h3 class="en-q">وصّل كل كلمة بمعناها</h3><div class="mt-grid"><div class="mt-col">${q.left.map((w, j) => `<button type="button" class="mt-it mt-l" data-side="l" data-j="${j}">${esc(w.en)}</button>`).join('')}</div><div class="mt-col">${q.right.map((w, j) => `<button type="button" class="mt-it mt-r" data-side="r" data-j="${j}">${esc(w.ar)}</button>`).join('')}</div></div><div class="en-fb" id="enFb">اختر كلمة ثم معناها</div>`, '<button class="en-go" id="enChk" type="button" disabled>أكمل التوصيل</button>');
      return;
    }
    frame(`<h3 class="en-q">${esc(q.q)}</h3>${q.listen ? '<div style="text-align:center"><button type="button" class="en-spk" data-a="sp"><i class="fa-solid fa-volume-high"></i> أعد الاستماع</button></div>' : ''}<div class="en-opts">${q.opts.map((o, j) => `<button type="button" class="en-opt ${q.ltr ? 'en-l' : ''}" data-k="${j}">${esc(o)}</button>`).join('')}</div>`, '<div class="en-fb" id="enFb"></div><button class="en-go" id="enChk" type="button" data-a="chk" disabled>تحقق</button>');
    if (q.listen) setTimeout(() => speak(q.w.en), 300);
  }
  function check() {
    const q = L.list[L.idx]; if (L.ans || L.sel < 0) return; L.ans = true; const ok = q.opts[L.sel] === q.ans;
    ov.querySelectorAll('.en-opt').forEach((b, j) => { b.disabled = true; if (q.opts[j] === q.ans) b.classList.add('ok'); else if (j === L.sel) b.classList.add('bad'); });
    beep(ok); vib(ok ? 25 : [50, 30, 50]); $('#enFoot').classList.add(ok ? 'ok' : 'bad');
    $('#enFb').textContent = ok ? ['ممتاز! 🎉', 'أحسنت!', 'إجابة صحيحة ✅'][Math.floor(Math.random() * 3)] : `الإجابة الصحيحة: ${q.ans}`;
    const g = $('#enChk'); g.disabled = false; g.textContent = 'متابعة'; g.dataset.a = 'cont'; g.classList.toggle('bad', !ok);
    L.idx++; if (!ok) { L.mistakes++; if (L.maxHearts) L.hearts--; }
    if (ok && !q.listen && q.type === 'mc') speak(q.w.en);
  }
  function pairTap(b) {
    const m = L.mp, q = L.list[L.idx], side = b.dataset.side, j = +b.dataset.j; if (b.classList.contains('okp')) return;
    ov.querySelectorAll(`.mt-${side}`).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); m[side] = j; if (side === 'l') speak(q.left[j].en);
    if (m.l < 0 || m.r < 0) return;
    const lw = q.left[m.l], rw = q.right[m.r], ls = ov.querySelector(`.mt-l[data-j="${m.l}"]`), rs = ov.querySelector(`.mt-r[data-j="${m.r}"]`);
    if (lw.en === rw.en) { [ls, rs].forEach(x => { x.classList.remove('sel'); x.classList.add('okp'); }); m.ok.add(lw.en); beep(true); vib(20); m.l = m.r = -1;
      if (m.ok.size === q.pairs.length) { $('#enFb').textContent = 'أحسنت! أنهيت التوصيل 🎉'; $('#enFoot').classList.add('ok'); const g = $('#enChk'); g.disabled = false; g.textContent = 'متابعة'; g.dataset.a = 'mdone'; st.matches++; } }
    else { L.mistakes++; if (L.maxHearts) { L.hearts--; const h = ov.querySelector('.en-hearts'); if (h) h.textContent = '❤ ' + L.hearts; } beep(false); vib([40, 30, 40]); [ls, rs].forEach(x => x.classList.add('badp')); setTimeout(() => { [ls, rs].forEach(x => x.classList.remove('badp', 'sel')); }, 420); m.l = m.r = -1; if (L.maxHearts && L.hearts <= 0) setTimeout(fail, 450); }
  }
  async function finish() {
    const nd = L.nd, k = L.k, stars = L.mistakes === 0 ? 3 : L.mistakes <= 2 ? 2 : 1, isCh = nd.t === 'ch', isDaily = L.daily, aw = window.nabdPoints && window.nabdPoints.award;
    let ptsTxt = '', gain = isDaily ? 20 : isCh ? 40 : 15 + stars * 5, firstTime = false;
    if (isDaily) { st.daily = todayS(); } else { firstTime = !st.done[k][nd.id]; st.done[k][nd.id] = Math.max(st.done[k][nd.id] || 0, isCh ? 1 : stars); }
    bumpStreak(); st.xp += gain; save(); lsSet(OWLK.last, Date.now());
    let r = 0; if (aw) { if (isDaily) r = await aw('english_quiz'); else r = await window.nabdPoints.awardStage('english', nd.id, isCh ? 3 : stars); }
    ptsTxt = r > 0 ? `+${r} نقطة أُضيفت للوحة الشرف 🏆` : r === -1 ? 'سجّل الدخول لتحصل على نقاط لوحة الشرف' : isDaily ? 'وصلت للحد اليومي من نقاط لوحة الشرف' : (isCh || stars >= 3) ? 'حصلت على كامل نقاط هذه المرحلة (10)' : 'نجمة = 3 نقاط · نجمتان = 6 · ثلاث = 10. حسّن نجومك لتكمل نقاط المرحلة';
    const got = checkAch(); const burst = stars === 3 || isCh;
    ov.innerHTML = (burst ? `<div class="en-confetti">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.12}s;background:hsl(${(i * 47) % 360} 85% 58%)"></i>`).join('')}</div>` : '') + `<div class="en-top"><button class="en-x" type="button" data-a="x">✕</button><div class="en-bar"><i style="width:100%"></i></div></div><div class="en-body"><div class="en-done"><div class="big">${isCh ? '🏆' : ['🥉', '🥈', '🥇'][stars - 1]}</div><h3>${isDaily ? 'أنجزت تحدي اليوم!' : isCh ? 'اجتزت التحدي!' : 'أنهيت المرحلة!'}</h3>${!isCh && !isDaily ? `<div class="en-stars" style="font-size:30px">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : ''}<span class="en-xp">⚡ +${gain} نقطة إنكليزية</span><p>${ptsTxt}</p>${got.map(([ic, nm]) => `<div class="en-stage">${ic} إنجاز جديد: <b>${nm}</b></div>`).join('')}<p>المستوى ${level()}</p></div></div><div class="en-foot"><button class="en-go" type="button" data-a="x">تم</button></div>`;
    snd('success'); vib([40, 30, 80]);
  }
  function fail() { if (!L) return; ov.innerHTML = `<div class="en-top"><button class="en-x" type="button" data-a="x">✕</button><div class="en-bar"><i style="width:${Math.round(L.idx / L.total * 100)}%"></i></div></div><div class="en-body"><div class="en-done"><div class="big">💔</div><h3>انتهت المحاولات</h3><p>لا بأس، راجع الكلمات وأعد المحاولة.</p></div></div><div class="en-foot"><button class="en-go" type="button" data-a="again">حاول مجدداً</button></div>`; }
  ov.addEventListener('click', e => {
    const mi = e.target.closest('.mt-it'); if (mi && L && L.mp) { pairTap(mi); return; }
    const a = e.target.closest('[data-a]'), o = e.target.closest('.en-opt');
    if (o && L && !L.ans) { L.sel = +o.dataset.k; ov.querySelectorAll('.en-opt').forEach(b => b.classList.toggle('sel', b === o)); const c = $('#enChk'); if (c) c.disabled = false; return; }
    const tw = e.target.closest('.en-tw'); if (tw) { pop(tw); return; }
    if (!a || !L) return; const q = L.list[L.idx];
    switch (a.dataset.a) {
      case 'x': close(); break;
      case 'sp': speak(q && q.w ? q.w.en : ''); break;
      case 'sp2': speak(q.w.ex); break;
      case 'slow': speak(q.w.en, 0.45); break;
      case 'skip': L.idx++; step(); break;
      case 'next': L.idx++; step(); break;
      case 'mdone': L.idx++; step(); break;
      case 'chk': check(); break;
      case 'cont': if (L.maxHearts && L.hearts <= 0) fail(); else step(); break;
      case 'again': (L.daily ? daily : () => start(L.k, L.i))(); break;
      case 'mic': {
        const m = $('#enMic'), fb = $('#enFb'); m.classList.add('rec'); fb.textContent = 'أسمعك… انطق الآن';
        listen(q.w.en, ok => { m.classList.remove('rec'); if (ok === null) { fb.textContent = 'ميزة التعرّف على الصوت غير متاحة على جهازك أو لم يُسمح بالميكروفون.'; return; } beep(ok); vib(ok ? 30 : [60, 40, 60]); fb.textContent = ok ? 'نطق ممتاز! 🎉' : 'لم أفهمها جيداً، حاول مرة أخرى'; if (ok) { const f = $('#enFoot'); f.classList.add('ok'); f.innerHTML = '<button class="en-go" type="button" data-a="next">متابعة</button>'; } });
        break; }
    }
  });
  route();
})();
