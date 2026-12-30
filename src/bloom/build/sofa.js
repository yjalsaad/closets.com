// The sofa a visitor designs: one small text -> shape, seats, sizes, arms, back, legs -> the blocks to draw and the words for the workshop. Pure, centimetres (no React, no three).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), int = (v, d) => (Number.isFinite(+v) && v !== '' && v !== null && v !== undefined ? Math.round(+v) : d);
const SHAPE = { i: ['Straight', 'مستقيمة'], hl: ['Chaise left', 'شيزلونج يسار'], hr: ['Chaise right', 'شيزلونج يمين'], cl: ['Corner left', 'زاوية يسار'], cr: ['Corner right', 'زاوية يمين'] };
const ARM = { wide: ['Wide', 'عريضة'], slim: ['Slim', 'نحيفة'], round: ['Round', 'مستديرة'], none: ['No arms', 'بدون مساند'] }, BACK = { loose: ['Loose cushions', 'وسائد منفصلة'], tight: ['Smooth', 'أملس'], channel: ['Channels', 'مضلّع'] };
const SEAT = { each: ['One cushion a seat', 'وسادة لكل مقعد'], one: ['One long cushion', 'وسادة واحدة طويلة'] }, LEG = { wood: ['Wood', 'خشب'], metal: ['Metal', 'معدن'], block: ['Low blocks', 'مكعبات منخفضة'], base: ['Down to the floor', 'ملاصقة للأرض'] };
const N = { shape: ['Shape', 'الشكل'], n: ['Seats', 'المقاعد'], m: ['Seats on the side', 'مقاعد الجانب'], w: ['Width', 'العرض'], z: ['Side length', 'طول الجانب'], zh: ['Chaise length', 'طول الشيزلونج'], d: ['Depth', 'العمق'], h: ['Height', 'الارتفاع'], sh: ['Seat height', 'ارتفاع المقعد'], arm: ['Arms', 'المساند'], back: ['Back', 'الظهر'], seat: ['Seat cushions', 'وسائد المقعد'], legs: ['Legs', 'الأرجل'], pc: ['Loose cushions', 'مخدات'], ott: ['Footstool', 'مسند قدمين'] };
const AW = { wide: 19, slim: 10, round: 22, none: 0 }, LH = { wood: 13, metal: 13, block: 6, base: 2 }, ORDER = ['shape', 'n', 'm', 'w', 'z', 'd', 'h', 'sh', 'arm', 'back', 'seat', 'legs', 'pc', 'ott'];
const corner = o => o.shape[0] === 'c', chaise = o => o.shape[0] === 'h', left = o => o.shape[1] === 'l', has = (T, k, d) => (Object.prototype.hasOwnProperty.call(T, k) ? k : d);
/* what is not seat: both arms, or one arm and the whole side of a corner */
const fixed = o => (corner(o) ? AW[o.arm] + o.d : 2 * AW[o.arm]);
export const START = { sofas: 'i.2.0.219.0.94.87.44.wide.loose.each.wood.2.0', 'sectional-sofas': 'hr.3.0.300.170.98.84.43.wide.loose.each.block.3.0', loveseats: 'i.2.0.176.0.86.84.44.round.channel.one.metal.1.0' };
export const range = o => ({ n: corner(o) ? [1, 4] : [1, 5], m: [1, 3], w: [Math.round(fixed(o) + o.n * 55), Math.min(480, Math.round(fixed(o) + o.n * 110))], z: corner(o) ? [o.d + AW[o.arm] + o.m * 55, o.d + AW[o.arm] + o.m * 110] : [140, 200], d: [80, 110], h: [Math.max(66, o.sh + 26), 110], sh: [38, 50], pc: [0, 6] });
/** any text or object -> a sofa the workshop can make */
export function normal(x) {
  let v = x || {}; if (typeof x === 'string') { const t = x.split('.'); v = Object.fromEntries(ORDER.map((k, i) => [k, t[i]])); }
  const o = { shape: has(SHAPE, v.shape, 'i'), arm: has(ARM, v.arm, 'wide'), back: has(BACK, v.back, 'loose'), seat: has(SEAT, v.seat, 'each'), legs: has(LEG, v.legs, 'wood'), ott: int(v.ott, 0) ? 1 : 0 }, fit = (k, d) => { o[k] = clamp(int(v[k], d), ...range(o)[k]); };
  o.d = 94; o.sh = 44; o.n = 1; o.m = 1; fit('n', 2); fit('d', 94); fit('sh', 44); fit('h', 87); if (corner(o)) fit('m', 1); else o.m = 0; fit('w', fixed(o) + o.n * 90); if (corner(o)) fit('z', o.d + AW[o.arm] + o.m * 80); else if (chaise(o)) fit('z', 165); else o.z = 0; fit('pc', 2); return o;
}
export const code = o => ORDER.map(k => o[k]).join('.');
/** one change; the seats keep their width when a seat, the arms or the shape change */
export function change(o, k, v) {
  const each = (o.w - fixed(o)) / o.n, side = o.m ? (o.z - o.d - AW[o.arm]) / o.m : each, n = { ...o, [k]: v };
  if (['shape', 'n', 'm', 'arm', 'd'].includes(k)) { if (corner(n)) { if (!corner(o)) { n.m = 1; if (n.n > 1 && k === 'shape') n.n -= 1; } } else if (corner(o)) { n.m = 0; n.n = Math.min(5, n.n + 1); } n.w = fixed(n) + n.n * clamp(each, 55, 110); if (corner(n)) n.z = n.d + AW[n.arm] + n.m * clamp(side, 55, 110); else if (chaise(n) && !chaise(o)) n.z = 165; }
  return normal(n);
}
export const size = o => [o.w, o.h, corner(o) || chaise(o) ? o.z : o.d];
/** said under the shapes: a sofa made the wrong way round cannot be turned */
export const NOTE = ['Left and right as you stand in front of the sofa, facing it', 'اليسار واليمين وأنت واقف أمام الكنبة ووجهك إليها'];
/** where the camera stands first: in front of the open side, higher when the piece goes round a corner */
export const view = o => ({ yaw: left(o) ? .5 : corner(o) || chaise(o) ? -.5 : -.42, pitch: corner(o) || chaise(o) ? .34 : .24 });
/** the parts that take a material, with the one it has at the start */
const LOOK = { sofas: { cover: ['#9b9f8d', 'linen'], cushion: ['#e4dbc9', 'boucle'], cushion2: ['#a8694c', 'linen'] }, 'sectional-sofas': { cover: ['#c9b697', 'linen'], cushion: ['#a8694c', 'linen'], cushion2: ['#e4dbc9', 'boucle'] }, loveseats: { cover: ['#2f4a3d', 'velvet'], cushion: ['#d9c39b', 'linen'], cushion2: ['#a8694c', 'linen'] } };
export function parts(o, id) {
  const S = LOOK[id] || LOOK.sofas, p = (part, [hex, tex], kind) => ({ part, hex, tex, kind });
  return [p('cover', S.cover, 'cover'), o.pc ? p('cushion', S.cushion, 'cover') : null, o.pc > 1 ? p('cushion2', S.cushion2, 'cover') : null, o.legs === 'metal' ? p('metal', ['#2b2926', 'metal'], 'metal') : o.legs === 'base' ? null : p('wood', ['#5b3d2b', ''], 'wood')].filter(Boolean);
}
const list = T => Object.keys(T).map(k => [k, T[k]]);
/** the controls, by step */
export function controls(o) {
  const r = range(o), sizeOf = (k, n) => ({ t: 'size', k, n: n || N[k], r: r[k] });
  return { shape: [{ t: 'pills', k: 'shape', n: N.shape, v: list(SHAPE) }, { t: 'step', k: 'n', n: N.n, r: r.n }, ...(corner(o) ? [{ t: 'step', k: 'm', n: N.m, r: r.m }] : [])],
    size: [sizeOf('w'), ...(corner(o) ? [sizeOf('z')] : chaise(o) ? [sizeOf('z', N.zh)] : []), sizeOf('d'), sizeOf('h'), sizeOf('sh')],
    detail: [{ t: 'pills', k: 'arm', n: N.arm, v: list(ARM) }, { t: 'pills', k: 'back', n: N.back, v: list(BACK) }, { t: 'pills', k: 'seat', n: N.seat, v: list(SEAT) }, { t: 'pills', k: 'legs', n: N.legs, v: list(LEG) }, { t: 'step', k: 'pc', n: N.pc, r: r.pc }, { t: 'switch', k: 'ott', n: N.ott }] };
}
/** [what, how] for the summary, the bag and the staff */
export const spec = (o, L) => [[N.shape, corner(o) || chaise(o) ? SHAPE[o.shape].map((n, i) => n + [' (facing the sofa)', ' (وأنت مقابل الكنبة)'][i]) : SHAPE[o.shape]], [N.n, o.n + (corner(o) ? 1 + o.m : 0)], [N.w, o.w, 1], corner(o) ? [N.z, o.z, 1] : chaise(o) ? [N.zh, o.z, 1] : null, [N.d, o.d, 1], [N.h, o.h, 1], [N.sh, o.sh, 1], [N.arm, ARM[o.arm]], [N.back, BACK[o.back]], [N.seat, SEAT[o.seat]], [N.legs, LEG[o.legs]], o.pc ? [N.pc, o.pc] : null, o.ott ? [N.ott, ['Yes', 'نعم']] : null]
  .filter(Boolean).map(([n, v, cm]) => [n[L], Array.isArray(v) ? v[L] : `${v}${cm ? (L ? ' سم' : ' cm') : ''}`]);

/** the blocks to draw, floor at y 0, front towards +z, in the middle of the floor plan. c = middle, s = width, height, depth, rx / ry / rz = turns in degrees */
export function blocks(o) {
  const W = o.w, D = o.d, Z = size(o)[2], aw = AW[o.arm], lg = LH[o.legs], ct = 16, top = o.sh - ct + 1.5, bt = o.back === 'loose' ? 17 : 20, C = corner(o), H = chaise(o), out = [], frame = o.back === 'loose' ? o.h - 11 : o.h, ah = o.sh + Math.round((o.h - o.sh) * .42);
  const put = (part, x, y, z, w, h, d, more) => out.push({ t: 'pad', part, c: [x, y, z], s: [w, h, d], ...more }), base = (x0, x1, z0, z1) => put('cover', (x0 + x1) / 2, (lg + top) / 2, (z0 + z1) / 2, x1 - x0, top - lg, z1 - z0, { r: 3, crown: .4, flat: 1 });
  const inR = C ? W - D : W - aw, sw = (inR - aw) / o.n;                          // the seats of the front run stand between aw and inR; a corner has its square seat right of that
  base(1, W - 1, 1, D - 2); if (H) base(inR - sw + .5, W - 1 - (aw ? aw * .15 : 0), D - 6, Z - 2); if (C) base(W - D + 1, W - 1, D - 6, Z - 1);
  /* back: along the wall, and along the side of a corner */
  const back = (x, z, len, ry) => {
    const f = (dx, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), z - dx * Math.sin(ry) + dz * Math.cos(ry)], turn = { ry: (ry * 180) / Math.PI };
    if (o.back === 'channel') { const k = Math.max(2, Math.round(len / 13)), q = len / k; const [a, b] = f(0, 4); put('cover', a, (lg + frame - 3) / 2, b, len, frame - 3 - lg, 8, { r: 3, crown: 0, ...turn }); for (let i = 0; i < k; i++) { const [u, v] = f((i + .5) * q - len / 2, 13); put('cover', u, (top + frame) / 2, v, q - .2, frame - top, 14, { r: 5.6, crown: 1, axis: 2, ...turn }); } }
    else { const [a, b] = f(0, bt / 2); put('cover', a, (lg + frame) / 2, b, len, frame - lg, bt, { r: o.back === 'tight' ? 7 : 6, crown: o.back === 'tight' ? 2.4 : .8, axis: 2, ...turn }); }
  };
  const rest = (x, z, len, ry) => { if (o.back !== 'loose') return; const h = o.h - o.sh + 4, t = 19; put('cover', x + Math.sin(ry) * 0, o.sh - 1.5 + (h / 2) * Math.cos(.22), z, len - 1.2, h, t, { r: 5.4, crown: 4.6, axis: 2, soft: 1, pipe: 1, rx: -12.5, ry: (ry * 180) / Math.PI }); };
  back((aw + (C ? W : W - aw)) / 2, 0, (C ? W : W - aw) - aw, 0); if (C) back(W, Z / 2 + bt / 4, Z - bt / 2 - aw * .5, -Math.PI / 2);
  /* seats */
  const zc = bt - 1, seat = (x0, x1, z1) => put('cover', (x0 + x1) / 2, top + ct / 2 - 1.5, (zc + z1) / 2, x1 - x0 - .8, ct, z1 - zc, { r: 4.6, crown: 3, soft: .6, pipe: 1 });
  const run = H ? o.n - 1 : o.n; if (o.seat === 'one' && run > 1) seat(aw, aw + run * sw, D + .5); else for (let i = 0; i < run; i++) seat(aw + i * sw, aw + (i + 1) * sw, D + .5); if (H) seat(inR - sw, inR, Z + .5);
  for (let i = 0; i < o.n; i++) rest(aw + (i + .5) * sw, bt + 11.5, sw, 0);
  if (C) {
    const x0 = W - D - .5, x1 = W - bt + 1, m = (Z - aw - D) / o.m, side = (a, b) => put('cover', (x0 + x1) / 2, top + ct / 2 - 1.5, (a + b) / 2, x1 - x0, ct, b - a - .8, { r: 4.6, crown: 3, soft: .6, pipe: 1 });
    side(zc, D); if (o.seat === 'one' && o.m > 1) side(D, Z - aw); else for (let i = 0; i < o.m; i++) side(D + i * m, D + (i + 1) * m); rest((W - D + W - bt) / 2 - 2, bt + 11.5, D - bt - 12, 0); for (let i = 0; i < o.m; i++) rest(W - bt - 11.5, D + (i + .5) * m, m, -Math.PI / 2);
  }
  /* arms */
  const arm = (x, z, len, ry) => { if (!aw) return; const y0 = lg, t = { ry }; if (o.arm === 'round') { put('cover', x, (y0 + ah - 9) / 2, z, aw - 5, ah - 9 - y0, len, { r: 5, crown: .6, ...t }); put('cover', x, ah - 10, z, aw, 20, len + 1, { r: 9.8, crown: .4, belly: .4, ...t }); } else put('cover', x, (y0 + ah) / 2, z, aw, ah - y0, len, { r: o.arm === 'slim' ? 3.6 : 7.4, crown: o.arm === 'slim' ? .5 : 1.2, belly: .8, pipe: o.arm === 'wide' ? 1 : 0, ...t }); };
  arm(aw / 2, D / 2 + .5, D + 1, 0); if (C) arm(W - D / 2, Z - aw / 2, D, 90); else arm(W - aw / 2, D / 2 + .5, D + 1, 0);
  /* cushions, from both ends inwards */
  const ends = [aw + 25, (C ? W - bt - 26 : W - aw - 25)], pz = o.back === 'loose' ? bt + 27 : bt + 14, PS = [48, 52, 42, 46, 50, 44], step = 30;
  for (let i = 0; i < o.pc; i++) { const s = i % 2, j = i >> 1, w = PS[i], x = ends[s] + (s ? -1 : 1) * j * step; if (x < aw + 20 || x > ends[1] + 6) continue; out.push({ t: 'pillow', part: i % 2 ? 'cushion2' : 'cushion', c: [x, o.sh + w * .43, pz + j * 7], s: [w, i % 2 ? w * .8 : w, 15], rx: -22, ry: (s ? -1 : 1) * (9 - j * 5), rz: (s ? 1 : -1) * 4, seed: i }); }
  /* legs */
  const lp = [[8, 9], [W - 8, 9], [8, D - 10]]; if (C) lp.push([W - D + 8, D - 10], [W - 8, Z - 9], [W - D + 9, Z - 9]); else if (H) lp.push([inR - sw + 8, D - 10], [W - 12, Z - 10], [inR - sw + 9, Z - 10]); else lp.push([W - 8, D - 10]); if (W > 240) lp.push([W / 2, 9], ...(C || H ? [] : [[W / 2, D - 10]]));
  const leg = (x, z, cx, cz) => { if (o.legs === 'base') return; const s = [Math.sign(x - cx) || 0, Math.sign(z - cz) || 0]; out.push(o.legs === 'wood' ? { t: 'leg', part: 'wood', a: [x + s[0] * 3, 0, z + s[1] * 3], b: [x, lg + 1, z], r: [1.6, 2.6] } : o.legs === 'metal' ? { t: 'leg', part: 'metal', a: [x, 0, z], b: [x, lg + 1, z], r: [1, 1] } : { t: 'box', part: 'wood', c: [x, lg / 2 + .3, z], s: [7, lg + .6, 7] }); };
  lp.forEach(([x, z]) => leg(x, z, W / 2, C || H ? Z / 2 : D / 2));
  if (o.ott) { const x = C || H ? (H ? (aw + inR - sw) / 2 : (aw + W - D) / 2) : W * .34, z = D + 46, w = clamp(sw, 58, 84), d = 56; put('cover', x, (lg + top) / 2, z, w - 1, top - lg, d - 1, { r: 3, crown: .4, flat: 1 }); put('cover', x, top + ct / 2 - 1.5, z, w, ct, d, { r: 4.6, crown: 3.4, soft: .6, pipe: 1 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => leg(x + i * (w / 2 - 7), z + j * (d / 2 - 7), x, z)); }
  const flip = left(o) ? -1 : 1, mx = x => (x - W / 2) * flip;
  return out.map(b => { const q = { ...b }; if (b.c) q.c = [mx(b.c[0]), b.c[1], b.c[2] - Z / 2]; if (b.a) { q.a = [mx(b.a[0]), b.a[1], b.a[2] - Z / 2]; q.b = [mx(b.b[0]), b.b[1], b.b[2] - Z / 2]; } if (b.ry) q.ry = b.ry * flip; if (b.rz) q.rz = b.rz * flip; return q; });
}
