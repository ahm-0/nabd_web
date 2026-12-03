/* مخططات علمية: رسومات أصلية من تصميم نبض التفوق (SVG). لإضافة رسمة من الكتاب: ضع الصورة في img (رابط) وعرّف النقاط pts بإحداثيات من 0 إلى 300 على الصورة. */
window.SCI_DIAGRAMS = [
  { id: 'cell', title: 'الخلية الحيوانية', sub: 'الأحياء · أجزاء الخلية', color: '#0ea5a4', icon: '🧫',
    extra: ['الجدار الخلوي', 'البلاستيدات الخضراء', 'الفجوة العصارية', 'الريبوسوم', 'الشبكة الإندوبلازمية', 'الجسيم الحال'],
    svg: `<ellipse cx="150" cy="150" rx="128" ry="108" fill="#fde7d9" stroke="#e08a5c" stroke-width="5"/><ellipse cx="150" cy="150" rx="118" ry="98" fill="#fff4ec"/>
      <circle cx="150" cy="148" r="36" fill="#c4b5fd" stroke="#7c3aed" stroke-width="3"/><circle cx="150" cy="148" r="12" fill="#6d28d9"/>
      <g transform="rotate(-25 78 108)"><ellipse cx="78" cy="108" rx="24" ry="11" fill="#fb923c" stroke="#c2410c" stroke-width="2.5"/><path d="M62 108q5-7 8 0t8 0 8 0 8 0" fill="none" stroke="#c2410c" stroke-width="2"/></g>
      <g fill="#34d399" stroke="#047857" stroke-width="2"><rect x="208" y="170" width="38" height="8" rx="4"/><rect x="204" y="184" width="42" height="8" rx="4"/><rect x="208" y="198" width="38" height="8" rx="4"/></g>
      <path d="M96 190q14-14 28 0t28 0" fill="none" stroke="#60a5fa" stroke-width="3"/><path d="M96 204q14-14 28 0t28 0" fill="none" stroke="#60a5fa" stroke-width="3"/>
      <g fill="#92400e"><circle cx="190" cy="104" r="2.5"/><circle cx="104" cy="160" r="2.5"/><circle cx="196" cy="214" r="2.5"/><circle cx="120" cy="226" r="2.5"/><circle cx="214" cy="140" r="2.5"/></g>`,
    pts: [{ x: 277, y: 150, a: 'غشاء الخلية' }, { x: 150, y: 118, a: 'النواة' }, { x: 150, y: 148, a: 'النُّويّة' }, { x: 78, y: 108, a: 'الميتوكوندريا' }, { x: 226, y: 188, a: 'جهاز غولجي' }, { x: 150, y: 245, a: 'السيتوبلازم' }] },
  { id: 'flower', title: 'أجزاء الزهرة', sub: 'الأحياء · التكاثر في النبات', color: '#ec4899', icon: '🌸',
    extra: ['الجذر', 'الورقة', 'البذرة', 'الثمرة', 'حبة الطلع', 'العرق'],
    svg: `<rect width="300" height="300" fill="#ecfdf5" rx="0"/><path d="M150 292V205" stroke="#16a34a" stroke-width="10" stroke-linecap="round"/><path d="M150 262q-40-6-54-34 38-2 54 34z" fill="#4ade80" stroke="#15803d" stroke-width="2"/>
      <path d="M150 205q-26 4-34 20 24 6 34-20zM150 205q26 4 34 20-24 6-34-20z" fill="#22c55e" stroke="#15803d" stroke-width="2"/>
      <ellipse cx="108" cy="130" rx="34" ry="56" transform="rotate(-38 108 130)" fill="#f9a8d4" stroke="#db2777" stroke-width="3"/><ellipse cx="192" cy="130" rx="34" ry="56" transform="rotate(38 192 130)" fill="#f9a8d4" stroke="#db2777" stroke-width="3"/>
      <ellipse cx="150" cy="190" rx="17" ry="21" fill="#fde68a" stroke="#ca8a04" stroke-width="3"/><path d="M150 170V120" stroke="#84cc16" stroke-width="6" stroke-linecap="round"/><circle cx="150" cy="112" r="10" fill="#f97316" stroke="#c2410c" stroke-width="2"/>
      <path d="M128 185Q108 150 108 112M172 185Q192 150 192 112" stroke="#a3a3a3" stroke-width="3" fill="none"/><ellipse cx="108" cy="104" rx="8" ry="12" fill="#facc15" stroke="#a16207" stroke-width="2"/><ellipse cx="192" cy="104" rx="8" ry="12" fill="#facc15" stroke="#a16207" stroke-width="2"/>`,
    pts: [{ x: 150, y: 112, a: 'الميسم' }, { x: 150, y: 150, a: 'القلم' }, { x: 150, y: 192, a: 'المبيض' }, { x: 108, y: 104, a: 'المتك' }, { x: 90, y: 160, a: 'البتلة (التويج)' }, { x: 126, y: 222, a: 'السبلة (الكأس)' }, { x: 150, y: 280, a: 'الساق' }] },
  { id: 'water', title: 'دورة الماء في الطبيعة', sub: 'العلوم · الماء والغلاف الجوي', color: '#2563eb', icon: '💧',
    extra: ['التمثيل الضوئي', 'التجمد', 'الانصهار', 'الرياح', 'النتح', 'الترسيب'],
    svg: `<rect width="300" height="300" fill="#e0f2fe"/><circle cx="50" cy="48" r="24" fill="#fde047" stroke="#f59e0b" stroke-width="4"/><g stroke="#f59e0b" stroke-width="4" stroke-linecap="round"><path d="M50 10v10M50 76v10M12 48h10M78 48h10M23 21l7 7M77 75l-7-7M77 21l-7 7M23 75l7-7"/></g>
      <path d="M0 210h300v90H0z" fill="#38bdf8"/><path d="M0 214q15-10 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0" fill="none" stroke="#e0f2fe" stroke-width="4"/>
      <path d="M150 210l60-90 36 50 54 40v50H150z" fill="#86a37a" stroke="#4d6b43" stroke-width="3"/><path d="M196 120l14 20-14 8-12-8z" fill="#fff"/>
      <g fill="#fff" stroke="#94a3b8" stroke-width="3"><circle cx="150" cy="70" r="22"/><circle cx="182" cy="62" r="28"/><circle cx="214" cy="74" r="20"/><rect x="150" y="70" width="64" height="22" rx="10" stroke="none"/></g>
      <g stroke="#1d4ed8" stroke-width="3" fill="none" stroke-linecap="round"><path d="M70 200V140" /><path d="M62 150l8-10 8 10"/><path d="M92 200V150"/><path d="M84 160l8-10 8 10"/></g>
      <g stroke="#2563eb" stroke-width="3" stroke-linecap="round"><path d="M168 104l-4 14M184 104l-4 14M200 104l-4 14"/></g>
      <path d="M232 166q10 20 22 30" stroke="#1d4ed8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M246 194l8 4 2-10" stroke="#1d4ed8" stroke-width="4" fill="none"/>`,
    pts: [{ x: 50, y: 48, a: 'الشمس' }, { x: 80, y: 170, a: 'التبخر' }, { x: 182, y: 60, a: 'التكاثف (السحب)' }, { x: 184, y: 118, a: 'الهطول' }, { x: 244, y: 190, a: 'الجريان السطحي' }, { x: 100, y: 254, a: 'البحر' }] },
  { id: 'atom', title: 'نموذج بور للذرة', sub: 'الكيمياء · بنية الذرة', color: '#7c3aed', icon: '⚛️',
    extra: ['الأيون', 'الجزيء', 'النظير', 'العنصر', 'الرابطة', 'الشحنة'],
    svg: `<rect width="300" height="300" fill="#0f172a"/><circle cx="150" cy="150" r="56" fill="none" stroke="#475569" stroke-width="3" stroke-dasharray="6 5"/><circle cx="150" cy="150" r="104" fill="none" stroke="#475569" stroke-width="3" stroke-dasharray="6 5"/>
      <circle cx="150" cy="150" r="48" fill="rgba(124,58,237,.25)" stroke="#a78bfa" stroke-width="2"/><g stroke="#fff" stroke-width="1.5"><circle cx="136" cy="136" r="15" fill="#ef4444"/><circle cx="164" cy="138" r="15" fill="#94a3b8"/><circle cx="138" cy="164" r="15" fill="#94a3b8"/><circle cx="164" cy="164" r="15" fill="#ef4444"/></g>
      <g fill="#38bdf8" stroke="#fff" stroke-width="2"><circle cx="206" cy="150" r="9"/><circle cx="94" cy="150" r="9"/><circle cx="150" cy="46" r="9"/><circle cx="224" cy="224" r="9"/></g>`,
    pts: [{ x: 116, y: 116, a: 'النواة' }, { x: 178, y: 178, a: 'البروتون' }, { x: 180, y: 124, a: 'النيوترون' }, { x: 206, y: 150, a: 'الإلكترون' }, { x: 150, y: 94, a: 'مستوى الطاقة (المدار)' }] }
];
