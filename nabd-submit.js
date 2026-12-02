/* زر «ارفع كتاباً أو ملخصاً أو نوطة»: الطالب يختار الصف والقسم ويرفع الملف، ويصل للمشرفين للمراجعة */
(() => {
  'use strict';
  const page = (location.pathname.split('/').pop() || '').replace('.html', ''), q = new URLSearchParams(location.search);
  const stageOf = () => page === 'nine' ? 'nine' : page === 'baccalaureate-science' ? 'science' : page === 'baccalaureate-literary' ? 'literary'
    : ({ nine: 'nine', 'baccalaureate-science': 'science', science: 'science', 'baccalaureate-literary': 'literary', literary: 'literary' })[q.get('category') || q.get('stage')] || '';
  if (!['nine', 'baccalaureate-science', 'baccalaureate-literary', 'library', 'predictions'].includes(page)) return;
  const section = page === 'predictions' ? 'summaries' : page === 'library' ? 'books' : '';
  const G = { nine: 'التاسع', science: 'بكلوريا علمي', literary: 'بكلوريا أدبي' }, S = { books: 'كتب', summaries: 'ملخصات', notes: 'نوط' };
  const OK = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
  const EXT = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx' };
  const opt = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${v}</option>`).join('');
  let bg = null, file = null;
  function build() {
    bg = document.createElement('div'); bg.className = 'sb-bg'; bg.hidden = true;
    bg.innerHTML = `<form class="sb-sheet" novalidate><h3>ارفع كتاباً أو ملخصاً أو نوطة</h3><p class="sb-sub">يصل ملفك للمشرفين للمراجعة، وإذا قُبل سنُعلمك بإشعار. ارفع ملفات دراسية فقط (PDF أو صور أو Word، حتى 15MB).</p>
<div class="sb-row"><label>الصف<select name="grade">${opt(G, stageOf() || 'nine')}</select></label><label>القسم<select name="section">${opt(S, section || 'books')}</select></label></div>
<label>المادة (اختياري)<input type="text" name="subject" maxlength="60" placeholder="مثال: الفيزياء"></label>
<label>عنوان الملف<input type="text" name="title" maxlength="120" placeholder="مثال: ملخص الوحدة الثالثة"></label>
<label>وصف مختصر<textarea name="description" maxlength="1000" placeholder="ما هو هذا الملف؟ لأي فصل أو دورة؟"></textarea></label>
<label class="sb-file"><input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.pptx"><span class="sb-fn"><b>اضغط لاختيار ملف</b></span></label>
<div class="sb-msg" aria-live="polite"></div><div class="sb-btns"><button type="submit" class="sb-go">إرسال للمراجعة</button><button type="button" class="sb-cn">إلغاء</button></div></form>`;
    document.body.appendChild(bg);
    const f = bg.querySelector('form'), msg = bg.querySelector('.sb-msg'), go = bg.querySelector('.sb-go'), set = (t, c) => { msg.textContent = t; msg.className = 'sb-msg ' + (c || ''); };
    bg.addEventListener('click', e => { if (e.target === bg) close(); }); bg.querySelector('.sb-cn').addEventListener('click', close);
    f.file.addEventListener('change', () => { file = f.file.files[0] || null; bg.querySelector('.sb-fn').innerHTML = file ? `<b>${file.name.replace(/[<>&]/g, '')}</b> · ${(file.size / 1048576).toFixed(1)}MB` : '<b>اضغط لاختيار ملف</b>'; });
    f.addEventListener('submit', async e => {
      e.preventDefault(); const c = window.nabdSupabase; const title = f.title.value.trim();
      if (!c) return set('تعذر الاتصال. حاول لاحقاً.', 'err');
      if (title.length < 2) return set('اكتب عنواناً للملف.', 'err');
      if (!file) return set('اختر ملفاً أولاً.', 'err');
      if (!OK.includes(file.type)) return set('نوع الملف غير مدعوم. استخدم PDF أو صورة أو Word.', 'err');
      if (file.size > 15728640) return set('حجم الملف أكبر من 15MB.', 'err');
      go.disabled = true; set('جارٍ الرفع…');
      try {
        const { data: u } = await c.auth.getUser(); const uid = u && u.user && u.user.id; if (!uid) throw new Error('auth');
        const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXT[file.type]}`;
        const up = await c.storage.from('student-uploads').upload(path, file, { contentType: file.type, upsert: false }); if (up.error) throw up.error;
        const r = await c.rpc('submission_create', { p_grade: f.grade.value, p_section: f.section.value, p_subject: f.subject.value, p_title: title, p_description: f.description.value, p_path: path, p_name: file.name, p_size: file.size, p_mime: file.type });
        if (r.error) { await c.storage.from('student-uploads').remove([path]).catch(() => {}); throw r.error; }
        set('تم الإرسال! شكراً لمساهمتك، سيراجعها المشرفون.', 'ok'); f.reset(); file = null; bg.querySelector('.sb-fn').innerHTML = '<b>اضغط لاختيار ملف</b>'; setTimeout(close, 1800);
      } catch (err) { console.warn(err); set(/limit/.test(String(err && err.message)) ? 'وصلت للحد اليومي للرفع. حاول غداً.' : 'تعذر الرفع. تأكد من تسجيل الدخول والاتصال.', 'err'); }
      go.disabled = false;
    });
  }
  function open() { if (!bg) build(); bg.hidden = false; }
  function close() { if (bg) bg.hidden = true; }
  /* ملفات الطلاب المنشورة */
  let lbg = null;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function openList() {
    const c = window.nabdSupabase; if (!c) return;
    if (!lbg) { lbg = document.createElement('div'); lbg.className = 'sb-bg'; lbg.innerHTML = '<div class="sb-sheet"><h3>ملفات الطلاب المنشورة</h3><div class="sb-sec"></div><div class="sb-list"></div><div class="sb-btns"><button type="button" class="sb-cn">إغلاق</button></div></div>'; document.body.appendChild(lbg); lbg.addEventListener('click', e => { if (e.target === lbg || e.target.closest('.sb-cn')) lbg.hidden = true; }); }
    lbg.hidden = false; const grade = stageOf() || null; let sec = section || '';
    const sc = lbg.querySelector('.sb-sec'), ls = lbg.querySelector('.sb-list');
    const draw = async () => {
      sc.innerHTML = ['', 'books', 'summaries', 'notes'].map(k => `<button type="button" class="sb-chip ${k === sec ? 'on' : ''}" data-k="${k}">${k ? S[k] : 'الكل'}</button>`).join('');
      ls.innerHTML = '<p class="sb-sub">جارٍ التحميل…</p>';
      const { data, error } = await c.rpc('submission_public_list', { p_grade: grade, p_section: sec || null });
      if (error) { ls.innerHTML = '<p class="sb-sub">تعذر التحميل.</p>'; return; }
      ls.innerHTML = (data || []).length ? data.map(r => `<button type="button" class="sb-item" data-p="${esc(r.file_path)}"><b>${esc(r.title)}</b><small>${G[r.grade] || ''} · ${S[r.section] || ''}${r.subject ? ' · ' + esc(r.subject) : ''}${r.file_size ? ' · ' + (r.file_size / 1048576).toFixed(1) + 'MB' : ''}</small>${r.description ? `<span>${esc(r.description)}</span>` : ''}</button>`).join('') : '<p class="sb-sub">لا توجد ملفات منشورة هنا بعد. كن أول من يساهم!</p>';
    };
    sc.onclick = e => { const k = e.target.closest('[data-k]'); if (k) { sec = k.dataset.k; draw(); } };
    ls.onclick = async e => { const it = e.target.closest('[data-p]'); if (!it) return; const { data } = await c.storage.from('student-uploads').createSignedUrl(it.dataset.p, 600); if (data && data.signedUrl) window.open(data.signedUrl, '_blank', 'noopener'); };
    draw();
  }
  const wrap = document.createElement('div'); wrap.className = 'sb-fabs';
  wrap.innerHTML = '<button type="button" class="sb-fab" data-a="up"><i class="fa-solid fa-cloud-arrow-up"></i><span>ارفع ملفاً</span></button><button type="button" class="sb-fab sb-fab2" data-a="ls"><i class="fa-solid fa-folder-open"></i><span>ملفات الطلاب</span></button>';
  wrap.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'up') open(); else openList(); });
  const add = () => document.body.appendChild(wrap); document.body ? add() : document.addEventListener('DOMContentLoaded', add);
})();
