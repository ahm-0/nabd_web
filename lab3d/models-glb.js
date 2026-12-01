/* مجسّمات واقعية من ملفات GLB. أضف ملفك في lab3d/glb/ ثم سجّله في القائمة أدناه (راجع lab3d/glb/README.md). */
(() => {
  'use strict';
  const R = window.LAB_MODELS;
  /* مثال على عنصر:
  { id:'body', title:'جسم الإنسان', specs:['medicine'], icon:'fa-person', c1:'#ef4444', c2:'#f97316', desc:'...', file:'lab3d/glb/body.glb', size:4.6, parts:{ 'Heart':{name:'القلب', info:'...'} } } */
  const LIST = window.LAB_GLB_LIST || [];
  const dev = new URLSearchParams(location.search).get('glb');
  if (dev && /^[\w\-./]+\.glb$/.test(dev) && !dev.includes('..')) LIST.push({ id: 'dev', title: 'معاينة ملف GLB', specs: [], icon: 'fa-cube', c1: '#6366f1', c2: '#8b5cf6', desc: 'معاينة ملف مجسّم', file: dev });
  LIST.forEach(d => R.push({
    id: d.id, title: d.title, specs: d.specs || [], icon: d.icon || 'fa-cube', c1: d.c1 || '#6366f1', c2: d.c2 || '#8b5cf6', desc: d.desc || '', badge: '3D', home: d.home || { yaw: 0.5, pitch: 0.15, dist: 11, target: [0, 0, 0] },
    build(ctx) {
      const out = { controls: [], tick: null }; ctx.status('جارٍ تحميل المجسّم…'); ctx.say(d.title, d.hint || 'اسحب للتدوير واقرص للتكبير واضغط على جزء لشرحه.');
      window.L3.glb.load(ctx.E, d.file, { size: d.size, parts: d.parts, yaw: d.yaw }).then(g => {
        ctx.status(''); out.tick = g.tick; ctx.E.S.tick = g.tick;
        if (g.hasAnim) { out.controls.push({ type: 'toggle', label: 'تشغيل الحركة', value: true, onChange: v => { g.ctl.playing = v; } }, { type: 'range', label: 'سرعة الحركة', min: 0.2, max: 3, step: 0.1, value: 1, fmt: v => v.toFixed(1) + '×', onChange: v => { g.ctl.speed = v; } }); if (g.clips > 1) out.controls.push({ type: 'range', label: 'رقم الحركة', min: 1, max: g.clips, step: 1, value: 1, onChange: v => { g.ctl.clip = v - 1; g.ctl.time = 0; } }); }
        ctx.refresh();
      }).catch(e => ctx.status('تعذر عرض المجسّم: ' + e.message));
      return out;
    }
  }));
})();
