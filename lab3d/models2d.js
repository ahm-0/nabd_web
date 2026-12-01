/* مجسّمات تفاعلية ثنائية الأبعاد للبرمجة: خوارزميات الترتيب والبحث الثنائي */
(() => {
  'use strict';
  const R = window.LAB_MODELS;
  const mkBars = (root, vals) => { root.innerHTML = '<div class="l3-bars"></div>'; const box = root.firstChild; vals.forEach(() => { const d = document.createElement('i'); box.appendChild(d); }); return [...box.children]; };
  const paint = (els, a, cls = {}) => els.forEach((e, i) => { e.style.height = a[i] + '%'; e.dataset.v = a[i]; e.className = cls[i] || ''; });
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  R.push({
    id: 'sorting', kind: '2d', title: 'خوارزميات الترتيب', specs: ['it', 'engineering', 'math'], icon: 'fa-arrow-down-1-9', c1: '#6366f1', c2: '#8b5cf6', badge: 'تفاعلي',
    desc: 'شاهد كيف ترتّب الخوارزميات الأعمدة خطوة بخطوة، وقارن عدد المقارنات والتبديلات. الأصفر مقارنة، الأحمر تبديل، الأخضر مكان نهائي.',
    mount(c) {
      const st = c.state; st.alg = st.alg ?? 'bubble'; st.speed = st.speed ?? 14; const N = 22; let arr = [], els = [], run = 0, cmp = 0, swp = 0, playing = false, gen = null, done = false;
      const algs = {
        bubble: { n: 'الفقاعات', o: 'O(n²) ، أفضل حالة O(n)', t: 'تقارن كل عنصرين متجاورين وتبدّلهما إن كانا بترتيب خاطئ، فيصعد الأكبر إلى النهاية كفقاعة.' },
        selection: { n: 'الاختيار', o: 'O(n²) دائماً', t: 'تبحث عن أصغر عنصر في الجزء غير المرتب وتضعه في مكانه الصحيح، وعدد تبديلاتها قليل.' },
        insertion: { n: 'الإدراج', o: 'O(n²) ، أفضل حالة O(n)', t: 'تأخذ عنصراً وتدرجه في مكانه داخل الجزء المرتب، مثل ترتيب أوراق اللعب في اليد. سريعة مع القوائم شبه المرتبة.' },
        quick: { n: 'السريع', o: 'متوسط O(n log n) ، أسوأ حالة O(n²)', t: 'تختار عنصراً محورياً وتقسّم القائمة إلى أصغر وأكبر منه ثم ترتّب كلاً بنفس الأسلوب. من أسرع الخوارزميات عملياً.' }
      };
      function* bubble(a) { for (let i = 0; i < a.length - 1; i++) { for (let j = 0; j < a.length - 1 - i; j++) { yield { c: [j, j + 1] }; if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; yield { s: [j, j + 1] }; } } yield { ok: [a.length - 1 - i] }; } }
      function* selection(a) { for (let i = 0; i < a.length; i++) { let m = i; for (let j = i + 1; j < a.length; j++) { yield { c: [m, j] }; if (a[j] < a[m]) m = j; } if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; yield { s: [i, m] }; } yield { ok: [i] }; } }
      function* insertion(a) { for (let i = 1; i < a.length; i++) { let j = i; while (j > 0) { yield { c: [j - 1, j] }; if (a[j - 1] > a[j]) { [a[j - 1], a[j]] = [a[j], a[j - 1]]; yield { s: [j - 1, j] }; j--; } else break; } } }
      function* quick(a, lo = 0, hi = a.length - 1) { if (lo >= hi) { if (lo === hi) yield { ok: [lo] }; return; } const p = a[hi]; let i = lo; for (let j = lo; j < hi; j++) { yield { c: [j, hi] }; if (a[j] < p) { if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; yield { s: [i, j] }; } i++; } } if (i !== hi) { [a[i], a[hi]] = [a[hi], a[i]]; yield { s: [i, hi] }; } yield { ok: [i] }; yield* quick(a, lo, i - 1); yield* quick(a, i + 1, hi); }
      const G = { bubble, selection, insertion, quick };
      let okSet = new Set();
      function reset(shuffle = true) { run++; playing = false; done = false; cmp = swp = 0; okSet = new Set(); if (shuffle || !arr.length) arr = Array.from({ length: N }, () => 12 + Math.round(Math.random() * 86)); els = mkBars(c.stage, arr); gen = G[st.alg](arr); paint(els, arr); info(); c.ui && c.ui.syncPlay && c.ui.syncPlay(false); }
      function info() { const a = algs[st.alg]; c.say('ترتيب ' + a.n, `${a.t}\nالتعقيد: ${a.o}\nالمقارنات: ${cmp} · التبديلات: ${swp}${done ? ' · تم الترتيب' : ''}`); }
      function step() { const r = gen.next(); if (r.done) { done = true; playing = false; els.forEach((e, i) => { e.className = 'ok'; }); info(); c.ui && c.ui.syncPlay && c.ui.syncPlay(false); return false; } const v = r.value, cls = {}; okSet.forEach(i => cls[i] = 'ok'); if (v.ok) v.ok.forEach(i => okSet.add(i)); if (v.c) { cmp++; v.c.forEach(i => cls[i] = 'cmp'); } if (v.s) { swp++; v.s.forEach(i => cls[i] = 'swp'); } okSet.forEach(i => { if (!cls[i]) cls[i] = 'ok'; }); paint(els, arr, cls); info(); return true; }
      async function play() { const my = ++run; playing = true; c.ui.syncPlay(true); while (playing && my === run) { if (!step()) break; await sleep(1000 / st.speed); } if (my === run) { playing = false; c.ui.syncPlay(false); } }
      reset(true);
      return {
        controls: [
          { type: 'seg', label: 'الخوارزمية', options: Object.entries(algs).map(([k, v]) => [k, v.n]), value: st.alg, onChange: v => { st.alg = v; reset(false); } },
          { type: 'range', label: 'السرعة', min: 2, max: 60, step: 1, value: st.speed, fmt: v => v + ' خطوة/ث', onChange: v => { st.speed = v; } },
          { type: 'btns', items: [{ id: 'play', label: 'تشغيل', icon: 'fa-play', onClick: () => { if (playing) { playing = false; run++; c.ui.syncPlay(false); } else { if (done) reset(false); play(); } } }, { label: 'خطوة', icon: 'fa-forward-step', onClick: () => { playing = false; run++; c.ui.syncPlay(false); if (!done) step(); } }, { label: 'خلط', icon: 'fa-shuffle', onClick: () => reset(true) }] }
        ], destroy() { run++; playing = false; }
      };
    }
  });

  R.push({
    id: 'bsearch', kind: '2d', title: 'البحث الثنائي', specs: ['it', 'math', 'engineering'], icon: 'fa-magnifying-glass-chart', c1: '#06b6d4', c2: '#3b82f6', badge: 'تفاعلي',
    desc: 'ابحث عن رقم داخل قائمة مرتّبة بتنصيف مجال البحث في كل خطوة. لاحظ كيف تكفي خطوات قليلة جداً حتى مع قائمة كبيرة.',
    mount(c) {
      const st = c.state; const arr = Array.from({ length: 16 }, (_, i) => 5 + i * 6 + (i * 7) % 4); st.t = st.t ?? 9; let lo, hi, steps, found, els;
      function reset() { lo = 0; hi = arr.length - 1; steps = 0; found = -1; c.stage.innerHTML = '<div class="l3-cells"></div>'; els = arr.map((v, i) => { const d = document.createElement('div'); d.textContent = v; c.stage.firstChild.appendChild(d); return d; }); draw(); c.say('البحث الثنائي', `الهدف: ${arr[st.t]} (العنصر رقم ${st.t + 1}). في كل خطوة نقارن بالعنصر الأوسط ونرمي نصف القائمة. العدد الأقصى للخطوات لقائمة من ${arr.length} عنصراً = ${Math.floor(Math.log2(arr.length)) + 1}. التعقيد O(log n).`); }
      function draw(mid = -1) { els.forEach((e, i) => { e.className = i < lo || i > hi ? 'out' : ''; if (i === mid) e.classList.add('mid'); if (i === found) e.className = 'ok'; e.dataset.i = i + 1; }); }
      function next() { if (found >= 0) return; if (lo > hi) return; const mid = (lo + hi) >> 1; steps++; draw(mid); const tg = arr[st.t]; if (arr[mid] === tg) { found = mid; draw(); c.say('وُجد الهدف', `وُجد ${tg} في الموضع ${mid + 1} بعد ${steps} خطوات فقط، بينما البحث الخطّي قد يحتاج حتى ${arr.length} خطوة.`); return; } if (arr[mid] < tg) { c.say(`الخطوة ${steps}`, `العنصر الأوسط ${arr[mid]} أصغر من ${tg}، فنهمل النصف الأيسر ونبحث في الأكبر.`); lo = mid + 1; } else { c.say(`الخطوة ${steps}`, `العنصر الأوسط ${arr[mid]} أكبر من ${tg}، فنهمل النصف الأكبر ونبحث في الأصغر.`); hi = mid - 1; } setTimeout(() => draw(), 450); }
      reset();
      return { controls: [{ type: 'range', label: 'الرقم المطلوب', min: 1, max: arr.length, step: 1, value: st.t + 1, fmt: v => arr[v - 1], onChange: v => { st.t = v - 1; reset(); } }, { type: 'btns', items: [{ label: 'الخطوة التالية', icon: 'fa-forward-step', onClick: next }, { label: 'إعادة', icon: 'fa-rotate-left', onClick: reset }] }], destroy() { } };
    }
  });
})();
