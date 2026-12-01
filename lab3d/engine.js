/* محرك رسم ثلاثي الأبعاد صغير (WebGL) لمجسّمات نبض التفوق: بلا مكتبات خارجية */
(() => {
  'use strict';
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  };
  const M = {
    id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul: (...ms) => ms.reduce((a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }),
    T: (x, y, z) => { const m = M.id(); m[12] = x; m[13] = y; m[14] = z; return m; },
    S: (x, y = x, z = x) => { const m = M.id(); m[0] = x; m[5] = y; m[10] = z; return m; },
    RX: a => { const m = M.id(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
    RY: a => { const m = M.id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
    RZ: a => { const m = M.id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
    pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
    persp: (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2), m = new Array(16).fill(0); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; },
    look: (e, c, up) => { const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]; },
    alignY: d => { const y = V.norm(d), t = Math.abs(y[1]) < 0.99 ? [0, 1, 0] : [1, 0, 0], x = V.norm(V.cross(t, y)), z = V.cross(x, y); return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, 0, 0, 0, 1]; },
    /* أسطوانة وحدة (ارتفاع 1) تصل بين نقطتين */
    between: (p, q) => { const d = V.sub(q, p), l = V.len(d); return M.mul(M.T((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), M.alignY(d), M.S(1, l, 1)); }
  };
  /* ---------- مولّدات المجسّمات ---------- */
  const pack = (P, N, I) => { const v = new Float32Array(P.length * 2); for (let i = 0; i < P.length / 3; i++) { v.set(P.slice(i * 3, i * 3 + 3), i * 6); v.set(N.slice(i * 3, i * 3 + 3), i * 6 + 3); } return { v, i: new Uint16Array(I) }; };
  const G = {
    sphere(r = 1, sg = 28, rg = 18) { const P = [], N = [], I = []; for (let i = 0; i <= rg; i++) { const th = i / rg * Math.PI; for (let j = 0; j <= sg; j++) { const ph = j / sg * Math.PI * 2, n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; P.push(n[0] * r, n[1] * r, n[2] * r); N.push(...n); } } for (let i = 0; i < rg; i++) for (let j = 0; j < sg; j++) { const a = i * (sg + 1) + j, b = a + sg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } return pack(P, N, I); },
    ell(rx, ry, rz, sg = 28, rg = 18) { const s = G.sphere(1, sg, rg); for (let i = 0; i < s.v.length; i += 6) { s.v[i] *= rx; s.v[i + 1] *= ry; s.v[i + 2] *= rz; const n = V.norm([s.v[i + 3] / rx, s.v[i + 4] / ry, s.v[i + 5] / rz]); s.v.set(n, i + 3); } return s; },
    cyl(rt = 1, rb = 1, h = 1, sg = 24, caps = true) {
      const P = [], N = [], I = [], sl = (rb - rt) / h; for (let j = 0; j <= sg; j++) { const a = j / sg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = V.norm([c, sl, s]); P.push(c * rt, h / 2, s * rt, c * rb, -h / 2, s * rb); N.push(...n, ...n); }
      for (let j = 0; j < sg; j++) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      if (caps) [[1, rt, h / 2], [-1, rb, -h / 2]].forEach(([sgn, r, y]) => { if (r <= 0) return; const b = P.length / 3; P.push(0, y, 0); N.push(0, sgn, 0); for (let j = 0; j <= sg; j++) { const a = j / sg * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(0, sgn, 0); } for (let j = 0; j < sg; j++) sgn > 0 ? I.push(b, b + j + 2, b + j + 1) : I.push(b, b + j + 1, b + j + 2); });
      return pack(P, N, I);
    },
    torus(R = 1, r = 0.2, sg = 40, tg = 14) { const P = [], N = [], I = []; for (let i = 0; i <= sg; i++) { const u = i / sg * Math.PI * 2; for (let j = 0; j <= tg; j++) { const v = j / tg * Math.PI * 2, n = [Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v)]; P.push((R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u)); N.push(...n); } } for (let i = 0; i < sg; i++) for (let j = 0; j < tg; j++) { const a = i * (tg + 1) + j, b = a + tg + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } return pack(P, N, I); },
    /* أنبوب يتبع مساراً منحنياً (Catmull-Rom) بنصف قطر ثابت أو متغير */
    tube(pts, rad = 0.1, seg = 12, sub = 8) {
      const cr = (p0, p1, p2, p3, t) => p0.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
      const path = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < sub; s++) path.push(cr(pts[Math.max(i - 1, 0)], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)], s / sub)); path.push(pts[pts.length - 1]);
      const P = [], N = [], I = [], n = path.length; let prevN = null;
      for (let i = 0; i < n; i++) {
        const tg = V.norm(V.sub(path[Math.min(i + 1, n - 1)], path[Math.max(i - 1, 0)]));
        let nn = prevN ? V.sub(prevN, V.mul(tg, V.dot(prevN, tg))) : V.cross(tg, Math.abs(tg[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); nn = V.norm(nn); prevN = nn; const bb = V.cross(tg, nn), t = i / (n - 1), r = typeof rad === 'function' ? rad(t) : rad;
        for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, d = V.add(V.mul(nn, Math.cos(a)), V.mul(bb, Math.sin(a))); P.push(path[i][0] + d[0] * r, path[i][1] + d[1] * r, path[i][2] + d[2] * r); N.push(...d); }
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
      return pack(P, N, I);
    },
    /* دوران مقطع جانبي [نصف قطر، ارتفاع] من الأسفل للأعلى */
    lathe(pr, sg = 36) {
      const P = [], N = [], I = [], pn = pr.map((p, i) => { const a = pr[Math.max(i - 1, 0)], b = pr[Math.min(i + 1, pr.length - 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
      for (let j = 0; j <= sg; j++) { const a = j / sg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pr.forEach((p, i) => { P.push(c * p[0], p[1], s * p[0]); N.push(c * pn[i][0], pn[i][1], s * pn[i][0]); }); }
      const k = pr.length; for (let j = 0; j < sg; j++) for (let i = 0; i < k - 1; i++) { const a = j * k + i, b = a + k; I.push(a, b, a + 1, b, b + 1, a + 1); }
      return pack(P, N, I);
    },
    /* مجسّم متعدد السطوح بتظليل مسطّح */
    poly(verts, faces) {
      const c = verts.reduce((s, v) => V.add(s, v), [0, 0, 0]).map(x => x / verts.length), P = [], N = [], I = [];
      faces.forEach(f => { let n = V.norm(V.cross(V.sub(verts[f[1]], verts[f[0]]), V.sub(verts[f[2]], verts[f[0]]))); const fc = f.reduce((s, i) => V.add(s, verts[i]), [0, 0, 0]).map(x => x / f.length); let idx = f.slice(); if (V.dot(n, V.sub(fc, c)) < 0) { n = V.mul(n, -1); idx.reverse(); } const b = P.length / 3; idx.forEach(i => { P.push(...verts[i]); N.push(...n); }); for (let i = 1; i < idx.length - 1; i++) I.push(b, b + i, b + i + 1); });
      return pack(P, N, I);
    },
    prism(n, r, h) { const v = [], f = [[]], g = [[]]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.push([Math.cos(a) * r, -h / 2, Math.sin(a) * r]); } for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; v.push([Math.cos(a) * r, h / 2, Math.sin(a) * r]); } const faces = []; faces.push([...Array(n).keys()]); faces.push([...Array(n).keys()].map(i => i + n)); for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n + (i + 1) % n, n + i]); return G.poly(v, faces); },
    pyramid(n, r, h) { const v = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n; v.push([Math.cos(a) * r, -h / 2, Math.sin(a) * r]); } v.push([0, h / 2, 0]); const faces = [[...Array(n).keys()]]; for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]); return G.poly(v, faces); },
    /* ترس: محوره Z */
    gear(N, rp, mod, th) {
      const rr = rp - 1.25 * mod, rt = rp + mod, p = Math.PI * 2 / N, pts = [];
      for (let k = 0; k < N; k++) [[-0.3, rr], [-0.14, rt], [0.14, rt], [0.3, rr], [0.5, rr]].forEach(([o, r]) => { const a = (k + o) * p; pts.push([Math.cos(a) * r, Math.sin(a) * r]); });
      const P = [], Nn = [], I = [], hz = th / 2, n = pts.length;
      [[hz, 1], [-hz, -1]].forEach(([z, s]) => { const b = P.length / 3; P.push(0, 0, z); Nn.push(0, 0, s); pts.forEach(q => { P.push(q[0], q[1], z); Nn.push(0, 0, s); }); for (let i = 0; i < n; i++) s > 0 ? I.push(b, b + 1 + i, b + 1 + (i + 1) % n) : I.push(b, b + 1 + (i + 1) % n, b + 1 + i); });
      for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n], nx = c[1] - a[1], ny = -(c[0] - a[0]), l = Math.hypot(nx, ny) || 1, b = P.length / 3; P.push(a[0], a[1], hz, c[0], c[1], hz, c[0], c[1], -hz, a[0], a[1], -hz); for (let q = 0; q < 4; q++) Nn.push(nx / l, ny / l, 0); I.push(b, b + 2, b + 1, b, b + 3, b + 2); }
      return pack(P, Nn, I);
    }
  };
  /* ---------- المشهد ---------- */
  const VS = 'attribute vec3 aP;attribute vec3 aN;attribute vec2 aT;varying vec2 vT;uniform mat4 uVP;uniform mat4 uM;varying vec3 vN;varying vec3 vW;void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=mat3(uM)*aN;vT=aT;gl_Position=uVP*w;}';
  const FS = 'precision mediump float;varying vec3 vN;varying vec3 vW;uniform vec3 uCol;uniform vec3 uEye;uniform vec4 uLP;varying vec2 vT;uniform sampler2D uTex;uniform float uHasTex;uniform float uA,uEm,uShine,uHi,uUnlit,uClipOn;uniform vec4 uC1;uniform vec4 uC2;' +
    'void main(){if(uClipOn>0.5){bool a=dot(vW,uC1.xyz)>uC1.w;bool b=dot(vW,uC2.xyz)>uC2.w;if(uClipOn<1.5?a:(a&&b))discard;}' +
    'vec3 n=normalize(vN);bool ff=gl_FrontFacing;if(!ff)n=-n;vec3 v=normalize(uEye-vW);vec3 base=uCol;if(uHasTex>0.5)base*=texture2D(uTex,vT).rgb;if(!ff)base*=0.72;vec3 c;' +
    'if(uUnlit>0.5){c=base*(1.0+uEm);}else{vec3 L=uLP.w>0.5?normalize(uLP.xyz-vW):normalize(uLP.xyz);float d=max(dot(n,L),0.0);float amb=0.34+0.22*n.y;vec3 h=normalize(L+v);float sp=pow(max(dot(n,h),0.0),uShine)*0.55;float rim=pow(1.0-max(dot(n,v),0.0),2.6);' +
    'c=base*(amb+d*0.9)+vec3(sp)+rim*0.28*mix(vec3(1.0),base,0.4)+uEm*base+uHi*vec3(0.22,0.34,0.5);}' +
    'gl_FragColor=vec4(c*uA,uA);}';
  function create(canvas, labelsEl) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pg, 0, 'aP'); gl.bindAttribLocation(pg, 1, 'aN'); gl.bindAttribLocation(pg, 2, 'aT'); gl.linkProgram(pg); gl.useProgram(pg);
    const U = {}; ['uVP', 'uM', 'uCol', 'uEye', 'uLP', 'uA', 'uEm', 'uShine', 'uHi', 'uUnlit', 'uClipOn', 'uC1', 'uC2', 'uTex', 'uHasTex'].forEach(n => U[n] = gl.getUniformLocation(pg, n));
    const u32 = gl.getExtension('OES_element_index_uint'); gl.uniform1i(U.uTex, 0); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const S = { objs: [], light: [3, 6, 5, 0], clip: { mode: 0, n1: [0, 0, 1], d1: 0, n2: [1, 0, 0], d2: 0 }, cam: { yaw: 0.5, pitch: 0.25, dist: 7, target: [0, 0, 0], vy: 0, vp: 0, auto: false, autoSpeed: 0.25 }, sel: null, hl: 0, onPick: null, showLabels: false, W: 1, H: 1, tick: null };
    const home = { yaw: 0.5, pitch: 0.25, dist: 7, target: [0, 0, 0] };
    function add(mesh, o = {}) {
      if (!mesh.vb) { mesh.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW); mesh.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.i, gl.STATIC_DRAW); mesh.n = mesh.i.length;
        let c = [0, 0, 0]; const st = mesh.st || 6, cnt = mesh.v.length / st; for (let i = 0; i < mesh.v.length; i += st) { c[0] += mesh.v[i]; c[1] += mesh.v[i + 1]; c[2] += mesh.v[i + 2]; } c = c.map(x => x / cnt); let r = 0; for (let i = 0; i < mesh.v.length; i += st) r = Math.max(r, Math.hypot(mesh.v[i] - c[0], mesh.v[i + 1] - c[1], mesh.v[i + 2] - c[2])); mesh.bc = c; mesh.br = r; }
      const ob = Object.assign({ mesh, m: M.id(), color: [0.8, 0.8, 0.8], a: 1, em: 0, shine: 40, unlit: false, clip: false, vis: true, pick: true, name: '', info: '', anchor: null }, o); ob.scl = ob.scl || 1; S.objs.push(ob); return ob;
    }
    function clear() { S.objs.length = 0; S.sel = null; S.clip.mode = 0; S.light = [3, 6, 5, 0]; if (labelsEl) labelsEl.innerHTML = ''; }
    function resize() { const d = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); } S.W = w; S.H = h; gl.viewport(0, 0, canvas.width, canvas.height); }
    const camState = () => { const c = S.cam, cp = Math.cos(c.pitch), eye = [c.target[0] + c.dist * cp * Math.sin(c.yaw), c.target[1] + c.dist * Math.sin(c.pitch), c.target[2] + c.dist * cp * Math.cos(c.yaw)]; return { eye, view: M.look(eye, c.target, [0, 1, 0]), proj: M.persp(0.8, S.W / S.H, 0.1, 100) }; };
    let VP = M.id(), EYE = [0, 0, 7];
    function draw(tm) {
      resize(); if (!S.W) return; const cs = camState(); VP = M.mul(cs.proj, cs.view); EYE = cs.eye;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, EYE); gl.uniform4fv(U.uLP, S.light);
      const k = S.clip; gl.uniform4f(U.uC1, k.n1[0], k.n1[1], k.n1[2], k.d1); gl.uniform4f(U.uC2, k.n2[0], k.n2[1], k.n2[2], k.d2);
      const vis = S.objs.filter(o => o.vis), op = vis.filter(o => o.a >= 0.99), tr = vis.filter(o => o.a < 0.99).map(o => [o, V.dot(V.sub(M.pt(o.m, o.mesh.bc), EYE), V.sub(S.cam.target, EYE))]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      const one = o => {
        const m = o.mesh; gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); const st = (m.st || 6) * 4; gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 12); if (m.st === 8) { gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, st, 24); } else { gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); } if (o.tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex); } gl.uniform1f(U.uHasTex, o.tex && m.st === 8 ? 1 : 0);
        gl.uniformMatrix4fv(U.uM, false, o.m); gl.uniform3fv(U.uCol, o.color); gl.uniform1f(U.uA, o.a); gl.uniform1f(U.uEm, o.em); gl.uniform1f(U.uShine, o.shine); gl.uniform1f(U.uUnlit, o.unlit ? 1 : 0);
        gl.uniform1f(U.uHi, o === S.sel ? 0.55 + 0.3 * Math.sin(tm / 220) : 0); gl.uniform1f(U.uClipOn, o.clip ? S.clip.mode : 0); gl.drawElements(gl.TRIANGLES, m.n, m.i instanceof Uint32Array && u32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
      };
      gl.depthMask(true); op.forEach(one); gl.depthMask(false); tr.forEach(one); gl.depthMask(true);
      if (S.showLabels && labelsEl) drawLabels();
    }
    const lbl = [];
    function proj(p) { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(x / w * 0.5 + 0.5) * S.W, (1 - (y / w * 0.5 + 0.5)) * S.H, w > 0]; }
    function drawLabels() {
      const L = S.objs.filter(o => o.vis && o.name && o.label !== false && o.pick); while (lbl.length < L.length) { const d = document.createElement('span'); d.className = 'l3-lbl'; labelsEl.appendChild(d); lbl.push(d); }
      lbl.forEach((d, i) => { const o = L[i]; if (!o) { d.style.display = 'none'; return; } const a = M.pt(o.m, o.anchor || o.mesh.bc), q = proj(a); if (!q[2]) { d.style.display = 'none'; return; } if (d.textContent !== o.name) d.textContent = o.name; d.style.display = ''; d.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`; d.classList.toggle('on', o === S.sel); });
    }
    function hideLabels() { lbl.forEach(d => { d.style.display = 'none'; }); }
    function ray(px, py) { const c = S.cam, nx = px / S.W * 2 - 1, ny = 1 - py / S.H * 2, cs = camState(), f = V.norm(V.sub(c.target, cs.eye)), r = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(r, f), t = Math.tan(0.4); return { o: cs.eye, d: V.norm(V.add(f, V.add(V.mul(r, nx * t * S.W / S.H), V.mul(u, ny * t)))) }; }
    function pick(px, py) {
      const { o, d } = ray(px, py); let best = null, bt = 1e9;
      S.objs.forEach(ob => { if (!ob.vis || !ob.pick || !ob.name) return; const c = M.pt(ob.m, ob.mesh.bc), sc = Math.hypot(ob.m[0], ob.m[1], ob.m[2]), r = ob.mesh.br * sc * (ob.pickScale || 0.9), oc = V.sub(c, o), t = V.dot(oc, d); if (t < 0) return; const dist2 = V.dot(oc, oc) - t * t; if (dist2 > r * r) return; const th = t - Math.sqrt(r * r - dist2); const bias = ob.a < 0.5 ? 0.6 : 0; if (th + bias < bt) { bt = th + bias; best = ob; } });
      return best;
    }
    /* التحكم: سحب للتدوير، قرص للتكبير، نقرة لاختيار جزء */
    const ptrs = new Map(); let pd = 0, moved = 0, down = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; down = [e.clientX, e.clientY, performance.now()]; S.cam.vy = S.cam.vp = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    canvas.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
      if (ptrs.size === 1) { S.cam.yaw -= dx * 0.008; S.cam.pitch = Math.max(-1.4, Math.min(1.4, S.cam.pitch + dy * 0.008)); S.cam.vy = -dx * 0.008; S.cam.vp = dy * 0.008; }
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], nd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) S.cam.dist = Math.max(1.5, Math.min(30, S.cam.dist * pd / nd)); pd = nd; }
    });
    const up = e => { const wasOne = ptrs.size === 1; ptrs.delete(e.pointerId); pd = 0; if (wasOne && down && moved < 8 && performance.now() - down[0 + 2] < 600) { const r = canvas.getBoundingClientRect(), o = pick(e.clientX - r.left, e.clientY - r.top); S.sel = o; if (S.onPick) S.onPick(o); S.cam.vy = S.cam.vp = 0; } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); S.cam.dist = Math.max(1.5, Math.min(30, S.cam.dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
    canvas.addEventListener('dblclick', () => reset());
    function reset() { Object.assign(S.cam, { yaw: home.yaw, pitch: home.pitch, dist: home.dist, target: home.target.slice(), vy: 0, vp: 0 }); }
    function setHome(h) { Object.assign(home, h); reset(); }
    let last = performance.now(), run = true, raf = 0;
    function frame(t) {
      raf = requestAnimationFrame(frame); if (!run || document.hidden) { last = t; return; } const dt = Math.min(0.05, (t - last) / 1000); last = t; const c = S.cam;
      if (!ptrs.size) { c.yaw += c.vy; c.pitch = Math.max(-1.4, Math.min(1.4, c.pitch + c.vp)); c.vy *= 0.92; c.vp *= 0.92; if (Math.abs(c.vy) < 1e-4) c.vy = 0; if (Math.abs(c.vp) < 1e-4) c.vp = 0; if (c.auto) c.yaw += c.autoSpeed * dt; }
      if (S.tick) S.tick(t / 1000, dt); draw(t);
    }
    raf = requestAnimationFrame(frame);
    function tex(img) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); const w = img.width, h = img.height, pot = !(w & (w - 1)) && !(h & (h - 1)); if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); } else { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }
    return { tex, u32: !!u32, S, add, clear, pick, reset, setHome, proj, hideLabels, setRun: v => { run = v; }, destroy: () => cancelAnimationFrame(raf), gl };
  }
  window.L3 = { create, G, M, V };
})();
