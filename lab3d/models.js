/* مجسّمات نبض التفوق التعليمية (تصميم داخلي). التبسيط مقصود، وكل مجسّم يوضّح ذلك في وصفه */
(() => {
  'use strict';
  const { G, M, V } = window.L3;
  const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const MON = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const R = [];
  const reg = m => R.push(m);

  /* ================= الأسنان ================= */
  reg({
    id: 'tooth', title: 'السن ومراحل التسوّس', specs: ['dentistry', 'medicine'], icon: 'fa-tooth', c1: '#06b6d4', c2: '#3b82f6', badge: '3D',
    desc: 'مقطع في سن بشري: المينا والعاج واللب والجذور، مع تدرّج التسوّس من البقعة الأولى إلى الخراج. اضغط على أي طبقة لشرحها. المجسّم مبسّط للتعليم.',
    home: { yaw: 0.35, pitch: 0.12, dist: 6.4, target: [0, 0.1, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.stage = st.stage ?? 0; st.view = st.view ?? 'cut';
      const prof = [[0, 0], [0.55, 0], [0.8, 0.25], [0.88, 0.7], [0.8, 1.05], [0.56, 1.28], [0.3, 1.36], [0, 1.33]];
      const cut = st.view === 'cut'; E.S.clip.mode = cut ? 1 : 0; E.S.clip.n1 = [0, 0, 1]; E.S.clip.d1 = 0;
      const enA = st.view === 'ghost' ? 0.28 : 1;
      add(G.lathe(prof), { name: 'المينا', info: 'المينا (Enamel): الطبقة الخارجية للتاج وأقسى نسيج في جسم الإنسان، لكن الحمض الذي تنتجه بكتيريا السكر يذيبها تدريجياً.', color: hex('#f3ece0'), a: enA, clip: true, shine: 90, anchor: [0.85, 0.75, 0] });
      add(G.lathe(prof.map(([r, y]) => [r * 0.8, y * 0.9 + 0.05])), { name: 'العاج', info: 'العاج (Dentin): أقل صلابة من المينا ويحوي أنابيب مجهرية تصل إلى العصب، ولذلك يسبب ألماً مع الحلو والبارد عند كشفه.', color: hex('#e9cf98'), clip: true, anchor: [0.55, 0.55, 0] });
      add(G.lathe([[0, 0.1], [0.28, 0.2], [0.33, 0.5], [0.24, 0.85], [0, 0.95]]), { name: 'اللب', info: 'اللب (Pulp): نسيج حيّ فيه الأعصاب والأوعية الدموية التي تغذّي السن. التهابه يسبب ألماً نابضاً شديداً.', color: st.stage >= 3 ? hex('#c81e3a') : hex('#ef6a7d'), clip: true, anchor: [0, 0.55, 0] });
      [-1, 1].forEach((s, i) => {
        add(G.tube([[s * 0.3, 0.08, 0], [s * 0.3, -0.6, 0], [s * 0.2, -1.2, 0], [s * 0.15, -1.7, 0]], t => 0.3 - 0.23 * t, 16), { name: 'الجذر', info: 'الجذر (Root): يثبّت السن في عظم الفك، وللأضراس أكثر من جذر. سطحه مغطى بالملاط وتحيط به اللثة والعظم.', color: hex('#e2cc9a'), clip: true, anchor: [s * 0.3, -0.8, 0] });
        add(G.tube([[s * 0.26, 0.1, 0], [s * 0.26, -0.6, 0], [s * 0.18, -1.2, 0], [s * 0.15, -1.68, 0]], t => 0.09 - 0.06 * t, 8), { name: 'قناة الجذر', info: 'قناة الجذر: ممرّ ضيّق يحمل الأعصاب والأوعية من طرف الجذر إلى اللب. تُنظَّف وتُحشى في معالجة العصب.', color: st.stage >= 3 ? hex('#c81e3a') : hex('#ef6a7d'), clip: true, label: false });
      });
      add(G.torus(0.84, 0.2, 40, 12), { name: 'اللثة', info: 'اللثة: نسيج وردي يحيط بعنق السن ويحميه. التهابها (التهاب اللثة) من أول علامات سوء العناية بالفم.', color: hex('#ec7f9a'), clip: true, m: M.T(0, 0.02, 0), anchor: [0.9, 0.05, 0.2] });
      add(G.cyl(1.05, 0.78, 1.6, 36), { name: 'عظم الفك', info: 'عظم الفك السنخي: العظم الذي تنغرس فيه جذور الأسنان، ويتآكل مع أمراض اللثة المتقدمة.', color: hex('#e7d3bf'), a: 0.3, clip: true, m: M.T(0, -0.78, 0), anchor: [0.95, -1, 0] });
      const cav = hex('#3a2212');
      if (st.stage >= 1) { add(G.cyl(0.14 + 0.04 * st.stage, 0.14 + 0.04 * st.stage, 0.03, 20), { name: 'مدخل التسوّس', info: 'مدخل التسوّس على سطح المضغ: بقعة بنية أو سوداء تدلّ على بدء ذوبان المينا.', color: cav, m: M.T(0, 1.335, 0), clip: true, label: false }); }
      const cr = [0, 0.14, 0.3, 0.44, 0.44][st.stage], cy = [0, 1.18, 1.02, 0.86, 0.86][st.stage];
      if (st.stage >= 1) add(G.sphere(cr, 20, 14), { name: 'التسوّس', info: 'التسوّس: تجويف تصنعه الأحماض البكتيرية. كلما تأخر العلاج توسّع من المينا إلى العاج ثم اللب.', color: cav, m: M.T(0, cy, 0), clip: true, shine: 8 });
      if (st.stage >= 4) add(G.sphere(0.2, 16, 12), { name: 'خراج', info: 'الخراج: تجمّع صديد عند طرف الجذر بسبب انتشار العدوى، يسبب تورماً وألماً ويحتاج علاجاً عاجلاً.', color: hex('#e8c53a'), em: 0.25, m: M.T(0.15, -1.72, 0), clip: true });
      const t = ['سن سليم: مينا كاملة ولب محمي. المحافظة عليه: تفريش مرتين يومياً وخيط الأسنان وتقليل السكر.', 'المرحلة 1: بقعة على المينا بسبب الحمض الناتج عن بكتيريا السكر. غالباً تُعالج بالفلورايد وتحسين النظافة.', 'المرحلة 2: تجاوز التسوّس المينا إلى العاج، فيظهر ألم مع الحلو والبارد، ويحتاج حشوة.', 'المرحلة 3: وصل التسوّس إلى اللب (العصب) فيلتهب ويسبب ألماً شديداً، وقد يحتاج معالجة عصب.', 'المرحلة 4: انتشرت العدوى إلى طرف الجذر مكوّنة خراجاً، ويحتاج علاجاً عاجلاً أو قلعاً.'][st.stage];
      say(st.stage ? 'مراحل التسوّس' : 'السن', t);
      return {
        controls: [
          { type: 'range', label: 'مرحلة التسوّس', min: 0, max: 4, step: 1, value: st.stage, fmt: v => ['سليم', 'بقعة', 'عاج', 'لب', 'خراج'][v], onChange: v => { st.stage = v; c.rebuild(); } },
          { type: 'seg', label: 'العرض', options: [['cut', 'مقطع'], ['full', 'كامل'], ['ghost', 'مينا شفافة']], value: st.view, onChange: v => { st.view = v; c.rebuild(); } }
        ]
      };
    }
  });

  /* ================= القلب ================= */
  reg({
    id: 'heart', title: 'القلب وحجراته', specs: ['medicine'], icon: 'fa-heart-pulse', c1: '#ef4444', c2: '#f97316', badge: '3D',
    desc: 'نموذج مبسّط للقلب: الأحمر دم مؤكسج والأزرق دم قليل الأكسجين. اضغط على الحجرات والأوعية، وشغّل النبض وغيّر سرعته. الحجم والموضع تقريبيان.',
    home: { yaw: 0.25, pitch: 0.1, dist: 6.4, target: [0, 0.35, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.beat = st.beat ?? true; st.bpm = st.bpm ?? 72;
      const red = hex('#d6334b'), blue = hex('#4a6fd6'), cen = [0, 0.2, 0], parts = [];
      const ch = (m, o) => { const ob = add(m, Object.assign({ shine: 60 }, o)); ob.base = o.m; parts.push(ob); return ob; };
      ch(G.ell(0.6, 0.98, 0.56), { name: 'البطين الأيسر', info: 'البطين الأيسر: أقوى حجرات القلب وجداره الأسمك، يضخ الدم المؤكسج إلى كل الجسم عبر الأبهر.', color: red, m: M.mul(M.T(0.3, -0.2, -0.05), M.RZ(0.3)) });
      ch(G.ell(0.52, 0.82, 0.46), { name: 'البطين الأيمن', info: 'البطين الأيمن: يضخ الدم قليل الأكسجين إلى الرئتين عبر الشريان الرئوي ليتأكسج.', color: blue, m: M.mul(M.T(-0.28, -0.1, 0.3), M.RZ(0.2)) });
      ch(G.ell(0.43, 0.55, 0.4), { name: 'الأذين الأيمن', info: 'الأذين الأيمن: يستقبل الدم العائد من الجسم عبر الوريدين الأجوفين العلوي والسفلي.', color: hex('#5a7fe0'), m: M.T(-0.66, 0.52, 0) });
      ch(G.ell(0.4, 0.36, 0.42), { name: 'الأذين الأيسر', info: 'الأذين الأيسر: يستقبل الدم المؤكسج العائد من الرئتين عبر الأوردة الرئوية.', color: hex('#e5495f'), m: M.T(0.48, 0.74, -0.36) });
      const tube = (pts, r, col, o) => add(G.tube(pts, r, 14), Object.assign({ color: col, shine: 70 }, o));
      tube([[0.3, 0.6, -0.05], [0.28, 1.1, -0.08], [0.1, 1.5, -0.1], [-0.22, 1.56, -0.12], [-0.46, 1.26, -0.16], [-0.5, 0.7, -0.22], [-0.5, 0.05, -0.3]], 0.17, red, { name: 'الأبهر', info: 'الأبهر (الشريان الأبهر): أكبر شريان في الجسم، يخرج من البطين الأيسر ويوزّع الدم المؤكسج على كل الأعضاء.' });
      tube([[-0.22, 0.55, 0.42], [-0.16, 1.0, 0.42], [-0.05, 1.36, 0.3]], 0.14, blue, { name: 'الشريان الرئوي', info: 'الشريان الرئوي: ينقل الدم قليل الأكسجين من القلب إلى الرئتين. شريان لكنه يحمل دماً غير مؤكسج (استثناء مهم).' });
      tube([[-0.05, 1.36, 0.3], [-0.42, 1.46, 0.26], [-0.95, 1.38, 0.12]], 0.1, blue, { name: 'فرع رئوي أيمن', info: 'فرع الشريان الرئوي الأيمن: يوصل الدم إلى الرئة اليمنى.', label: false });
      tube([[-0.05, 1.36, 0.3], [0.5, 1.42, 0.16], [0.95, 1.28, -0.08]], 0.1, blue, { name: 'فرع رئوي أيسر', info: 'فرع الشريان الرئوي الأيسر: يوصل الدم إلى الرئة اليسرى.', label: false });
      tube([[-0.68, 0.9, 0.02], [-0.68, 1.8, 0.02]], 0.14, blue, { name: 'الوريد الأجوف العلوي', info: 'الوريد الأجوف العلوي: يعيد الدم من الرأس والذراعين إلى الأذين الأيمن.' });
      tube([[-0.62, 0.2, 0.02], [-0.62, -0.9, 0.02]], 0.15, blue, { name: 'الوريد الأجوف السفلي', info: 'الوريد الأجوف السفلي: يعيد الدم من النصف السفلي من الجسم إلى الأذين الأيمن.' });
      tube([[1.05, 0.95, -0.55], [0.75, 0.82, -0.42], [0.55, 0.76, -0.38]], 0.09, red, { name: 'أوردة رئوية', info: 'الأوردة الرئوية: تحمل الدم المؤكسج من الرئتين إلى الأذين الأيسر (وريد لكنه مؤكسج، استثناء مهم).' });
      tube([[0.95, 0.5, -0.55], [0.7, 0.62, -0.42], [0.55, 0.68, -0.38]], 0.09, red, { name: 'وريد رئوي', info: 'وريد رئوي ثانٍ يصبّ في الأذين الأيسر.', label: false });
      E.S.light = [3, 6, 5, 0];
      const tick = (t) => {
        if (!st.beat) { parts.forEach(p => { p.m = p.base; }); return; }
        const ph = (t * st.bpm / 60) % 1, k = ph < 0.15 ? Math.sin(ph / 0.15 * Math.PI) : ph < 0.4 ? 0.35 * Math.sin((ph - 0.15) / 0.25 * Math.PI) : 0, s = 1 + 0.06 * k;
        parts.forEach(p => { p.m = M.mul(M.T(cen[0], cen[1], cen[2]), M.S(s), M.T(-cen[0], -cen[1], -cen[2]), p.base); });
      };
      say('القلب', 'الدم المؤكسج (أحمر) يخرج من الجهة اليسرى إلى الجسم، والدم قليل الأكسجين (أزرق) يعود من الجسم إلى الجهة اليمنى ثم إلى الرئتين.');
      return { tick, controls: [{ type: 'toggle', label: 'نبض القلب', value: st.beat, onChange: v => { st.beat = v; } }, { type: 'range', label: 'معدل النبض', min: 40, max: 160, step: 4, value: st.bpm, fmt: v => v + ' نبضة/د', onChange: v => { st.bpm = v; } }] };
    }
  });

  /* ================= DNA ================= */
  reg({
    id: 'dna', title: 'الحلزون المزدوج DNA', specs: ['science', 'medicine', 'pharmacy'], icon: 'fa-dna', c1: '#22c55e', c2: '#3b82f6', badge: '3D',
    desc: 'جزيء DNA بشريطيه المتقابلين والقواعد النيتروجينية: A مع T برابطتين، وG مع C بثلاث روابط. اضغط على أي زوج قواعد. الحلزون مبسّط.',
    home: { yaw: 0.6, pitch: 0.12, dist: 8.2, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, N = 22, rise = 0.23, rad = 0.78, seq = 'ATGCGCTAATCGGATACGCTAG', col = { A: hex('#ef4444'), T: hex('#f59e0b'), G: hex('#22c55e'), C: hex('#3b82f6') }, pair = { A: 'T', T: 'A', G: 'C', C: 'G' };
      const p1 = [], p2 = [];
      for (let i = 0; i < N; i++) { const a = i * Math.PI / 5, y = (i - (N - 1) / 2) * rise; p1.push([Math.cos(a) * rad, y, Math.sin(a) * rad]); p2.push([Math.cos(a + Math.PI) * rad, y, Math.sin(a + Math.PI) * rad]); }
      add(G.tube(p1, 0.075, 10, 6), { name: 'الشريط الأول', info: 'هيكل السكر والفوسفات: العمود الفقري للشريط. يتكوّن من سكر الريبوز منقوص الأكسجين والفوسفات بالتناوب.', color: hex('#38bdf8'), shine: 70, anchor: p1[3] });
      add(G.tube(p2, 0.075, 10, 6), { name: 'الشريط الثاني', info: 'الشريط المكمّل: يسير بعكس اتجاه الأول (متعاكسان في الاتجاه) ويلتحم معه عبر القواعد.', color: hex('#a78bfa'), shine: 70, anchor: p2[9] });
      for (let i = 0; i < N; i++) {
        const b = seq[i], b2 = pair[b], m = V.lerp(p1[i], p2[i], 0.5), nm = b + ' – ' + b2;
        const inf = `زوج القواعد ${nm}: ` + (b === 'A' || b === 'T' ? 'الأدينين (A) يرتبط بالثايمين (T) برابطتين هيدروجينيتين.' : 'الغوانين (G) يرتبط بالسيتوزين (C) بثلاث روابط هيدروجينية، لذلك ترتبط هذه الأزواج بقوة أكبر.');
        add(G.cyl(0.055, 0.055, 1, 10), { name: i % 3 === 0 ? nm : '', info: inf, color: col[b], m: M.between(p1[i], m), pick: true, label: i % 3 === 0 });
        add(G.cyl(0.055, 0.055, 1, 10), { name: '', info: inf, color: col[b2], m: M.between(m, p2[i]), pick: false });
        [p1[i], p2[i]].forEach((p, k) => add(G.sphere(0.12, 14, 10), { color: k ? hex('#c4b5fd') : hex('#7dd3fc'), m: M.T(...p), pick: false }));
      }
      say('DNA', 'يحمل DNA المعلومات الوراثية. القواعد: A (أحمر)، T (برتقالي)، G (أخضر)، C (أزرق). اضغط على أي زوج لمعرفة كيف يرتبط.');
      E.S.cam.auto = true;
      return { controls: [{ type: 'toggle', label: 'دوران تلقائي', value: true, onChange: v => { E.S.cam.auto = v; } }] };
    }
  });

  /* ================= الخلية ================= */
  reg({
    id: 'cell', title: 'الخلية الحيوانية', specs: ['science', 'medicine', 'pharmacy'], icon: 'fa-circle-nodes', c1: '#a855f7', c2: '#ec4899', badge: '3D',
    desc: 'خلية حيوانية مبسّطة: الغشاء والنواة والميتوكوندريا والشبكة الإندوبلازمية وجهاز غولجي والليسوسومات. فعّل «قطع الخلية» لترى الداخل. الأحجام غير حقيقية.',
    home: { yaw: 0.5, pitch: 0.3, dist: 6.8, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.cut = st.cut ?? true; E.S.clip.mode = st.cut ? 1 : 0; E.S.clip.n1 = [0, 0, 1]; E.S.clip.d1 = 0.25;
      add(G.sphere(2, 36, 24), { name: 'الغشاء الخلوي', info: 'الغشاء الخلوي: غلاف رقيق من الدهون والبروتينات يتحكّم بما يدخل الخلية ويخرج منها.', color: hex('#f9a8d4'), a: 0.2, clip: true, anchor: [1.4, 1.4, 0.4] });
      add(G.sphere(1.96, 28, 18), { name: 'الهيولى', info: 'الهيولى (السيتوبلازم): مادة هلامية تملأ الخلية وتسبح فيها العضيّات وتجري فيها تفاعلات كيميائية كثيرة.', color: hex('#fde7f0'), a: 0.1, clip: true, label: false, pick: true });
      add(G.sphere(0.72, 28, 18), { name: 'النواة', info: 'النواة: مركز التحكم في الخلية، تحوي المادة الوراثية DNA وتنظّم نشاط الخلية وانقسامها.', color: hex('#7c5cd6'), m: M.T(0.25, 0.05, 0), shine: 50, clip: true });
      add(G.sphere(0.24, 20, 14), { name: 'النوية', info: 'النوية: داخل النواة، تصنع وحدات الريبوسومات.', color: hex('#3b2a8a'), m: M.T(0.4, 0.15, 0.3), clip: false });
      [[-1.1, 0.7, 0.2, 0.5], [1.2, -0.6, 0.35, 2.2], [-0.9, -0.9, -0.3, 1.4], [0.9, 1.0, -0.4, 3], [-0.2, -1.3, 0.5, 0.1]].forEach(p => {
        const m = M.mul(M.T(p[0], p[1], p[2]), M.RZ(p[3]), M.RY(p[3] * 0.7));
        add(G.ell(0.38, 0.19, 0.19, 20, 14), { name: 'ميتوكوندريا', info: 'الميتوكوندريا: «مصنع الطاقة»، تنتج معظم ATP من تفكيك الغلوكوز بوجود الأكسجين.', color: hex('#f97316'), m, clip: true });
        add(G.ell(0.3, 0.12, 0.12, 16, 12), { color: hex('#c2410c'), m, a: 0.85, clip: true, pick: false });
      });
      const loop = (rr, ph, amp) => { const p = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2; p.push([0.25 + Math.cos(t) * rr, 0.05 + Math.sin(t * 4 + ph) * amp, Math.sin(t) * rr * 0.9]); } return p; };
      add(G.tube(loop(1.12, 0, 0.18), 0.06, 8, 2), { name: 'الشبكة الإندوبلازمية', info: 'الشبكة الإندوبلازمية: قنوات تحيط بالنواة؛ الخشنة (عليها ريبوسومات) تصنع البروتينات، والملساء تصنع الدهون.', color: hex('#f472b6'), clip: true, anchor: [1.4, 0.1, 0.2] });
      add(G.tube(loop(1.3, 1.6, 0.14), 0.05, 8, 2), { name: '', info: 'الشبكة الإندوبلازمية الملساء: تصنع الدهون وتخلّص الخلية من السموم.', color: hex('#fb923c'), clip: true, label: false });
      for (let k = 0; k < 4; k++) add(G.ell(0.62 - k * 0.04, 0.07, 0.3, 24, 10), { name: k ? '' : 'جهاز غولجي', info: 'جهاز غولجي: يعدّل البروتينات ويعبّئها في حويصلات ويرسلها إلى خارج الخلية أو أماكن أخرى.', color: hex('#eab308'), m: M.mul(M.T(-1.15 + k * 0.05, -0.2 + k * 0.17, -0.7), M.RZ(0.5), M.RY(0.4)), clip: true, label: k === 0 });
      [[1.1, 0.9, 0.6], [-1.3, 0.1, -0.7], [0.6, -1.0, 0.9], [-0.4, 1.3, 0.6], [1.3, 0.1, -0.9]].forEach(p => add(G.sphere(0.13, 14, 10), { name: 'ليسوسوم', info: 'الليسوسوم: حويصلة فيها إنزيمات هاضمة تفكّك الفضلات والعضيّات التالفة.', color: hex('#22c55e'), m: M.T(...p), clip: true }));
      say('الخلية', 'اضغط على أي عضيّة لتعرف وظيفتها. «قطع الخلية» يفتح مقطعاً ليظهر الداخل.');
      return { controls: [{ type: 'toggle', label: 'قطع الخلية', value: st.cut, onChange: v => { st.cut = v; c.rebuild(); } }] };
    }
  });

  /* ================= الذرة ================= */
  const EL = [['H', 'هيدروجين', 1], ['He', 'هيليوم', 4], ['Li', 'ليثيوم', 7], ['Be', 'بيريليوم', 9], ['B', 'بورون', 11], ['C', 'كربون', 12], ['N', 'نيتروجين', 14], ['O', 'أكسجين', 16], ['F', 'فلور', 19], ['Ne', 'نيون', 20], ['Na', 'صوديوم', 23], ['Mg', 'مغنيسيوم', 24], ['Al', 'ألمنيوم', 27], ['Si', 'سيليكون', 28], ['P', 'فوسفور', 31], ['S', 'كبريت', 32], ['Cl', 'كلور', 35], ['Ar', 'أرغون', 40]];
  reg({
    id: 'atom', title: 'بناء الذرة', specs: ['science', 'engineering', 'pharmacy'], icon: 'fa-atom', c1: '#6366f1', c2: '#8b5cf6', badge: '3D',
    desc: 'ذرة العناصر من 1 إلى 18: بروتونات ونيوترونات في النواة وإلكترونات في مستويات الطاقة. غيّر العدد الذري وشاهد التوزيع الإلكتروني. النموذج بوهر المبسّط وليس الشكل الحقيقي للسحابة الإلكترونية.',
    home: { yaw: 0.4, pitch: 0.45, dist: 8.5, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.z = st.z ?? 6; const z = st.z, [sym, name, mass] = EL[z - 1], n = mass - z, tot = mass;
      const shells = []; let left = z; [2, 8, 8].forEach(cap => { if (left > 0) { shells.push(Math.min(cap, left)); left -= cap; } });
      const Rn = 0.15 * Math.cbrt(tot) + 0.12;
      for (let k = 0; k < tot; k++) { const r = Rn * Math.cbrt((k + 0.5) / tot), y = 1 - 2 * (k + 0.5) / tot, rr = Math.sqrt(1 - y * y), a = k * 2.399963; const isP = Math.floor((k + 1) * z / tot) > Math.floor(k * z / tot); add(G.sphere(0.15, 14, 10), { name: isP ? 'بروتون' : 'نيوترون', info: isP ? 'البروتون: شحنته موجبة (+1)، وعددها يحدّد العنصر (العدد الذري).' : 'النيوترون: متعادل الشحنة، يضاعف كتلة النواة ويثبّتها. العدد الذري مع النيوترونات = العدد الكتلي.', color: isP ? hex('#ef4444') : hex('#9ca3af'), m: M.T(Math.cos(a) * rr * r, y * r, Math.sin(a) * rr * r), shine: 80, label: false }); }
      const tilt = [[0, 0], [0.9, 0], [-0.9, 0.6]], els = [];
      shells.forEach((cnt, si) => { const rad = [1.5, 2.3, 3.1][si], tm = M.mul(M.RX(tilt[si][0]), M.RZ(tilt[si][1]));
        add(G.torus(rad, 0.012, 64, 6), { color: hex('#94a3b8'), a: 0.7, unlit: true, m: tm, pick: false });
        for (let k = 0; k < cnt; k++) els.push(add(G.sphere(0.12, 14, 10), { name: 'إلكترون', info: `إلكترون في المستوى ${si + 1}: شحنته سالبة (−1). المستوى الأول يتسع لإلكترونين والثاني لثمانية.`, color: hex('#38bdf8'), em: 0.5, shine: 90, label: false, ph: k / cnt * Math.PI * 2, rad, tm, sp: 1.2 / rad }));
      });
      E.S.light = [3, 6, 5, 0];
      say(`${name} (${sym})`, `العدد الذري ${z} (بروتونات = إلكترونات)، النيوترونات ${n}، العدد الكتلي ${mass}. التوزيع الإلكتروني: ${shells.join(' , ')}.`);
      return { tick: t => els.forEach(e => { const a = e.ph + t * e.sp; e.m = M.mul(e.tm, M.T(Math.cos(a) * e.rad, 0, Math.sin(a) * e.rad)); }), controls: [{ type: 'range', label: 'العدد الذري Z', min: 1, max: 18, step: 1, value: z, fmt: v => `${v} · ${EL[v - 1][1]}`, onChange: v => { st.z = v; c.rebuild(); } }] };
    }
  });

  /* ================= الجزيئات ================= */
  const MOL = {
    h2o: { n: 'الماء H₂O', at: [['O', 0, 0, 0], ['H', 0.759, 0.587, 0], ['H', -0.759, 0.587, 0]], b: [[0, 1, 1], [0, 2, 1]], t: 'الماء: شكل منحنٍ بزاوية 104.5°، جزيء قطبي (طرف الأكسجين سالب والهيدروجين موجب) ولذلك يذيب كثيراً من المواد.' },
    co2: { n: 'ثنائي أكسيد الكربون CO₂', at: [['C', 0, 0, 0], ['O', 1.16, 0, 0], ['O', -1.16, 0, 0]], b: [[0, 1, 2], [0, 2, 2]], t: 'CO₂: جزيء خطي (180°) برابطتين ثنائيتين. الرابطتان قطبيتان لكن تناظر الجزيء يجعله غير قطبي.' },
    ch4: { n: 'الميثان CH₄', at: [['C', 0, 0, 0], ['H', 0.629, 0.629, 0.629], ['H', 0.629, -0.629, -0.629], ['H', -0.629, 0.629, -0.629], ['H', -0.629, -0.629, 0.629]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], t: 'الميثان: رباعي السطوح بزوايا 109.5°، جزيء غير قطبي، وهو المكوّن الرئيسي للغاز الطبيعي.' },
    nh3: { n: 'الأمونيا NH₃', at: [['N', 0, 0, 0], ['H', 0.938, -0.375, 0], ['H', -0.469, -0.375, 0.812], ['H', -0.469, -0.375, -0.812]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], t: 'الأمونيا: شكل هرمي ثلاثي بزاوية قرابة 107° لوجود زوج إلكترونات حرّ على النيتروجين، وهي جزيء قطبي.' },
    o2: { n: 'الأكسجين O₂', at: [['O', 0.6, 0, 0], ['O', -0.6, 0, 0]], b: [[0, 1, 2]], t: 'الأكسجين: ذرتان ترتبطان برابطة ثنائية، جزيء غير قطبي ضروري للتنفس الخلوي.' }
  };
  const CPK = { H: ['#f8fafc', 0.3], C: ['#475569', 0.5], O: ['#ef4444', 0.46], N: ['#3b82f6', 0.46] };
  reg({
    id: 'molecules', title: 'الجزيئات وأشكالها', specs: ['science', 'pharmacy', 'medicine'], icon: 'fa-vial', c1: '#10b981', c2: '#14b8a6', badge: '3D',
    desc: 'نماذج «الكرة والعصا» للماء والميثان والأمونيا وثنائي أكسيد الكربون والأكسجين، مع زوايا الروابط وقطبية الجزيء. أحجام الذرات مبسّطة.',
    home: { yaw: 0.5, pitch: 0.25, dist: 5.2, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.mol = st.mol ?? 'h2o'; const m = MOL[st.mol], sc = 1.5;
      const P = m.at.map(a => [a[1] * sc, a[2] * sc, a[3] * sc]);
      m.b.forEach(([i, j, o]) => { const d = V.sub(P[j], P[i]), n = V.norm(V.cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); const offs = o === 2 ? [-0.1, 0.1] : [0]; offs.forEach(k => add(G.cyl(0.07, 0.07, 1, 12), { color: hex('#cbd5e1'), m: M.between(V.add(P[i], V.mul(n, k)), V.add(P[j], V.mul(n, k))), pick: false })); });
      m.at.forEach((a, i) => add(G.sphere(CPK[a[0]][1] * 1.2, 24, 16), { name: { H: 'هيدروجين', C: 'كربون', O: 'أكسجين', N: 'نيتروجين' }[a[0]] + ' (' + a[0] + ')', info: { H: 'ذرة هيدروجين: أخفّ العناصر، تشكّل رابطة واحدة.', C: 'ذرة كربون: تشكّل أربع روابط، أساس الكيمياء العضوية.', O: 'ذرة أكسجين: كبيرة السالبية الكهربائية، تشكّل رابطتين.', N: 'ذرة نيتروجين: تشكّل ثلاث روابط ولها زوج إلكترونات حرّ.' }[a[0]], color: hex(CPK[a[0]][0]), shine: 90, m: M.T(...P[i]) }));
      E.S.cam.auto = true;
      say(m.n, m.t);
      return { controls: [{ type: 'seg', label: 'الجزيء', options: [['h2o', 'H₂O'], ['co2', 'CO₂'], ['ch4', 'CH₄'], ['nh3', 'NH₃'], ['o2', 'O₂']], value: st.mol, onChange: v => { st.mol = v; c.rebuild(); } }, { type: 'toggle', label: 'دوران تلقائي', value: true, onChange: v => { E.S.cam.auto = v; } }] };
    }
  });

  /* ================= الأرض والفصول ================= */
  const TILT = 23.44 * Math.PI / 180;
  reg({
    id: 'seasons', title: 'الأرض والفصول الأربعة', specs: ['geography', 'science'], icon: 'fa-earth-asia', c1: '#22c55e', c2: '#0ea5e9', badge: '3D',
    desc: 'الأرض تدور حول الشمس ومحورها مائل 23.44°. حرّك موضعها في المدار لترى الاعتدالين والانقلابين وكيف يتغيّر الفصل. المحور وخطوط العرض الرئيسية ومدينة دمشق مرسومة بإحداثياتها.',
    home: { yaw: 0.3, pitch: 0.55, dist: 17, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.a = st.a ?? Math.PI; st.play = st.play ?? false; st.big = st.big ?? true; const OR = 5.2, er = 0.62;
      E.S.light = [0, 0, 0, 1];
      add(G.sphere(0.95, 32, 20), { name: 'الشمس', info: 'الشمس: نجم المجموعة الشمسية ومصدر الضوء والحرارة. كل نصف كرة يستقبل ضوءاً أكثر حين يميل نحوها.', unlit: true, color: hex('#ffc93d'), em: 0.25 });
      add(G.sphere(1.25, 24, 16), { color: hex('#ffb12e'), a: 0.2, unlit: true, pick: false });
      add(G.torus(OR, 0.012, 96, 6), { color: hex('#cbd5e1'), a: 0.5, unlit: true, pick: false });
      const mk = [[0, 'الانقلاب الشتوي 21 كانون الأول', 'يميل القطب الجنوبي نحو الشمس: بداية الصيف في النصف الجنوبي وأطول ليل في الشمالي.'], [Math.PI / 2, 'الاعتدال الربيعي 21 آذار', 'الشمس عمودية على خط الاستواء، فيتساوى الليل والنهار في كل الأرض تقريباً.'], [Math.PI, 'الانقلاب الصيفي 21 حزيران', 'يميل القطب الشمالي نحو الشمس: أطول نهار في النصف الشمالي وبداية الصيف فيه.'], [Math.PI * 1.5, 'الاعتدال الخريفي 23 أيلول', 'يتساوى الليل والنهار ثانية، وتبدأ الشمس بالميل نحو الجنوب.']];
      mk.forEach(([a, n, i]) => add(G.sphere(0.12, 12, 8), { name: n, info: i, color: hex('#fde68a'), unlit: true, m: M.T(Math.cos(a) * OR, 0, Math.sin(a) * OR), label: false }));
      const ob = []; const E_ = (mesh, o, spin = true) => { const x = add(mesh, o); x.loc = o.m || M.id(); x.spin = spin; ob.push(x); return x; };
      E_(G.sphere(er, 40, 26), { name: 'الأرض', info: 'الأرض: محورها مائل 23.44° عن عمود مستوى المدار، وهذا الميل (لا البعد عن الشمس) هو سبب الفصول.', color: hex('#2f6fe0'), shine: 70 });
      const ring = (lat, col, a, nm, inf) => { const r = er * 1.004; E_(G.torus(r * Math.cos(lat), 0.006, 60, 5), { name: nm || '', info: inf || '', color: hex(col), unlit: true, a, m: M.T(0, r * Math.sin(lat), 0), pick: !!nm, label: false }, false); };
      ring(0, '#ffffff', 0.9, 'خط الاستواء', 'خط الاستواء (0°): يقسم الأرض إلى نصفين شمالي وجنوبي، وتتعامد عليه الشمس يومي الاعتدال.');
      ring(TILT, '#fb923c', 0.9, 'مدار السرطان', 'مدار السرطان (23.44° شمالاً): أقصى عرض شمالي تتعامد عليه الشمس، وذلك يوم 21 حزيران.');
      ring(-TILT, '#fb923c', 0.9, 'مدار الجدي', 'مدار الجدي (23.44° جنوباً): أقصى عرض جنوبي تتعامد عليه الشمس، يوم 21 كانون الأول.');
      ring(Math.PI / 2 - TILT, '#7dd3fc', 0.9, 'الدائرة القطبية الشمالية', 'الدائرة القطبية الشمالية (66.56° شمالاً): شمالها تبقى الشمس فوق الأفق أو تحته 24 ساعة في الانقلابين.');
      ring(-(Math.PI / 2 - TILT), '#7dd3fc', 0.9, 'الدائرة القطبية الجنوبية', 'الدائرة القطبية الجنوبية (66.56° جنوباً).');
      const mer = []; for (let i = 0; i <= 40; i++) { const la = -Math.PI / 2 + i / 40 * Math.PI; mer.push([Math.sin(0) * Math.cos(la) * er * 1.004, Math.sin(la) * er * 1.004, Math.cos(la) * er * 1.004]); }
      E_(G.tube(mer, 0.006, 5, 1), { name: 'خط غرينتش', info: 'خط غرينتش (طول 0°): خط الطول الرئيسي الذي يُقاس منه الطول شرقاً وغرباً.', color: hex('#ffffff'), unlit: true, label: false });
      const lat = 33.51 * Math.PI / 180, lon = 36.29 * Math.PI / 180, dir = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
      E_(G.sphere(0.045, 10, 8), { name: 'دمشق', info: 'دمشق: خط عرض 33.5° شمالاً وخط طول 36.3° شرقاً. تقع شمال مدار السرطان فلا تتعامد عليها الشمس أبداً.', color: hex('#ef4444'), unlit: true, m: M.T(dir[0] * er * 1.03, dir[1] * er * 1.03, dir[2] * er * 1.03), label: true });
      E_(G.cyl(0.012, 0.012, er * 3.1, 8), { name: 'محور الأرض', info: 'محور الدوران: خيال يصل القطبين، مائل 23.44° ويبقى متجهاً نحو النجم القطبي تقريباً طوال السنة.', color: hex('#e5e7eb'), unlit: true, label: false }, false);
      const tick = (t, dt) => {
        if (st.play) st.a = (st.a + dt * 0.35) % (Math.PI * 2);
        const pos = [Math.cos(st.a) * OR, 0, Math.sin(st.a) * OR], g = M.mul(M.T(...pos), M.RZ(-TILT), M.S(st.big ? 1.45 : 1)), sp = M.RY(t * 1.6);
        ob.forEach(x => { x.m = x.spin ? M.mul(g, sp, x.loc) : M.mul(g, x.loc); });
        const d = st.a / (Math.PI * 2) * 365.25, dt2 = new Date(Date.UTC(2025, 11, 21 + Math.floor(d))), season = d < 90 ? 'شتاء' : d < 181 ? 'ربيع' : d < 274 ? 'صيف' : 'خريف', south = { 'شتاء': 'صيف', 'ربيع': 'خريف', 'صيف': 'شتاء', 'خريف': 'ربيع' }[season], dec = Math.asin(-Math.sin(TILT) * Math.cos(st.a)) * 180 / Math.PI;
        const key = dt2.getUTCDate() + '/' + dt2.getUTCMonth(); if (key !== st._k) { st._k = key; c.status(`${dt2.getUTCDate()} ${MON[dt2.getUTCMonth()]} · ${season} في النصف الشمالي (دمشق) و${south} في الجنوبي · الشمس عمودية على العرض ${dec.toFixed(1)}°`); }
      };
      say('الأرض والفصول', 'حرّك الأرض في مدارها أو شغّلها. اضغط على النقاط الصفراء لرؤية الاعتدالين والانقلابين.');
      return { tick, controls: [{ type: 'range', label: 'موضع الأرض في المدار', min: 0, max: 360, step: 1, value: Math.round(st.a * 180 / Math.PI), fmt: v => v + '°', live: () => Math.round(st.a * 180 / Math.PI) % 360, onChange: v => { st.a = v * Math.PI / 180; st.play = false; } }, { type: 'toggle', label: 'تشغيل حركة الأرض حول الشمس', value: st.play, onChange: v => { st.play = v; } }, { type: 'toggle', label: 'تكبير الأرض لرؤية الميل', value: st.big, onChange: v => { st.big = v; } }] };
    }
  });

  /* ================= طبقات الأرض ================= */
  reg({
    id: 'layers', title: 'طبقات الأرض', specs: ['geography', 'science', 'engineering'], icon: 'fa-layer-group', c1: '#f97316', c2: '#ef4444', badge: '3D',
    desc: 'مقطع في الأرض يبيّن القشرة والوشاح واللب الخارجي واللب الداخلي. النسب بين أنصاف الأقطار حقيقية، وسماكة القشرة مضخّمة لتظهر.',
    home: { yaw: 0.85, pitch: 0.45, dist: 7.3, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.cut = st.cut ?? true; const cl = E.S.clip; cl.mode = st.cut ? 2 : 0; cl.n1 = [1, 0, 0]; cl.d1 = 0; cl.n2 = [0, 1, 0]; cl.d2 = 0;
      const L = [[2, '#7a5a35', 'القشرة', 'القشرة: الطبقة الخارجية الصلبة، سماكتها من 5 كم تحت المحيطات إلى نحو 70 كم تحت الجبال. هنا نعيش. (سماكتها هنا مضخّمة)'], [1.94, '#e2672c', 'الوشاح', 'الوشاح: أكبر طبقة، سماكته نحو 2900 كم، صخور حارّة لدنة تتحرك ببطء وتحرّك الصفائح التكتونية.'], [1.09, '#fbbf24', 'اللب الخارجي', 'اللب الخارجي: حديد ونيكل سائل بسماكة نحو 2200 كم، وحركته تولّد المجال المغناطيسي للأرض.'], [0.383, '#fff3b0', 'اللب الداخلي', 'اللب الداخلي: كرة صلبة من الحديد والنيكل، نصف قطرها نحو 1220 كم، حرارتها تقارب 5000 درجة مئوية أو أكثر لكنها صلبة بسبب الضغط الهائل.']];
      L.forEach(([r, col, nm, inf], i) => { add(G.sphere(r, 40, 26), { name: nm, info: inf, color: hex(col), clip: true, shine: 20, label: false }); });
      const cap = (r0, r1, col, nm, inf, plane) => { const seg = 40, P = [], N = [], I = []; for (let i = 0; i <= seg; i++) { const a = plane === 0 ? i / seg * Math.PI : -Math.PI / 2 + i / seg * Math.PI; [r0, r1].forEach(r => { P.push(Math.cos(a) * r, Math.sin(a) * r, 0); N.push(0, 0, 1); }); } for (let i = 0; i < seg; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const mesh = { v: new Float32Array(P.length * 2), i: new Uint16Array(I) }; for (let i = 0; i < P.length / 3; i++) { mesh.v.set(P.slice(i * 3, i * 3 + 3), i * 6); mesh.v.set([0, 0, 1], i * 6 + 3); } add(mesh, { name: nm, info: inf, color: hex(col), shine: 10, em: 0.08, m: plane === 0 ? [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1] : [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1], label: plane === 0 && r0 === 0 ? false : plane === 0, visCap: true }); };
      const rings = [[1.94, 2, '#7a5a35', 'القشرة'], [1.09, 1.94, '#e2672c', 'الوشاح'], [0.383, 1.09, '#fbbf24', 'اللب الخارجي'], [0, 0.383, '#fff3b0', 'اللب الداخلي']];
      const caps = []; rings.forEach(([a, b, col, nm], i) => [0, 1].forEach(pl => { const ob = (() => { cap(a, b, col, pl === 0 ? nm : '', L[i][3], pl); return E.S.objs[E.S.objs.length - 1]; })(); caps.push(ob); }));
      const apply = () => caps.forEach(o => { o.vis = st.cut; });
      apply();
      say('طبقات الأرض', 'اضغط على كل طبقة لقراءة سماكتها وحالتها. اسحب لتدوير المجسّم.');
      return { controls: [{ type: 'toggle', label: 'مقطع في الأرض', value: st.cut, onChange: v => { st.cut = v; c.rebuild(); } }] };
    }
  });

  /* ================= المجموعة الشمسية ================= */
  reg({
    id: 'solar', title: 'المجموعة الشمسية', specs: ['geography', 'science'], icon: 'fa-sun', c1: '#f59e0b', c2: '#ef4444', badge: '3D',
    desc: 'الكواكب الثمانية تدور حول الشمس بسرعاتها النسبية الحقيقية (فترات الدوران حقيقية). الأحجام والمسافات مرسومة بمقياس مضغوط لتظهر كلها، وليست بنسبها الواقعية.',
    home: { yaw: 0.2, pitch: 0.7, dist: 19, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.sp = st.sp ?? 1; st.orb = st.orb ?? true;
      E.S.light = [0, 0, 0, 1];
      add(G.sphere(1, 36, 24), { name: 'الشمس', info: 'الشمس: نجم يحوي أكثر من 99% من كتلة المجموعة الشمسية، وتدور حوله الكواكب.', unlit: true, color: hex('#ffc93d'), em: 0.3 });
      add(G.sphere(1.35, 24, 16), { color: hex('#ffb12e'), a: 0.18, unlit: true, pick: false });
      const P = [['عطارد', 0.14, 2.0, 0.24, '#9ca3af', 0.39], ['الزهرة', 0.22, 2.9, 0.615, '#e7c28a', 0.72], ['الأرض', 0.24, 3.8, 1, '#3b82f6', 1], ['المريخ', 0.17, 4.7, 1.88, '#ef6a43', 1.52], ['المشتري', 0.62, 6.5, 11.86, '#d6a672', 5.2], ['زحل', 0.54, 8.5, 29.46, '#e6d29b', 9.58], ['أورانوس', 0.36, 10.2, 84, '#7fd8e6', 19.2], ['نبتون', 0.35, 11.7, 164.8, '#4a6cf0', 30.1]], pl = [];
      const txt = { 'عطارد': 'أقرب الكواكب إلى الشمس وأصغرها.', 'الزهرة': 'أسخن الكواكب بسبب غلافها الجوي الكثيف.', 'الأرض': 'كوكبنا، الوحيد المعروف بوجود حياة عليه.', 'المريخ': 'الكوكب الأحمر بسبب أكاسيد الحديد في تربته.', 'المشتري': 'أكبر الكواكب، عملاق غازي.', 'زحل': 'عملاق غازي تحيط به حلقات واضحة.', 'أورانوس': 'عملاق جليدي يدور مائلاً على جانبه تقريباً.', 'نبتون': 'أبعد الكواكب عن الشمس، عملاق جليدي.' };
      P.forEach(([n, r, d, per, col, au], i) => {
        add(G.torus(d, 0.012, 96, 6), { color: hex('#94a3b8'), a: 0.4, unlit: true, pick: false, vis: st.orb });
        const o = add(G.sphere(r, 28, 18), { name: n, info: `${n}: ${txt[n]} يبعد عن الشمس نحو ${au} وحدة فلكية، ويكمل دورة حولها كل ${per} سنة أرضية.`, color: hex(col), shine: 30, ph: i * 1.1, d, per }); pl.push(o);
        if (n === 'زحل') pl.push(add(G.torus(r * 1.8, r * 0.28, 48, 6), { color: hex('#d9c68c'), a: 0.85, pick: false, d, per, ph: o.ph, ring: true, shine: 10 }));
      });
      const orbs = E.S.objs.filter(o => o.unlit && o.a === 0.4);
      say('المجموعة الشمسية', 'اضغط على أي كوكب لمعرفة بعده عن الشمس ومدة دورانه. غيّر السرعة لترى أن الكواكب البعيدة أبطأ بكثير.');
      return { tick: (t) => pl.forEach(o => { const a = o.ph + t * st.sp * 0.6 / o.per; o.m = o.ring ? M.mul(M.T(Math.cos(a) * o.d, 0, Math.sin(a) * o.d), M.RX(0.45)) : M.T(Math.cos(a) * o.d, 0, Math.sin(a) * o.d); }), controls: [{ type: 'range', label: 'سرعة الزمن', min: 0, max: 6, step: 0.5, value: st.sp, fmt: v => v === 0 ? 'متوقف' : '×' + v, onChange: v => { st.sp = v; } }, { type: 'toggle', label: 'إظهار المدارات', value: st.orb, onChange: v => { st.orb = v; orbs.forEach(o => { o.vis = v; }); } }] };
    }
  });

  /* ================= التروس ================= */
  reg({
    id: 'gears', title: 'التروس ونسبة التسنين', specs: ['engineering', 'science'], icon: 'fa-gear', c1: '#f59e0b', c2: '#ef4444', badge: '3D',
    desc: 'ترسان متعشّقان: غيّر عدد أسنان كل منهما وراقب نسبة السرعة والعزم. الترس الأكبر أبطأ وأقوى. السرعة تتناسب عكساً مع عدد الأسنان.',
    home: { yaw: 0.2, pitch: 0.3, dist: 10.5, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.na = st.na ?? 12; st.nb = st.nb ?? 24; st.rpm = st.rpm ?? 30; const mod = 0.13, ra = st.na * mod / 2, rb = st.nb * mod / 2, ax = -(ra + rb) / 2;
      const ga = add(G.gear(st.na, ra, mod, 0.5), { name: 'الترس المحرِّك', info: `الترس المحرِّك (${st.na} سناً): هو الذي يستقبل الحركة من المحرك. يدور بسرعة ${st.rpm} دورة/دقيقة.`, color: hex('#f59e0b'), shine: 80 });
      const gb = add(G.gear(st.nb, rb, mod, 0.5), { name: 'الترس المحمول', info: `الترس المحمول (${st.nb} سناً): يدور بعكس اتجاه الترس الأول. سرعته = سرعة المحرِّك × ${st.na}/${st.nb}.`, color: hex('#38bdf8'), shine: 80 });
      const hub = (x, col) => add(G.cyl(0.2, 0.2, 0.9, 20), { color: hex(col), m: M.mul(M.T(x, 0, 0), M.RX(Math.PI / 2)), pick: false, shine: 100 });
      hub(ax, '#d97706'); hub(ax + ra + rb, '#0ea5e9');
      add(G.box ? G.box(1, 1, 1) : G.poly([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]]), { name: 'اللوحة', info: 'لوحة التثبيت: تحمل محوري الترسين على مسافة ثابتة تساوي مجموع نصفي قطريهما.', color: hex('#334155'), a: 0.75, m: M.mul(M.T(0, 0, -0.55), M.S((ra + rb) / 2 + Math.max(ra, rb) + 0.6, Math.max(ra, rb) + 0.5, 0.06)), label: false });
      const ratio = st.nb / st.na, rpmB = st.rpm / ratio;
      say('التروس', `نسبة التسنين = ${st.nb}:${st.na} = ${ratio.toFixed(2)}. الترس المحمول يدور بسرعة ${rpmB.toFixed(1)} دورة/دقيقة وعزمه أكبر ${ratio.toFixed(2)} مرة (لو كان أبطأ). عند العكس تزداد السرعة ويقلّ العزم.`);
      let th = 0;
      return { tick: (t, dt) => { th += dt * st.rpm / 60 * Math.PI * 2 * 0.2; ga.m = M.mul(M.T(ax, 0, 0), M.RZ(th)); gb.m = M.mul(M.T(ax + ra + rb, 0, 0), M.RZ(Math.PI - Math.PI / st.nb - th * st.na / st.nb)); }, controls: [{ type: 'range', label: 'أسنان الترس المحرّك', min: 8, max: 40, step: 1, value: st.na, fmt: v => v + ' سن', onChange: v => { st.na = v; c.rebuild(); } }, { type: 'range', label: 'أسنان الترس المحمول', min: 8, max: 48, step: 1, value: st.nb, fmt: v => v + ' سن', onChange: v => { st.nb = v; c.rebuild(); } }, { type: 'range', label: 'سرعة المحرك', min: 0, max: 120, step: 5, value: st.rpm, fmt: v => v + ' د/د', onChange: v => { st.rpm = v; } }] };
    }
  });

  /* ================= المجسّمات الهندسية ================= */
  const SOL = {
    cube: { n: 'المكعّب', mk: p => G.poly([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(v => v.map(x => x * p.a / 2)), [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]]), vol: p => p.a ** 3, sur: p => 6 * p.a ** 2, f: 'V = a³ ، S = 6a²', v: [8, 12, 6], par: ['a'] },
    tetra: { n: 'رباعي السطوح المنتظم', mk: p => { const k = p.a / Math.sqrt(8); return G.poly([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(x => x * k)), [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]); }, vol: p => p.a ** 3 / (6 * Math.SQRT2), sur: p => Math.sqrt(3) * p.a ** 2, f: 'V = a³/(6√2) ، S = √3·a²', v: [4, 6, 4], par: ['a'] },
    octa: { n: 'ثماني السطوح المنتظم', mk: p => { const k = p.a / Math.SQRT2; return G.poly([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => v.map(x => x * k)), [[0, 2, 4], [0, 2, 5], [0, 3, 4], [0, 3, 5], [1, 2, 4], [1, 2, 5], [1, 3, 4], [1, 3, 5]]); }, vol: p => Math.SQRT2 / 3 * p.a ** 3, sur: p => 2 * Math.sqrt(3) * p.a ** 2, f: 'V = (√2/3)·a³ ، S = 2√3·a²', v: [6, 12, 8], par: ['a'] },
    pyr: { n: 'هرم رباعي منتظم', mk: p => G.pyramid(4, p.a / Math.SQRT2, p.h), vol: p => p.a ** 2 * p.h / 3, sur: p => p.a ** 2 + 2 * p.a * Math.hypot(p.h, p.a / 2), f: 'V = a²h/3 ، S = a² + 2a·√(h²+a²/4)', v: [5, 8, 5], par: ['a', 'h'] },
    prism: { n: 'منشور ثلاثي منتظم', mk: p => G.prism(3, p.a / Math.sqrt(3), p.h), vol: p => Math.sqrt(3) / 4 * p.a ** 2 * p.h, sur: p => Math.sqrt(3) / 2 * p.a ** 2 + 3 * p.a * p.h, f: 'V = (√3/4)a²h ، S = (√3/2)a² + 3ah', v: [6, 9, 5], par: ['a', 'h'] },
    cyl: { n: 'الأسطوانة', mk: p => G.cyl(p.r, p.r, p.h, 48), vol: p => Math.PI * p.r ** 2 * p.h, sur: p => 2 * Math.PI * p.r * (p.r + p.h), f: 'V = πr²h ، S = 2πr(r+h)', par: ['r', 'h'] },
    cone: { n: 'المخروط', mk: p => G.cyl(0, p.r, p.h, 48), vol: p => Math.PI * p.r ** 2 * p.h / 3, sur: p => Math.PI * p.r * (p.r + Math.hypot(p.r, p.h)), f: 'V = πr²h/3 ، S = πr(r + √(r²+h²))', par: ['r', 'h'] },
    sph: { n: 'الكرة', mk: p => G.sphere(p.r, 40, 28), vol: p => 4 / 3 * Math.PI * p.r ** 3, sur: p => 4 * Math.PI * p.r ** 2, f: 'V = (4/3)πr³ ، S = 4πr²', par: ['r'] },
    tor: { n: 'الطارة (Torus)', mk: p => G.torus(p.r, p.h / 2.5, 48, 20), vol: p => 2 * Math.PI ** 2 * p.r * (p.h / 2.5) ** 2, sur: p => 4 * Math.PI ** 2 * p.r * (p.h / 2.5), f: 'V = 2π²Rr² ، S = 4π²Rr  (r = h/2.5)', par: ['r', 'h'] }
  };
  reg({
    id: 'solids', title: 'المجسّمات الهندسية', specs: ['math', 'architecture', 'engineering'], icon: 'fa-cube', c1: '#3b82f6', c2: '#6366f1', badge: '3D',
    desc: 'اختر مجسّماً وغيّر أبعاده لترى الحجم والمساحة الكلية تتغيّر لحظياً، مع عدد الرؤوس والأحرف والأوجه وعلاقة أويلر للمجسّمات متعدّدة السطوح. استخدم «شفاف» لرؤية الداخل.',
    home: { yaw: 0.6, pitch: 0.4, dist: 7, target: [0, 0, 0] },
    build(c) {
      const { E, add, say } = c, st = c.state; st.k = st.k ?? 'cube'; st.a = st.a ?? 2; st.h = st.h ?? 2.5; st.r = st.r ?? 1.2; st.ghost = st.ghost ?? false; const s = SOL[st.k], p = { a: st.a, h: st.h, r: st.r };
      const mesh = s.mk(p), ob = add(mesh, { name: s.n, info: s.f, color: hex('#5b8def'), a: st.ghost ? 0.38 : 1, shine: 70, label: false });
      if (!st.ghost && s.v) {/* حواف بسيطة */}
      const vol = s.vol(p), sur = s.sur(p), fm = x => x.toFixed(2);
      let t = `${s.n}: ${s.f}\nالحجم V = ${fm(vol)} ، المساحة الكلية S = ${fm(sur)}`;
      if (s.v) t += `\nالرؤوس V=${s.v[0]} ، الأحرف E=${s.v[1]} ، الأوجه F=${s.v[2]} ، أويلر: V − E + F = ${s.v[0] - s.v[1] + s.v[2]}`;
      say(s.n, t);
      const ctr = [{ type: 'seg', label: 'المجسّم', options: Object.entries(SOL).map(([k, v]) => [k, v.n.replace(' المنتظم', '')]), value: st.k, onChange: v => { st.k = v; c.rebuild(); } }];
      const lab = { a: 'طول الضلع a', h: 'الارتفاع h', r: s.par.includes('a') ? '' : 'نصف القطر r' };
      s.par.forEach(k => ctr.push({ type: 'range', label: lab[k], min: 0.5, max: 3, step: 0.1, value: st[k], fmt: v => v.toFixed(1), onChange: v => { st[k] = v; c.rebuild(); } }));
      ctr.push({ type: 'toggle', label: 'شفاف', value: st.ghost, onChange: v => { st.ghost = v; c.rebuild(); } });
      E.S.cam.auto = true;
      return { controls: ctr };
    }
  });
  window.LAB_MODELS = R;
})();
