/* تعلّم الإنكليزية: مسار مراحل + درس تعلّم بالنطق والمعنى + اختبار + نقاط للوحة الشرف */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), STAGES = window.EN_STAGES || [], KEY = 'nabd_en_v1';
  const DICT = window.EN_DICT || {}; const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const load = () => { try { return Object.assign({ learn: {}, quiz: {}, stage: {}, xp: 0, streak: { day: '', n: 0 } }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return { learn: {}, quiz: {}, xp: 0, streak: { day: '', n: 0 } }; } };
  let st = load(); const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* تجاهل */ } };
  const today = () => new Date().toISOString().slice(0, 10);
  function bumpStreak() { const t = today(); if (st.streak.day === t) return; const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); st.streak = { day: t, n: st.streak.day === y ? st.streak.n + 1 : 1 }; }

  /* ---- الصوت ---- */
  let voice = null;
  function pickVoice() { const v = (window.speechSynthesis && speechSynthesis.getVoices()) || []; voice = v.find(x => /^en[-_]US/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  let warned = false;
  function speak(t, rate) {
    if (!('speechSynthesis' in window)) { if (!warned) { warned = true; alert('جهازك لا يدعم النطق الصوتي.'); } return; }
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = rate || 0.85; if (voice) u.voice = voice; speechSynthesis.speak(u); } catch { /* تجاهل */ }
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

  /* ---- المسار ---- */
  const level = () => Math.floor(st.xp / 50) + 1;
  const unlocked = (i, kind) => kind === 'learn' ? (i === 0 || !!st.quiz[STAGES[i - 1].id]) : !!st.learn[STAGES[i].id];
  const OWL = `<svg viewBox="0 0 120 130" width="96" height="104" aria-hidden="true"><ellipse cx="60" cy="124" rx="30" ry="5" fill="rgba(0,0,0,.12)"/><path d="M22 30L34 6l16 18M98 30L86 6 70 24" fill="#1e3a8a"/><ellipse cx="60" cy="74" rx="44" ry="48" fill="#2563eb"/><ellipse cx="60" cy="88" rx="30" ry="32" fill="#bfdbfe"/><path d="M34 90h12l6-10 8 18 7-14h19" fill="none" stroke="#2563eb" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="42" cy="52" r="17" fill="#fff"/><circle cx="78" cy="52" r="17" fill="#fff"/><circle cx="44" cy="54" r="8" fill="#0f172a"/><circle cx="76" cy="54" r="8" fill="#0f172a"/><circle cx="47" cy="51" r="3" fill="#fff"/><circle cx="79" cy="51" r="3" fill="#fff"/><path d="M54 62h12l-6 10z" fill="#f59e0b"/><path d="M14 80c-8 10-6 28 6 36 2-14 4-26-6-36zM106 80c8 10 6 28-6 36-2-14-4-26 6-36z" fill="#1d4ed8"/><path d="M22 28l38-14 38 14-38 14z" fill="#0f172a"/><path d="M98 30v16" stroke="#facc15" stroke-width="3"/><circle cx="98" cy="48" r="4" fill="#facc15"/></svg>`;
  function render() {
    const pill = (v, l) => `<div class="en-st"><b>${v}</b><span>${l}</span></div>`;
    $('#enStats').innerHTML = pill('⭐ ' + level(), 'المستوى') + pill('⚡ ' + st.xp, 'نقاطك') + pill('🔥 ' + (st.streak.n || 0), 'أيام متتالية');
    const offs = [0, 62, 92, 62, 0, -62, -92, -62]; let n = 0, cur = null, curStage = null, msg = '';
    const bubbleSide = () => (offs[n % 8] >= 0 ? 'l' : 'r');
    const nodes = [];
    STAGES.forEach((s, i) => ['learn', 'quiz'].forEach(kind => {
      const open = unlocked(i, kind), done = kind === 'learn' ? !!st.learn[s.id] : !!st.quiz[s.id], isCur = open && !done && !cur; if (isCur) { cur = 1; curStage = s; }
      nodes.push({ i, kind, s, open, done, isCur, label: kind === 'learn' ? 'كلمات جديدة' : 'اختبار المرحلة', ico: kind === 'learn' ? '📖' : '⭐', stars: kind === 'quiz' && st.quiz[s.id] ? st.quiz[s.id].stars : 0, head: kind === 'learn' });
    }));
    ['كلمات جديدة', 'قواعد', 'كلمات جديدة', 'قواعد'].forEach(l => nodes.push({ soon: true, label: l }));
    const allDone = nodes.filter(x => !x.soon).every(x => x.done);
    msg = !cur ? 'أنت رائع! 🎉' : (st.learn[curStage.id] ? 'جاهز للاختبار؟' : 'هيّا نبدأ!');
    let html = '';
    nodes.forEach(nd => {
      if (nd.head) html += `<div class="en-unit" style="--uc:${nd.s.color}"><b>المرحلة ${nd.i + 1}: ${esc(nd.s.title)}</b><small>${esc(nd.s.sub)}</small></div>`;
      if (nd.soon && !nodes[n - 1].soon) html += '<div class="en-unit soon"><b>قريباً</b><small>مراحل جديدة قيد الإعداد</small></div>';
      const o = offs[n % 8], mascot = nd.isCur || (allDone && n === nodes.filter(x => !x.soon).length - 1);
      const stars = nd.stars ? '★'.repeat(nd.stars) + '☆'.repeat(3 - nd.stars) : '';
      const mc = mascot ? `<div class="en-mas ${o >= 0 ? 'ml' : 'mr'}">${OWL}<div class="en-bub">${msg}</div></div>` : '';
      if (nd.soon) html += `<div class="en-nw" style="transform:translateX(${o}px)"><button type="button" class="en-node lock" disabled aria-label="${nd.label}"><i class="fa-solid fa-lock"></i></button><span class="en-node-l">${nd.label}</span></div>`;
      else html += `<div class="en-nw" style="transform:translateX(${o}px)">${mc}<button type="button" class="en-node ${nd.open ? '' : 'lock'} ${nd.done ? 'done' : ''} ${nd.isCur ? 'cur' : ''}" style="--c:${nd.s.color}" data-i="${nd.i}" data-k="${nd.kind}" aria-label="${nd.label}">${nd.open ? nd.ico : '<i class="fa-solid fa-lock"></i>'}</button><span class="en-node-l">${nd.label}</span><span class="en-stars">${stars}</span></div>`;
      n++;
    });
    $('#enPath').innerHTML = html;
    const cs = curStage || STAGES[STAGES.length - 1]; if (cs) { $('#enCurT').textContent = 'المرحلة ' + (STAGES.indexOf(cs) + 1) + ': ' + cs.title; $('#enCurS').textContent = cs.sub; }
  }
  $('#enPath').addEventListener('click', e => { const b = e.target.closest('.en-node'); if (!b || b.disabled) return; const i = +b.dataset.i, k = b.dataset.k; if (b.classList.contains('lock')) { toastMsg(k === 'learn' ? 'أنهِ اختبار المرحلة السابقة أولاً' : 'أنهِ تعلّم كلمات هذه المرحلة أولاً'); return; } start(i, k); });
  function toastMsg(t) { const el = $('#toast'); if (!el) return alert(t); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2200); }

  /* ---- الدرس ---- */
  const ov = $('#enOv'); document.body.appendChild(ov); let L = null;
  const ask = (w, type, pool) => {
    const others = shuffle(pool.filter(x => x.en !== w.en)).slice(0, 3);
    if (type === 'en2ar') return { type, w, q: `ما معنى «${w.en}»؟`, opts: shuffle([w, ...others]).map(x => ({ t: x.ar, ok: x === w })), listen: false };
    if (type === 'ar2en') return { type, w, q: `كيف تقول «${w.ar}» بالإنكليزية؟`, opts: shuffle([w, ...others]).map(x => ({ t: x.en, ok: x === w, l: 1 })) };
    return { type: 'listen', w, q: 'اختر الكلمة التي سمعتها', opts: shuffle([w, ...others]).map(x => ({ t: x.en, ok: x === w, l: 1 })), auto: true };
  };
  function start(i, kind) {
    const s = STAGES[i], pool = s.words; let steps = [];
    if (kind === 'learn') { steps = [...pool.map(w => ({ type: 'card', w })), ...shuffle(pool).map(w => ask(w, Math.random() < 0.5 ? 'en2ar' : 'ar2en', pool)), ...(SR ? shuffle(pool).slice(0, 3).map(w => ({ type: 'speak', w })) : [])]; }
    else { const types = ['listen', 'en2ar', 'ar2en']; steps = shuffle(pool).map((w, k) => ask(w, types[k % 3], pool)); steps.push(...shuffle(pool).slice(0, 4).map((w, k) => ask(w, types[(k + 1) % 3], pool))); steps = shuffle(steps); }
    L = { i, kind, s, steps, idx: 0, hearts: 3, mistakes: 0, total: steps.length, answered: false, sel: -1 };
    ov.hidden = false; document.body.classList.add('en-lesson'); document.body.style.overflow = 'hidden'; step();
  }
  function close() { ov.hidden = true; document.body.classList.remove('en-lesson'); document.body.style.overflow = ''; if ('speechSynthesis' in window) speechSynthesis.cancel(); L = null; render(); }
  function frame(inner, footer) {
    const pct = Math.round((L.idx / L.total) * 100);
    ov.innerHTML = `<div class="en-top"><button class="en-x" type="button" aria-label="إغلاق" data-a="x">✕</button><div class="en-bar"><i style="width:${pct}%"></i></div>${L.kind === 'quiz' ? `<div class="en-hearts">❤ ${L.hearts}</div>` : ''}</div><div class="en-body">${inner}</div><div class="en-foot" id="enFoot">${footer}</div>`;
  }
  function step() {
    if (L.idx >= L.steps.length) return finish();
    const q = L.steps[L.idx]; L.answered = false; L.sel = -1;
    if (q.type === 'card') {
      frame(`<div class="en-card"><div class="en-emo">${q.w.ic}</div><div class="en-w">${esc(q.w.en)}</div><button type="button" class="en-spk" data-a="sp"><i class="fa-solid fa-volume-high"></i> استمع</button><button type="button" class="en-spk en-slow" data-a="slow">🐢 ببطء</button><div class="en-m">${esc(q.w.ar)}</div><div class="en-ex">${tap(q.w.ex)}</div><div class="en-hint">👆 اضغط أي كلمة في الجملة لمعرفة معناها</div><div class="en-exa">${esc(q.w.exAr)}</div><button type="button" class="en-spk" style="background:#7c3aed;box-shadow:0 4px 0 #6d28d9" data-a="sp2"><i class="fa-solid fa-volume-high"></i> الجملة</button></div>`, '<button class="en-go" type="button" data-a="next">متابعة</button>');
      setTimeout(() => speak(q.w.en), 250); return;
    }
    if (q.type === 'speak') {
      frame(`<h3 class="en-q">انطق هذه الكلمة بصوتك</h3><div class="en-card"><div class="en-emo">${q.w.ic}</div><div class="en-w">${esc(q.w.en)}</div><div class="en-m">${esc(q.w.ar)}</div><button type="button" class="en-spk" data-a="sp"><i class="fa-solid fa-volume-high"></i> استمع أولاً</button><button type="button" class="en-mic" id="enMic" data-a="mic">🎤</button><div class="en-fb" id="enFb">اضغط الميكروفون وانطق الكلمة</div></div>`, '<button class="en-go" type="button" data-a="skip" style="background:#64748b;box-shadow:0 5px 0 #475569">تخطّي</button>');
      return;
    }
    frame(`<h3 class="en-q">${esc(q.q)}</h3>${q.type === 'listen' ? '<div style="text-align:center"><button type="button" class="en-spk" data-a="sp"><i class="fa-solid fa-volume-high"></i> أعد الاستماع</button></div>' : ''}<div class="en-opts">${q.opts.map((o, k) => `<button type="button" class="en-opt ${o.l ? 'en-l' : ''}" data-k="${k}">${esc(o.t)}</button>`).join('')}</div>`, '<div class="en-fb" id="enFb"></div><button class="en-go" id="enChk" type="button" data-a="chk" disabled>تحقق</button>');
    if (q.auto) setTimeout(() => speak(q.w.en), 300);
  }
  function check() {
    const q = L.steps[L.idx]; if (L.answered || L.sel < 0) return;
    L.answered = true; const ok = q.opts[L.sel].ok, btns = ov.querySelectorAll('.en-opt'); beep(ok);
    btns.forEach((b, k) => { b.disabled = true; if (q.opts[k].ok) b.classList.add('ok'); else if (k === L.sel) b.classList.add('bad'); });
    const foot = $('#enFoot'); foot.classList.add(ok ? 'ok' : 'bad');
    $('#enFb').textContent = ok ? ['ممتاز! 🎉', 'أحسنت!', 'إجابة صحيحة ✅'][Math.floor(Math.random() * 3)] : `الإجابة الصحيحة: ${q.type === 'ar2en' || q.type === 'listen' ? q.w.en : q.w.ar}`;
    const go = $('#enChk'); go.disabled = false; go.textContent = 'متابعة'; go.dataset.a = 'cont'; go.classList.toggle('bad', !ok);
    if (ok) { L.idx++; L.pendingOk = true; } else { L.mistakes++; if (L.kind === 'quiz') L.hearts--; L.steps.push(Object.assign({}, q)); L.total++; L.idx++; }
    if (ok && q.type !== 'en2ar') speak(q.w.en);
  }
  async function finish() {
    const quiz = L.kind === 'quiz', stars = L.mistakes === 0 ? 3 : L.mistakes <= 2 ? 2 : 1, id = L.s.id;
    if (!quiz) st.learn[id] = true; else if (!st.quiz[id] || st.quiz[id].stars < stars) st.quiz[id] = { stars };
    const wasStage = !!(st.stage && st.stage[id]); if (!st.stage) st.stage = {}; const stageNow = !!(st.learn[id] && st.quiz[id]) && !wasStage; if (stageNow) st.stage[id] = true;
    bumpStreak(); const gain = quiz ? 10 + stars * 5 : 10; st.xp += gain; save();
    let ptsTxt = ''; const aw = window.nabdPoints && window.nabdPoints.award;
    const r = aw ? await aw(quiz ? 'english_quiz' : 'english_learn') : 0;
    ptsTxt = r > 0 ? `+${r} نقطة أُضيفت للوحة الشرف 🏆` : r === -1 ? 'سجّل الدخول لتحصل على نقاط لوحة الشرف' : 'وصلت للحد اليومي من نقاط لوحة الشرف، واصل التعلّم!';
    let sr = 0; if (stageNow && aw) sr = await aw('english_stage_' + id); vib([40, 30, 80]);
    const stageBlock = stageNow ? `<div class="en-stage">🏅 أنجزت المرحلة كاملة!<br><b>${sr > 0 ? '+' + sr + ' نقطة إضافية في لوحة الشرف' : r === -1 ? 'سجّل الدخول لتحصل على 15 نقطة' : 'تم احتساب مكافأة المرحلة'}</b></div>` : '';
    ov.innerHTML = `<div class="en-confetti">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.12}s;background:hsl(${(i * 47) % 360} 85% 58%)"></i>`).join('')}</div><div class="en-top"><button class="en-x" type="button" data-a="x">✕</button><div class="en-bar"><i style="width:100%"></i></div></div><div class="en-body"><div class="en-done"><div class="big">${quiz ? ['🥉', '🥈', '🥇'][stars - 1] : '🎓'}</div><h3>${quiz ? 'أنهيت الاختبار!' : 'أنهيت تعلّم الكلمات!'}</h3>${quiz ? `<div class="en-stars" style="font-size:30px">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : ''}<span class="en-xp">⚡ +${gain} نقطة إنكليزية</span>${stageBlock}<p>${ptsTxt}</p><p>المستوى ${level()}</p></div></div><div class="en-foot"><button class="en-go" type="button" data-a="x">تم</button></div>`;
  }
  function fail() { ov.innerHTML = `<div class="en-top"><button class="en-x" type="button" data-a="x">✕</button><div class="en-bar"><i style="width:${Math.round(L.idx / L.total * 100)}%"></i></div></div><div class="en-body"><div class="en-done"><div class="big">💔</div><h3>انتهت المحاولات</h3><p>لا بأس، راجع الكلمات وأعد المحاولة.</p></div></div><div class="en-foot"><button class="en-go" type="button" data-a="again">حاول مجدداً</button></div>`; }
  ov.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'), o = e.target.closest('.en-opt');
    if (o && L && !L.answered) { L.sel = +o.dataset.k; ov.querySelectorAll('.en-opt').forEach(b => b.classList.toggle('sel', b === o)); const c = $('#enChk'); if (c) c.disabled = false; return; }
    const tw = e.target.closest('.en-tw'); if (tw) { pop(tw); return; }
    if (!a || !L) return; const q = L.steps[L.idx];
    switch (a.dataset.a) {
      case 'x': close(); break;
      case 'sp': speak((q && q.w ? q.w.en : '')); break;
      case 'sp2': speak(q.w.ex); break;
      case 'slow': speak(q.w.en, 0.45); break;
      case 'skip': L.idx++; step(); break;
      case 'mic': {
        const m = $('#enMic'), fb = $('#enFb'); m.classList.add('rec'); fb.textContent = 'أسمعك… انطق الآن';
        listen(q.w.en, ok => { m.classList.remove('rec'); if (ok === null) { fb.textContent = 'ميزة التعرّف على الصوت غير متاحة على جهازك أو لم يُسمح بالميكروفون.'; return; } beep(ok); vib(ok ? 30 : [60, 40, 60]); fb.textContent = ok ? 'نطق ممتاز! 🎉' : 'لم أفهمها جيداً، حاول مرة أخرى'; if (ok) { const f = $('#enFoot'); f.classList.add('ok'); f.innerHTML = '<button class="en-go" type="button" data-a="next">متابعة</button>'; } });
        break; }
      case 'next': L.idx++; step(); break;
      case 'chk': check(); break;
      case 'cont': if (L.hearts <= 0 && L.kind === 'quiz') fail(); else step(); break;
      case 'again': start(L.i, L.kind); break;
    }
  });
  render();
})();
