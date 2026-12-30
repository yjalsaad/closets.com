// Bloom eshop: the made-to-size furniture model. Pure (no React, no three): one small design object -> boards to draw, sections to price, words to show.
// Sizes are centimetres here; Bonsai's price engine (fn_config_price) takes millimetres.
export const PIECES = {
  wardrobe:  { type: 'bl_wardrobe',  n: ['Wardrobe', 'خزانة ملابس'],   p: ['Wardrobes', 'خزائن الملابس'], w: [80, 480], h: [180, 300], d: [60],         col: [40, 100] },
  bookcase:  { type: 'bl_bookcase',  n: ['Bookcase', 'مكتبة'],          p: ['Bookcases', 'المكتبات'],      w: [40, 400], h: [80, 260],  d: [24, 32, 40], col: [25, 90], row: [24, 46] },
  sideboard: { type: 'bl_sideboard', n: ['Sideboard', 'بوفيه'],         p: ['Sideboards', 'البوفيهات'],    w: [80, 300], h: [50, 110],  d: [32, 40, 50], col: [30, 90], row: [22, 46] },
  wall:      { type: 'bl_wall',      n: ['Wall storage', 'وحدة جدارية'], p: ['Wall storage', 'الوحدات الجدارية'], w: [120, 450], h: [120, 280], d: [32, 40], col: [30, 90], row: [26, 50] },
  tv:        { type: 'bl_tv',        n: ['TV stand', 'طاولة تلفزيون'],  p: ['TV stands', 'طاولات التلفزيون'], w: [100, 320], h: [40, 80], d: [32, 40, 50], col: [35, 110], row: [20, 46] },
  chest:     { type: 'bl_chest',     n: ['Chest of drawers', 'خزانة أدراج'], p: ['Chests of drawers', 'خزائن الأدراج'], w: [60, 240], h: [55, 130], d: [40, 50], col: [40, 100], row: [18, 34] },
  bedside:   { type: 'bl_bedside',   n: ['Bedside table', 'كومودينة'],  p: ['Bedside tables', 'الكومودينات'], w: [40, 80], h: [40, 75],  d: [32, 40],     col: [38, 80], row: [18, 40] },
};
export const KEYS = Object.keys(PIECES);

/* Finishes the factory can cut today. `body` and `front` are Bonsai material ids: their price is set in Bonsai, never here. */
const board = (id, n, hex, m, wood) => ({ id, n, hex, wood, group: wood ? 'wood' : 'board', body: m, front: 'mat-door-mel-18' });
const paint = (id, n, hex) => ({ id, n, hex, group: 'paint', body: 'mat-mdf-18', front: 'mat-door-pnt-18' });
export const FINISHES = [
  board('white', ['White', 'أبيض'], '#f1efea', 'mat-mel-wht-18'), board('grey', ['Grey', 'رمادي'], '#a9aaa8', 'mat-mel-gry-18'),
  board('oak', ['Oak', 'بلوط'], '#c9a777', 'mat-mel-oak-18', true),
  { id: 'walnut', n: ['Walnut', 'جوز'], hex: '#77523a', wood: true, group: 'wood', body: 'mat-ply-18', front: 'mat-door-ven-18' },
  paint('sand', ['Sand', 'رملي'], '#dcc7a4'), paint('apricot', ['Apricot', 'مشمشي'], '#e0ab72'), paint('rose', ['Rose', 'وردي'], '#c98f86'), paint('sage', ['Sage', 'مريمية'], '#9caa94'),
  paint('mist', ['Mist', 'ضبابي'], '#93a8b4'), paint('navy', ['Navy', 'كحلي'], '#33465c'), paint('forest', ['Forest', 'أخضر داكن'], '#3c4b41'), paint('graphite', ['Graphite', 'جرافيت'], '#3b3a3b'),
];
/** [BLOOM-YAS 2026-12-31] the real boards of YAS Wood, with their photo and code; the same rows are in Bonsai (bloom_shop, kind finish) and are changed there */
const YAS = 'https://api-new.the-closets.com/storage/v1/object/public/public-assets/finishes/yas-', yas = (f, en, ar, hex, w, no) => ({ id: 'yas' + f.replace(/-/g, ''), n: [en, ar].map(t => (no ? `${t} ${no}` : t)), hex, wood: w === 'w', group: w === 'w' ? 'wood' : 'board', body: w === 'w' ? 'mat-mel-oak-18' : 'mat-mel-wht-18', front: 'mat-door-mel-18', img: `${YAS}${f}.jpg`, cm: 45 });
[
  ['30181-tx04', 'Abisko Ash', 'دردار أبيسكو', '#a4846e', 'w', '30181'],
  ['13833-tx04', 'Agostino Oak', 'بلوط أغوستينو', '#382923', 'w', '13833'],
  ['109037-tx04', 'Callahan', 'كالاهان', '#d4c3b8', 'w', '109037'],
  ['109039-tx04', 'Callahan', 'كالاهان', '#cab4a7', 'w', '109039'],
  ['32374-tx04', 'Celestine Oak', 'بلوط سيليستين', '#c9af8f', 'w', '32374'],
  ['13840-tx04', 'Fribourg Oak', 'بلوط فريبورغ', '#9e876c', 'w', '13840'],
  ['eu07b1-007-tx05', 'Brera', 'بريرا', '#7e583c', 'w', 'EU07B1'],
  ['ss1502', 'Eskimo', 'إسكيمو', '#bbb1a7', 'w', 'SS1502'],
  ['12146-tx04', 'Graphite Grey wood', 'رمادي جرافيت خشبي', '#464445', 'w', '12146'],
  ['102019-tx04', 'Kaiser Walnut', 'جوز كايزر', '#684536', 'w', '102019'],
  ['04927-002-tx05', 'Linia RO', 'لينيا', '#71452a', 'w', '04927'],
  ['140005-tx04', 'Salt Oak', 'بلوط سولت', '#8d6f63', 'w', '140005'],
  ['298016-tx04', 'Shelter Oak', 'بلوط شيلتر', '#946e51', 'w', '298016'],
  ['298017-tx04', 'Shelter Oak', 'بلوط شيلتر', '#bf7d52', 'w', '298017'],
  ['156007-tx04', 'Xaloc', 'زالوك', '#a77963', 'w', '156007'],
  ['ss5520', 'White', 'أبيض', '#fcfcfc', 'b', 'SS5520'],
  ['ss6017-tx01', 'Cream', 'كريمي', '#dfd6cf', 'b', 'SS6017'],
  ['ss6519-tx01', 'Cirrus', 'سيروس', '#dbc8b7', 'b', 'SS6519'],
  ['ss6552-tx01', 'Beige', 'بيج', '#dbbda5', 'b', 'SS6552'],
  ['ss6027-tx01', 'Shroom', 'شروم', '#c0aa95', 'b', 'SS6027'],
  ['ss6033', 'Granola', 'جرانولا', '#b1a398', 'b', 'SS6033'],
  ['13600', 'Clay Grey', 'رمادي طيني', '#9f9186', 'b', '13600'],
  ['ss6007-tx01', 'Tobacco', 'تبغي', '#987a62', 'b', 'SS6007'],
  ['ss6577-tx01', 'Dark Grey', 'رمادي داكن', '#70635a', 'b', 'SS6577'],
  ['charcoal', 'Charcoal', 'فحمي', '#3d3630', 'b', ''],
  ['ss6565', 'Black', 'أسود', '#0d0d0d', 'b', 'SS6565'],
  ['12147-tx03', 'Light Grey', 'رمادي فاتح', '#a9a09d', 'b', '12147 TX03'],
  ['12147-tx04', 'Light Grey', 'رمادي فاتح', '#a69d9a', 'b', '12147 TX04'],
  ['12146-tx03', 'Graphite Grey', 'رمادي جرافيت', '#333333', 'b', '12146'],
  ['71184-tx02', 'Lino', 'لينو', '#b89e8e', 'b', '71184'],
  ['13455-tx02', 'Lucenta', 'لوسنتا', '#b8b6b7', 'b', '13455'],
  ['841268', 'Ordino', 'أوردينو', '#b2b1ae', 'b', '841268'],
  ['99063-tx03', 'Cemento Serra', 'إسمنت سيرا', '#a2a8a8', 'b', '99063'],
  ['13453-tx03', 'Pietra Grey', 'حجر بيترا رمادي', '#545354', 'b', '13453'],
  ['18100-tx03', 'History Parlor', 'هيستوري بارلور', '#424142', 'b', '18100'],
  ['44201-tx03', 'Volukus Marble', 'رخام فولوكوس', '#c5c3c2', 'b', '44201'],
].forEach(r => FINISHES.push(yas(...r)));
export const GROUPS = { board: ['Board', 'ألواح'], wood: ['Wood look', 'مظهر الخشب'], paint: ['Painted', 'مدهون'], fabric: ['Fabric', 'قماش'], leather: ['Leather', 'جلد'], stone: ['Stone', 'حجر'], metal: ['Metal', 'معدن'] };
/** what a sofa, a table top or a leg can be made of; boards, woods and paints are the FINISHES above. `tex` is how it is drawn, `img` a photo of the real material (`cm` wide) uploaded in Bonsai */
export const MATERIALS = [
  ['linen', 'Linen sand', 'كتان رملي', '#d2c3a8', 'fabric', 'linen'], ['linensage', 'Linen sage', 'كتان أخضر مريمي', '#9caa94', 'fabric', 'linen'], ['linenmist', 'Linen mist', 'كتان ضبابي', '#a3b1b5', 'fabric', 'linen'], ['charcoal', 'Charcoal weave', 'نسيج فحمي', '#4a4b4c', 'fabric', 'plain'],
  ['boucle', 'Bouclé cream', 'بوكليه كريمي', '#e6dece', 'fabric', 'boucle'], ['velvetgreen', 'Velvet forest', 'مخمل أخضر غامق', '#34513f', 'fabric', 'velvet'], ['velvetrose', 'Velvet rose', 'مخمل وردي', '#b9786f', 'fabric', 'velvet'], ['velvetnavy', 'Velvet navy', 'مخمل كحلي', '#2f415a', 'fabric', 'velvet'], ['clay', 'Clay weave', 'نسيج طيني', '#b0694e', 'fabric', 'plain'],
  ['cognac', 'Leather cognac', 'جلد كونياك', '#95572f', 'leather', 'leather'], ['leatherblack', 'Leather black', 'جلد أسود', '#2a2725', 'leather', 'leather'], ['leathersand', 'Leather sand', 'جلد رملي', '#c4a98a', 'leather', 'leather'],
  ['marble', 'White marble', 'رخام أبيض', '#ece8e0', 'stone', 'stone'], ['travertine', 'Travertine', 'ترافرتين', '#d8c7ab', 'stone', 'stone'], ['greenmarble', 'Green marble', 'رخام أخضر', '#43564b', 'stone', 'stone'], ['blackgranite', 'Black granite', 'جرانيت أسود', '#2c2d2c', 'stone', 'stone'],
  ['metalblack', 'Black metal', 'معدن أسود', '#2b2926', 'metal', 'metal'], ['brass', 'Brass', 'نحاس', '#c4a26c', 'metal', 'metal'], ['steel', 'Brushed steel', 'فولاذ مصقول', '#c6c7c6', 'metal', 'metal'], ['bronze', 'Bronze', 'برونز', '#6f5a41', 'metal', 'metal'],
].map(([id, en, ar, hex, group, tex]) => ({ id, n: [en, ar], hex, group, tex }));
/** any material by id: a colour of the shop or one of MATERIALS; null when nobody knows it */
export const material = id => FINISHES.find(f => f.id === id) || MATERIALS.find(f => f.id === id) || null;
/** the materials of these kinds that can be chosen now */
export const materialsOf = groups => [...MATERIALS, ...FINISHES].filter(f => !f.off && groups.includes(f.group));
export const STYLES = { even: ['Even', 'متساوٍ'], offset: ['Offset', 'متبادل'], rhythm: ['Rhythm', 'إيقاع'], stepped: ['Stepped', 'متدرّج'] };
export const INSIDES = { h: ['Hanging', 'تعليق'], s: ['Shelves', 'رفوف'], m: ['Drawers and hanging', 'أدراج وتعليق'] };
export const CELLS = { o: ['Open', 'مفتوح'], d: ['Door', 'باب'], w: ['Drawer', 'درج'] };
export const finish = id => FINISHES.find(f => f.id === id) || FINISHES[0];
/** the finishes to choose from; one that is switched off in Bonsai still draws a design made with it earlier */
export const shown = () => FINISHES.filter(f => !f.off);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const int = (v, d) => (Number.isFinite(+v) && v !== '' && v !== null ? Math.round(+v) : d);
const isWardrobe = d => d.k === 'wardrobe';
/** how many columns / rows a size allows */
export const colRange = d => { const [a, b] = PIECES[d.k].col; const lo = Math.max(1, Math.ceil(d.w / b)); return [lo, Math.max(lo, Math.floor(d.w / a))]; };
export const rowRange = d => { if (isWardrobe(d)) return [1, 1]; const [a, b] = PIECES[d.k].row; const lo = Math.max(1, Math.ceil(d.h / b)); return [lo, Math.max(lo, Math.floor(d.h / a))]; };

/** any input -> a design the factory can make. Keeps the filling of the compartments that still exist. */
export function normal(x) {
  const k = PIECES[x && x.k] ? x.k : 'bookcase', P = PIECES[k], o = { k };
  o.w = clamp(int(x.w, P.w[0]), ...P.w); o.h = clamp(int(x.h, P.h[0]), ...P.h); o.d = P.d.includes(int(x.d)) ? int(x.d) : P.d[Math.min(1, P.d.length - 1)];
  o.c = clamp(int(x.c, 1), ...colRange(o)); o.r = clamp(int(x.r, 1), ...rowRange(o));
  o.s = STYLES[x.s] && !isWardrobe(o) ? x.s : 'even'; o.q = finish(x.q).id; o.b = int(x.b, 1) ? 1 : 0; o.g = x.g === 'push' ? 'push' : 'bar'; o.l = x.l === 'legs' && !isWardrobe(o) ? 'legs' : 'flat';
  const f = String(x.f || ''), oc = int(x.fc, o.c) || o.c;                     // fc = the column count the filling was written for
  if (isWardrobe(o)) { o.n = int(x.n, 1) ? 1 : 0; o.f = Array.from({ length: o.c }, (_, i) => (INSIDES[f[i]] ? f[i] : 'smh'[i % 3])).join(''); }
  else o.f = Array.from({ length: o.r * o.c }, (_, i) => { const r = Math.floor(i / o.c), c = i % o.c, v = c < oc ? f[r * oc + c] : ''; return CELLS[v] ? v : 'o'; }).join('');
  o.fc = o.c;
  return o;
}
export const change = (d, patch) => normal({ ...d, ...patch, fc: 'f' in patch ? (patch.c || d.c) : d.fc });
export const cycle = (d, i) => { const order = isWardrobe(d) ? 'hsm' : 'odw', a = d.f.split(''); a[i] = order[(order.indexOf(a[i]) + 1) % 3]; return change(d, { f: a.join('') }); };

/* one design <-> one short text: the link, the saved list and the bag all hold this text */
const ORDER = ['k', 'w', 'h', 'd', 'c', 'r', 's', 'q', 'b', 'g', 'l', 'f', 'n'];
export const encode = d => ORDER.map(k => (d[k] === undefined ? '' : d[k])).join('_');
export const decode = t => { const v = String(t || '').split('_').slice(0, ORDER.length), o = {}; ORDER.forEach((k, i) => { if (v[i]) o[k] = v[i]; }); return normal(o); };

/** widths of the compartments of one row, as shares of 1 */
function shares(d, r) {
  const n = d.c; let a = Array(n).fill(1);
  if (n > 1 && d.s === 'offset') { a[0] = 1.5; a[n - 1] = .5; if (r % 2) a.reverse(); }
  if (n > 1 && d.s === 'rhythm') a = a.map((_, i) => [1, 1.6, .8, 1.3][(i + r) % 4]);
  if (n > 1 && d.s === 'stepped') a = a.map((_, i) => 1 + i * .35);
  const t = a.reduce((s, v) => s + v, 0); return a.map(v => v / t);
}
export const T = 1.8;
const LEG = 10;
/** compartments: x from the left, y from the floor, row 0 = bottom */
export function cells(d) {
  const y0 = d.l === 'legs' ? LEG : 0, out = [];
  if (isWardrobe(d)) { const w = d.w / d.c; for (let c = 0; c < d.c; c += 1) out.push({ i: c, r: 0, c, x: c * w, y: 0, w, h: d.h, v: d.f[c] }); return out; }
  const h = (d.h - y0) / d.r;
  for (let r = 0; r < d.r; r += 1) { let x = 0; shares(d, r).forEach((s, c) => { const w = s * d.w; out.push({ i: r * d.c + c, r, c, x, y: y0 + r * h, w, h, v: d.f[r * d.c + c] }); x += w; }); }
  return out;
}
const leaves = w => (w > 60 ? 2 : 1);
const fronts = h => Math.max(1, Math.round(h / 24));
/* inside of a wardrobe column: where the boards go, from the floor */
export const topBox = d => (isWardrobe(d) && d.h >= 220 ? d.h - 205 : 0);
function inside(d, v) {
  const top = d.h - topBox(d);
  if (v === 's') { const n = Math.max(3, Math.round(top / 38)); return { shelves: Array.from({ length: n - 1 }, (_, i) => ((i + 1) * top) / n), drawers: 0, rail: 0 }; }
  if (v === 'm') return { shelves: [62], drawers: 3, rail: top - 8 };
  return { shelves: [34], drawers: 0, rail: top - 8 };
}

/** every board of the piece. role: body, back, door, drawer, handle, rail, leg. `cell` = the compartment it belongs to. */
export function boards(d) {
  const out = [], add = (role, x, y, z, w, h, dp, more) => out.push({ role, x, y, z, w, h, d: dp, ...more });
  const cs = cells(d), y0 = d.l === 'legs' ? LEG : 0, bar = d.g === 'bar';
  add('body', 0, y0, 0, d.w, T, d.d); add('body', 0, d.h - T, 0, d.w, T, d.d);
  if (d.b) add('back', .2, y0 + .2, 0, d.w - .4, d.h - y0 - .4, .6);
  if (d.l === 'legs') [[4, 4], [d.w - 8, 4], [4, d.d - 8], [d.w - 8, d.d - 8]].concat(d.w > 160 ? [[d.w / 2 - 2, 4], [d.w / 2 - 2, d.d - 8]] : []).forEach(([x, z]) => add('leg', x, 0, z, 4, LEG, 4));
  const front = (c, y, h) => { const n = leaves(c.w), lw = c.w / n; for (let i = 0; i < n; i += 1) { const left = n === 2 ? i === 0 : true; const x = c.x + i * lw;
    add('door', x + .2, y + .2, d.d, lw - .4, h - .4, T, { cell: c.i, hinge: left ? 'l' : 'r', wood: 1 });
    if (bar) { const l = Math.min(h * .35, 32); add('handle', left ? x + lw - 4.5 : x + 3, y + (h > 120 ? h * .48 - l / 2 : h / 2 - l / 2), d.d + T, 1.4, l, 2.2, { cell: c.i, hinge: left ? 'l' : 'r', of: [x + .2, lw - .4] }); } } };
  const drawer = (c, y, h, n) => { for (let i = 0; i < n; i += 1) { const hh = h / n; add('drawer', c.x + .2, y + i * hh + .2, d.d, c.w - .4, hh - .4, T, { cell: c.i }); if (bar) { const l = Math.min(c.w * .35, 32); add('handle', c.x + c.w / 2 - l / 2, y + i * hh + hh - 5, d.d + T, l, 1.4, 2.2, { cell: c.i }); } } };
  cs.forEach(c => { if (c.c > 0) add('body', c.x - T / 2, c.y, 0, T, c.h, d.d); if (c.c === 0 && c.r > 0) add('body', 0, c.y - T / 2, 0, d.w, T, d.d); });
  add('body', 0, y0, 0, T, d.h - y0, d.d); add('body', d.w - T, y0, 0, T, d.h - y0, d.d);
  if (isWardrobe(d)) {
    const tb = topBox(d);
    cs.forEach(c => {
      const s = inside(d, c.v); if (tb) add('body', c.x, d.h - tb, 0, c.w, T, d.d - 1);
      s.shelves.forEach(y => add('body', c.x, y, .6, c.w, T, d.d - 3));
      if (s.rail) add('rail', c.x + T, s.rail, d.d / 2, c.w - 2 * T, 2, 2);
      for (let i = 0; i < s.drawers; i += 1) add('drawer', c.x + T, 3 + i * 19.6, d.d - 5, c.w - 2 * T, 19, T, { cell: c.i, inner: 1 });
      if (d.n) { front(c, 0, d.h - tb); if (tb) front(c, d.h - tb, tb); }
    });
  } else cs.forEach(c => { if (c.v === 'd') front(c, c.y, c.h); if (c.v === 'w') drawer(c, c.y, c.h, fronts(c.h)); });
  return out;
}

/** the design as Bonsai sections. `types` = ids of the product types that exist in Bonsai; until a Bloom type is there, the closest standard type prices it. */
export function sections(d, types = []) {
  const f = finish(d.q), name = PIECES[d.k].n[0], own = types.includes(PIECES[d.k].type) ? PIECES[d.k].type : '';
  const mk = (fallback, tag, w, h, x) => ({ name: `${name} ${tag}`, product_type: own || fallback, width_mm: Math.round(w * 10), height_mm: Math.round(h * 10), depth_mm: d.d * 10,
    doors: 0, drawers: 0, shelves: 0, rails: 0, partitions: 0, carcass_id: f.body, door_id: f.front, back_id: d.b ? 'mat-back-6' : '', ...x });
  if (isWardrobe(d)) return cells(d).map(c => { const s = inside(d, c.v), tb = topBox(d) ? 1 : 0; return mk('closet', `column ${c.c + 1}`, c.w, d.h, { doors: d.n ? leaves(c.w) : 0, drawers: s.drawers, shelves: s.shelves.length + tb, rails: s.rail ? 1 : 0 }); });
  // each column is split by what closes it, because a door or a drawer front is priced over the full height or width of its section
  const out = [], cs = cells(d);
  for (let c = 0; c < d.c; c += 1) {
    const mine = cs.filter(x => x.c === c), w = mine.reduce((s, x) => s + x.w, 0) / mine.length;
    [['o', 'storage', 'open'], ['d', 'storage', 'doors'], ['w', 'tv_unit', 'drawers']].forEach(([v, type, tag]) => {
      const part = mine.filter(x => x.v === v); if (!part.length) return;
      const h = part.reduce((s, x) => s + x.h, 0);
      out.push(mk(type, `column ${c + 1} ${tag}`, Math.max(20, w), h, { shelves: part.length - 1, doors: v === 'd' ? leaves(w) : 0, drawers: v === 'w' ? part.length * fronts(part[0].h) : 0 }));
    });
  }
  return out;
}
export const selection = (list, types) => ({ sections: list.flatMap(d => sections(d, types)), opts: {} });

export const sizeText = d => `${d.w} × ${d.h} × ${d.d}`;
export const titleOf = (d, L) => (L ? `${PIECES[d.k].n[1]}، ${finish(d.q).n[1]}` : `${PIECES[d.k].n[0]}, ${finish(d.q).n[0]}`);
/** the whole specification in words: what staff read on the lead */
export function spec(d) {
  const cs = cells(d), n = v => cs.filter(c => c.v === v).length, f = finish(d.q);
  const fill = isWardrobe(d) ? cs.map(c => INSIDES[c.v][0]).join(' | ') + (d.n ? ', with doors' : ', no doors') : `${n('o')} open, ${n('d')} with door, ${n('w')} with drawers`;
  return `${PIECES[d.k].n[0]} ${sizeText(d)} cm, ${f.n[0]} (${GROUPS[f.group][0]}), ${d.c} columns${isWardrobe(d) ? '' : ` x ${d.r} rows, ${STYLES[d.s][0]}`}, ${fill}, back panel ${d.b ? 'yes' : 'no'}, handles ${d.g}${d.l === 'legs' ? ', on legs' : ''} [${encode(d)}]`;
}

/* Ready starting points for the collection. Each opens in the designer. */
const P = (id, k, w, h, d, c, r, s, q, f, more = {}) => ({ id, design: normal({ k, w, h, d, c, r, s, q, f, ...more }) });
export const PRESETS = [
  P('w1', 'wardrobe', 240, 250, 60, 3, 1, 'even', 'mist', 'msh'), P('w2', 'wardrobe', 180, 215, 60, 2, 1, 'even', 'oak', 'hs'),
  P('w3', 'wardrobe', 320, 270, 60, 4, 1, 'even', 'sand', 'mshh'), P('w4', 'wardrobe', 270, 240, 60, 3, 1, 'even', 'walnut', 'shm', { n: 0 }),
  P('b1', 'bookcase', 120, 210, 32, 3, 6, 'offset', 'sage', 'dodooooodoooodoodo'), P('b2', 'bookcase', 90, 200, 32, 2, 5, 'even', 'oak', 'ddoooooooo'),
  P('b3', 'bookcase', 240, 230, 32, 5, 6, 'rhythm', 'apricot', 'ddoddooooooodoooooodooooooodoo'), P('b4', 'bookcase', 160, 240, 32, 4, 6, 'stepped', 'white', 'wwwwoooooodoooooodoooooo'),
  P('s1', 'sideboard', 200, 78, 40, 4, 2, 'even', 'forest', 'wddwwddw', { l: 'legs' }), P('s2', 'sideboard', 160, 80, 40, 3, 2, 'offset', 'white', 'dodood'),
  P('v1', 'wall', 280, 230, 32, 5, 5, 'rhythm', 'navy', 'dddddooooodoodoooooooooo'), P('v2', 'wall', 220, 210, 40, 4, 5, 'offset', 'oak', 'ddddoooodoodoooooooo'),
  P('t1', 'tv', 220, 52, 40, 4, 2, 'offset', 'graphite', 'dwwdoooo', { l: 'legs' }), P('t2', 'tv', 180, 45, 40, 3, 1, 'even', 'walnut', 'dod'),
  P('c1', 'chest', 160, 78, 50, 2, 3, 'even', 'rose', 'wwwwww'), P('c2', 'chest', 90, 110, 50, 1, 4, 'even', 'grey', 'wwww'),
  P('n1', 'bedside', 50, 55, 40, 1, 2, 'even', 'sand', 'wo', { l: 'legs' }), P('n2', 'bedside', 45, 50, 32, 1, 2, 'even', 'walnut', 'ww'),
];
export const preset = id => PRESETS.find(p => p.id === id) || null;

/* ---- the shop as it is written in Bonsai (./live.js): the same objects are filled again ---- */
const FIRST = { hex: Object.fromEntries(FINISHES.map(f => [f.id, f.hex])), design: Object.fromEntries(PRESETS.map(p => [p.id, encode(p.design)])) };
/** true while the photo made for this starting point still shows it: same design, same colour value */
export const pictured = (p, q = p.design.q) => FIRST.design[p.id] === encode(p.design) && !!FIRST.hex[q] && FIRST.hex[q] === finish(q).hex;
const TEX = { fabric: 'plain', leather: 'leather', stone: 'stone', metal: 'metal' }, read = f => ({ id: f.id, n: f.n, hex: f.hex, wood: f.g === 'wood', group: f.g, body: f.body, front: f.front, off: !!f.off, tex: f.tex || TEX[f.g] || '', img: f.img || '', cm: Number(f.cm) || 60 });
export function setModel({ finish: fs, piece, preset: ps, material: ms }) {
  if (fs.some(f => !f.off)) { FINISHES.length = 0; fs.forEach(f => FINISHES.push(read(f))); }
  if (Array.isArray(ms) && ms.length) { MATERIALS.length = 0; ms.forEach(f => MATERIALS.push(read(f))); }
  piece.forEach(p => { if (PIECES[p.id]) Object.assign(PIECES[p.id], { n: p.n, p: p.p, w: p.w, h: p.h, d: p.d, off: !!p.off }); });
  if (ps.length) { PRESETS.length = 0; ps.forEach(p => PRESETS.push({ id: p.id, design: decode(p.design), img: p.img || '' })); }
}
