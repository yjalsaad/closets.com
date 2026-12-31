// Kitchens a visitor designs: one small text -> layout, sizes, fronts, wall units, tall units, appliances, worktop, island. Pure, centimetres (no React, no three).
// Kinds: k a kitchen, b base cabinets, w wall cabinets, t tall cabinets, i an island, c a worktop alone. The joinery itself (boards, fronts, shelves) is the one of ./cabinet.
import * as cabinet from './cabinet';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), int = (v, d) => (Number.isFinite(+v) && v !== '' && v !== null && v !== undefined ? Math.round(+v) : d), has = (T, k, d) => (Object.prototype.hasOwnProperty.call(T, k) ? k : d);
const DOOR = ['Doors', 'أبواب'], SLIDE = ['Sliding doors', 'أبواب منزلقة'], GLASS = ['Glass doors', 'أبواب زجاج'], GSLIDE = ['Sliding glass', 'زجاج منزلق'], OPEN = ['Open', 'مفتوح'];
const FR = { door: DOOR, draw: ['Drawers', 'أدراج'], mix: ['Drawer above, doors below', 'درج فوق وأبواب تحت'], slide: SLIDE, open: OPEN }, UPS = { door: DOOR, slide: SLIDE, glass: GLASS, gslide: GSLIDE, open: OPEN, shelf: ['Floating shelves', 'رفوف معلّقة'], none: ['None', 'بدون'] }, TF = { door: DOOR, slide: SLIDE, glass: GLASS, gslide: GSLIDE, open: OPEN };
const FC = { flat: ['Flat', 'أملس'], frame: ['Framed', 'بإطار'], flute: ['Fluted', 'مضلّع'], slat: ['Slatted', 'شرائح'] }, HD = { bar: ['Bar', 'مقبض طويل'], knob: ['Knob', 'مقبض دائري'], edge: ['Full length', 'بطول الواجهة'], cut: ['No handle', 'بدون مقبض'] }, LAY = { i: ['One wall', 'جدار واحد'], l: ['Corner', 'زاوية'], u: ['Three walls', 'ثلاثة جدران'] }, TU = { pantry: ['Pantry', 'مؤونة'], oven: ['Oven', 'فرن'], fridge: ['Fridge', 'ثلاجة'], both: ['Fridge and oven', 'ثلاجة وفرن'] };
const HOOD = { built: ['Built in', 'مدمج'], chim: ['Chimney', 'مدخنة'], none: ['None', 'بدون'] }, SP = { none: ['None', 'بدون'], low: ['Low edge', 'حافة منخفضة'], full: ['Full height', 'كامل الارتفاع'] }, KINDS = { k: 1, b: 1, w: 1, t: 1, i: 1, c: 1 };
const N = { walls: ['Your kitchen, wall by wall', 'مطبخك، جدارًا جدارًا'], below: ['Below', 'في الأسفل'], above: ['On the wall', 'على الجدار'], ifr: ['Island fronts', 'واجهات الجزيرة'], map: ['Draw it yourself', 'ارسمها بنفسك'], cols: ['Fronts, left to right', 'الواجهات من اليسار'], ds: ['Sliding doors', 'عدد الأبواب المنزلقة'], lay: ['Layout', 'التوزيع'], fr: ['Lower cabinets', 'الخزائن السفلية'], frn: ['Fronts', 'الواجهات'], up: ['Wall cabinets', 'الخزائن العلوية'], tall: ['Tall cabinets', 'الخزائن الطويلة'], tu: ['Inside the tall cabinets', 'محتوى الخزائن الطويلة'], fc: ['Front style', 'شكل الواجهة'], hd: ['Handles', 'المقابض'], w: ['Width', 'العرض'], d: ['Depth', 'العمق'], dp: ['Depth of the room', 'عمق الغرفة'], h: ['Height', 'الارتفاع'], ch: ['Worktop height', 'ارتفاع سطح العمل'], uh: ['Wall cabinet height', 'ارتفاع الخزائن العلوية'], uh1: ['Height', 'الارتفاع'], n: ['Columns', 'الأعمدة'],
  tt: ['Worktop thickness', 'سماكة السطح'], sp: ['Wall behind the worktop', 'الجدار خلف السطح'], wf: ['Worktop down to the floor', 'السطح ممتد إلى الأرض'], sink: ['Sink', 'حوض'], hob: ['Hob', 'موقد'], oven: ['Oven under the hob', 'فرن تحت الموقد'], dw: ['Dishwasher', 'غسالة صحون'], hood: ['Hood', 'شفاط'], isl: ['Island', 'جزيرة'], st: ['Stools', 'كراسي مرتفعة'], lit: ['Lighting', 'إضاءة'], see: ['Show the inside', 'أظهر الداخل'], fill: ['Show it filled', 'أظهرها ممتلئة'], sc: ['Soft closing', 'إغلاق هادئ'], bin: ['Pull-out bin', 'سلة مهملات منزلقة'], cut: ['Cutlery tray', 'منظّم أدوات المائدة'], crn: ['Corner pull-out', 'رف زاوية منزلق'], whole: ['Total height', 'الارتفاع الكلي'] };
const SWITCH = ['sink', 'hob', 'oven', 'dw', 'wf', 'isl', 'lit', 'see', 'fill', 'sc', 'bin', 'cut', 'crn'], ORDER = ['kind', 'w', 'h', 'd', 'lay', 'ch', 'uh', 'n', 'fr', 'up', 'tall', 'tu', 'fc', 'hd', 'hood', 'tt', 'sp', 'st', ...SWITCH, 'ds', 'map'];
/* kind w h d lay ch uh n fr up tall tu fc hd hood tt sp st + the switches in their order */
const FIRST = { 'kitchen-cabinets': 'k.380.230.300.l.90.75.0.mix.door.2.both.flat.cut.built.3.full.0.1.1.1.1.0.0.1.0.1.1.0.1.1', 'base-cabinets': 'b.240.90.62.i.90.75.4.mix.none.0.pantry.frame.bar.none.3.low.0.1.0.0.0.0.0.0.0.1.1.0.1.0', 'wall-cabinets': 'w.240.230.35.i.90.75.4.door.door.0.pantry.frame.bar.none.3.none.0.0.0.0.0.0.0.1.0.1.1.0.0.0', 'tall-cabinets': 't.180.230.62.i.90.75.3.door.none.3.both.flat.bar.none.3.none.0.0.0.0.0.0.0.0.0.1.1.0.0.0',
  'kitchen-islands': 'i.220.90.95.i.90.75.0.draw.none.0.pantry.flat.cut.none.4.none.3.0.0.0.0.1.0.0.0.1.1.0.1.0', 'pantry-units': 't.120.230.62.i.90.75.2.door.none.2.pantry.frame.knob.none.3.none.0.0.0.0.0.0.0.1.1.1.1.0.0.0', 'kitchen-countertops': 'c.300.90.64.i.90.75.0.door.none.0.pantry.flat.cut.none.3.low.0.1.1.0.0.0.0.0.0.0.0.0.0.0' };
const B = 62, GAP = 55, W0 = 145, room = o => (o.kind === 'k' || o.kind === 'c') && o.lay !== 'i', total = o => (o.kind === 't' ? o.h : o.kind === 'w' ? W0 + o.uh : o.kind === 'k' ? o.ch + GAP + o.uh : o.ch), topD = o => (room(o) || o.kind === 'k' ? B : o.d);
export const range = o => ({ k: { w: [o.lay === 'i' ? 180 : o.lay === 'l' ? 200 : 260, 700], ...(o.lay === 'i' ? {} : { d: [160, 600] }), ch: [80, 100], uh: [40, 110], tt: [2, 8] }, b: { w: [40, 480], d: [45, 75], ch: [70, 100], tt: [2, 8] }, w: { w: [40, 480], d: [28, 45], uh: [35, 110] }, t: { w: [45, 360], d: [45, 70], h: [180, 300] }, i: { w: [90, 400], d: [60, 140], ch: [80, 110], tt: [2, 12] }, c: { w: [o.lay === 'i' ? 60 : o.lay === 'l' ? 200 : 260, 700], d: o.lay === 'i' ? [40, 130] : [160, 600], ch: [80, 100], tt: [2, 8] } }[o.kind]);
const cols = o => [Math.max(1, Math.ceil(o.w / 110)), Math.max(1, Math.floor(o.w / (o.kind === 'b' && o.map && /[kmcv]/.test(o.map) ? 45 : 30)))], wings = o => (o.lay === 'i' ? 0 : o.lay === 'l' ? 1 : 2), aisle = 105, idep = 90, mostTall = o => (o.lay === 'u' ? clamp(Math.floor((o.d - B - 60) / 60), 0, 2) : clamp(Math.floor((o.w - wings(o) * B - 150) / 60), 0, 3)), stools = o => clamp(Math.floor((o.kind === 'i' ? o.w : islandW(o)) / 55), 0, 6);
const islandW = o => clamp(o.w - wings(o) * B - (o.lay === 'i' ? 60 : wings(o) * 100), 90, 280), fronted = o => !['w', 'c'].includes(o.kind) || (o.kind === 'w' && !['open', 'shelf'].includes(o.up)), looks = o => ['open', 'glass', 'gslide', 'shelf'].includes(o.up) || o.fr === 'open' || !!o.see || (o.kind === 'k' && /[oghl]/.test(o.map));
/* drawn by hand: one letter for each column of a straight run */
const LET = { d: 'door', w: 'draw', x: 'mix', s: 'slide', g: 'glass', h: 'gslide', o: 'open' }, TEL = Object.fromEntries(Object.entries(LET).map(([a, b]) => [b, a])), PEN = { b: 'dwxsokmcv', w: 'dsgho', t: 'dsghoef' }, pens = o => (o.kind === 'b' || (o.kind === 'w' && o.up !== 'shelf') || (o.kind === 't' && (o.tu === 'pantry' || o.map)) ? PEN[o.kind] : ''), faces = o => (o.map ? [...o.map].map(k => LET[k]) : Array.from({ length: o.n }, () => (o.kind === 'b' ? o.fr : o.up)));
const isSlide = k => k === 'slide' || k === 'gslide', span = o => (pens(o) ? (o.w / o.n) * faces(o).filter(isSlide).length : o.w), slidy = o => (pens(o) ? faces(o).some(isSlide) : o.kind === 'i' && o.fr === 'slide'), most1 = o => clamp(Math.floor(span(o) / 40), 1, 10);
/* [BLOOM-KITCHEN-DRAW 2026-12-31] a whole kitchen drawn by hand, wall by wall, as a person sees it standing in the room: left to right. One letter for each column below and one above.
   map = back wall - left wall - right wall, each "below_above". A tall unit is drawn below and takes the whole column. */
const LOWS = { d: DOOR, w: FR.draw, x: FR.mix, s: SLIDE, o: OPEN, k: N.sink, m: N.dw, c: N.hob, v: ['Hob with oven', 'موقد مع فرن'], n: ['Empty space', 'مساحة فارغة'] }, TALLS = { p: TU.pantry, e: ['Oven tower', 'عمود الأفران'], f: TU.fridge }, HIGHS = { d: DOOR, s: SLIDE, g: GLASS, h: GSLIDE, o: OPEN, l: UPS.shelf, u: N.hood, n: ['Nothing', 'لا شيء'] }, BELOW = { ...LOWS, ...TALLS };
const WALLS = { b: ['Back wall', 'الجدار الخلفي'], l: ['Left wall', 'الجدار الأيسر'], r: ['Right wall', 'الجدار الأيمن'] }, HIGH = { d: 'door', s: 'slide', g: 'glass', h: 'gslide', o: 'open' }, isTall = k => k in TALLS, appl = k => 'kmcvpef'.includes(k), appl2 = t => /[kmcvef]/.test(t);
const wallIds = o => (o.lay === 'i' ? ['b'] : o.lay === 'l' ? ['b', 'l'] : ['b', 'l', 'r']), wallLen = (o, id) => (id === 'b' ? o.w - wings(o) * B : o.d - B), colsOf = (o, id) => { const L = wallLen(o, id); return [Math.max(1, Math.ceil(L / 90)), Math.max(1, Math.floor(L / 50))]; };
/** the walls of a drawn kitchen: { id, low, up }, both as they are read from the left */
export const walls = o => (o.map && o.kind === 'k' ? o.map.split('-').map((t, i) => { const [low, up] = t.split('_'); return { id: wallIds(o)[i], low, up }; }) : []);
const join = list => list.map(w => `${w.low}_${w.up}`).join('-');
/** a wall with another number of columns: a plain column goes before an appliance does, and the corner stays where it is */
function fit(w, n) {
  const L = [...w.low], U = [...w.up], end = w.id === 'l' ? 0 : -1;
  while (L.length < n) { const i = end ? L.length : 0; L.splice(i, 0, 'd'); U.splice(i, 0, U[end ? U.length - 1 : 0] === 'n' ? 'n' : 'd'); }
  while (L.length > n) { let i = end ? L.length - 1 : 0; const plain = L.map((k, j) => (appl(k) || U[j] === 'u' ? -1 : j)).filter(j => j >= 0); if (plain.length) i = end ? plain[plain.length - 1] : plain[0]; L.splice(i, 1); U.splice(i, 1); }
  return { id: w.id, low: L.join(''), up: U.join('') };
}
/* [BLOOM-KITCHEN-TAP 2027-01-01] a straight run has its sink, hob, oven tower and fridge as letters too, so each can be tapped, changed and moved. An older design keeps them where they always stood */
const NAMES = { ...LOWS, ...TALLS, g: GLASS, h: GSLIDE }, roomy = o => o.w / o.n >= 45, flags = t => ({ sink: /k/.test(t) ? 1 : 0, dw: /m/.test(t) ? 1 : 0, hob: /[cv]/.test(t) ? 1 : 0, oven: /v/.test(t) ? 1 : 0 }), tuOf = t => (t.includes('e') ? (t.includes('f') ? 'both' : 'oven') : t.includes('f') ? 'fridge' : 'pantry'), WHAT = { k: 'sink', m: 'dw', c: 'hob', v: 'oven' };
/** where the quick choices put the sink, the dishwasher and the hob: n columns at the back, ns at the side */
function spots(o, n, ns = 1) {
  const back = {}, ret = {}, ownHob = o.lay !== 'i', si = ownHob ? Math.floor(n / 2) : Math.min(n - 1, Math.floor(n * (o.hob ? .3 : .5))); let hi = ownHob ? Math.floor(ns / 2) : Math.min(n - 1, Math.floor(n * (o.sink ? .72 : .5))); if (!ownHob && o.sink && hi === si) hi = Math.min(n - 1, si + 1);
  if (o.sink) { back[si] = 'sink'; if (o.dw) { const j = si > 0 ? si - 1 : si + 1; if (j < n && j !== hi) back[j] = 'dw'; else if (si + 1 < n && (ownHob || si + 1 !== hi)) back[si + 1] = 'dw'; } } if (o.hob) (ownHob ? ret : back)[hi] = o.oven ? 'oven' : 'hob';
  return { si, hi, back, ret, ownHob };
}
/** the letters of a straight run as it is drawn now */
function marks(o) {
  if (o.map) { if (o.kind !== 'b' || appl2(o.map) || !roomy(o)) return [...o.map]; } const at = o.map ? [...o.map] : Array(o.n).fill(TEL[o.kind === 'b' ? o.fr : o.up]);
  if (o.kind === 'b' && roomy(o)) Object.entries(spots(o, o.n).back).forEach(([i, k]) => { at[i] = { sink: 'k', dw: 'm', hob: 'c', oven: 'v' }[k]; });
  if (o.kind === 't' && o.tu !== 'pantry') { at[0] = o.tu === 'fridge' ? 'f' : 'e'; if (o.tu === 'both') at[1] = 'f'; } return at;
}
const letters = (t, T) => typeof t === 'string' && t.length > 0 && [...t].every(k => Object.prototype.hasOwnProperty.call(T, k));
/** the kitchen of the quick choices as a drawing, to go on from */
function trace(o) {
  const low = TEL[o.fr], up = { door: 'd', slide: 's', glass: 'g', gslide: 'h', open: 'o', shelf: 'l', none: 'n' }[o.up], ids = wallIds(o), own = o.lay !== 'i';
  const list = ids.map(id => { const [a, b] = colsOf(o, id), n = clamp(Math.round(wallLen(o, id) / 60), a, b); return { L: Array(n).fill(low), U: Array(n).fill(up), n }; }), back = list[0], side = list[list.length - 1], tallAt = o.lay === 'u' ? side : back, kinds = o.tu === 'both' ? ['e', 'f', 'p'] : [{ oven: 'e', fridge: 'f', pantry: 'p' }[o.tu], 'p', 'p'], t = Math.min(o.tall, tallAt.n - 1);
  const free = back.n - (tallAt === back ? t : 0), si = o.sink ? Math.min(free - 1, Math.floor(free * (o.hob && !own ? .3 : .5))) : -1; if (o.sink) back.L[si] = 'k';
  if (o.hob) { const w = own ? side : back, f = own ? side.n - (tallAt === side ? t : 0) : free; let i = Math.min(f - 1, Math.floor(f * (own || !o.sink ? .5 : .72))); if (!own && i === si) i = Math.min(f - 1, si + 1); if (own && o.lay === 'l') i = w.n - 1 - i; if (w.L[i] !== 'k') { w.L[i] = o.oven ? 'v' : 'c'; if (o.hood !== 'none') w.U[i] = 'u'; } }
  if (o.sink && o.dw) { const i = [si - 1, si + 1].find(j => j >= 0 && j < free && !appl(back.L[j])); if (i !== undefined) back.L[i] = 'm'; }
  for (let i = 0; i < t; i++) tallAt.L[tallAt.n - t + i] = kinds[i];
  return join(list.map(w => ({ low: w.L.join(''), up: w.U.join('') })));
}
/** any text -> the walls of this kitchen, or '' */
function drawing(o, t) {
  if (typeof t !== 'string' || !t.includes('_')) return ''; const given = t.split('-').map(x => x.split('_'));
  const out = wallIds(o).map((id, i) => { const [low, up] = given[i] || [], [a, b] = colsOf(o, id), ok = letters(low, BELOW) && letters(up, HIGHS) && low.length === up.length, w = ok ? { id, low, up } : { id, low: 'd', up: 'd' }; return fit(w, ok ? clamp(low.length, a, b) : clamp(Math.round(wallLen(o, id) / 60), a, b)); });
  return out.every(w => /^n*$/.test(w.low + w.up)) ? '' : join(out);
}
/** any text or object -> a kitchen the workshop can make */
export function normal(x) {
  let v = x || {}; if (typeof x === 'string') { const t = x.split('.'); v = Object.fromEntries(ORDER.map((k, i) => [k, t[i]])); }
  const o = { kind: has(KINDS, v.kind, 'k') }, { kind } = o, on = k => (int(v[k], 0) ? 1 : 0), k = kind === 'k'; o.lay = k || kind === 'c' ? has(LAY, v.lay, 'i') : 'i';
  const D = { k: [380, 230, 300], b: [240, 90, 62], w: [240, 230, 35], t: [180, 230, 62], i: [220, 90, 95], c: [300, 90, 64] }[kind], r = range(o), put = (n, d) => { o[n] = r[n] ? clamp(int(v[n], d), ...r[n]) : d; }; put('w', D[0]); put('h', 230); put('d', D[2]); put('ch', 90); put('uh', 75); put('tt', 3); if (kind === 'c' && o.lay !== 'i') o.d = clamp(int(v.d, 260), ...r.d);
  o.n = 'bwt'.includes(kind) ? clamp(int(v.n, Math.round(o.w / 60)), ...cols(o)) : 0; o.fr = 'kbi'.includes(kind) ? has(FR, v.fr, 'door') : 'door'; o.up = k ? has(UPS, v.up, 'door') : kind === 'w' ? has({ ...UPS, none: undefined }, v.up === 'none' ? 'door' : v.up, 'door') : kind === 't' ? has(TF, v.up, 'door') : 'none';
  o.tall = k ? clamp(int(v.tall, 0), 0, mostTall(o)) : 0; o.tu = kind === 't' || o.tall ? has(TU, v.tu, 'pantry') : 'pantry'; if (o.tu === 'both' && (kind === 't' ? o.n : o.tall) < 2) o.tu = 'fridge'; o.fc = kind === 'c' ? 'flat' : has(FC, v.fc, 'flat'); o.hd = kind === 'c' ? 'cut' : has(HD, v.hd, 'bar'); o.sp = 'kbc'.includes(kind) ? has(SP, v.sp, 'low') : 'none'; if (o.sp === 'full' && !k) o.sp = 'low';
  SWITCH.forEach(s => { o[s] = on(s); }); const wide = o.w >= (kind === 'i' ? 180 : 150); if ('wt'.includes(kind)) ['sink', 'hob', 'dw', 'wf'].forEach(s => { o[s] = 0; }); if (o.sink && o.hob && !wide) o.hob = 0; if (!'kb'.includes(kind)) { o.oven = 0; o.dw = 0; } if (!o.hob) o.oven = 0; if (o.tall && ['oven', 'both'].includes(o.tu)) o.oven = 0; if (!o.sink || (kind === 'b' && o.n < 3)) o.dw = 0; if (kind === 'b' && o.n < 2) { o.oven = 0; if (o.sink) o.hob = 0; }
  o.hood = k && o.hob ? has(HOOD, v.hood, 'built') : 'none'; o.isl = k && islandW(o) + wings(o) * (B + 60) <= o.w && (o.lay === 'i' || o.d >= B + aisle + idep) ? o.isl : 0; o.st = kind === 'i' || o.isl ? clamp(int(v.st, 0), 0, stools(o)) : 0; if (!('i'.includes(kind) || kind === 'c' || o.isl)) o.wf = 0;
  if (!'kwt'.includes(kind) || (k && ['shelf', 'none'].includes(o.up) && !o.tall)) o.lit = k && o.up === 'shelf' ? o.lit : 0; if (kind === 'c' || (kind === 't' && o.tu !== 'pantry' && o.n < 2)) o.see = 0; if (kind === 'c') { o.fill = 0; o.sc = 0; } if (!'kbi'.includes(kind)) { o.bin = 0; o.cut = 0; } if (!(k && o.lay !== 'i')) o.crn = 0; o.map = typeof v.map === 'string' && v.map && v.map.length === o.n && kind !== 'k' && !(kind === 'w' && o.up === 'shelf') && [...v.map].every(q => (PEN[kind] || '').includes(q)) ? v.map : ''; if (kind === 'b' && o.map && appl2(o.map)) { if (roomy(o)) Object.assign(o, flags(o.map)); else o.map = o.map.replace(/[kmcv]/g, 'd'); } if (kind === 't' && o.map) { if (appl2(o.map)) o.tu = tuOf(o.map); else if (o.tu !== 'pantry') o.map = ''; } if (k) { o.map = drawing(o, v.map); if (o.map) told(o, v); } o.ds = slidy(o) ? clamp(int(v.ds, 0) || Math.max(span(o) < 78 ? 1 : 2, Math.round(span(o) / 90)), 1, most1(o)) : 0; return ORDER.reduce((t, n) => ({ ...t, [n]: o[n] }), {});
}
/** what is drawn says what is in the kitchen */
function told(o, v) {
  const L = walls(o).map(w => w.low).join(''), U = walls(o).map(w => [...w.up].filter((_, i) => !isTall(w.low[i])).join('')).join(''), has1 = (T, k) => ([...k].some(q => T.includes(q)) ? 1 : 0), T = [...L].filter(isTall), one = k => (int(v[k], 0) ? 1 : 0);
  o.sink = has1(L, 'k'); o.dw = has1(L, 'm'); o.hob = has1(L, 'cv'); o.oven = has1(L, 'v'); o.hood = has1(U, 'u') ? (v.hood === 'chim' ? 'chim' : 'built') : 'none'; o.tall = Math.min(T.length, mostTall(o)); o.tu = o.tall ? (T.includes('e') && T.includes('f') && o.tall > 1 ? 'both' : T.includes('f') ? 'fridge' : T.includes('e') ? 'oven' : 'pantry') : 'pantry'; o.lit = has1(U, 'dsghol') ? one('lit') : 0;
}
export const code = o => ORDER.map(k => o[k]).join('.');
export const START = Object.fromEntries(Object.entries(FIRST).map(([id, x]) => [id, code(normal(x))]));
export const change = (o, k, v) => {
  if (o.kind === 'k' && k === 'free') return normal({ ...o, map: v ? trace(o) : '' });
  if (o.kind === 'k' && (k === 'wall' || k === 'cols')) { const [id, x] = String(v).split(':'); return normal({ ...o, map: join(walls(o).map(w => (w.id !== id ? w : k === 'cols' ? fit(w, clamp(int(x, 1), ...colsOf(o, id))) : { id, low: x.split('_')[0], up: x.split('_')[1] }))) }); }
  if (o.kind === 'b' && k === 'map') return normal({ ...o, ...flags(v), map: v });
  if ('bt'.includes(o.kind) && o.map && appl2(o.map)) { let t = [...o.map];   // the appliances stay where the visitor put them
    if (k === (o.kind === 'b' ? 'fr' : 'up')) return normal({ ...o, [k]: v, map: t.map(q => (appl(q) ? q : TEL[v])).join('') });
    if (o.kind === 'b' && ['sink', 'dw', 'hob', 'oven'].includes(k)) {
      if (k === 'oven') t = t.map(q => (v && q === 'c' ? 'v' : !v && q === 'v' ? 'c' : q)); else if (!v) t = t.map(q => ({ sink: 'km', dw: 'm', hob: 'cv' }[k].includes(q) ? 'd' : q));
      else { const s = spots({ ...o, [k]: 1 }, o.n), want = k === 'sink' ? s.si : k === 'hob' ? s.hi : Math.max(0, t.indexOf('k') - 1), j = t.map((q, i) => i).filter(i => !appl(t[i])).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0]; if (j === undefined) return o; t[j] = { sink: 'k', dw: 'm', hob: 'v' }[k]; }
      return normal({ ...o, ...flags(t.join('')), map: t.join('') }); }
  }
  const n = { ...o, [k]: v }; if (k === 'w' && o.n) n.n = Math.max(1, Math.round(v / (o.w / o.n))); if (k === 'w') n.ds = 0; if (k === 'lay') { if (v === 'i') n.d = 64; else if (o.lay === 'i') n.d = 300; if (v === 'u') n.w = Math.max(o.w, 380); } if (k === 'isl' && v) { n.w = Math.max(o.w, o.lay === 'u' ? 420 : o.lay === 'l' ? 330 : 240); if (o.lay !== 'i') n.d = Math.max(o.d, B + aisle + idep + 10); n.st = o.st || 2; } if (k === 'hob' && v) { n.hood = o.hood === 'none' ? 'built' : o.hood; if (o.kind !== 'c') n.oven = 1; } if (k === 'tall' && v > 1 && !o.tall) n.tu = 'both'; if (o.map && o.kind === 'k') { const m = { ...n, w: clamp(n.w, ...range(n).w), d: n.lay === 'i' ? n.d : clamp(n.d, ...range(n).d) }, was = Object.fromEntries(walls(o).map(w => [w.id, w])); n.map = join(wallIds(m).map(id => { const w = was[id], [a, b] = colsOf(m, id); return w ? fit(w, clamp(Math.round((w.low.length * wallLen(m, id)) / wallLen(o, id)), a, b)) : fit({ id, low: 'd', up: 'd' }, clamp(Math.round(wallLen(m, id) / 60), a, b)); })); } else if (o.map) { if (['fr', 'up', 'tu'].includes(k)) n.map = ''; else if (k !== 'map') { const m = normal({ ...n, map: '' }).n; n.map = appl2(o.map) ? fit({ id: 'l', low: o.map, up: 'n'.repeat(o.n) }, m).low : o.map.padEnd(m, o.map[o.n - 1]).slice(0, m); } } return normal(n); };
export const size = o => [o.w, total(o), room(o) ? o.d : o.kind === 'k' && o.isl ? B + aisle + idep : topD(o)];
export const view = o => (o.kind === 'i' ? { yaw: -.5, pitch: .24 } : room(o) ? { yaw: o.lay === 'l' ? .5 : -.14, pitch: o.lay === 'l' ? .24 : .32 } : o.kind === 'k' && o.isl ? { yaw: -.4, pitch: .24 } : { yaw: -.42, pitch: ['b', 'c'].includes(o.kind) ? .24 : .14 });
export const NOTE = null;
const oak = ['#c9a777', 'wood'], nut = ['#77523a', 'wood'], white = ['#efece4', 'paint'], sand = ['#d9cbb1', 'paint'], sage = ['#9caa94', 'paint'], forest = ['#3c4b41', 'paint'], LOOK = { 'kitchen-cabinets': [white, sage, oak], 'base-cabinets': [white, forest, forest], 'wall-cabinets': [white, sage, sage], 'tall-cabinets': [oak, sand, sand], 'kitchen-islands': [oak, nut, nut], 'pantry-units': [oak, sage, sage], 'kitchen-countertops': [white, white, white] };
/** the parts that take a material, with the one it has at the start */
export function parts(o, id) {
  const [b, f, u] = LOOK[id] || LOOK['kitchen-cabinets'], p = (part, [hex, kind]) => ({ part, hex, tex: '', kind }), k = o.kind, two = k === 'k' && (o.map ? walls(o).some(w => (o.lay === 'i' ? /[dsghu]/ : /[dsghuo]/).test(w.up)) : !['none', 'open', 'shelf'].includes(o.up));
  return [k === 'c' ? null : p('front', k === 'w' ? u : f), two ? p('front2', u) : null, k === 'c' ? null : p('body', b), 'wt'.includes(k) ? null : { part: 'top', hex: '#ece8e0', tex: 'stone', kind: 'stone' }, k === 'w' || k === 't' ? null : { part: 'metal', hex: '#2b2926', tex: 'metal', kind: 'metal' }, (k === 'w' || k === 't') && o.hd !== 'cut' ? { part: 'metal', hex: '#2b2926', tex: 'metal', kind: 'metal' } : null, o.st ? { part: 'cover', hex: '#b08a5e', tex: 'leather', kind: 'cover' } : null].filter(Boolean);
}
/** drawn, never chosen: appliances, glass, light, the things inside */
export const fixed = () => [...cabinet.fixed(), { part: 'steel', hex: '#c6c7c6', tex: 'metal', kind: 'metal' }, { part: 'black', hex: '#1d1d1e', tex: '', kind: 'paint' }];
const list = T => Object.keys(T).map(k => [k, T[k]]);
/** the controls, by step */
export function controls(o) {
  const draw = PEN[o.kind] && !(o.kind === 'w' && o.up === 'shelf') ? [{ t: 'map', k: 'map', n: N.map, cols: o.n, rows: 1, wide: o.w, high: o.kind === 't' ? o.h : o.kind === 'w' ? o.uh : o.ch, at: marks(o).join(''), v: [...PEN[o.kind]].filter(q => roomy(o) || !'kmcv'.includes(q)).map(q => [q, NAMES[q]]) }] : [], many = o.ds ? [{ t: 'step', k: 'ds', n: N.ds, r: [1, most1(o)] }] : [], r = range(o), sz = (k, n = N[k]) => ({ t: 'size', k, n, r: r[k] }), pills = (k, T, n = N[k]) => ({ t: 'pills', k, n, v: list(T) }), sw = k => ({ t: 'switch', k, n: N[k] }), st = (k, g) => ({ t: 'step', k, n: N[k], r: g }), k = o.kind, face = [pills('fc', FC), pills('hd', HD)], tops = [pills('sp', k === 'k' ? SP : { none: SP.none, low: SP.low })], fill = looks(o) ? [sw('fill')] : [], both = o.w >= 150 || !o.sink ? [sw('hob')] : [];
  if (k === 'k' && o.map) { const W = walls(o), U = W.map(w => w.up).join(''), pen = (row, T) => Object.keys(T).map(q => [row + q, T[q]]);
    return { shape: [pills('lay', LAY), { t: 'switch', k: 'free', n: N.map }, { t: 'walls', k: 'wall', n: N.walls, pens: [[N.below, pen('low', LOWS)], [N.tall, pen('low', TALLS)], [N.above, pen('up', HIGHS)]], tall: Object.keys(TALLS), high: o.uh, low: o.ch, walls: W.map(w => ({ ...w, n: WALLS[w.id], wide: wallLen(o, w.id), r: colsOf(o, w.id) })) }, sw('isl'), ...(o.isl ? [pills('fr', FR, N.ifr)] : []), ...face], size: [sz('w'), ...(o.lay === 'i' ? [] : [sz('d', N.dp)]), sz('ch'), ...(/[^n]/.test(U) || o.tall ? [sz('uh')] : []), sz('tt')], detail: [...(o.hood !== 'none' ? [pills('hood', { built: HOOD.built, chim: HOOD.chim })] : []), ...tops, ...(o.isl ? [st('st', [0, stools(o)]), sw('wf')] : []), ...(/[dsghol]/.test(U) ? [sw('lit')] : []), sw('see'), ...fill, sw('sc'), sw('bin'), sw('cut'), ...(o.lay === 'i' ? [] : [sw('crn')])] }; }
  if (k === 'k') return { shape: [pills('lay', LAY), { t: 'switch', k: 'free', n: N.map }, pills('fr', FR), pills('up', UPS), ...(mostTall(o) ? [st('tall', [0, mostTall(o)])] : []), ...(o.tall ? [pills('tu', o.tall > 1 ? TU : { pantry: TU.pantry, oven: TU.oven, fridge: TU.fridge })] : []), sw('isl'), ...face], size: [sz('w'), ...(o.lay === 'i' ? [] : [sz('d', N.dp)]), sz('ch'), ...(o.up === 'none' && !o.tall ? [] : [sz('uh')]), sz('tt')], detail: [sw('sink'), ...(o.sink ? [sw('dw')] : []), sw('hob'), ...(o.hob ? [...(o.tall && ['oven', 'both'].includes(o.tu) ? [] : [sw('oven')]), pills('hood', HOOD)] : []), ...tops, ...(o.isl ? [st('st', [0, stools(o)]), sw('wf')] : []), ...(['none'].includes(o.up) && !o.tall ? [] : [sw('lit')]), sw('see'), ...fill, sw('sc'), sw('bin'), sw('cut'), ...(o.lay === 'i' ? [] : [sw('crn')])] };
  if (k === 'b') return { shape: [pills('fr', FR, N.frn), ...draw, ...face], size: [sz('w'), sz('ch'), sz('d'), st('n', cols(o)), ...many, sz('tt')], detail: [sw('sink'), ...both, ...(o.hob && o.n > 1 ? [sw('oven')] : []), ...(o.sink && o.n > 2 ? [sw('dw')] : []), ...tops, sw('see'), ...fill, sw('sc'), sw('bin'), sw('cut')] };
  if (k === 'w') return { shape: [pills('up', { door: DOOR, slide: SLIDE, glass: GLASS, gslide: GSLIDE, open: OPEN, shelf: UPS.shelf }, N.frn), ...draw, ...face], size: [sz('w'), sz('uh', N.uh1), sz('d'), st('n', cols(o)), ...many], detail: [sw('lit'), ...(['open', 'shelf'].includes(o.up) ? [] : [sw('see'), sw('sc')]), ...fill] };
  if (k === 't') return { shape: [pills('tu', o.n > 1 ? TU : { pantry: TU.pantry, oven: TU.oven, fridge: TU.fridge }), pills('up', TF, N.frn), ...draw, ...face], size: [sz('w'), sz('h'), sz('d'), st('n', cols(o)), ...many], detail: [sw('see'), sw('lit'), ...fill, sw('sc')] };
  if (k === 'i') return { shape: [pills('fr', FR, N.frn), ...face, sw('wf')], size: [sz('w'), sz('d'), ...many, sz('ch'), sz('tt')], detail: [st('st', [0, stools(o)]), sw('sink'), ...(o.w >= 180 || !o.sink ? [sw('hob')] : []), sw('see'), ...fill, sw('sc'), sw('bin'), sw('cut')] };
  return { shape: [pills('lay', LAY), ...tops, sw('wf')], size: [sz('w'), sz('d', o.lay === 'i' ? N.d : N.dp), sz('ch'), sz('tt')], detail: [sw('sink'), ...both] };
}
/** [what, how] for the summary, the bag and the staff */
const drawnSpec = o => walls(o).flatMap(w => { const U = [...w.up].filter((_, i) => !isTall(w.low[i])), n = w.low.length, e = Math.round(wallLen(o, w.id) / n), each = [`${n} × ${e} cm: `, `${n} × ${e} سم: `], a = cabinet.told([...w.low], BELOW), b = U.length ? cabinet.told(U, HIGHS) : null, name = T => [`${WALLS[w.id][0]}, ${T[0].toLowerCase()}`, `${WALLS[w.id][1]}، ${T[1]}`]; return [[name(N.below), [each[0] + a[0], each[1] + a[1]]], b && [name(N.above), b]]; });
export const spec = (o, L) => { const yes = ['Yes', 'نعم'], k = o.kind, cm = 1, hand = k === 'k' && o.map;
  return [k === 'k' || k === 'c' ? [N.lay, LAY[o.lay]] : null, [N.w, o.w, cm], k === 't' ? [N.h, o.h, cm] : k === 'w' ? [N.uh1, o.uh, cm] : [N.ch, o.ch, cm], k === 'k' && o.lay === 'i' ? null : [room(o) ? N.dp : N.d, o.d, cm], k === 'k' && (o.up !== 'none' || o.tall || hand) ? [N.uh, o.uh, cm] : null, k === 'k' ? [N.whole, total(o), cm] : null, o.n ? [N.n, o.n] : null, o.ds ? [N.ds, o.ds] : null, o.map && k === 'k' ? null : o.map ? [N.cols, cabinet.told([...o.map], NAMES)] : null, ...(hand ? drawnSpec(o) : []), hand && o.isl ? [N.ifr, FR[o.fr]] : null, 'kbi'.includes(k) && !o.map ? [k === 'k' ? N.fr : N.frn, FR[o.fr]] : null, 'kwt'.includes(k) && !o.map ? [k === 'k' ? N.up : N.frn, UPS[o.up]] : null, o.tall && !hand ? [N.tall, o.tall] : null, (o.tall && !hand) || k === 't' ? [N.tu, TU[o.tu]] : null, fronted(o) ? [N.fc, FC[o.fc]] : null, fronted(o) ? [N.hd, HD[o.hd]] : null,
    'wt'.includes(k) ? null : [N.tt, o.tt, cm], 'kbc'.includes(k) ? [N.sp, SP[o.sp]] : null, o.hood !== 'none' ? [N.hood, HOOD[o.hood]] : null, ...['sink', 'hob', 'oven', 'dw', 'isl'].map(s => (o[s] && !(hand && s !== 'isl') ? [N[s], yes] : null)), o.st ? [N.st, o.st] : null, ...['wf', 'lit', 'sc', 'bin', 'cut', 'crn'].map(s => (o[s] ? [N[s], yes] : null))]
    .filter(Boolean).map(([n, v, u]) => [n[L], Array.isArray(v) ? v[L] : `${v}${u ? (L ? ' سم' : ' cm') : ''}`]); };

/** the blocks to draw, floor at y 0, front towards +z, in the middle of the floor plan */
export function blocks(o) {
  const edge = (o.kind === 'w' || o.kind === 't') && o.hd === 'cut' ? 'dark' : 'metal', [SW, H, SZ] = size(o), K = cabinet.kit({ ...o, span: o.ds ? span(o) : 0, st: 'd', in: 'shelf', sh: o.uh > 85 ? 2 : 1, dn: 3, base: 'plinth', lo: 'same', mid: 'same', edge }, SW, SZ), { out, box, bar, soft, face, things, sliding, run, to, wear } = K, bare = o.kind === 'c', P = 8, top = o.ch - o.tt, ko = { ...o, span: o.ds ? span(o) : 0 }, drawn = pens(o) ? faces(o) : null, own = o.kind !== 'k' && o.map && appl2(o.map) ? [...o.map] : null;
  /* lower cabinets along one wall. `what` = module number -> appliance */
  const base = (side, a, b, D, n, what = {}, own = null) => {
    to(side); const t = 1.8, q = (b - a) / n, z = D - 4; if (bare) { box('i5', [a, b], [P, top], [0, z]); box('dark', [a + 1, b - 1], [0, P], [1, z - 5]); return; }
    box('dark', [a + .5, b - .5], [0, P], [1, z - 5]); box('body', [a, b], [P, P + t], [0, z]); box('body', [a, b], [top - t, top], [0, z]); box('body', [a, b], [P, top], [0, .8]); for (let i = 0; i <= n; i++) { const x = i === n ? b - t : a + i * q; box('body', [x, x + t], [P, top], [0, z]); }
    const front = i => (own ? own[i] : drawn && o.kind === 'b' ? drawn[i] : o.fr), free = i => i < n && !what[i] && front(i) === 'slide';
    for (let i = 0; i < n; i++) {
      const fr = front(i), X = [a + i * q, a + (i + 1) * q], w = X[1] - X[0], w2 = what[i], leaves = (y0, y1) => { const k = Math.max(1, Math.ceil(w / 62)), e = w / k; for (let j = 0; j < k; j++) face([X[0] + j * e, X[0] + (j + 1) * e], [y0, y1], z, k > 1 ? (j % 2 ? -1 : 1) : i % 2 ? -1 : 1); }, H1 = top - P, inner = () => { box('body', [X[0] + t, X[1]], [P + H1 / 2, P + H1 / 2 + t], [1, z - 1]); things(X[0] + t, X[1], P + t, H1 / 2 - t, z - 1); things(X[0] + t, X[1], P + H1 / 2 + t, H1 / 2 - 2 * t, z - 1); };
      if (w2 === 'oven') { face(X, [P, P + H1 - 60], z, 0, 0, 1); box('black', [X[0] + .4, X[1] - .4], [top - 60, top - .4], [z, z + 2]); box('steel', [X[0] + .4, X[1] - .4], [top - 11, top - .4], [z + 2, z + 2.4]); box('steel', [X[0] + 6, X[1] - 6], [top - 16, top - 14.6], [z + 4, z + 5.4]); [X[0] + 8, X[1] - 9].forEach(x => box('steel', [x, x + 1], [top - 15.8, top - 14.8], [z + 2, z + 4])); continue; }
      if (w2 === 'dw') { box('black', [X[0] + .4, X[1] - .4], [top - 2.6, top - .4], [z, z + 1.6]); face(X, [P, top - 2.6], z, 2); continue; }
      if (w2 === 'sink') { if (o.see) inner(); else leaves(P, top); continue; }
      if (fr === 'open') { inner(); continue; }
      if (fr === 'draw' || (w2 === 'hob' && fr !== 'slide')) { [[0, .24], [.24, .62], [.62, 1]].forEach(([f, g]) => face(X, [top - g * H1, top - f * H1], z, 2)); continue; }
      if (fr === 'slide') { if (i && free(i - 1)) continue; let j = i; while (free(j + 1)) j += 1; const G = [X[0] + t, a + (j + 1) * q]; if (o.see) for (let m = i; m <= j; m++) { const c = a + m * q; box('body', [c + t, c + q], [P + H1 / 2, P + H1 / 2 + t], [1, z - 6]); things(c + t, c + q, P + t, H1 / 2 - t, z - 7); things(c + t, c + q, P + H1 / 2 + t, H1 / 2 - 2 * t, z - 7); } if (G[1] - G[0] >= 78) sliding(G, [P + t, top - t], z + 2.6, 'slide'); else leaves(P, top); continue; }
      if (fr === 'mix') { face(X, [top - .24 * H1, top], z, 2); if (o.see) { things(X[0] + t, X[1], P + t, H1 * .7, z - 1); } else leaves(P, top - .24 * H1); continue; }
      if (o.see) inner(); else leaves(P, top);
    }
  };
  const slab = (X, Z) => box('top', X, [top, o.ch], Z);
  const sink = (x, zc) => { box('steel', [x - 25, x + 25], [o.ch, o.ch + .35], [zc - 20, zc + 20]); box('black', [x - 22.5, x + 22.5], [o.ch + .35, o.ch + .5], [zc - 17.5, zc + 17.5]); const z = zc - 24; bar('metal', [x, o.ch, z], [x, o.ch + 28, z], 1.3); bar('metal', [x, o.ch + 27.4, z], [x, o.ch + 27.4, z + 18], 1.1); bar('metal', [x, o.ch + 28, z + 17.4], [x, o.ch + 23, z + 17.4], 1.1); bar('metal', [x + 1, o.ch + 7, z], [x + 6, o.ch + 10, z], .6); };
  const hob = (x, zc) => { box('black', [x - 29, x + 29], [o.ch, o.ch + .6], [zc - 25, zc + 25]); [[-14, -11, 9], [14, -11, 7], [-14, 12, 7], [14, 12, 10]].forEach(([a, b, r]) => bar('steel', [x + a, o.ch + .6, zc + b], [x + a, o.ch + .66, zc + b], r)); };
  const floating = (x0, x1, y0, y1, D) => [0, 1].forEach(j => { const y = y0 + 2 + j * Math.min(36, (y1 - y0) * .5); box('body', [x0, x1], [y, y + 4], [0, D]); things(x0 + 2, x1 - 2, y + 4, 24, D - 1); if (o.lit) box('glow', [x0 + 3, x1 - 3], [y - .4, y], [6, 8]); });
  const hoodAt1 = (l, r, y0, y1, D, chimney) => { if (chimney) { box('steel', [l, r], [y0 + 4, y0 + 9], [0, 48]); box('steel', [l + 8, r - 8], [y0 + 9, y0 + 15], [0, 40]); box('steel', [l + 17, r - 17], [y0 + 15, Math.max(y1, y0 + 40)], [0, 26]); } else { box('body', [l, r], [y0 + 4, y1], [0, D - 2]); face([l, r], [y0 + 4, y1], D - 2, 0); box('steel', [l, r], [y0, y0 + 4], [0, D + 6]); } };
  /* wall cabinets: from a to b, leaving out the hood */
  const upper = (side, a, b, y0, y1, D, n, hoodAt, plain) => {
    if (o.up === 'none' && hoodAt === undefined) return; to(side); wear(plain ? 'front' : 'front2'); const kind = o.up, piece = (x0, x1, m) => { if (x1 - x0 < 18 || kind === 'none') return; if (kind === 'shelf') { floating(x0, x1, y0, y1, plain ? D : 26); return; } run(x0, x1, y0, y1, D, m, i => [drawn ? drawn[i] : kind, 'shelf']); if (o.lit) box('glow', [x0 + 3, x1 - 3], [y0 - .5, y0], [D - 12, D - 10]); };
    if (hoodAt === undefined) piece(a, b, n); else { const w = 60, l = clamp(hoodAt - w / 2, a, b - w), r = l + w; const m = s => Math.max(1, Math.round(s / 60)); piece(a, l, m(l - a)); piece(r, b, m(b - r));
      hoodAt1(l, r, y0, y1, D, o.hood === 'chim' || ['none', 'shelf', 'open'].includes(kind)); }
    wear('front');
  };
  /* tall cabinets: `kinds` from the wall end to the free end */
  const tall = (side, a, b, D, n, HH, given) => {
    to(side); const q = (b - a) / n, kinds = given || Array.from({ length: n }, (_, i) => (o.tu === 'both' ? ['oven', 'fridge', 'pantry'][i] || 'pantry' : o.tu === 'pantry' || i ? 'pantry' : o.tu)), z = D - 2; box('dark', [a + .5, b - .5], [0, P], [1, D - 7]);
    for (let i = 0; i < n; i++) {
      const from = i, X = [a + i * q, a + (i + 1) * q], k = kinds[i]; if (k === 'pantry') { let j = i; while (kinds[j + 1] === 'pantry') j += 1; const S = cabinet.kit({ ...ko, edge, st: 'd', in: 'shelf', sh: Math.max(3, Math.floor((HH - P) / 36) - 1), dn: 3, base: 'plinth' }, SW, SZ); S.to(side); S.run(X[0], a + (j + 1) * q, P, HH, D, j - i + 1, m => [drawn ? drawn[from + m] : o.kind === 't' ? o.up : 'door', 'shelf']); out.push(...S.out); i = j; continue; }
      box('body', X, [P, HH], [0, z]); if (k === 'oven') { const y = 66; [0, 1].forEach(j => face(X, [P + (j * (y - P)) / 2, P + ((j + 1) * (y - P)) / 2], z, 2)); [[y, y + 60], [y + 61, y + 100]].forEach(([p, r]) => { box('black', [X[0] + 1, X[1] - 1], [p, r], [z, z + 2]); box('steel', [X[0] + 1, X[1] - 1], [r - 9, r - .4], [z + 2, z + 2.4]); box('steel', [X[0] + 8, X[1] - 8], [r - 14, r - 12.8], [z + 4, z + 5.2]); }); if (HH - y - 101 > 12) face(X, [y + 101, HH], z, HH - y > 140 ? 1 : 2); }
      else { const y = 78, e = [X[0] + .6, X[1] - .6]; box('steel', e, [P + .5, y], [z, z + 4]); box('steel', e, [y + .8, Math.min(HH - 1, 200)], [z, z + 4]); [[y - 34, y - 6], [y + 8, y + 52]].forEach(([p, r]) => box('dark', [X[0] + 4, X[0] + 5.6], [p, r], [z + 6, z + 7.4])); if (HH > 212) face(X, [200, HH], z, 2); }
    }
  };
  const island = (a, b, z0, D) => { /* seen from the room: fronts under the worktop, stools in front of them */
    to('b'); const seat = o.st ? Math.min(28, D * .32) : 3, d1 = D - seat, n = Math.max(1, Math.round((b - a) / 60)), t = 1.8, z = z0 + d1 - 2, w = b - a - 4, q = w / n, x0 = a + 2; box('dark', [x0 + 1, x0 + w - 1], [0, P], [z0 + 5, z - 4]); const shell = [[[x0, x0 + t], [P, top], [z0 + 2, z]], [[x0 + w - t, x0 + w], [P, top], [z0 + 2, z]], [[x0, x0 + w], [P, P + t], [z0 + 2, z]], [[x0, x0 + w], [top - t, top], [z0 + 2, z]], [[x0, x0 + w], [P, top], [z0 + 2, z0 + 4]]]; shell.forEach((s, i) => box(i < 2 || i === 4 ? 'front' : 'body', ...s)); for (let i = 1; i < n; i++) box('body', [x0 + i * q, x0 + i * q + t], [P + t, top - t], [z0 + 4, z]);
    const H1 = top - P; for (let i = 0; i < n; i++) { const X = [x0 + i * q, x0 + (i + 1) * q], shown = o.fr === 'open' || (o.see && ['door', 'mix'].includes(o.fr)); if (shown) { box('body', [X[0] + t, X[1]], [P + H1 / 2, P + H1 / 2 + t], [z0 + 4, z - 1]); } if (o.fr === 'draw') [[0, .24], [.24, .62], [.62, 1]].forEach(([f, g]) => face(X, [top - g * H1, top - f * H1], z, 2)); else if (o.fr === 'mix') { face(X, [top - .24 * H1, top], z, 2); if (!o.see) face(X, [P, top - .24 * H1], z, i % 2 ? -1 : 1); } else if (o.fr === 'slide') { if (!i) sliding([x0 + t, x0 + w - t], [P + t, top - t], z + 2.6, 'slide'); } else if (!shown) face(X, [P, top], z, i % 2 ? -1 : 1); }
    slab([a, b], [z0, z0 + D]); if (o.wf) [[a, a + o.tt], [b - o.tt, b]].forEach(X => box('top', X, [0, top], [z0, z0 + D]));
    if (o.st) { const s = o.ch - 27, k = o.st, e = (b - a - 16) / k; for (let i = 0; i < k; i++) { const x = a + 8 + (i + .5) * e, zc = z0 + D - 4; soft('cover', [x - 19, x + 19], [s, s + 7], [zc - 17, zc + 17], 3); [[-15, -13], [15, -13], [-15, 13], [15, 13]].forEach(([p, r]) => bar('metal', [x + p * 1.15, 0, zc + r * 1.15], [x + p, s, zc + r], 1, 1.2)); [-13, 13].forEach(r => bar('metal', [x - 16, 24, zc + r], [x + 16, 24, zc + r], .8)); } }
  };
  const spl = (side, a, b) => { if (o.sp === 'none') return; to(side); box('top', [a, b], [o.ch, o.ch + (o.sp === 'full' ? GAP : 6)], [0, 1.4]); };
  /* a kitchen drawn by hand: every wall in runs of the same thing, from the corner on */
  function byHand() {
    const D = B, corner = wings(o), y0 = o.ch + GAP, runs = (n, same) => { const r = []; for (let i = 0; i < n; i++) { const k = same(i), z = r[r.length - 1]; if (z && z.k === k) z.b = i + 1; else r.push({ k, a: i, b: i + 1 }); } return r; }, W = walls(o), first = {};
    W.forEach(({ id, low, up }) => {
      const turn = t => (id === 'l' ? [...t].reverse() : [...t]), L = turn(low), U = turn(up).map((k, i) => (isTall(L[i]) ? 't' : k)), n = L.length, a0 = id === 'b' ? (corner ? D : 0) : D, q = wallLen(o, id) / n, X = i => a0 + i * q; first[id] = [L, U];
      runs(n, i => (isTall(L[i]) ? 't' : L[i] === 'n' ? 'n' : 'b')).forEach(r => {
        const m = r.b - r.a; if (r.k === 't') { tall(id, X(r.a), X(r.b), D, m, H, L.slice(r.a, r.b).map(k => ({ p: 'pantry', e: 'oven', f: 'fridge' }[k]))); return; } if (r.k === 'n') return;
        const run1 = L.slice(r.a, r.b), what = {}; run1.forEach((k, i) => { const w = { k: 'sink', m: 'dw', c: 'hob', v: 'oven' }[k]; if (w) what[i] = w; }); base(id, X(r.a), X(r.b), D, m, what, run1.map(k => LET[k])); to(id); slab([X(r.a), X(r.b)], [0, D]); spl(id, X(r.a), X(r.b)); to(id); run1.forEach((k, i) => { const x = X(r.a + i + .5); if (k === 'k') sink(x, D * .5); if (k === 'c' || k === 'v') hob(x, D * .5); });
      });
      runs(n, i => (HIGH[U[i]] ? 'c' : U[i] === 'u' ? 'u' + i : U[i])).forEach(r => {
        const x0 = X(r.a), x1 = X(r.b); if (r.k === 't' || r.k === 'n') return; to(id); wear('front2');
        if (r.k === 'l') floating(x0, x1, y0, H, 26); else if (r.k === 'c') { run(x0, x1, y0, H, 35, r.b - r.a, i => [HIGH[U[r.a + i]], 'shelf']); if (o.lit) box('glow', [x0 + 3, x1 - 3], [y0 - .5, y0], [23, 25]); }
        else { const c = (x0 + x1) / 2, side = [U[r.a - 1], U[r.a + 1]].some(k => 'dsgh'.includes(k || '-')); hoodAt1(c - 30, c + 30, y0, H, 35, o.hood === 'chim' || !side); if (o.hood !== 'chim' && side) [[x0, c - 30], [c + 30, x1]].forEach(g => { if (g[1] - g[0] > .5) { box('body', g, [y0, H], [0, 33]); box('front2', g, [y0, H], [33, 34.8]); } }); }
        wear('front');
      });
    });
    /* the corners: closed below, with the worktop over them, and closed above where cabinets come together */
    const [bl, bu] = first.b; [['l', [0, D], 0], ['r', [o.w - D, o.w], bl.length - 1]].forEach(([id, X, i]) => { if (!first[id]) return; const [sl, su] = first[id]; to('b'); if (bl[i] !== 'n' || sl[0] !== 'n') { box('dark', [X[0] + .5, X[1] - .5], [0, P], [1, D - 9]); box('body', X, [P, top], [0, D - 4]); slab(X, [0, D]); spl('b', X[0], X[1]); spl(id, 0, D); }
      const c = k => 'dsgho'.includes(k), b1 = c(bu[i]), s1 = c(su[0]); if (b1 || s1) { to('b'); const F = id === 'l' ? [0, 35] : [o.w - 35, o.w]; box('body', b1 ? X : F, [y0, H], [0, 33]); if (b1) box('front2', X, [y0, H], [33, 34.8]); if (s1) { to(id); box('body', [35, D], [y0, H], [0, 33]); box('front2', [35, D], [y0, H], [33, 34.8]); } } });
    if (o.isl) { const w = islandW(o), c = o.lay === 'l' ? D + (o.w - D) / 2 : o.w / 2, z1 = o.lay === 'i' ? SZ : Math.min(o.d - 5, D + aisle + idep + 20); island(c - w / 2, c + w / 2, z1 - idep, idep); }
    return out;
  }
  if (o.kind === 'i') { const D = o.d; island(0, o.w, 0, D); const zc = (o.st ? D * .36 : D / 2); if (o.sink) sink(o.hob ? o.w * .28 : o.w * .5, Math.max(26, zc)); if (o.hob) hob(o.sink ? o.w * .72 : o.w * .5, Math.max(26, zc)); return out; }
  if (o.kind === 'w') { upper('b', 0, o.w, W0, H, o.d, o.n, undefined, true); return out; }
  if (o.kind === 't') { tall('b', 0, o.w, o.d, o.n, o.h, own && own.map(k => ({ e: 'oven', f: 'fridge' }[k] || 'pantry'))); return out; }
  const D = topD(o), wl = o.lay !== 'i' ? D : 0, wr = o.lay === 'u' ? D : 0, tb = o.lay === 'u' ? 0 : o.tall * 60, x1 = o.w - wr - tb, len = x1 - wl, n = o.n || Math.max(1, Math.round(len / 60)), q = len / n, side = o.lay === 'l' ? 'l' : 'r', b1 = o.d, sEnd = o.lay === 'u' ? b1 - o.tall * 60 : b1, ns = Math.max(1, Math.round((sEnd - D) / 60)), sq = (sEnd - D) / ns, { si, hi, back, ret, ownHob } = spots(o, n, ns);
  if (o.kind === 'k' && o.map) return byHand();
  const put = own ? Object.fromEntries(own.map((k, i) => [i, WHAT[k]]).filter(x => x[1])) : back; base('b', wl, x1, D, n, put); if (wl) { to('b'); box(bare ? 'i5' : 'body', [0, wl], [P, top], [0, D - 4]); } if (wr) { to('b'); box(bare ? 'i5' : 'body', [o.w - wr, o.w], [P, top], [0, D - 4]); }
  to('b'); slab([bare ? 0 : -.0, x1 + wr], [0, D]); spl('b', 0, x1 + wr);
  if (o.lay !== 'i') { base('l', D, o.lay === 'l' ? b1 : b1, D, o.lay === 'l' ? ns : Math.max(1, Math.round((b1 - D) / 60)), side === 'l' ? ret : {}); to('l'); slab([D, b1], [0, D]); spl('l', 0, b1); } if (o.lay === 'u') { base('r', D, sEnd, D, ns, ret); to('r'); slab([D, sEnd], [0, D]); spl('r', 0, sEnd); }
  const at = i => D + (i + .5) * sq, bx = i => wl + (i + .5) * q; if (own) { to('b'); own.forEach((k, i) => { if (k === 'k') sink(bx(i), Math.max(27, D * .5)); if (k === 'c' || k === 'v') hob(bx(i), D * .5); }); return out; }
  if (o.sink) { to('b'); sink(bx(si), Math.max(27, D * .5)); } if (o.hob) { to(ownHob ? side : 'b'); hob(ownHob ? at(hi) : bx(hi), D * .5); }
  if (bare) { if (o.wf) { if (o.lay === 'i') { to('b'); [[0, o.tt], [o.w - o.tt, o.w]].forEach(X => box('top', X, [0, top], [0, D])); } else { to('l'); box('top', [b1 - o.tt, b1], [0, top], [0, D]); if (o.lay === 'u') { to('r'); box('top', [b1 - o.tt, b1], [0, top], [0, D]); } } } return out; }
  if (o.kind === 'k') {
    const y0 = o.ch + GAP, y1 = H, hood = o.hob && o.hood !== 'none', m = s => Math.max(1, Math.round(s / 60)); upper('b', 0, x1 + wr, y0, y1, 35, m(x1 + wr), hood && !ownHob ? bx(hi) : undefined); if (o.lay !== 'i') upper('l', 36, b1, y0, y1, 35, m(b1 - 36), hood && side === 'l' ? at(hi) : undefined); if (o.lay === 'u') upper('r', 36, sEnd, y0, y1, 35, m(sEnd - 36), hood ? at(hi) : undefined);
    if (o.tall) { if (o.lay === 'u') tall('r', sEnd, b1, D, o.tall, H); else tall('b', x1, o.w, D, o.tall, H); }
    if (o.isl) { const w = islandW(o), c = o.lay === 'l' ? D + (o.w - D) / 2 : o.w / 2, z1 = o.lay === 'i' ? SZ : Math.min(o.d - 5, D + aisle + idep + 20); island(c - w / 2, c + w / 2, z1 - idep, idep); }
  }
  return out;
}

/* ---- [BLOOM-KITCHEN-TAP 2027-01-01] a tap on the drawing changes one cabinet. A kitchen of the quick choices goes on as a drawing from the first tap */
const hand = o => (o.kind === 'k' && !o.map ? normal({ ...o, map: trace(o) }) : o), solo = o => (o.kind === 'i' ? 'fr' : o.kind === 'w' && o.up === 'shelf' ? 'up' : ''), PLAIN = 'dwxsoghl', pick = (T, t) => [...t].map(k => [k, T[k]]);
/** the places of a kitchen: on every wall the lower row, then the upper one (a tall unit has no upper place), and the island last */
const places = o => [...walls(o).flatMap(w => [...[...w.low].map((k, j) => ({ id: w.id, row: 'low', j, k })), ...[...w.up].map((k, j) => ({ id: w.id, row: 'up', j, k })).filter(x => !isTall(w.low[x.j]))]), ...(o.isl ? [{ row: 'isl', k: o.fr }] : [])];
/** the design a tap goes on with */
export const tap = hand;
/** the parts that can be tapped: the middle (floor at y 0), how large, and which way it looks (degrees) */
export function cells(x) {
  const o = hand(x), [SW, H, SZ] = size(o), one = (x0, x1, y0, y1, z, side = 'b') => ({ ...(side === 'b' ? { c: [(x0 + x1) / 2 - SW / 2, (y0 + y1) / 2, z - SZ / 2], ry: 0 } : { c: [side === 'l' ? z - SW / 2 : SW / 2 - z, (y0 + y1) / 2, (x0 + x1) / 2 - SZ / 2], ry: side === 'l' ? 90 : -90 }), w: x1 - x0, h: y1 - y0 }), seat = D => (o.st ? Math.min(28, D * .32) : 3);
  if (o.kind === 'c') return []; if (o.kind === 'i') return [one(2, o.w - 2, 8, o.ch - o.tt, o.d - seat(o.d))]; if (solo(o)) return [one(0, o.w, W0, H, 26)];
  if (o.kind !== 'k') { const q = o.w / o.n, [a, b] = { b: [8, o.ch - o.tt], w: [W0, H], t: [8, o.h] }[o.kind]; return Array.from({ length: o.n }, (_, i) => one(i * q, (i + 1) * q, a, b, o.d)); }
  return places(o).map(({ id, row, j, k }) => {
    if (row === 'isl') { const w = islandW(o), c = o.lay === 'l' ? B + (o.w - B) / 2 : o.w / 2, z1 = o.lay === 'i' ? SZ : Math.min(o.d - 5, B + aisle + idep + 20); return one(c - w / 2 + 2, c + w / 2 - 2, 8, o.ch - o.tt, z1 - seat(idep)); }
    const n = walls(o).find(w => w.id === id).low.length, q = wallLen(o, id) / n, a = (id === 'b' ? (wings(o) ? B : 0) : B) + (id === 'l' ? n - 1 - j : j) * q; return row === 'up' ? one(a, a + q, o.ch + GAP, H, 35, id) : one(a, a + q, 8, isTall(k) ? H : o.ch - o.tt, B, id); });
}
/** what a part can be and what it is now: `name` says where it stands, `at` which one of `of` it is there, `all` if it can be used everywhere */
export function part(x, i) {
  const o = hand(x), k1 = solo(o), one = (k, T, name) => ({ now: o[k], n: 1, row: 1, at: 0, of: 1, name, v: list(T) }); if (o.kind === 'c' || i < 0) return null; if (k1) return i ? null : one(k1, k1 === 'fr' ? FR : { door: DOOR, slide: SLIDE, glass: GLASS, gslide: GSLIDE, open: OPEN, shelf: UPS.shelf }, k1 === 'fr' ? N.isl : N.up);
  if (o.kind !== 'k') { const at = marks(o), full = o.kind === 'b' && !roomy(o); if (i >= o.n || (full && spots(o, o.n).back[i])) return null; return { now: at[i], n: o.n, row: o.n, at: i, of: o.n, all: PLAIN.includes(at[i]), more: o.n < cols({ ...o, map: at.join('') })[1], fewer: o.n > cols(o)[0], v: pick(NAMES, full ? 'dwxso' : PEN[o.kind]) }; }
  const p = places(o)[i]; if (!p) return null; if (p.row === 'isl') return one('fr', FR, N.isl);
  const n = walls(o).find(w => w.id === p.id).low.length, r = colsOf(o, p.id), low = p.row === 'low', T = isTall(p.k) ? N.tall : low ? N.below : N.above, W = WALLS[p.id]; return { now: p.k, n: places(o).length, row: n, at: p.j, of: n, name: [`${W[0]}, ${T[0].toLowerCase()}`, `${W[1]}، ${T[1]}`], all: PLAIN.includes(p.k), more: n < r[1], fewer: n > r[0], v: low ? pick(BELOW, 'dwxsokmcvpefn') : pick(HIGHS, 'dsgholun') };
}
/** do: set (v a letter), left, right (change places with the neighbour), all (v wherever a plain cabinet stands), add, remove (a column) -> the new design and where the part is now */
export function edit(x, i, what, v) {
  const o = hand(x), k1 = solo(o) || (o.kind === 'k' && (places(o)[i] || {}).row === 'isl' ? 'fr' : ''); if (k1) return [what === 'set' ? change(o, k1, v) : o, i]; const same = [o, i], step = what === 'left' ? -1 : 1, move = what === 'left' || what === 'right', p = part(o, i); if (!p) return same; if ((what === 'add' && !p.more) || (what === 'remove' && !p.fewer)) return same;
  if (o.kind !== 'k') {
    const at = marks(o), put = (t, j, more) => [normal({ ...o, ...(o.kind === 'b' && roomy(o) ? flags(t.join('')) : {}), ...(o.kind === 't' ? { tu: tuOf(t) } : {}), ...more, map: t.join('') }), j], j = i + step;
    if (what === 'set') { at[i] = v; return put(at, i); } if (what === 'all') return put(at.map(q => (appl(q) ? q : v || at[i])), i); if (move) { if (j < 0 || j >= o.n) return same; [at[i], at[j]] = [at[j], at[i]]; return put(at, j); }
    const add = what === 'add'; if (add) at.splice(i + 1, 0, appl(at[i]) ? 'd' : at[i]); else at.splice(i, 1); return put(at, Math.min(add ? i + 1 : i, at.length - 1), { n: at.length, ds: 0 });
  }
  const W = walls(o).map(w => ({ id: w.id, low: [...w.low], up: [...w.up] })), P = places(o)[i], w = W.find(q => q.id === P.id), row = w[P.row]; let { j } = P;
  if (what === 'set') row[j] = v; else if (what === 'all') W.forEach(q => { q[P.row] = q[P.row].map(k => (PLAIN.includes(k) ? v || P.k : k)); });
  else if (move) { const t = j + step; if (t < 0 || t >= row.length) return same; const col = c => isTall(w.low[c]) || ('cv'.includes(w.low[c]) && w.up[c] === 'u'); (col(j) || col(t) ? ['low', 'up'] : [P.row]).forEach(r => { [w[r][j], w[r][t]] = [w[r][t], w[r][j]]; }); j = t; }   // a tall unit takes its whole column along, a hob its hood
  else if (what === 'add') { w.low.splice(j + 1, 0, appl(w.low[j]) ? 'd' : w.low[j]); w.up.splice(j + 1, 0, w.up[j] === 'u' ? 'd' : w.up[j]); j += 1; } else { w.low.splice(j, 1); w.up.splice(j, 1); j = Math.min(j, w.low.length - 1); }
  const n = normal({ ...o, map: join(W.map(q => ({ low: q.low.join(''), up: q.up.join('') }))) }); if (!n.map) return same; const L = places(n), at = L.findIndex(q => q.id === P.id && q.row === P.row && q.j === j); return [n, at < 0 ? L.findIndex(q => q.id === P.id && q.row === 'low' && q.j === j) : at];
}
