// Draws the blocks of a builder: upholstered pads, loose cushions, legs. The same rounding, crown and creases as the pictures of the catalogue (docs/design/bloom-3d/soft.py).
import * as THREE from 'three';

const sines = seed => { let s = seed * 9301 + 49297; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; return Array.from({ length: 6 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, r() * 6.3, .6 + r()]); };
/** steps across half a side: fine at the rounding, wide in the middle */
function axis(a, r, cell) { const n = Math.max(2, Math.ceil((2 * (a - r)) / cell)), e = 4, out = []; for (let i = 0; i < e; i++) out.push(-a + (r * i) / e); for (let i = 0; i <= n; i++) out.push(-(a - r) + (2 * (a - r) * i) / n); for (let i = e - 1; i >= 0; i--) out.push(a - (r * i) / e); return out; }
const put = (g, P, N, U, C, I) => { g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; };

/** a padded block; returns [skin, seam] */
function pad({ s, r = 4, crown = 0, belly, flat = .15, axis: up = 1, soft = 0, pipe, bend, disc, ribs, tuft, tuftUp = 0 }, seed) {
  const A = s.map(v => v / 2), rr = Math.min(r, Math.min(...A) * .96), cell = Math.max(3, Math.min(6, Math.max(...s) / 26)), X = A.map(a => axis(a, rr, cell)), ids = new Map(), P = [], Q = [], f = t => Math.max(0, 1 - Math.abs(t) ** 2.6), bel = belly === undefined ? crown * .5 : belly, W = sines(seed + 1), big = Math.max(14, Math.max(...s) * .28), amp = .22 + soft * .5, [u, v] = [0, 1, 2].filter(i => i !== up);
  const vert = q => {
    const k = q.map(x => Math.round(x * 100)).join(','); if (ids.has(k)) return ids.get(k);
    const core = q.map((x, i) => Math.max(-(A[i] - rr), Math.min(A[i] - rr, x))), n = q.map((x, i) => x - core[i]), l = Math.hypot(...n) || 1, p = core.map((x, i) => x + (n[i] / l) * rr), U = p.map((x, i) => x / A[i]), o = [...p];
    [u, v].forEach(i => { o[i] += Math.sign(U[i]) * f(U[up]) * f(U[i === u ? v : u]) * U[i] ** 4 * bel; }); o[up] += (U[up] > 0 ? 1 : -flat) * f(U[u]) * f(U[v]) * U[up] ** 4 * crown * (up === 2 && soft ? 1.15 - .35 * U[1] : 1);
    if (soft && U[up] > .4) [u, v].forEach((i, j) => { const e = A[i] - Math.abs(p[i]), t = p[i === u ? v : u]; o[up] += .32 * soft * Math.sin(t * .95 + W[j][3] + 1.7 * Math.sin(t * .31 + W[j + 2][3])) * Math.exp(-Math.max(e - 1, 0) / 4) * Math.min(1, Math.max(0, e / 2)); });
    if (tuft && U[up] > .4) { const [a, b] = up === 1 ? [0, 2] : [0, 1], cx = (2 * A[a] - 8) / tuft[0], cy = (2 * A[b] - 8 - Math.abs(tuftUp) * 2) / tuft[1], qx = ((p[a] / cx + tuft[0] / 2) % 1 + 1) % 1 - .5, qy = (((p[b] - tuftUp) / cy + tuft[1] / 2) % 1 + 1) % 1 - .5; o[up] -= 2.6 * Math.exp(-((qx * cx) ** 2 + (qy * cy) ** 2) / 16) * f(U[a]) ** .3; }
    const w = W.reduce((t, [a, b, c, d, m]) => t + Math.sin(((a * p[0] + b * p[1] + c * p[2]) * 6.28) / (big * m) + d), 0) / 6; o.forEach((_, i) => { o[i] += (n[i] / l) * w * amp * 1.6; });
    ids.set(k, P.length); P.push(o); Q.push(q); return P.length - 1;
  };
  const at = [], tex = [], tri = [], shade = [];
  [0, 1, 2].forEach(ax => [-1, 1].forEach(sg => { const [i1, i2] = [0, 1, 2].filter(i => i !== ax), Xa = X[i1], Xb = X[i2], first = at.length; Xa.forEach(p1 => Xb.forEach(p2 => { const q = []; q[ax] = sg * A[ax]; q[i1] = p1; q[i2] = p2; at.push(vert(q)); const [tu, tv] = ax === 0 ? [p2, p1] : [p1, p2]; tex.push(tu / 1600 + .5, tv / 1600 + .5); })); const nb = Xb.length, turn = (sg > 0) === (ax === 1);
    for (let i = 0; i < Xa.length - 1; i++) for (let j = 0; j < nb - 1; j++) { const a = first + i * nb + j, b = a + nb, c = b + 1, d = a + 1; tri.push(...(turn ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); } }));
  /* a square pad pressed into a round one; ribs like a pumpkin; a straight pad bent around a centre in front of it (behind it when negative) */
  if (disc) P.forEach(p => { const a = p[0] / A[0], b = p[2] / A[2], th = Math.atan2(b, a), k = ribs ? 1 - .075 * (1 - Math.abs(Math.sin((th * ribs) / 2)) ** .7) : 1, m = Math.min(1, Math.max(a * a, b * b)); const x = a * Math.sqrt(Math.max(0, 1 - (b * b) / 2)), z = b * Math.sqrt(Math.max(0, 1 - (a * a) / 2)); p[0] = x * A[0] * k; p[2] = z * A[2] * k; if (ribs) p[1] *= 1 - .16 * (1 - Math.abs(Math.sin((th * ribs) / 2)) ** .7) * m; });
  if (bend) P.forEach(p => { const t = p[0] / bend, r = bend - p[2]; p[0] = Math.sin(t) * r; p[2] = bend - Math.cos(t) * r; });
  const N = P.map(() => [0, 0, 0]); for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [at[tri[i]], at[tri[i + 1]], at[tri[i + 2]]], x = P[a], y = P[b], z = P[c], p = [y[0] - x[0], y[1] - x[1], y[2] - x[2]], q = [z[0] - x[0], z[1] - x[1], z[2] - x[2]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; [a, b, c].forEach(k => { N[k][0] += n[0]; N[k][1] += n[1]; N[k][2] += n[2]; }); }
  const pos = [], nor = []; at.forEach(k => { const n = N[k], l = Math.hypot(...n) || 1, c = .84 + .16 * Math.min(1, Math.max(0, (P[k][1] / A[1] + 1) * .8)); pos.push(...P[k]); nor.push(n[0] / l, n[1] / l, n[2] / l); shade.push(c, c, c); });
  const skin = put(new THREE.BufferGeometry(), pos, nor, tex, shade, tri); if (!pipe) return [skin];
  const ring = Q.map((q, i) => [q, i]).filter(([q]) => Math.abs(q[up] - A[up]) < .01 && (Math.abs(Math.abs(q[u]) - A[u]) < .01 || Math.abs(Math.abs(q[v]) - A[v]) < .01)).sort(([p], [q]) => Math.atan2(p[v] / A[v], p[u] / A[u]) - Math.atan2(q[v] / A[v], q[u] / A[u])).map(([, i]) => { const n = N[i], l = Math.hypot(...n) || 1; return new THREE.Vector3(...P[i].map((x, j) => x + (n[j] / l) * .12)); });
  return [skin, plain(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), ring.length, .42, 5, true), .86)];
}
/** gives a ready shape the shade and the texture places of the others */
function plain(g, c = 1, k = 1600) { const p = g.attributes.position, U = [], C = []; for (let i = 0; i < p.count; i++) { U.push((p.getX(i) + p.getZ(i)) / k + .5, p.getY(i) / (k === 1600 ? k : 3840) + .5); C.push(c, c, c); } g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
/** a board: the grain runs along its longest side, and every board is cut from another place of the tree */
function grain(g, s, c = [0, 0, 0]) { const cut = (a, b) => { const x = Math.sin(Math.round(c[0]) * a + Math.round(c[1]) * b + Math.round(c[2]) * 3.1) * 43.7; return x - Math.floor(x); }, du = cut(1.7, .9) * .8, dv = cut(.6, 2.3) * .5; const p = g.attributes.position, at = [i => p.getX(i), i => p.getY(i), i => p.getZ(i)], k = s.indexOf(Math.max(...s)), [u, v] = [0, 1, 2].filter(i => i !== k), U = [], C = []; for (let i = 0; i < p.count; i++) { U.push((at[u](i) + at[v](i)) / 960 + .5 + du, at[k](i) / 3840 + .5 + dv); C.push(1, 1, 1); } g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
/** a board with its edges broken: a small bevel, so an edge catches the light as it does in a room */
export function bevel([w, h, d], r = .5) {
  const H = [w / 2, h / 2, d / 2], e = Math.min(r, Math.min(w, h, d) * .24), P = [], N = [], I = [], id = {}, S = [-1, 1];
  S.forEach(x => S.forEach(y => S.forEach(z => { const s = [x, y, z]; [0, 1, 2].forEach(a => { id[[x, y, z, a]] = P.length / 3; [0, 1, 2].forEach(k => { P.push(s[k] * (k === a ? H[k] : H[k] - e)); N.push(k === a ? s[k] : 0); }); }); })));
  const tri = (a, b, c) => { const v = i => P.slice(i * 3, i * 3 + 3), [A, B, C] = [v(a), v(b), v(c)], u = B.map((q, i) => q - A[i]), t = C.map((q, i) => q - A[i]), n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]; if (n[0] * A[0] + n[1] * A[1] + n[2] * A[2] < 0) I.push(a, c, b); else I.push(a, b, c); }, quad = (a, b, c, q) => { tri(a, b, c); tri(a, c, q); };
  [0, 1, 2].forEach(a => { const [u, v] = [0, 1, 2].filter(k => k !== a), at = (s, p, q, f = a) => { const c = [0, 0, 0]; c[a] = s; c[u] = p; c[v] = q; return id[[...c, f]]; }; S.forEach(s => quad(at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1))); S.forEach(p => S.forEach(q => quad(at(-1, p, q, u), at(1, p, q, u), at(1, p, q, v), at(-1, p, q, v)))); }); S.forEach(x => S.forEach(y => S.forEach(z => tri(...[0, 1, 2].map(a => id[[x, y, z, a]])))));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return g;
}
/** a loose cushion with a knife edge and pulled corners */
function pillow({ s: [w, h, t] }, seed) {
  const n = 26, W = sines(seed + 11), P = [], U = [], C = [], I = [], z = (x, y) => (t / 2) * ((1 - x ** 4) * (1 - y ** 4)) ** .55 * (.72 + .28 * (1 - x * x) * (1 - y * y));
  [1, -1].forEach(sg => { const first = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = Math.sin(((i / n) * 2 - 1) * 1.5708), y = Math.sin(((j / n) * 2 - 1) * 1.5708), px = (x * w) / 2 * (1 - .075 * (1 - y * y) * Math.abs(x) ** 3), py = (y * h) / 2 * (1 - .075 * (1 - x * x) * Math.abs(y) ** 3), rim = Math.min(1 - Math.abs(x), 1 - Math.abs(y)), k = Math.min(1, rim * 5), fold = W.reduce((q, [a, b, , d, m]) => q + Math.sin((a * px + b * py) / (3.2 * m) + d), 0) / 6; P.push(px, py, sg * Math.max(0, z(x, y) + fold * .8 * k)); U.push(px / 1600 + .5, py / 1600 + .5); const c = .88 + .12 * k; C.push(c, c, c); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = first + i * (n + 1) + j, b = a + n + 1; I.push(...(sg > 0 ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1])); } });
  const g = put(new THREE.BufferGeometry(), P, null, U, C, I); g.computeVertexNormals(); return [g];
}
/** an upholstered or painted board with a round top: w wide, h high, t thick, its foot at y 0 */
function pane({ s: [w, h, t], top = 0, bot = 0, oval }) {
  const r = Math.min(top, w / 2, h) - .01, e = Math.min(2.2, t * .3), a = w / 2 - e, k = Math.max(.1, r - e), S = new THREE.Shape(), kb = Math.max(.1, Math.min(bot, w / 2, h / 2) - .01 - e); if (oval) S.absellipse(0, h / 2, a, h / 2 - e, 0, Math.PI * 2, false); else { S.moveTo(-a + kb, e); S.lineTo(a - kb, e); S.absarc(a - kb, e + kb, kb, -Math.PI / 2, 0, false); S.lineTo(a, h - e - k); S.absarc(a - k, h - e - k, k, 0, Math.PI / 2, false); S.lineTo(-a + k, h - e); S.absarc(-a + k, h - e - k, k, Math.PI / 2, Math.PI, false); S.lineTo(-a, e + kb); S.absarc(-a + kb, e + kb, kb, Math.PI, Math.PI * 1.5, false); S.closePath(); }
  const g = new THREE.ExtrudeGeometry(S, { depth: t - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 5, curveSegments: 28 }); g.translate(0, 0, -(t - 2 * e) / 2); return [plain(g)];
}
/** boards of one material become one shape: a large closet has two thousand of them, and a phone draws a handful */
function join(list) {
  const P = [], N = [], U = [], C = [], I = []; let n = 0;
  list.forEach(g => { const a = g.attributes, add = (to, x) => { for (let i = 0; i < x.length; i++) to.push(x[i]); }; add(P, a.position.array); add(N, a.normal.array); add(U, a.uv.array); add(C, a.color.array); const q = g.index && g.index.array, m = q ? q.length : a.position.count; for (let i = 0; i < m; i++) I.push((q ? q[i] : i) + n); n += a.position.count; g.dispose(); });
  return put(new THREE.BufferGeometry(), P, N, U, C, I);
}
/** a table top: a flat plate cut to a shape, w wide, t thick, d deep, with the edge e rounded */
function slab({ s: [w, t, d], form, rr = .6, e = .25, c }) {
  const b = Math.min(e, t * .48), a = w / 2 - b, g = d / 2 - b, S = new THREE.Shape(); if (form === 'oval') S.absellipse(0, 0, a, g, 0, Math.PI * 2, false); else if (form === 'boat') { const q = g * .72; S.moveTo(-a, -q); S.quadraticCurveTo(0, -g * 1.28, a, -q); S.lineTo(a, q); S.quadraticCurveTo(0, g * 1.28, -a, q); S.closePath(); } else { const r = Math.max(.05, Math.min(rr, a, g) - .01); S.moveTo(-a + r, -g); S.lineTo(a - r, -g); S.absarc(a - r, -g + r, r, -Math.PI / 2, 0, false); S.lineTo(a, g - r); S.absarc(a - r, g - r, r, 0, Math.PI / 2, false); S.lineTo(-a + r, g); S.absarc(-a + r, g - r, r, Math.PI / 2, Math.PI, false); S.lineTo(-a, -g + r); S.absarc(-a + r, -g + r, r, Math.PI, Math.PI * 1.5, false); S.closePath(); }
  const x = new THREE.ExtrudeGeometry(S, { depth: Math.max(.02, t - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: b > .5 ? 5 : 1, curveSegments: form === 'soft' ? 10 : 48 }); x.translate(0, 0, -(t - 2 * b) / 2); x.rotateX(-Math.PI / 2); return grain(x, [w, t, d], c);
}
/** a board with any outline, w thick: standing across the piece (ax x: the outline is depth and height) or facing you (ax z), with holes when it has them */
function cutout({ p, w, ax, holes, c }) {
  const S = new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a, b))); (holes || []).forEach(h => S.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))))); const g = new THREE.ExtrudeGeometry(S, { depth: w, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -w / 2); if (ax === 'x') g.rotateY(-Math.PI / 2);
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); return grain(g, [s.x, s.y, s.z], c);
}
/** a folding canopy: cloth from the floor behind, over the head, open to `op` degrees; an outer skin, an inner one and the rim between them */
function shell({ s: [w, h, d], op = 100 }) {
  const m = 36, n = 18, P = [], I = [], at = (i, j, k) => { const u = (i / m) * Math.PI, v = ((j / n) * op * Math.PI) / 180, fold = 1 + .012 * Math.cos(j * Math.PI * .67), r = Math.sin(u) * k * fold; return [-Math.cos(u) * (w / 2) * k, r * Math.sin(v) * h, -r * Math.cos(v) * (d / 2)]; }, row = (m + 1) * (n + 1), id = (i, j, q) => q * row + i * (n + 1) + j;
  [1, .965].forEach(k => { for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) P.push(...at(i, j, k)); }); const quad = (a, b, c, e) => I.push(a, b, c, a, c, e);
  for (let i = 0; i < m; i++) { for (let j = 0; j < n; j++) { quad(id(i, j, 0), id(i, j + 1, 0), id(i + 1, j + 1, 0), id(i + 1, j, 0)); quad(id(i, j, 1), id(i + 1, j, 1), id(i + 1, j + 1, 1), id(i, j + 1, 1)); } [0, n].forEach(j => { const q = [id(i, j, 0), id(i + 1, j, 0), id(i + 1, j, 1), id(i, j, 1)]; quad(...(j ? [q[0], q[3], q[2], q[1]] : q)); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return plain(g);
}
const UP = new THREE.Vector3(0, 1, 0);
/** what is drawn and never chosen: glass, a mirror, a light */
const CLEAR = { glass: () => new THREE.MeshStandardMaterial({ color: '#dfe8e6', transparent: true, opacity: .2, roughness: .06, metalness: .1, envMapIntensity: 1, depthWrite: false }), mirror: () => new THREE.MeshStandardMaterial({ color: '#c9d2d3', roughness: .07, metalness: .95, envMapIntensity: 1.25 }), glow: () => new THREE.MeshStandardMaterial({ color: '#fff3df', emissive: '#ffe3b8', emissiveIntensity: .9, roughness: .9 }) };
export function createBuild({ look, edge = 0 }) {
  const own = {}, clear = k => own[k] || (own[k] = CLEAR[k]());
  const g = new THREE.Group(), kept = new Map(); let round = 0;
  /* a shape that did not change is not made again: a slider moves only what it changes */
  const shape = (b, i) => { const key = JSON.stringify([b.t, b.s, b.r, b.crown, b.belly, b.flat, b.axis, b.soft, b.pipe, b.bend, b.disc, b.ribs, b.tuft, b.tuftUp, b.t === 'pillow' ? b.seed : b.t === 'pane' ? [b.top, b.bot, b.oval] : i % 4]); let x = kept.get(key); if (!x) { x = { m: b.t === 'pad' ? pad(b, i % 4) : b.t === 'pane' ? pane(b) : pillow(b, b.seed || 0) }; kept.set(key, x); } x.round = round; return x.m; };
  return {
    g,
    show(d) {
      round += 1; g.children.forEach(m => { if (m.userData.own) m.geometry.dispose(); }); g.clear(); const made = Object.fromEntries(d.parts.map(p => [p.part, CLEAR[p.kind] ? clear(p.kind) : look((d.m && d.m[p.part]) || { hex: p.hex, tex: p.tex, group: p.kind === 'cover' ? 'fabric' : p.kind }, p.kind === 'wood')]));
      const hard = new Map(), keep = (mat, geo) => { if (!hard.has(mat)) hard.set(mat, []); hard.get(mat).push(geo); };
      d.blocks.forEach((b, i) => {
        const mat = made[b.part], add = (geo, own) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = mat !== own.glass && mat !== own.glow; m.userData.own = own; g.add(m); return m; }; if (!mat) return;
        if (b.t === 'leg') { const a = new THREE.Vector3(...b.a), e = new THREE.Vector3(...b.b), geo = plain(new THREE.CylinderGeometry(b.r[1], b.r[0], a.distanceTo(e), d.blocks.length > 400 ? 10 : 20), 1, 960), mid = a.clone().add(e).multiplyScalar(.5); geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, e.sub(a).normalize())); geo.translate(mid.x, mid.y, mid.z); keep(mat, geo); return; }
        if (b.t === 'slab' || b.t === 'turn' || b.t === 'shell' || b.t === 'cut') { let geo = b.t === 'slab' ? slab(b) : b.t === 'cut' ? cutout(b) : b.t === 'shell' ? shell(b) : new THREE.LatheGeometry(b.p.map(([r, y]) => new THREE.Vector2(r, y)), b.seg || 40); if (b.seg) { geo = geo.toNonIndexed(); geo.computeVertexNormals(); plain(geo); } else if (b.t === 'turn') grain(geo, [1, 9, 1], b.c); if (b.rx) geo.rotateX((b.rx * Math.PI) / 180); if (b.ry) geo.rotateY((b.ry * Math.PI) / 180); geo.translate(...b.c); keep(mat, geo); return; }
        if (b.t === 'box') { const geo = grain(edge && Math.min(...b.s) > .5 ? bevel(b.s, edge) : new THREE.BoxGeometry(...b.s), b.s, b.c), deg = Math.PI / 180; if (b.rx) geo.rotateX(b.rx * deg); if (b.rz) geo.rotateZ(b.rz * deg); if (b.ry) geo.rotateY(b.ry * deg); geo.translate(...b.c); keep(mat, geo); return; }
        shape(b, i).forEach(geo => { const m = add(geo, false); m.position.set(...b.c); m.rotation.order = 'YXZ'; m.rotation.set(...['rx', 'ry', 'rz'].map(k => ((b[k] || 0) * Math.PI) / 180)); });
      });
      hard.forEach((list, mat) => { const m = new THREE.Mesh(join(list), mat); m.castShadow = m.receiveShadow = mat !== own.glass && mat !== own.glow; m.userData.own = true; g.add(m); });
      kept.forEach((x, k) => { if (x.round < round - 40) { x.m.forEach(q => q.dispose()); kept.delete(k); } });
    },
    destroy() { Object.values(own).forEach(m => m.dispose()); g.children.forEach(m => m.geometry.dispose()); kept.forEach(x => x.m.forEach(q => q.dispose())); g.clear(); },
  };
}
