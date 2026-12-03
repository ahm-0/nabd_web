/* مخططات العلوم: دراسة الرسمة ثم إخفاء الأسماء واختيار الاسم الصحيح لكل رقم */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), D = window.SCI_DIAGRAMS || [], KEY = 'nabd_sci_v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  let st = load(); const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* تجاهل */ } };
  const snd = n => { if (window.nabdSound) window.nabdSound.play(n); };
  const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch { /* تجاهل */ } };

  function list() {
    $('#scList').innerHTML = D.map((d, i) => { const s = st[d.id]; return `<button type="button" class="sc-card" data-i="${i}"><span class="sc-ic" style="--c:${d.color}">${d.icon}</span><span class="sc-tx"><b>${esc(d.title)}</b><small>${esc(d.sub)} · ${d.pts.length} أجزاء</small><span class="sc-st">${s ? '★'.repeat(s) + '☆'.repeat(3 - s) : 'لم تبدأ بعد'}</span></span><i class="fa-solid fa-chevron-left"></i></button>`; }).join('');
  }
  const ov = document.createElement('div'); ov.className = 'sc-ov'; ov.hidden = true; document.body.appendChild(ov);
  let L = null;
  const fig = (d, cur, done, showNames) => `<div class="sc-fig"><svg viewBox="0 0 300 300" role="img" aria-label="${esc(d.title)}">${d.img ? `<image href="${esc(d.img)}" width="300" height="300"/>` : d.svg}${d.pts.map((p, k) => `<g class="mk ${cur === k ? 'cur' : ''} ${done.has(k) ? 'done' : ''} ${cur != null && cur !== k && !done.has(k) ? 'dim' : ''}"><circle cx="${p.x}" cy="${p.y}" r="11"/><text x="${p.x}" y="${p.y}">${k + 1}</text></g>`).join('')}</svg></div>`;
  function frame(inner, foot, pct) { ov.innerHTML = `<div class="sc-top"><button class="sc-x" type="button" data-a="x" aria-label="إغلاق">✕</button><div class="sc-prog"><i style="width:${pct}%"></i></div></div><div class="sc-body">${inner}</div><div class="sc-foot" id="scFoot">${foot}</div>`; }
  function open(i) { const d = D[i]; L = { d, i, mode: 'study', done: new Set(), q: [], idx: 0, mistakes: 0, total: 0, sel: -1, ans: false }; ov.hidden = false; document.body.style.overflow = 'hidden'; study(); }
  function close() { ov.hidden = true; document.body.style.overflow = ''; L = null; list(); }
  function study() { const d = L.d; frame(`<h3 class="sc-q">تعرّف على الأجزاء</h3>${fig(d, null, new Set())}<div class="sc-legend">${d.pts.map((p, k) => `<div class="sc-leg"><i>${k + 1}</i>${esc(p.a)}</div>`).join('')}</div>`, '<button class="sc-go" type="button" data-a="start">ابدأ الاختبار (تُخفى الأسماء)</button>', 0); }
  function mkQ(k) { const d = L.d, ans = d.pts[k].a, pool = shuffle([...d.pts.map(p => p.a).filter(a => a !== ans), ...(d.extra || [])].filter((v, ix, ar) => ar.indexOf(v) === ix)).slice(0, 3); return { k, opts: shuffle([ans, ...pool]), ans }; }
  function quiz() { const d = L.d; L.mode = 'quiz'; L.q = shuffle(d.pts.map((_, k) => mkQ(k))); L.total = L.q.length; L.idx = 0; ask(); }
  function ask() {
    if (L.idx >= L.q.length) return finish();
    const q = L.q[L.idx]; L.sel = -1; L.ans = false;
    frame(`${fig(L.d, q.k, L.done)}<h3 class="sc-q">ما اسم الجزء رقم ${q.k + 1}؟</h3><div class="sc-opts">${q.opts.map((o, j) => `<button type="button" class="sc-opt" data-j="${j}">${esc(o)}</button>`).join('')}</div>`, '<div class="sc-fb" id="scFb"></div><button class="sc-go" id="scChk" type="button" data-a="chk" disabled>تحقق</button>', Math.round(L.done.size / L.total * 100));
  }
  function check() {
    const q = L.q[L.idx]; if (L.ans || L.sel < 0) return; L.ans = true; const ok = q.opts[L.sel] === q.ans;
    ov.querySelectorAll('.sc-opt').forEach((b, j) => { b.disabled = true; if (q.opts[j] === q.ans) b.classList.add('ok'); else if (j === L.sel) b.classList.add('bad'); });
    $('#scFoot').classList.add(ok ? 'ok' : 'bad'); $('#scFb').textContent = ok ? 'صحيح! 🎉' : 'الإجابة الصحيحة: ' + q.ans; snd(ok ? 'success' : 'error'); vib(ok ? 25 : [50, 30, 50]);
    if (ok) L.done.add(q.k); else { L.mistakes++; L.q.push(mkQ(q.k)); L.total++; }
    L.idx++; const g = $('#scChk'); g.disabled = false; g.textContent = 'متابعة'; g.dataset.a = 'cont'; g.classList.toggle('bad', !ok);
  }
  async function finish() {
    const stars = L.mistakes === 0 ? 3 : L.mistakes <= 2 ? 2 : 1, id = L.d.id, first = !st[id]; st[id] = Math.max(st[id] || 0, stars); save();
    const aw = window.nabdPoints && window.nabdPoints.award, r = first && aw ? await aw('science_' + id.slice(0, 8)) : 0;
    const txt = !first ? 'أعدت المخطط! النقاط تُمنح لأول إكمال فقط.' : r > 0 ? `+${r} نقاط أُضيفت للوحة الشرف 🏆` : r === -1 ? 'سجّل الدخول لتحصل على النقاط' : 'تم إكمال المخطط';
    snd('success'); vib([40, 30, 80]);
    frame(`<div class="sc-done"><div class="big">${['🥉', '🥈', '🥇'][stars - 1]}</div><h3>أنهيت المخطط!</h3><div class="sc-st" style="font-size:28px">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><span class="sc-xp">${esc(txt)}</span><p>أخطأت ${L.mistakes} مرة</p></div>`, '<button class="sc-go" type="button" data-a="x">تم</button>', 100);
  }
  ov.addEventListener('click', e => {
    const o = e.target.closest('.sc-opt'); if (o && L && !L.ans) { L.sel = +o.dataset.j; ov.querySelectorAll('.sc-opt').forEach(b => b.classList.toggle('sel', b === o)); $('#scChk').disabled = false; return; }
    const a = e.target.closest('[data-a]'); if (!a || !L) return;
    ({ x: close, start: quiz, chk: check, cont: ask })[a.dataset.a]?.();
  });
  $('#scList').addEventListener('click', e => { const c = e.target.closest('.sc-card'); if (c) open(+c.dataset.i); });
  list();
})();
