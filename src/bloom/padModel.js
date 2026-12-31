// The drawing board without a screen: ready units with real sizes in cm, where a new one goes, and how things sit against each other. Pure, so it can be tested and used in an app later.
export const STEP = 5, FLOOR = 28, HANG = 140;      // cm: every move and size is a step of 5; the floor is 28 cm above the lower edge; wall units hang at 140
/** on: 'floor' stands, 'wall' hangs */
export const UNITS = [
  { k: 'base', n: ['Base unit', 'وحدة سفلية'], w: 60, h: 90, on: 'floor' }, { k: 'drawers', n: ['Drawers', 'أدراج'], w: 60, h: 90, on: 'floor' }, { k: 'wall', n: ['Wall unit', 'وحدة علوية'], w: 60, h: 70, on: 'wall' }, { k: 'shelves', n: ['Shelves', 'أرفف'], w: 80, h: 70, on: 'wall' }, { k: 'tall', n: ['Tall unit', 'وحدة طويلة'], w: 60, h: 210, on: 'floor' },
  { k: 'sink', n: ['Sink', 'حوض'], w: 80, h: 90, on: 'floor' }, { k: 'hob', n: ['Hob and oven', 'موقد وفرن'], w: 60, h: 90, on: 'floor' }, { k: 'fridge', n: ['Fridge', 'ثلاجة'], w: 70, h: 180, on: 'floor' }, { k: 'wardrobe', n: ['Wardrobe', 'خزانة ملابس'], w: 100, h: 220, on: 'floor' }, { k: 'bed', n: ['Bed', 'سرير'], w: 180, h: 110, on: 'floor' }, { k: 'table', n: ['Table', 'طاولة'], w: 140, h: 75, on: 'floor' }, { k: 'opening', n: ['Door or window', 'باب أو نافذة'], w: 90, h: 210, on: 'floor' },
];
export const unit = k => UNITS.find(u => u.k === k), clamp = (n, a, b) => Math.min(b, Math.max(a, n)), snap = n => Math.round(n / STEP) * STEP;
const boxes = items => items.filter(i => i.t === 'unit'), meets = (a, b) => a.x < b.x + b.w - .5 && b.x < a.x + a.w - .5 && a.y < b.y + b.h - .5 && b.y < a.y + a.h - .5;
/** a new unit: beside the last one of its row, else the first free place, else on top of the middle */
export function place(items, k, paper, c) {
  const u = unit(k), down = n => Math.floor(n / STEP) * STEP, h = Math.min(u.h, down(paper.h - FLOOR - 4)), w = Math.min(u.w, down(paper.w - 10)), y = u.on === 'floor' ? paper.h - FLOOR - h : clamp(paper.h - FLOOR - HANG - h, 4, paper.h - FLOOR - h), all = boxes(items), it = { t: 'unit', k, x: 0, y, w, h, c };
  const row = all.filter(b => unit(b.k).on === u.on), last = row[row.length - 1], start = u.on === 'wall' && !last && all.length ? Math.min(...all.map(b => b.x)) : 10, tries = [last ? last.x + last.w : start]; for (let x = 10; x <= paper.w - w; x += STEP) tries.push(x);
  const x = tries.find(v => v >= 0 && v + w <= paper.w && !all.some(b => meets({ ...it, x: v }, b))); it.x = x === undefined ? snap((paper.w - w) / 2) : x; return it;
}
/** where a unit lands when it is moved: against a neighbour or on the floor when it is near, else on the 5 cm steps */
export function settle(it, items, x, y, paper) {
  const near = 7, o = boxes(items).filter(b => b !== it), nx = o.flatMap(b => [b.x + b.w, b.x - it.w, b.x]).map(v => [Math.abs(v - x), v]).sort((a, b) => a[0] - b[0])[0], floor = paper.h - FLOOR - it.h, ny = [floor, ...o.flatMap(b => [b.y, b.y + b.h, b.y - it.h])].map(v => [Math.abs(v - y), v]).sort((a, b) => a[0] - b[0])[0];
  return { x: clamp(nx && nx[0] <= near ? nx[1] : snap(x), 0, Math.max(0, paper.w - it.w)), y: clamp(ny[0] <= near ? ny[1] : snap(y), 0, Math.max(0, paper.h - it.h)) };
}
/** wider or narrower, higher or lower: a unit that stands keeps its feet on the floor */
export function resize(it, dw, dh, paper) { const w = clamp(it.w + dw, 15, paper.w - it.x), low = it.y + it.h, h = clamp(it.h + dh, 10, low); return { ...it, w, h, y: low - h }; }
/** a straight line: level or upright when it nearly is */
export function straight(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.abs(dy) < Math.abs(dx) * .12) return [b[0], a[1]]; if (Math.abs(dx) < Math.abs(dy) * .12) return [a[0], b[1]]; return b; }
export const length = (a, b) => Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]));
const seg = (p, a, b) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l, 0, 1) : 0; return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])); };
/** what is under the finger: the last thing drawn first. r: how near counts, in cm */
export function hit(items, p, r) {
  for (let i = items.length - 1; i >= 0; i--) { const s = items[i]; if (s.t === 'unit' || s.t === 'text') { const w = s.t === 'unit' ? s.w : Math.max(20, s.w || 0), h = s.t === 'unit' ? s.h : 16; if (p[0] >= s.x - 2 && p[0] <= s.x + w + 2 && p[1] >= s.y - 2 && p[1] <= s.y + h + 2) return i; } else if (s.t === 'box') { const x = [Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0])], y = [Math.min(s.a[1], s.b[1]), Math.max(s.a[1], s.b[1])], c = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]]; if (c.some((q, j) => seg(p, q, c[(j + 1) % 4]) <= r)) return i; } else if (s.t === 'line' ? seg(p, s.a, s.b) <= r : s.p.some((q, j) => seg(p, q, s.p[j + 1] || q) <= r)) return i; }
  return -1;
}
export const move = (s, dx, dy) => (s.t === 'pen' ? { ...s, p: s.p.map(q => [q[0] + dx, q[1] + dy]) } : s.t === 'unit' || s.t === 'text' ? { ...s, x: s.x + dx, y: s.y + dy } : { ...s, a: [s.a[0] + dx, s.a[1] + dy], b: [s.b[0] + dx, s.b[1] + dy] });
