/* صفحة الاختبارات: لكل مرحلة (تاسع/علمي/أدبي) موادها كبطاقات في عمودين،
   بنفس فكرة بطاقات المواد: أيقونة ملوّنة وسهم وعدد الاختبارات والأسئلة،
   والمادة التي لا اختبارات لها بعد تظهر بوسم «قريباً».
   يعمل فوق ما ترسمه الحزمة المشتركة (بطاقات .test-card) دون تعديلها،
   وتبقى أزرار البدء والحفظ تعمل كما هي. */
(() => {
  'use strict';
  const cat = document.getElementById('testCatalog');
  if (!cat) return;

  /* مواد كل مرحلة كما هي في منهاج التطبيق (حاسبة المعدل)، مع أيقونة ولون لكل مادة */
  const STAGES = {
    nine: { label: 'التاسع', subjects: [
      ['اللغة العربية', 'fa-pen-nib', '#b45309', '#f59e0b'],
      ['الرياضيات', 'fa-square-root-variable', '#1d4ed8', '#38bdf8'],
      ['العلوم العامة', 'fa-microscope', '#0e7490', '#22d3ee'],
      ['الاجتماعيات', 'fa-earth-asia', '#15803d', '#4ade80'],
      ['اللغة الإنكليزية', 'fa-language', '#be123c', '#fb7185'],
      ['اللغة الفرنسية', 'fa-language', '#6d28d9', '#a78bfa'],
      ['التربية الإسلامية', 'fa-mosque', '#047857', '#34d399']
    ] },
    science: { label: 'بكالوريا علمي', subjects: [
      ['الرياضيات', 'fa-square-root-variable', '#1d4ed8', '#38bdf8'],
      ['الفيزياء', 'fa-atom', '#7c3aed', '#c084fc'],
      ['الكيمياء', 'fa-flask', '#047857', '#34d399'],
      ['العلوم', 'fa-dna', '#0e7490', '#22d3ee'],
      ['اللغة العربية', 'fa-pen-nib', '#b45309', '#f59e0b'],
      ['اللغة الإنكليزية', 'fa-language', '#be123c', '#fb7185'],
      ['اللغة الفرنسية', 'fa-language', '#6d28d9', '#a78bfa'],
      ['التربية الإسلامية', 'fa-mosque', '#15803d', '#4ade80']
    ] },
    literary: { label: 'بكالوريا أدبي', subjects: [
      ['اللغة العربية', 'fa-pen-nib', '#b45309', '#f59e0b'],
      ['التاريخ', 'fa-landmark', '#92400e', '#fbbf24'],
      ['الجغرافيا', 'fa-map-location-dot', '#0369a1', '#38bdf8'],
      ['الفلسفة', 'fa-brain', '#7c3aed', '#c084fc'],
      ['اللغة الإنكليزية', 'fa-language', '#be123c', '#fb7185'],
      ['اللغة الفرنسية', 'fa-language', '#6d28d9', '#a78bfa'],
      ['التربية الإسلامية', 'fa-mosque', '#047857', '#34d399']
    ] }
  };
  /* اختبارات لا تتبع مادة منهاجية (مهارات عامة) تظهر كبطاقة إضافية في كل مرحلة */
  const EXTRA = ['مهارات عامة', 'fa-graduation-cap', '#0f766e', '#2dd4bf'];

  let sel = null;
  const cache = new Map(); /* id الاختبار -> بطاقته، حتى لا تضيع اختبارات مرحلة عند تصفية مرحلة أخرى */
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const chip = c => c.querySelector('.test-subject-chip');
  const subjOf = c => ((chip(c) && chip(c).textContent) || 'مواد أخرى').trim();
  const idOf = c => { const b = c.querySelector('[data-start-test]'); return b ? b.dataset.startTest : subjOf(c) + c.querySelector('h3')?.textContent; };
  const questionsOf = c => { const m = (c.querySelector('.test-meta') || {}).textContent?.match(/(\d+)\s*أسئلة/); return m ? +m[1] : 0; };
  const bestOf = list => list.reduce((b, c) => { const m = ((c.querySelector('.test-previous') || {}).textContent || '').match(/(\d+)\s*%/); return m ? Math.max(b, +m[1]) : b; }, -1);
  const searching = () => !!String((document.getElementById('testSearch') || {}).value || '').trim();
  const stageKey = () => {
    const active = document.querySelector('[data-test-filter].active');
    return active && STAGES[active.dataset.testFilter] ? active.dataset.testFilter : 'nine';
  };
  const plural = (n, one, two, many) => n === 1 ? one : n === 2 ? two : many;

  function subjectCard([name, iconName, from, to], list) {
    const available = list.length > 0;
    const questions = list.reduce((sum, c) => sum + questionsOf(c), 0);
    const best = bestOf(list);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tc-subj' + (available ? '' : ' is-soon');
    b.style.setProperty('--tc-from', from);
    b.style.setProperty('--tc-to', to);
    if (available) b.dataset.tcSubject = name;
    else { b.setAttribute('aria-disabled', 'true'); b.title = 'سيتم إضافة الأسئلة قريباً'; }
    b.innerHTML =
      `<span class="tc-ic"><i class="fa-solid ${iconName}"></i></span>` +
      (available
        ? '<span class="tc-go" aria-hidden="true"><i class="fa-solid fa-chevron-left"></i></span>'
        : '<span class="tc-soon">قريباً</span>') +
      `<b>${esc(name)}</b>` +
      (available
        ? `<small><i class="tc-dot"></i>${list.length} ${plural(list.length, 'اختبار', 'اختباران', 'اختبارات')} · ${questions} ${plural(questions, 'سؤال', 'سؤالان', 'أسئلة')}</small>` +
          (best >= 0 ? `<span class="tc-pill done">أفضل نتيجة ${best}%</span>` : '')
        : '<small>سيتم إضافة الأسئلة قريباً</small>');
    return b;
  }

  function build(fresh) {
    const stage = STAGES[stageKey()];
    const bySubject = new Map();
    cache.forEach(c => { const s = subjOf(c); if (!bySubject.has(s)) bySubject.set(s, []); bySubject.get(s).push(c); });

    const wrap = document.createElement('div'); wrap.className = 'tc-wrap';
    if (searching()) {
      const list = document.createElement('div'); list.className = 'tc-tests';
      fresh.forEach(c => list.appendChild(c));
      wrap.appendChild(list);
    } else if (sel && bySubject.has(sel)) {
      const list = bySubject.get(sel);
      const head = document.createElement('div'); head.className = 'tc-head';
      head.innerHTML = `<button type="button" class="tc-back" data-tc-back aria-label="رجوع إلى المواد"><i class="fa-solid fa-arrow-right"></i></button><h3>${esc(sel)}</h3><span>${stage.label} · ${list.length} ${plural(list.length, 'اختبار', 'اختباران', 'اختبارات')}</span>`;
      const box = document.createElement('div'); box.className = 'tc-tests'; list.forEach(c => box.appendChild(c));
      wrap.append(head, box);
    } else {
      sel = null;
      const head = document.createElement('div'); head.className = 'tc-stage-head';
      const availableSubjects = stage.subjects.filter(([name]) => bySubject.has(name)).length;
      head.innerHTML = `<h3>مواد ${esc(stage.label)}</h3><span>${stage.subjects.length} مواد · ${availableSubjects} متاحة الآن</span>`;
      const grid = document.createElement('div'); grid.className = 'tc-subjects';
      stage.subjects.forEach(subject => grid.appendChild(subjectCard(subject, bySubject.get(subject[0]) || [])));
      if (bySubject.has(EXTRA[0])) grid.appendChild(subjectCard(EXTRA, bySubject.get(EXTRA[0])));
      wrap.append(head, grid);
    }
    cat.replaceChildren(wrap);
  }

  /* كل مرة ترسم فيها الحزمة قائمة جديدة (بطاقات أو رسالة فراغ) نعيد تجميعها حسب المرحلة */
  new MutationObserver(() => {
    const fresh = Array.from(cat.children).filter(n => n.classList && n.classList.contains('test-card'));
    const empty = Array.from(cat.children).some(n => n.classList && n.classList.contains('learning-empty'));
    if (!fresh.length && !empty) return;
    if (empty && searching()) return; /* بحث بلا نتائج: اترك رسالة الحزمة كما هي */
    fresh.forEach(c => cache.set(idOf(c), c));
    build(fresh);
  }).observe(cat, { childList: true });

  cat.addEventListener('click', e => {
    const t = e.target.closest('[data-tc-subject]'); if (t) { sel = t.dataset.tcSubject; build([]); return; }
    if (e.target.closest('[data-tc-back]')) { sel = null; build([]); }
  });
  /* تغيير المرحلة (تاسع/علمي/أدبي) يرجعنا إلى شبكة مواد المرحلة الجديدة */
  document.addEventListener('click', e => { if (e.target.closest('[data-test-filter]')) sel = null; }, true);

  const first = Array.from(cat.children).filter(n => n.classList && n.classList.contains('test-card'));
  if (first.length) { first.forEach(c => cache.set(idOf(c), c)); build(first); }
})();
