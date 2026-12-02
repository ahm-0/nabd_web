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
  const b = document.createElement('button'); b.type = 'button'; b.className = 'sb-fab'; b.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i><span>ارفع ملفاً</span>'; b.addEventListener('click', open);
  const add = () => document.body.appendChild(b); document.body ? add() : document.addEventListener('DOMContentLoaded', add);
})();
