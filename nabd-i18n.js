/* تبديل لغة التطبيق: عربي / English
   يترجم النصوص الثابتة المعروفة عبر قاموس؛ المحتوى القادم من الخادم يبقى كما هو. */
(function () {
  'use strict';
  var KEY = 'nabd_lang', de = document.documentElement, lang = 'ar';
  try { localStorage.removeItem(KEY); } catch (e) { /* تجاهل */ } /* العربية فقط: أُلغي زر تبديل اللغة */
  window.nabdLang = lang;
  if (lang === 'en') { de.lang = 'en'; de.classList.add('lang-en'); } /* نُبقي اتجاه التخطيط RTL لثبات الصفحات، والنص الإنكليزي يُعرض LTR عبر unicode-bidi */

  window.nabdSetLang = function (l) {
    try { localStorage.setItem(KEY, l === 'en' ? 'en' : 'ar'); } catch (e) { /* تجاهل */ }
    location.reload();
  };

  var D = {
    /* التنقل السفلي والشريط العلوي */
    'الدردشة': 'Chat', 'الأخبار': 'News', 'الرئيسية': 'Home', 'حسابي': 'Profile', 'الإشعارات': 'Notifications',
    'نبض التفوق': 'Nabd Al-Tafawuq', 'منصتك نحو التميز': 'Your path to excellence',
    /* الرئيسية */
    'أهلاً بك': 'Welcome', 'صباح الخير': 'Good morning', 'نهارك سعيد': 'Have a great day', 'مساء الخير': 'Good evening', 'مساء النور': 'Good evening', 'ليلة سعيدة': 'Good night',
    'مرحباً،': 'Hello,', 'طالبنا': 'student', 'جاهز لإنجاز اليوم في نبض التفوق؟': 'Ready to get things done today?',
    'العد التنازلي': 'Countdown', 'عداد الامتحانات': 'Exam countdown', 'تابع الوقت المتبقي واضبط هدفك': 'Track the time left and set your goal',
    'اسأل وكيل نبض': 'Ask Nabd Agent', 'مساعدك الذكي للشرح وخطط المراجعة': 'Your smart helper for explanations and study plans',
    'المراحل الدراسية': 'Study stages', 'اختر مرحلتك': 'Pick your stage', 'التاسع': 'Grade 9', 'دروس منظمة': 'Organized lessons',
    'البكالوريا': 'Baccalaureate', 'مواد ومراجعات': 'Subjects & reviews', 'الجامعات': 'Universities', 'دليل الكليات': 'Faculties guide',
    'المكثفات': 'Crash courses', 'مراجعة سريعة قبل الامتحان': 'Quick review before the exam', 'مكثفة': 'Crash', 'مكثفة الرياضيات والتحليل': 'Math & Analysis crash course',
    'شرح النماذج وطرق الحل السريع': 'Model walkthroughs and quick solving methods', 'مكثفة العلوم': 'Science crash course', 'مراجعة شاملة للمواد العلمية': 'Full review of science subjects',
    'مكثفة اللغة العربية': 'Arabic crash course', 'نصوص ومهارات الكتابة والفهم': 'Texts, writing and comprehension skills',
    'خدمات المنصة': 'Platform services', 'كل ما تحتاجه في مكان واحد': 'Everything you need in one place',
    'برنامج الختم': 'Completion plan', 'تاسع وبكالوريا': 'Grade 9 & Bac', 'تنظيم الوقت': 'Time organizer', 'جدول المهام': 'Task schedule',
    'تنظيم الصور': 'Photo organizer', 'أرشيف اللوحات': 'Boards archive', 'التوقعات': 'Predictions', 'أسئلة متوقعة': 'Expected questions',
    'الدروس': 'Lessons', 'شروحات مبسطة': 'Simple explanations', 'الاختبارات': 'Tests', 'نماذج ونتائج': 'Models & results',
    'المعدل': 'GPA', 'احسب معدلك': 'Calculate your average', 'تعلّم إنكليزية': 'Learn English', 'مراحل ونقاط': 'Stages & points',
    'مخططات العلوم': 'Science diagrams', 'سمِّ أجزاء الرسمة': 'Label the diagram parts', 'المحفوظات': 'Saved', 'كتبك ودروسك': 'Your books & lessons',
    'تاسع & بكالوريا': 'Grade 9 & Bac', 'لوحة الشرف': 'Leaderboard', 'اجمع النقاط بالتفاعل وادخل قائمة أفضل 100': 'Earn points by engaging and join the top 100',
    'بكالوريا القسم المميز': 'Baccalaureate PRO', 'اختر الفرع والأستاذ والمادة للوصول إلى الملفات الخاصة.': 'Pick the branch, teacher and subject to reach private files.',
    'إدارة القسم المميز': 'PRO section admin', 'إضافة وتعديل وحذف الفروع والأساتذة والمواد والملفات والأكواد.': 'Add, edit and delete branches, teachers, subjects, files and codes.',
    'الترحيب': 'Welcome', 'الأقسام': 'Sections', 'القسم المميز': 'PRO section',
    /* الإعدادات */
    'الإعدادات': 'Settings', 'الحساب': 'Account', 'معلومات الطالب': 'Student info', 'الاسم والمرحلة والمنطقة': 'Name, stage and region', 'إدارة بياناتك ومعلومات حسابك': 'Manage your data and account info',
    'تغيير كلمة السر': 'Change password', 'عيّن كلمة سر جديدة مباشرة': 'Set a new password right away', 'الخصوصية والأمان': 'Privacy & security',
    'طلب توثيق الحساب': 'Request account verification', 'احصل على شارة التوثيق بجانب اسمك': 'Get the verified badge next to your name',
    'بوابة المشرفين': 'Moderators portal', 'إدارة المنصة ومراجعة المحتوى — للمشرفين فقط': 'Manage the platform and review content — moderators only',
    'التطبيق': 'App', 'المظهر': 'Appearance', 'اختر النمط المريح للقراءة': 'Pick the most comfortable mode for reading', 'فاتح': 'Light', 'داكن': 'Dark',
    'سطوع التطبيق': 'App brightness', 'يخفّض إضاءة التطبيق في الوضعين النهاري والليلي لراحة العين.': 'Dims the app in both light and dark modes for eye comfort.',
    'أصوات اللمس': 'Touch sounds', 'نقرات ناعمة عند الضغط على الأزرار والتنقل': 'Soft clicks on buttons and navigation',
    'تأثير الثلج': 'Snow effect', 'ندف وبلورات ثلج متساقطة على التطبيق': 'Falling snowflakes and ice crystals',
    'جارٍ التحميل…': 'Loading…',
    'لغة التطبيق': 'App language', 'اختر العربية أو English': 'Choose Arabic or English', 'العربية': 'العربية',
    'التنبيهات': 'Alerts', 'أخبار الدراسة وتذكيرات المهام': 'Study news and task reminders', 'المساعدة': 'Help',
    'تواصل مع الدعم': 'Contact support', 'أرسل استفسارك وتابع الرد': 'Send your question and follow the reply', 'حول التطبيق': 'About the app',
    'نبض التفوق · الإصدار 1.0.0': 'Nabd Al-Tafawuq · Version 1.0.0', 'تسجيل الخروج': 'Log out', 'إنهاء الجلسة على هذا الجهاز': 'End the session on this device',
    'معرّف الطالب': 'Student ID', 'منع التقاط لقطات الشاشة': 'Block screenshots', 'تحديد الأقسام المسموح تصويرها — للمطوّر والأدمن': 'Choose which sections can be captured — developer/admin',
    'اختر النظام المناسب': 'Pick the right system', 'أضف أول مهمة': 'Add your first task', 'نماذج ونتائج مراجعة': 'Review models & results', 'أنشئ خطة جديدة': 'Create a new plan', 'أضف موردك الأول': 'Add your first resource',
    'المظهر الداكن مفعّل': 'Dark mode is on', 'المظهر الفاتح مفعّل': 'Light mode is on',
    /* مشتركة */
    'إغلاق': 'Close', 'رجوع': 'Back', 'حفظ': 'Save', 'إلغاء': 'Cancel', 'التالي': 'Next', 'بحث': 'Search', 'ابحث': 'Search',
    'تسجيل الدخول': 'Log in', 'حساب جديد': 'New account', 'الاسم الأول': 'First name', 'البريد الإلكتروني': 'Email', 'كلمة السر': 'Password'
  };
  var P = [[/^آخر معدل ([\d.]+)%$/, 'Last average $1%'], [/^(\d+) مهام قيد الإنجاز$/, '$1 tasks in progress'], [/^(\d+) خطط قيد التنفيذ$/, '$1 plans in progress'], [/^(\d+) موارد شخصية$/, '$1 personal resources']];
  var tr = function (t) { if (D[t]) return D[t]; for (var i = 0; i < P.length; i++) if (P[i][0].test(t)) return t.replace(P[i][0], P[i][1]); return null; };

  var orig = new WeakMap(), busy = false;
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function nodeText(n) {
    var raw = n.nodeValue, t = raw.replace(/&amp;/g, '&').trim();
    if (!t || !/[؀-ۿ]/.test(t)) return;
    var r = tr(t); if (!r) return;
    if (!orig.has(n)) orig.set(n, raw);
    var lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0];
    n.nodeValue = lead + r + tail;
  }
  function attrs(el) {
    ATTRS.forEach(function (a) {
      var v = el.getAttribute && el.getAttribute(a); if (!v) return;
      var r = tr(v.trim()); if (r) el.setAttribute(a, r);
    });
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { nodeText(root); return; }
    if (root.nodeType !== 1) return;
    var tag = root.tagName; if (tag === 'SCRIPT' || tag === 'STYLE') return;
    attrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) nodeText(n); else if (n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE') attrs(n); }
  }
  function mark() {
    document.querySelectorAll('[data-lang-choice]').forEach(function (b) { b.classList.toggle('active', b.dataset.langChoice === lang); });
  }
  function init() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-lang-choice]'); if (!b) return;
      if (b.dataset.langChoice !== lang) window.nabdSetLang(b.dataset.langChoice);
    });
    mark();
    if (lang !== 'en') return;
    walk(document.body);
    var pend = new Set(), sched = false;
    function flush() {
      sched = false; var t0 = performance.now();
      pend.forEach(function (n) {
        pend.delete(n);
        if (n.isConnected) { if (n.nodeType === 3) nodeText(n); else walk(n); }
      });
      if (pend.size) { sched = true; requestAnimationFrame(flush); }
    }
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') { if (/[\u0600-\u06FF]/.test(m.target.nodeValue)) pend.add(m.target); }
        else for (var j = 0; j < m.addedNodes.length; j++) pend.add(m.addedNodes[j]);
      }
      if (pend.size && !sched) { sched = true; requestAnimationFrame(flush); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
