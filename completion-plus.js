/* برنامج الختم: المشاركة كصورة (المرحلة الدراسية + شعار المنصة واسمها) */
(function () {
  if (document.body.getAttribute('data-page') !== 'completion') return;
  var FONT = "'Cairo','Segoe UI',Tahoma,Arial,sans-serif";
  function scrape() {
    var h = document.querySelector('#completionSchedule'); if (!h) return null;
    var q = function (s, r) { var e = (r || h).querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
    var rows = Array.prototype.map.call(h.querySelectorAll('.completion-schedule-row'), function (r) {
      return { n: q('.completion-schedule-index', r), t: q('time', r), x: q('b', r), d: q('small', r) };
    });
    return { stage: q('.completion-schedule-head > div > div > span'), title: q('h4'), sub: q('.completion-schedule-head p'), rows: rows };
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function wrap(c, text, maxW) { var words = text.split(' '), lines = [], cur = ''; words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
  function logo() { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = 'assets/nabd-logo.jpg'; }); }
  async function draw(d) {
    try { await document.fonts.load('800 30px Cairo'); } catch (e) {}
    var LT = document.documentElement.getAttribute('data-theme') === 'light', K = LT ? { bg0: '#fffdf6', bg1: '#f5efe0', bg2: '#efe5cc', glow: 'rgba(184,147,74,.25)', t1: '#6b4f12', t2: 'rgba(74,58,20,.78)', line: 'rgba(184,147,74,.6)', row: 'rgba(184,147,74,.14)', dot: '#b8934a', dotT: '#fffdf6', tx: '#2a2208', time: '#8a6a24', dur: '#8a6a24', chip: '#b8934a', chipT: '#fffdf6', ft: '#6b4f12' } : { bg0: '#04170f', bg1: '#0b2a1f', bg2: '#061a13', glow: 'rgba(217,189,126,.22)', t1: '#f1e0b0', t2: 'rgba(244,236,214,.85)', line: 'rgba(217,189,126,.5)', row: 'rgba(241,224,176,.09)', dot: '#d9bd7e', dotT: '#1b1405', tx: '#f4ecd6', time: '#e7cf93', dur: '#d9bd7e', chip: '#d9bd7e', chipT: '#1b1405', ft: '#f1e0b0' }, lg = await logo(), W = 1080, P = 56, IW = W - P * 2, cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = W; cv.height = 4000; c.direction = 'rtl'; c.textAlign = 'right';
    var f = function (w, s) { c.font = w + ' ' + s + 'px ' + FONT; };
    f(800, 30); var subLines = wrap(c, d.sub, IW);
    var rowH = []; d.rows.forEach(function (r) { f(800, 34); var l = wrap(c, r.x, IW - 250).length; rowH.push(Math.max(112, 62 + l * 46 + 14)); });
    var head = 250 + 90 + 80 + 56 + subLines.length * 46, H = head + rowH.reduce(function (a, b) { return a + b + 14; }, 0) + 230;
    cv.height = H; c.direction = 'rtl'; c.textAlign = 'right';
    var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, K.bg0); g.addColorStop(.55, K.bg1); g.addColorStop(1, K.bg2); c.fillStyle = g; c.fillRect(0, 0, W, H);
    var rg = c.createRadialGradient(W * .85, 0, 10, W * .85, 0, 700); rg.addColorStop(0, K.glow); rg.addColorStop(1, 'rgba(217,189,126,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, 700);
    var y = P;
    if (lg) { c.save(); rr(c, W - P - 110, y, 110, 110, 30); c.clip(); c.drawImage(lg, W - P - 110, y, 110, 110); c.restore(); }
    c.fillStyle = K.t1; f(900, 54); c.fillText('نبض التفوق', W - P - 134, y + 56); c.fillStyle = K.t2; f(700, 28); c.fillText('منصتك نحو التميز', W - P - 134, y + 100);
    y += 160; c.fillStyle = K.line; c.fillRect(P, y, IW, 3); y += 40;
    f(800, 30); var sw = c.measureText(d.stage).width + 64; c.fillStyle = K.chip; rr(c, W - P - sw, y, sw, 62, 31); c.fill(); c.fillStyle = K.chipT; c.fillText(d.stage, W - P - 32, y + 43);
    y += 62 + 70; c.fillStyle = K.t1; f(900, 52); c.fillText(d.title, W - P, y);
    y += 24; c.fillStyle = K.t2; f(700, 30); subLines.forEach(function (l) { y += 46; c.fillText(l, W - P, y); }); y += 40;
    d.rows.forEach(function (r, i) {
      var h = rowH[i]; c.fillStyle = K.row; rr(c, P, y, IW, h, 26); c.fill();
      c.fillStyle = K.dot; c.beginPath(); c.arc(W - P - 52, y + h / 2, 30, 0, 7); c.fill();
      c.fillStyle = K.dotT; c.textAlign = 'center'; f(900, 28); c.fillText(r.n, W - P - 52, y + h / 2 + 10); c.textAlign = 'right';
      c.fillStyle = K.tx; f(800, 34); var ls = wrap(c, r.x, IW - 250); var ty = y + 18 + 40; ls.forEach(function (l, k) { c.fillText(l, W - P - 108, ty + k * 46); });
      c.fillStyle = K.time; f(800, 27); c.fillText(r.t, W - P - 108, ty + ls.length * 46 + 2);
      c.textAlign = 'left'; c.fillStyle = K.dur; f(900, 30); c.fillText(r.d, P + 28, y + h / 2 + 10); c.textAlign = 'right';
      y += h + 14;
    });
    y += 30; c.fillStyle = K.line; c.fillRect(P, y, IW, 3); y += 70;
    c.textAlign = 'center'; c.fillStyle = K.ft; f(900, 36); c.fillText('نبض التفوق · منصة تعليمية للطالب السوري', W / 2, y);
    c.fillStyle = K.t2; f(700, 28); c.fillText('بكالوريا وتاسع · ملازم واختبارات وخطط يومية', W / 2, y + 50);
    return cv;
  }
  function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  function toast(m) { var t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 2600); }
  var busy = false;
  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-completion-share]'); if (!b) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (busy) return; busy = true; b.style.opacity = '.6';
    try {
      var d = scrape(); if (!d || !d.rows.length) return;
      var cv = await draw(d), blob = await new Promise(function (r) { cv.toBlob(r, 'image/png'); }), name = 'nabd-' + (d.title || 'program').replace(/[^\w؀-ۿ]+/g, '-') + '.png';
      var file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: d.stage + ' | ' + d.title, text: 'نبض التفوق — منصتك نحو التميز' }); } catch (er) { if (er && er.name !== 'AbortError') { download(blob, name); toast('تم حفظ الصورة على جهازك.'); } } }
      else { download(blob, name); toast('تم حفظ صورة البرنامج على جهازك.'); }
    } catch (er) { toast('تعذر إنشاء الصورة.'); } finally { busy = false; b.style.opacity = ''; }
  }, true);
})();
