/* صفحة الاختبارات: تجميع النماذج حسب المادة وعرض المواد في عمودين.
   يعمل فوق ما ترسمه الحزمة المشتركة (بطاقات .test-card) دون تعديلها، وتبقى أزرار البدء والحفظ تعمل كما هي. */
(() => {
  'use strict';
  const cat = document.getElementById('testCatalog');
  if (!cat) return;
  let sel = null, cards = [];
  const ICONS = [
    [/رياض/, 'fa-square-root-variable'], [/فيزياء/, 'fa-atom'], [/كيمياء/, 'fa-flask'], [/أحياء|علوم|طبيعة/, 'fa-dna'],
    [/عربي/, 'fa-book-open'], [/إنكليز|انكليز|إنجليز|English/i, 'fa-language'], [/فرنس/, 'fa-language'],
    [/تاريخ/, 'fa-landmark'], [/جغراف/, 'fa-earth-asia'], [/دين|إسلام|اسلام/, 'fa-mosque'], [/وطني|قومي|تربية/, 'fa-flag'],
    [/فلسف|منطق|اجتماع|نفس/, 'fa-brain'], [/معلومات|حاسوب|تقانة|برمج/, 'fa-laptop-code'], [/عامة|دراس/, 'fa-graduation-cap']
  ];
  const icon = n => (ICONS.find(([re]) => re.test(n)) || [0, 'fa-book'])[1];
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const chip = c => c.querySelector('.test-subject-chip');
  const subjOf = c => ((chip(c) && chip(c).textContent) || 'مواد أخرى').trim();
  const catOf = c => { const m = chip(c) && chip(c).className.match(/\b(literary|science|nine|general)\b/); return m ? m[1] : 'general'; };
  const bestOf = list => list.reduce((b, c) => { const m = ((c.querySelector('.test-previous') || {}).textContent || '').match(/(\d+)\s*%/); return m ? Math.max(b, +m[1]) : b; }, -1);
  const searching = () => !!String((document.getElementById('testSearch') || {}).value || '').trim();

  function build() {
    const groups = new Map();
    cards.forEach(c => { const s = subjOf(c); if (!groups.has(s)) groups.set(s, []); groups.get(s).push(c); });
    const wrap = document.createElement('div'); wrap.className = 'tc-wrap';
    if (searching()) {
      const list = document.createElement('div'); list.className = 'tc-tests'; cards.forEach(c => list.appendChild(c)); wrap.appendChild(list);
    } else if (sel && groups.has(sel)) {
      const list = groups.get(sel);
      const head = document.createElement('div'); head.className = 'tc-head';
      head.innerHTML = `<button type="button" class="tc-back" data-tc-back aria-label="رجوع إلى المواد"><i class="fa-solid fa-arrow-right"></i></button><h3>${esc(sel)}</h3><span>${list.length} ${list.length === 1 ? 'اختبار' : 'اختبارات'}</span>`;
      const box = document.createElement('div'); box.className = 'tc-tests'; list.forEach(c => box.appendChild(c));
      wrap.append(head, box);
    } else {
      sel = null;
      const grid = document.createElement('div'); grid.className = 'tc-subjects';
      groups.forEach((list, name) => {
        const best = bestOf(list);
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tc-subj'; b.dataset.tcSubject = name; b.dataset.cat = catOf(list[0]);
        b.innerHTML = `<span class="tc-ic"><i class="fa-solid ${icon(name)}"></i></span><b>${esc(name)}</b><small>${list.length} ${list.length === 1 ? 'اختبار' : 'اختبارات'}</small><span class="tc-pill ${best >= 0 ? 'done' : ''}">${best >= 0 ? 'أفضل نتيجة ' + best + '%' : 'لم تبدأ بعد'}</span>`;
        grid.appendChild(b);
      });
      wrap.appendChild(grid);
    }
    cat.replaceChildren(wrap);
  }

  // كل مرة ترسم فيها الحزمة قائمة جديدة (بطاقات مباشرة داخل الحاوية) نعيد تجميعها
  new MutationObserver(() => {
    const fresh = Array.from(cat.children).filter(n => n.classList && n.classList.contains('test-card'));
    if (!fresh.length) return;
    cards = fresh; build();
  }).observe(cat, { childList: true });

  cat.addEventListener('click', e => {
    const t = e.target.closest('[data-tc-subject]'); if (t) { sel = t.dataset.tcSubject; build(); return; }
    if (e.target.closest('[data-tc-back]')) { sel = null; build(); }
  });
  // تغيير المرحلة (تاسع/علمي/أدبي) يرجعنا إلى شبكة المواد
  document.addEventListener('click', e => { if (e.target.closest('[data-test-filter]')) sel = null; }, true);

  const first = Array.from(cat.children).filter(n => n.classList && n.classList.contains('test-card'));
  if (first.length) { cards = first; build(); }
})();
