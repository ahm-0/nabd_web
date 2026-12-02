/* تعلّم الإنكليزية: مسار مراحل + درس تعلّم بالنطق والمعنى + اختبار + نقاط للوحة الشرف */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), STAGES = window.EN_STAGES || [], KEY = 'nabd_en_v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const load = () => { try { return Object.assign({ learn: {}, quiz: {}, xp: 0, streak: { day: '', n: 0 } }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return { learn: {}, quiz: {}, xp: 0, streak: { day: '', n: 0 } }; } };
  let st = load(); const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* تجاهل */ } };
  const today = () => new Date().toISOString().slice(0, 10);
  function bumpStreak() { const t = today(); if (st.streak.day === t) return; const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); st.streak = { day: t, n: st.streak.day === y ? st.streak.n + 1 : 1 }; }

  /* ---- الصوت ---- */
  let voice = null;
  function pickVoice() { const v = (window.speechSynthesis && speechSynthesis.getVoices()) || []; voice = v.find(x => /^en[-_]US/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  let warned = false;
  function speak(t) {
    if (!('speechSynthesis' in window)) { if (!warned) { warned = true; alert('جهازك لا يدعم النطق الصوتي.'); } return; }
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = 0.85; if (voice) u.voice = voice; speechSynthesis.speak(u); } catch { /* تجاهل */ }
  }
  let ac = null;
  function beep(ok) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination); o.type = 'sine'; const t = ac.currentTime; o.frequency.setValueAtTime(ok ? 660 : 220, t); if (ok) o.frequency.setValueAtTime(880, t + 0.1); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + (ok ? 0.28 : 0.35)); o.start(t); o.stop(t + 0.4); } catch { /* تجاهل */ } }

  /* ---- المسار ---- */
  const level = () => Math.floor(st.xp / 50) + 1;
  const unlocked = (i, kind) => kind === 'learn' ? (i === 0 || !!st.quiz[STAGES[i - 1].id]) : !!st.learn[STAGES[i].id];
  function render() {
    $('#enStats').innerHTML = `<div class="en-st"><b>${level()}</b><span>المستوى</span></div><div class="en-st"><b>${st.xp}</b><span>نقاط الإنكليزية</span></div><div class="en-st"><b>${st.streak.n || 0} 🔥</b><span>أيام متتالية</span></div>`;
    const offs = [0, 46, 0, -46]; let n = 0, cur = null;
    const html = STAGES.map((s, i) => {
      const mk = (kind, ico, label) => {
        const open = unlocked(i, kind), done = kind === 'learn' ? !!st.learn[s.id] : !!st.quiz[s.id], isCur = open && !done && !cur; if (isCur) cur = 1;
        const stars = kind === 'quiz' && st.quiz[s.id] ? '★'.repeat(st.quiz[s.id].stars) + '☆'.repeat(3 - st.quiz[s.id].stars) : '';
        const o = offs[n++ % 4];
        return `<div class="en-nw" style="transform:translateX(${o}px)"><button type="button" class="en-node ${open ? '' : 'lock'} ${done ? 'done' : ''} ${isCur ? 'cur' : ''}" style="--c:${s.color}" data-i="${i}" data-k="${kind}" aria-label="${label}">${open ? ico : '🔒'}</button><span class="en-node-l">${label}</span><span class="en-stars">${stars}</span></div>`;
      };
      return `<div class="en-unit" style="background:${s.color}"><b>المرحلة ${i + 1}: ${esc(s.title)}</b><small>${esc(s.sub)}</small></div><div class="en-nodes">${mk('learn', '📖', 'تعلّم الكلمات')}${mk('quiz', '⭐', 'اختبار المرحلة')}</div>`;
    }).join('');
    const soon = `<div class="en-unit" style="background:#64748b"><b>قريباً: مراحل جديدة</b><small>سنضيف دروساً وكلمات أكثر</small></div><div class="en-nodes">${[0, 1].map(k => `<div class="en-nw" style="transform:translateX(${offs[n++ % 4]}px)"><button type="button" class="en-node lock" disabled>🔒</button></div>`).join('')}</div>`;
    $('#enPath').innerHTML = html + soon;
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
    if (kind === 'learn') { steps = [...pool.map(w => ({ type: 'card', w })), ...shuffle(pool).map(w => ask(w, Math.random() < 0.5 ? 'en2ar' : 'ar2en', pool))]; }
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
      frame(`<div class="en-card"><div class="en-emo">${q.w.ic}</div><div class="en-w">${esc(q.w.en)}</div><button type="button" class="en-spk" data-a="sp"><i class="fa-solid fa-volume-high"></i> استمع</button><div class="en-m">${esc(q.w.ar)}</div><div class="en-ex">${esc(q.w.ex)}</div><div class="en-exa">${esc(q.w.exAr)}</div><button type="button" class="en-spk" style="background:#7c3aed;box-shadow:0 4px 0 #6d28d9" data-a="sp2"><i class="fa-solid fa-volume-high"></i> الجملة</button></div>`, '<button class="en-go" type="button" data-a="next">متابعة</button>');
      setTimeout(() => speak(q.w.en), 250); return;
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
    bumpStreak(); const gain = quiz ? 10 + stars * 5 : 10; st.xp += gain; save();
    let ptsTxt = ''; const aw = window.nabdPoints && window.nabdPoints.award;
    const r = aw ? await aw(quiz ? 'english_quiz' : 'english_learn') : 0;
    ptsTxt = r > 0 ? `+${r} نقطة أُضيفت للوحة الشرف 🏆` : r === -1 ? 'سجّل الدخول لتحصل على نقاط لوحة الشرف' : 'وصلت للحد اليومي من نقاط لوحة الشرف، واصل التعلّم!';
    ov.innerHTML = `<div class="en-top"><button class="en-x" type="button" data-a="x">✕</button><div class="en-bar"><i style="width:100%"></i></div></div><div class="en-body"><div class="en-done"><div class="big">${quiz ? ['🥉', '🥈', '🥇'][stars - 1] : '🎓'}</div><h3>${quiz ? 'أنهيت الاختبار!' : 'أنهيت تعلّم الكلمات!'}</h3>${quiz ? `<div class="en-stars" style="font-size:30px">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : ''}<span class="en-xp">⚡ +${gain} نقطة إنكليزية</span><p>${ptsTxt}</p><p>المستوى ${level()}</p></div></div><div class="en-foot"><button class="en-go" type="button" data-a="x">تم</button></div>`;
  }
  function fail() { ov.innerHTML = `<div class="en-top"><button class="en-x" type="button" data-a="x">✕</button><div class="en-bar"><i style="width:${Math.round(L.idx / L.total * 100)}%"></i></div></div><div class="en-body"><div class="en-done"><div class="big">💔</div><h3>انتهت المحاولات</h3><p>لا بأس، راجع الكلمات وأعد المحاولة.</p></div></div><div class="en-foot"><button class="en-go" type="button" data-a="again">حاول مجدداً</button></div>`; }
  ov.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'), o = e.target.closest('.en-opt');
    if (o && L && !L.answered) { L.sel = +o.dataset.k; ov.querySelectorAll('.en-opt').forEach(b => b.classList.toggle('sel', b === o)); const c = $('#enChk'); if (c) c.disabled = false; return; }
    if (!a || !L) return; const q = L.steps[L.idx];
    switch (a.dataset.a) {
      case 'x': close(); break;
      case 'sp': speak((q && q.w ? q.w.en : '')); break;
      case 'sp2': speak(q.w.ex); break;
      case 'next': L.idx++; step(); break;
      case 'chk': check(); break;
      case 'cont': if (L.hearts <= 0 && L.kind === 'quiz') fail(); else step(); break;
      case 'again': start(L.i, L.kind); break;
    }
  });
  render();
})();
