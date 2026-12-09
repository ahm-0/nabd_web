/* وكيل نبض: واجهة محادثة ذكية + وضع إرشاد محلي احتياطي */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const KEY = 'nabd_agent_v1', MAX = 40;
  const SEC = {
    english: ['تعلّم الإنكليزية', 'english.html', 'fa-language'], sci: ['مخططات العلوم', 'science-diagrams.html', 'fa-dna'],
    examtasks: ['المهام الامتحانية', 'exam-tasks.html', 'fa-list-check'], tests: ['الاختبارات', 'tests.html', 'fa-clipboard-check'],
    predictions: ['محاور المراجعة', 'predictions.html', 'fa-bullseye'], calc: ['حاسبة المعدل', 'grade-calculator.html', 'fa-calculator'],
    time: ['تنظيم الوقت', 'time-organizer.html', 'fa-calendar-check'], gallery: ['تنظيم الصور', 'gallery.html', 'fa-images'],
    library: ['المكتبة', 'library.html', 'fa-book-bookmark'], curriculum: ['بوابة المناهج', 'curriculum.html', 'fa-user-graduate'],
    uni: ['دليل الجامعات', 'universities.html', 'fa-building-columns'], completion: ['برنامج الختم', 'completion-program.html', 'fa-list-check'],
    news: ['الأخبار', 'news.html', 'fa-newspaper'], chat: ['الدردشة', 'chat.html', 'fa-comments'], points: ['لوحة الشرف', 'points.html', 'fa-trophy'],
    exam: ['عداد الامتحان', 'exam-countdown.html', 'fa-hourglass-half']
  };
  let name = ''; try { const s = JSON.parse(localStorage.getItem('nabd_v3_student') || '{}'); name = s.first || s.name || ''; } catch { /* تجاهل */ }
  let msgs = []; try { msgs = JSON.parse(localStorage.getItem(KEY) || '[]').slice(-MAX); } catch { /* تجاهل */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-MAX))); } catch { /* تجاهل */ } };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const md = text => {
    const lines = esc(text).split('\n'); let out = '', list = '';
    const close = () => { if (list) { out += `</${list}>`; list = ''; } };
    const inl = s => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
    lines.forEach(l => {
      let m;
      if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(l))) { if (list !== 'ol') { close(); out += '<ol>'; list = 'ol'; } out += `<li>${inl(m[2])}</li>`; }
      else if ((m = /^\s*[-•*]\s+(.*)$/.exec(l))) { if (list !== 'ul') { close(); out += '<ul>'; list = 'ul'; } out += `<li>${inl(m[1])}</li>`; }
      else if (!l.trim()) close();
      else { close(); out += `<p>${inl(l.replace(/^#+\s*/, ''))}</p>`; }
    });
    close(); return out;
  };
  const split = text => { const keys = []; const clean = String(text).replace(/\[\[go:([a-z]+)\]\]/g, (_, k) => { if (SEC[k] && !keys.includes(k)) keys.push(k); return ''; }).trim(); return { clean, keys: keys.slice(0, 3) }; };

  const msgsEl = $('#agMsgs'), scrollEl = $('#agScroll'), input = $('#agInput'), sendBtn = $('#agSend');
  const toBottom = () => requestAnimationFrame(() => { scrollEl.scrollTop = scrollEl.scrollHeight; });
  const bubble = (role, text, keys = []) => {
    const d = document.createElement('div'); d.className = 'ag-m ' + (role === 'user' ? 'u' : 'a');
    const links = keys.length ? `<div class="ag-links">${keys.map(k => `<a class="ag-go" href="${SEC[k][1]}"><i class="fa-solid ${SEC[k][2]}"></i>افتح ${SEC[k][0]}</a>`).join('')}</div>` : '';
    d.innerHTML = (role === 'user' ? '' : '<span class="ag-av"><i class="fa-solid fa-wand-magic-sparkles"></i></span>') + `<div class="ag-b">${role === 'user' ? esc(text) : md(text)}${links}</div>`;
    msgsEl.appendChild(d); toBottom(); return d;
  };
  const hero = () => $('#agHero').classList.toggle('gone', msgs.length > 0);
  const render = () => { msgsEl.innerHTML = ''; msgs.forEach(m => { const s = split(m.text); bubble(m.role, s.clean, m.role === 'assistant' ? s.keys : []); }); hero(); };

  /* وضع الإرشاد المحلي عند تعذّر الاتصال بالذكاء الاصطناعي */
  const RULES = [
    [/انكليز|انجليز|english|مفردات|لغه/, 'قسم **تعلّم الإنكليزية** فيه مراحل ومفردات وتحديات يومية، تكسب منها نقاطًا حسب نجومك: نجمة 3 نقاط، نجمتان 6، ثلاث نجوم 10.', ['english']],
    [/علوم|رسم|مخطط|جسم|خليه|اعضاء/, 'قسم **مخططات العلوم** يعلّمك أسماء أجزاء الرسومات خطوة بخطوة، وأول 5 مراحل من كل قسم مجانية.', ['sci']],
    [/سبر|ترشيح|مهام امتحان/, 'قسم **المهام الامتحانية** ينظّم مهامك لكل مادة قبل السبر الترشيحي، ويحسب نسبة إنجازك.', ['examtasks']],
    [/نقاط|شرف|ترتيب|جوائز|مكافا/, 'طرق كسب النقاط: إنجاز مراحل الإنكليزية والعلوم بالنجوم، فتح التطبيق يوميًا (+مكافأة كل 7 أيام متتالية)، والمهام اليومية في الملف الشخصي. 3 مراحل في اليوم تعطيك مكافأة إضافية.', ['points', 'english', 'sci']],
    [/خطه|جدول|مراجعه|وقت|تنظيم/, 'ابدأ بتقسيم المواد على الأيام، وخصّص ساعتين للمادة الأصعب أولًا، مع استراحة 10 دقائق كل 50 دقيقة. يمكنك بناء جدولك وتذكيراتك من هنا.', ['time', 'completion']],
    [/اختبر|اسئله|امتحان|اختبار/, 'للتدرّب جرّب نماذج الاختبارات، ثم راجع أخطاءك وأعد المحاولة.', ['tests', 'predictions']],
    [/معدل|علامات|حساب/, 'احسب معدلك المتوقع بنظام المنهاج الرسمي أو بمواد وأوزان خاصة.', ['calc']],
    [/جامع|كليه|تخصص/, 'دليل الجامعات يساعدك على المقارنة حسب المدينة والنوع والمجال.', ['uni']],
    [/خبر|اخبار/, 'تابع آخر أخبار المنصة وشارك بالتعليق والإعجاب.', ['news']],
    [/منهاج|كتاب|مكتبه|ملخص|درس/, 'تجد الكتب والموارد الرسمية في المكتبة وبوابة المناهج.', ['library', 'curriculum']]
  ];
  const norm = t => String(t).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const hi = n => /^(مرحبا|اهلا|هلا|سلام|السلام|هاي|صباح|مساء|هلو|شلونك|كيفك|شو الاخبار)/.test(n);
  const thx = n => /(شكرا|يعطيك|تسلم|ممتاز|حلو|رائع)/.test(n);
  const local = q => {
    const n = norm(q), nm = name ? name : 'صديقي';
    if (hi(n)) return `أهلاً ${nm} 👋 كيف أقدر أساعدك اليوم؟ ممكن أرتّب لك خطة مراجعة، أشرح لك فكرة صعبة، أو أدلّك على القسم المناسب بالتطبيق.\n[[go:time]] [[go:tests]]`;
    if (thx(n)) return `العفو ${nm}، بالتوفيق! إذا احتجت شيئاً ثانياً أنا هنا. 🌟`;
    for (const [re, txt, ks] of RULES) if (re.test(n)) return `${txt}\n${ks.map(k => `[[go:${k}]]`).join(' ')}`;
    return `سؤال جميل يا ${nm}. حالياً لا أستطيع الغوص بالتفاصيل لكن أنصحك تراجع الدرس من **المكتبة** أو **بوابة المناهج**، ثم تختبر نفسك بقسم **الاختبارات**. وإذا أردت أرتّب لك خطة مراجعة اكتب «خطة مراجعة».\n[[go:library]] [[go:tests]] [[go:time]]`;
  };

  /* إظهار الرد تدريجياً بشكل سلس (كلمات لا أحرف، بدون إعادة بناء ثقيلة) */
  const reveal = (text, keys) => new Promise(done => {
    const words = text.split(/(\s+)/), d = bubble('assistant', '', []), box = d.querySelector('.ag-b');
    let i = 0; const step = Math.max(2, Math.ceil(words.length / 60));
    const tick = () => {
      i = Math.min(words.length, i + step); box.innerHTML = md(words.slice(0, i).join(''));
      scrollEl.scrollTop = scrollEl.scrollHeight;
      if (i < words.length) setTimeout(tick, 35);
      else { d.remove(); bubble('assistant', text, keys); done(); }
    };
    tick();
  });

  let busy = false;
  async function ask(q) {
    q = q.trim(); if (!q || busy) return;
    busy = true; sendBtn.disabled = true;
    msgs.push({ role: 'user', text: q }); save(); hero();
    bubble('user', q);
    const typing = document.createElement('div'); typing.className = 'ag-m a';
    typing.innerHTML = '<span class="ag-av"><i class="fa-solid fa-wand-magic-sparkles"></i></span><div class="ag-b"><span class="ag-typing"><i></i><i></i><i></i></span></div>'; msgsEl.appendChild(typing); toBottom();
    let reply = '', remote = false;
    try {
      const c = window.nabdSupabase;
      if (c?.functions) {
        const call = c.functions.invoke('ai-agent', { body: { messages: msgs.slice(-12), name } });
        const { data, error } = await Promise.race([call, new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 30000))]);
        if (!error && data?.reply) { reply = data.reply; remote = true; }
        else if (data?.error === 'limit' || error?.context?.status === 429) reply = 'وصلت للحد اليومي من الأسئلة (40). عُد غدًا، وفي الأثناء يمكنك تصفح الأقسام.';
      }
    } catch { /* وضع محلي */ }
    if (!reply) reply = local(q);
    typing.remove();
    msgs.push({ role: 'assistant', text: reply }); save();
    const s = split(reply); await reveal(s.clean, s.keys);
    $('#agStatus').textContent = remote ? 'ذكاء اصطناعي · متصل' : 'وضع الإرشاد المحلي';
    busy = false; sendBtn.disabled = false; input.focus({ preventScroll: true });
  }

  $('#agForm').addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; input.style.height = 'auto'; ask(v); });
  sendBtn.addEventListener('pointerdown', e => { if (document.activeElement === input) e.preventDefault(); });
  input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#agForm').requestSubmit(); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) ask(b.dataset.q); });
  $('#agNew').addEventListener('click', () => { if (!msgs.length) return; msgs = []; save(); render(); });
  $('#agHello').textContent = name ? `أهلاً ${name} 👋` : 'أهلاً بك 👋';
  render();
})();
