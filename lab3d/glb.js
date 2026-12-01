/* قارئ ملفات GLB (glTF 2.0 الثنائي): شبكات، خامات، ألوان، شفافية، وأنيميشن العقد. لا يدعم Draco ولا الهياكل المتحركة (skin). */
(() => {
  'use strict';
  const M = window.L3.M;
  const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const NORMF = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

  function parse(buf) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('ملف ليس GLB');
    let off = 12, json = null, bin = null;
    while (off < buf.byteLength) {
      const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true), st = off + 8;
      if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, st, len)));
      else if (type === 0x004e4942 && !bin) bin = buf.slice(st, st + len);
      off = st + len + ((4 - len % 4) % 4);
    }
    if (!json) throw new Error('GLB تالف');
    const req = json.extensionsRequired || [];
    if (req.some(x => /draco|meshopt/i.test(x))) throw new Error('الملف مضغوط بـ Draco/Meshopt وغير مدعوم. صدّره بدون ضغط');
    return { json, bin };
  }

  function acc(g, i) {
    const a = g.json.accessors[i], bv = g.json.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type], bytes = T.BYTES_PER_ELEMENT;
    const base = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * bytes, out = new Float32Array(a.count * n);
    const dv = new DataView(g.bin), get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    const nf = a.normalized ? NORMF[a.componentType] : 0;
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { let v = dv[get](base + k * stride + c * bytes, true); if (nf) v = Math.max(v / nf, -1); out[k * n + c] = v; }
    return out;
  }
  function trs(n) {
    if (n.matrix) return n.matrix.slice();
    const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], [x, y, z, w] = q;
    return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1];
  }
  function slerp(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], bb = b;
    if (d < 0) { d = -d; bb = b.map(x => -x); }
    let k0 = 1 - t, k1 = t;
    if (d < 0.9995) { const th = Math.acos(d), s = Math.sin(th); k0 = Math.sin((1 - t) * th) / s; k1 = Math.sin(t * th) / s; }
    const r = a.map((x, i) => x * k0 + bb[i] * k1), l = Math.hypot(...r) || 1; return r.map(x => x / l);
  }
  function smooth(P, I) {
    const N = new Float32Array(P.length);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      [a, b, c].forEach(o => { N[o] += nx; N[o + 1] += ny; N[o + 2] += nz; });
    }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    return N;
  }

  /* يحمّل GLB ويضيفه للمشهد. opts: {size, parts:{اسم_العقدة:{name,info}}, yaw} */
  async function load(E, url, opts = {}) {
    const res = await fetch(url); if (!res.ok) throw new Error('تعذر تحميل الملف (' + res.status + ')');
    const g = parse(await res.arrayBuffer()), J = g.json, nodes = J.nodes || [];
    const texCache = {};
    async function texOf(mat) {
      const ti = mat && mat.pbrMetallicRoughness && mat.pbrMetallicRoughness.baseColorTexture; if (!ti) return null;
      const t = J.textures[ti.index], im = J.images && J.images[t.source]; if (!im || im.bufferView == null) return null;
      if (texCache[t.source]) return texCache[t.source];
      const bv = J.bufferViews[im.bufferView], blob = new Blob([new Uint8Array(g.bin, bv.byteOffset || 0, bv.byteLength)], { type: im.mimeType || 'image/png' });
      try { const bmp = await createImageBitmap(blob); return (texCache[t.source] = E.tex(bmp)); } catch { return null; }
    }
    const parent = new Array(nodes.length).fill(-1); nodes.forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
    const local = nodes.map(trs), world = new Array(nodes.length);
    const comp = i => world[i] || (world[i] = parent[i] < 0 ? local[i] : M.mul(comp(parent[i]), local[i]));
    nodes.forEach((_, i) => comp(i));
    const items = [];
    for (let ni = 0; ni < nodes.length; ni++) {
      const n = nodes[ni]; if (n.mesh == null) continue;
      const mesh = J.meshes[n.mesh];
      for (let pi = 0; pi < mesh.primitives.length; pi++) {
        const pr = mesh.primitives[pi]; if (pr.mode != null && pr.mode !== 4) continue;
        const P = acc(g, pr.attributes.POSITION); let I = pr.indices != null ? acc(g, pr.indices) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
        const N = pr.attributes.NORMAL != null ? acc(g, pr.attributes.NORMAL) : smooth(P, I), T = pr.attributes.TEXCOORD_0 != null ? acc(g, pr.attributes.TEXCOORD_0) : null;
        const mat = pr.material != null ? J.materials[pr.material] : null, tex = T ? await texOf(mat) : null, st = tex ? 8 : 6, cnt = P.length / 3, v = new Float32Array(cnt * st);
        for (let k = 0; k < cnt; k++) { v.set(P.subarray(k * 3, k * 3 + 3), k * st); v.set(N.subarray(k * 3, k * 3 + 3), k * st + 3); if (tex) v.set(T.subarray(k * 2, k * 2 + 2), k * st + 6); }
        const idx = cnt > 65535 ? (E.u32 ? Uint32Array.from(I) : null) : Uint16Array.from(I);
        if (!idx) continue;
        const f = (mat && mat.pbrMetallicRoughness && mat.pbrMetallicRoughness.baseColorFactor) || [0.8, 0.8, 0.8, 1], em = mat && mat.emissiveFactor;
        items.push({ ni, mesh: { v, i: idx, st }, color: [f[0], f[1], f[2]], a: mat && mat.alphaMode === 'BLEND' ? f[3] : 1, tex, em: em ? Math.min(0.5, Math.max(...em) * 0.6) : 0, name: n.name || mesh.name || '' });
      }
    }
    if (!items.length) throw new Error('الملف لا يحوي شبكات مدعومة');
    /* تطبيع الحجم والمركز */
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    items.forEach(it => { const m = world[it.ni], v = it.mesh.v, st = it.mesh.st; for (let k = 0; k < v.length; k += st * 3) { const p = M.pt(m, [v[k], v[k + 1], v[k + 2]]); for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c]); hi[c] = Math.max(hi[c], p[c]); } } });
    const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, sc = (opts.size || 4.6) / ext, ctr = [0, 1, 2].map(c => (lo[c] + hi[c]) / 2);
    const root = M.mul(M.RY(opts.yaw || 0), M.S(sc), M.T(-ctr[0], -ctr[1], -ctr[2]));
    const parts = opts.parts || {}, objs = items.map(it => {
      const pd = parts[it.name] || {}, o = E.add(it.mesh, { color: it.color, a: it.a, em: it.em, tex: it.tex, shine: 30, name: pd.name || (it.name || '').replace(/[_\-.]+/g, ' ').trim(), info: pd.info || '', pick: !!(pd.name || it.name) });
      o.node = it.ni; o.m = M.mul(root, world[it.ni]); return o;
    });
    /* أنيميشن العقد */
    const anims = (J.animations || []).map(an => ({ dur: 0, ch: an.channels.filter(c => c.target.node != null && /translation|rotation|scale/.test(c.target.path)).map(c => { const sm = an.samplers[c.sampler], t = acc(g, sm.input), n = c.target.path === 'rotation' ? 4 : 3, val = acc(g, sm.output); return { node: c.target.node, path: c.target.path, t, n, val, step: sm.interpolation === 'STEP' }; }) }));
    anims.forEach(a => a.ch.forEach(c => { a.dur = Math.max(a.dur, c.t[c.t.length - 1]); }));
    const ctl = { playing: true, speed: 1, clip: 0, time: 0 }, base = nodes.map(n => ({ t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] }));
    function pose(time) {
      const a = anims[ctl.clip]; if (!a || !a.dur) return;
      const cur = base.map(b => ({ t: b.t.slice(), r: b.r.slice(), s: b.s.slice() })), tt = time % a.dur;
      a.ch.forEach(c => {
        let k = 0; while (k < c.t.length - 2 && tt >= c.t[k + 1]) k++;
        const t0 = c.t[k], t1 = c.t[Math.min(k + 1, c.t.length - 1)], f = c.step || t1 === t0 ? 0 : Math.min(1, Math.max(0, (tt - t0) / (t1 - t0))), A = [...c.val.subarray(k * c.n, k * c.n + c.n)], B = [...c.val.subarray(Math.min(k + 1, c.t.length - 1) * c.n, Math.min(k + 1, c.t.length - 1) * c.n + c.n)];
        const r = c.path === 'rotation' ? slerp(A, B, f) : A.map((x, i) => x + (B[i] - x) * f);
        cur[c.node][c.path === 'translation' ? 't' : c.path === 'rotation' ? 'r' : 's'] = r;
      });
      const w = new Array(nodes.length), L = nodes.map((n, i) => n.matrix ? n.matrix : trs({ translation: cur[i].t, rotation: cur[i].r, scale: cur[i].s }));
      const comp = i => w[i] || (w[i] = parent[i] < 0 ? L[i] : M.mul(comp(parent[i]), L[i]));
      objs.forEach(o => { o.m = M.mul(root, comp(o.node)); });
    }
    const hasAnim = anims.some(a => a.dur > 0);
    return { objs, hasAnim, clips: anims.length, ctl, tick: (t, dt) => { if (hasAnim && ctl.playing) { ctl.time += dt * ctl.speed; pose(ctl.time); } } };
  }
  window.L3.glb = { load };
})();
