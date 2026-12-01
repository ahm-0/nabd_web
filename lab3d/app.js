/* مشغّل مجسّمات نبض التفوق: يحمّل المجسّم ويبني الواجهة والتحكمات */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), models = window.LAB_MODELS, states = {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const canvas = $('#l3C'), dom = $('#l3Dom');
  let E = null, cur = null, inst = null, base = ['', ''], liveTimer = 0;
  try { E = window.L3.create(canvas, $('#l3Lbl')); } catch (e) { console.warn(e); }
  if (!E) { canvas.style.display = 'none'; $('#l3Err').style.display = 'grid'; }

  const setInfo = (t, p) => { $('#l3IT').textContent = t || ''; $('#l3IP').textContent = p || ''; };
  const say = (t, p) => { base = [t, p]; setInfo(t, p); };
  const status = t => { const e = $('#l3St'); e.hidden = !t; e.textContent = t || ''; };

  function ctrl(def, host) {
    const row = document.createElement('div'); row.className = 'l3-row';
    if (def.type === 'range') {
      const f = def.fmt || (v => v); row.innerHTML = `<label><span>${esc(def.label)}</span><b>${esc(f(def.value))}</b></label><input type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.value}">`;
      const inp = row.querySelector('input'), out = row.querySelector('b'); inp.addEventListener('input', () => { const v = Number(inp.value); out.textContent = f(v); def.onChange(v); });
      if (def.live) def._sync = () => { if (document.activeElement === inp) return; const v = def.live(); if (Number(inp.value) !== v) { inp.value = v; out.textContent = f(v); } };
    } else if (def.type === 'toggle') {
      row.innerHTML = `<div class="l3-tg ${def.value ? 'on' : ''}" role="switch" aria-checked="${!!def.value}" tabindex="0"><span>${esc(def.label)}</span><i></i></div>`;
      const t = row.firstChild, flip = () => { const v = !t.classList.contains('on'); t.classList.toggle('on', v); t.setAttribute('aria-checked', v); def.onChange(v); }; t.addEventListener('click', flip); t.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
    } else if (def.type === 'seg') {
      row.innerHTML = `<label><span>${esc(def.label)}</span></label><div class="l3-seg">${def.options.map(([k, n]) => `<button type="button" data-k="${esc(k)}" class="${k === def.value ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>`;
      row.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; row.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); def.onChange(b.dataset.k); });
    } else if (def.type === 'btns') {
      row.innerHTML = `<div class="l3-btns">${def.items.map((b, i) => `<button type="button" data-i="${i}"><i class="fa-solid ${b.icon || 'fa-circle'}"></i><span>${esc(b.label)}</span></button>`).join('')}</div>`;
      row.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) def.items[b.dataset.i].onClick(); });
    }
    host.appendChild(row);
  }
  function renderControls(list) { const h = $('#l3Ctl'); h.innerHTML = ''; clearInterval(liveTimer); (list || []).forEach(d => ctrl(d, h)); const lives = (list || []).filter(d => d._sync); if (lives.length) liveTimer = setInterval(() => lives.forEach(d => d._sync()), 250); }

  function renderParts() {
    const box = $('#l3Parts'), lab = $('#l3PS'); box.innerHTML = '';
    if (!E || cur.kind === '2d') { lab.hidden = true; return; }
    const seen = new Map(); E.S.objs.forEach(o => { if (o.pick && o.name && !seen.has(o.name)) seen.set(o.name, o); });
    const list = [...seen.entries()].slice(0, 16); lab.hidden = !list.length;
    list.forEach(([n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.addEventListener('click', () => { const o = E.S.objs.find(x => x.name === n && x.pick); selectObj(o); [...box.children].forEach(x => x.classList.toggle('on', x === b)); }); box.appendChild(b); });
  }
  function selectObj(o) { if (!E) return; E.S.sel = o || null; if (o) setInfo(o.name, o.info || ''); else setInfo(base[0], base[1]); if (!o) $('#l3Parts').querySelectorAll('button').forEach(x => x.classList.remove('on')); }

  function load(m, first) {
    if (inst && inst.destroy) { try { inst.destroy(); } catch { /* تجاهل */ } } inst = null; cur = m; states[m.id] = states[m.id] || {};
    $('#l3T').textContent = m.title; $('#l3S').textContent = m.desc.split('.')[0]; document.title = 'نبض التفوق | ' + m.title;
    document.querySelectorAll('#l3Models button').forEach(b => b.classList.toggle('on', b.dataset.id === m.id));
    status(''); const is2d = m.kind === '2d'; dom.style.display = is2d ? 'block' : 'none'; canvas.style.visibility = is2d ? 'hidden' : '';
    $('#l3Hint').style.display = is2d ? 'none' : ''; ['#l3Lab', '#l3Rot', '#l3Rst'].forEach(s => { $(s).style.display = is2d ? 'none' : ''; });
    if (is2d) { if (E) E.setRun(false); const ctx = { stage: dom, state: states[m.id], say, ui: { syncPlay: v => { const b = document.querySelector('#l3Ctl button[data-i="0"]'); if (b) { b.querySelector('i').className = 'fa-solid ' + (v ? 'fa-pause' : 'fa-play'); b.querySelector('span').textContent = v ? 'إيقاف' : 'تشغيل'; } } } }; inst = m.mount(ctx); renderControls(inst.controls); renderParts(); return; }
    if (!E) return; E.setRun(true); E.clear(); E.S.tick = null; E.S.cam.auto = false; $('#l3Rot').classList.remove('on');
    const ctx = { E, G: L3.G, M: L3.M, V: L3.V, add: (mesh, o) => E.add(mesh, o), say, status, state: states[m.id], rebuild: () => rebuild(), refresh: () => { if (inst && cur === m) { renderControls(inst.controls); renderParts(); } } };
    function rebuild() { const keep = Object.assign({}, E.S.cam, { target: E.S.cam.target.slice() }); const lbl = E.S.showLabels; E.clear(); E.S.tick = null; inst = m.build(ctx); E.S.tick = inst.tick || null; Object.assign(E.S.cam, keep, { vy: 0, vp: 0 }); E.S.showLabels = lbl; renderControls(inst.controls); renderParts(); $('#l3Rot').classList.toggle('on', !!E.S.cam.auto); }
    inst = m.build(ctx); E.S.tick = inst.tick || null; E.setHome(m.home); renderControls(inst.controls); renderParts(); $('#l3Rot').classList.toggle('on', !!E.S.cam.auto);
    E.S.onPick = o => selectObj(o);
    $('#l3Hint').style.animation = 'none'; void $('#l3Hint').offsetWidth; $('#l3Hint').style.animation = '';
  }
  $('#l3Models').innerHTML = models.map(m => `<button type="button" data-id="${m.id}" style="--c1:${m.c1};--c2:${m.c2}"><i class="fa-solid ${m.icon}"></i>${esc(m.title)}</button>`).join('');
  $('#l3Models').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (!b) return; const m = models.find(x => x.id === b.dataset.id); if (m && m !== cur) { try { history.replaceState(null, '', 'lab3d.html?m=' + m.id); } catch { /* تجاهل */ } load(m); } });
  $('#l3Lab').addEventListener('click', e => { if (!E) return; E.S.showLabels = !E.S.showLabels; e.currentTarget.classList.toggle('on', E.S.showLabels); if (!E.S.showLabels) E.hideLabels(); });
  $('#l3Rot').addEventListener('click', e => { if (!E) return; E.S.cam.auto = !E.S.cam.auto; e.currentTarget.classList.toggle('on', E.S.cam.auto); });
  $('#l3Rst').addEventListener('click', () => { if (E) E.reset(); });
  $('#l3H').addEventListener('click', () => $('#l3Sheet').classList.toggle('min'));
  const id = new URLSearchParams(location.search).get('m');
  load(models.find(m => m.id === id) || models[0], true);
})();
