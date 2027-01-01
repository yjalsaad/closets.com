// [HOUSE 2027-01-01] The house on the home page, as data: six rooms, what stands in each, and the colours a visitor can put on it. Every piece is made by the builders of the Bloom designer, so it can be ordered as it is shown.
// Centimetres. A room is 420 wide, 280 high, 330 deep; `at` is the middle of a piece on the floor of the room, its back wall at z -165, `ry` turns it (degrees).
import { BUILDS } from '../bloom/build';
import { FINISHES, MATERIALS } from '../bloom/model';

export const CELL = { w: 420, h: 280, d: 330, t: 14 };
const Z = -CELL.d / 2, mat = id => MATERIALS.find(f => f.id === id) || FINISHES.find(f => f.id === id), back = (id, o = {}, x = 0, m = {}, y = 0) => ({ id, o, m, x, y, back: true, ry: 0 }), put = (id, o, x, z, ry, m = {}, y = 0) => ({ id, o, m, x, z, ry, y });
const skin = (n, hex, m) => ({ n, hex, m }), OAK = ['Oak', 'بلوط'], WAL = ['Walnut', 'جوز'], SAGE = ['Sage', 'مريمية'], NAVY = ['Navy', 'كحلي'], FOR = ['Forest', 'أخضر داكن'], WHITE = ['White', 'أبيض'], SAND = ['Sand', 'رملي'], hexOf = id => mat(id).hex;
const DOOR = { walnut: { leaf: 'walnut', trim: 'walnut' }, oak: { leaf: 'oak', trim: 'oak' }, forest: { leaf: 'forest', trim: 'forest' }, white: { leaf: 'white', trim: 'white' } }, fr = (f, f2, b = 'white') => ({ front: f, front2: f2, body: b });

/* `main` is the piece that takes the colour and opens in the designer; `to` is the page of the room */
export const ROOMS = [
  { id: 'doors', to: 'doors', wall: '#d9cbb4', floor: 'stone', main: back('solid-wood-doors', { see: 0, w: 190, h: 250 }), skins: [skin(WAL, hexOf('walnut'), DOOR.walnut), skin(OAK, hexOf('oak'), DOOR.oak), skin(FOR, hexOf('forest'), DOOR.forest), skin(WHITE, hexOf('white'), DOOR.white)],
    more: [back('decorative-wall-panels', { w: 104, h: 276, lit: 0 }, -154), back('decorative-wall-panels', { w: 104, h: 276, lit: 0 }, 154), put('ottomans', { w: 90, d: 45 }, -148, -110, 0, { cover: 'clay', wood: 'walnut' })], man: [118, 40] },
  { id: 'kitchen', to: 'kitchen', wall: '#d8d9cc', floor: 'stone', main: { ...back('kitchen-cabinets', { w: 416, d: 322, isl: 1, st: 2, lit: 1, fr: 'draw' }), ry: 0 }, skins: [skin(SAGE, hexOf('sage'), fr('sage', 'oak')), skin(NAVY, hexOf('navy'), fr('navy', 'walnut')), skin(WHITE, hexOf('white'), fr('white', 'oak')), skin(WAL, hexOf('walnut'), fr('walnut', 'sand'))], more: [] },
  { id: 'tv', to: 'tv', wall: '#cfd5d3', floor: 'wood', main: back('wall-mounted-storage', { w: 330, h: 66, gp: 28, d: 40, n: 4, up: 'door' }), skins: [skin(OAK, hexOf('oak'), { front: 'oak', body: 'oak' }), skin(WAL, hexOf('walnut'), { front: 'walnut', body: 'walnut' }), skin(FOR, hexOf('forest'), { front: 'forest', body: 'oak' }), skin(SAND, hexOf('sand'), { front: 'sand', body: 'sand' })],
    more: [back('decorative-wall-panels', { w: 250, h: 276 }), put('sofas', { w: 210 }, -150, 28, 90, { cover: 'linen', cushion: 'velvetgreen', cushion2: 'clay', wood: 'walnut' }), put('coffee-tables', {}, 0, 36, 90, { top: 'walnut', legs: 'walnut' }), put('armchairs', {}, 146, 40, -112, { cover: 'cognac', cushion: 'boucle', wood: 'walnut' })], tv: [150, 86, 116], rug: [0, 34, 230, 170, '#e4dccb'] },
  { id: 'bedroom', to: 'wardrobes', wall: '#e0cdbd', floor: 'wood', main: put('sliding-door-wardrobes', { w: 300, h: 262, mid: 'mirror', n: 3 }, 176, -4, -90), skins: [skin(SAND, hexOf('sand'), { front: 'sand', body: 'oak' }), skin(SAGE, hexOf('sage'), { front: 'sage', body: 'oak' }), skin(WAL, hexOf('walnut'), { front: 'walnut', body: 'walnut' }), skin(WHITE, hexOf('white'), { front: 'white', body: 'white' })],
    more: [back('beds', {}, -58, { cover: 'linen', wood: 'walnut', cushion: 'velvetgreen', throw: 'clay' }), back('side-tables', {}, -182, { top: 'walnut', legs: 'walnut' }), back('side-tables', {}, 66, { top: 'walnut', legs: 'walnut' })], rug: [-58, 62, 250, 150, '#ece6da'] },
  { id: 'closet', to: 'wardrobes', wall: '#d6cbbd', floor: 'wood', main: back('walk-in-closets', { w: 416, h: 262, d: 318, lit: 1 }), skins: [skin(WAL, hexOf('walnut'), { body: 'walnut', front: 'sand', top: 'walnut' }), skin(OAK, hexOf('oak'), { body: 'oak', front: 'white', top: 'oak' }), skin(WHITE, hexOf('white'), { body: 'white', front: 'white', top: 'oak' }), skin(FOR, hexOf('forest'), { body: 'forest', front: 'forest', top: 'oak' })], more: [] },
  { id: 'office', to: 'office', wall: '#c9d1cf', floor: 'wood', main: back('built-in-furniture', { w: 412, h: 272, n: 6 }), skins: [skin(FOR, hexOf('forest'), { body: 'forest', front: 'forest' }), skin(WHITE, hexOf('white'), { body: 'white', front: 'white' }), skin(NAVY, hexOf('navy'), { body: 'navy', front: 'navy' }), skin(WAL, hexOf('walnut'), { body: 'walnut', front: 'walnut' })],
    more: [put('executive-desks', { w: 200 }, 0, 38, 0, { top: 'walnut', legs: 'walnut', front: 'walnut' }), put('office-chairs', {}, 0, -42, 0, { cover: 'cognac' })], rug: [0, 40, 270, 170, '#cfc3ae'] },
];
/** where each room is: three wide on a computer, a tower of three floors on a phone. Rows from the ground up */
export const PLANS = { wide: [['kitchen', 'doors', 'tv'], ['closet', 'bedroom', 'office']], tall: [['doors', 'kitchen'], ['tv', 'office'], ['bedroom', 'closet']] };
/** the outside of the house and the middle of every room, the ground at y 0 and the house in the middle */
export function plan(shape) {
  const g = PLANS[shape], { w, h, d, t } = CELL, W = g[0].length * (w + t) + t, H = g.length * (h + t) + t, at = {}; g.forEach((r, j) => r.forEach((id, i) => { at[id] = [-W / 2 + t + w / 2 + i * (w + t), t + j * (h + t), 0]; })); return { W, H, D: d + t, cols: g[0].length, rows: g.length, at };
}
/** a piece as its builder draws it */
export function made(x) { const make = BUILDS[x.id], b = make.normal({ ...make.normal(make.START[x.id]), ...x.o }), size = make.size(b); return { make, b, size, parts: [...make.parts(b, x.id), ...(make.fixed ? make.fixed(b) : [])], z: x.back ? Z + size[2] / 2 + .5 : x.z }; }
export const dressed = m => Object.fromEntries(Object.entries(m || {}).map(([k, id]) => [k, mat(id)]).filter(q => q[1]));
/** the same piece, in the same colour, in the designer */
export function linkOf(room, i) { const x = room.main, { make, b } = made(x), own = new Set(make.parts(b, x.id).map(p => p.part)), m = Object.fromEntries(Object.entries(room.skins[i].m).filter(([k]) => own.has(k))); return `/bloom-eshop/design?p=${x.id}&c=${encodeURIComponent(JSON.stringify({ b: make.code(b), m }))}`; }
