# إضافة مجسّم واقعي (GLB)
1. نزّل نموذجاً بصيغة GLB (يفضّل CC0 أو CC-BY، وأقل من 15MB، بدون ضغط Draco).
2. ضعه في هذا المجلد، مثلاً `body.glb`.
3. سجّله في `lab3d/models-glb.js` عبر `window.LAB_GLB_LIST` (قبل تحميل الملف)، مثال:
   `{id:'body',title:'جسم الإنسان',specs:['medicine'],icon:'fa-person',c1:'#ef4444',c2:'#f97316',desc:'...',file:'lab3d/glb/body.glb',parts:{Heart:{name:'القلب',info:'...'}}}`
4. أضف الملف إلى APP_SHELL في sw.js وارفع رقم CACHE_VERSION.
للمعاينة السريعة: `lab3d.html?glb=lab3d/glb/body.glb`.
مدعوم: خامات الألوان والصور، الشفافية، أنيميشن العقد. غير مدعوم: Draco وanimation الهياكل (skin).
