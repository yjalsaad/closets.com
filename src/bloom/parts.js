// What can be changed on a catalogue product in 3D: its model, its parts and the materials each part can take. Pure (no React, no three).
// models.json is written by docs/design/bloom-3d/pack.mjs: s = width, height, depth in cm, m = [part, colour, texture] from the largest part down, o = it opens, t = things stand on it.
import MODELS from './catalogue/models.json';
import { buildOf, builtOf, startOf } from './build';
import { material, materialsOf } from './model';

const PARTS = { cloth: [['Fabric', 'القماش'], ['fabric']], hide: [['Leather', 'الجلد'], ['leather']], cushion: [['Cushions', 'المخدات'], ['fabric', 'leather']], cover: [['Covering', 'التنجيد'], ['fabric', 'leather']], wood: [['Wood', 'الخشب'], ['wood', 'paint', 'board']], paint: [['Painted parts', 'الأجزاء المدهونة'], ['paint', 'wood', 'board']], stone: [['Stone', 'الحجر'], ['stone', 'wood']], shade: [['Shade cloth', 'قماش المظلة'], ['fabric']], throw: [['Bed throw', 'شرشف السرير'], ['fabric']], leaf: [['Door', 'الباب'], ['wood', 'paint', 'board']], trim: [['Frame', 'الإطار'], ['wood', 'paint', 'board', 'metal']], panel: [['Panels', 'الألواح'], ['wood', 'paint', 'board']], legs: [['Legs', 'الأرجل'], ['wood', 'paint', 'metal', 'board']], body: [['Body', 'الهيكل'], ['wood', 'paint', 'board']], front: [['Fronts', 'الواجهات'], ['paint', 'wood', 'board']], top: [['Top', 'السطح'], ['wood', 'stone', 'paint', 'board']], metal: [['Metal parts', 'الأجزاء المعدنية'], ['metal', 'paint']], weave: [['Woven parts', 'الأجزاء المنسوجة'], ['paint', 'fabric']] };
const SECOND = { front: ['Upper fronts', 'الواجهات العلوية'], cushion: ['Second cushions', 'المخدات الثانية'], cover: ['Second covering', 'التنجيد الثاني'], wood: ['Second wood', 'الخشب الثاني'], paint: ['Second painted parts', 'الأجزاء المدهونة الثانية'] };
const any = Object.values(PARTS).flatMap(p => p[1]).filter((g, i, a) => a.indexOf(g) === i), kindOf = part => part.replace(/2$/, '');
export const partName = part => (/2$/.test(part) && SECOND[kindOf(part)]) || (PARTS[part] ? PARTS[part][0] : [part, part]);
export const groupsOf = part => (PARTS[kindOf(part)] ? PARTS[kindOf(part)][1] : any);

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), close = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) < 48;
/** a second covering, wood or paint in nearly the same colour (piping, an edge) is not a choice of its own: it follows the first one */
const together = list => list.filter(x => !/2$/.test(x.part) || !list.some(y => y.part === kindOf(x.part) && close(x.hex, y.hex)));
/** the 3D file of a product, or null: { url, full, size, parts, follow, opens, things, set }. `full` = the whole model, `size` = the piece that is sold (a table without its chairs), `set` = that piece does not stand in the middle. */
export function modelOf(p) {
  if (!p || p.model === 'none') return null; const id = p.model || p.id, m = Object.prototype.hasOwnProperty.call(MODELS, id) ? MODELS[id] : null;
  if (!m) return null; const all = m.m.map(([part, hex, tex]) => ({ part, hex, tex })), parts = together(all), follow = all.filter(x => !parts.includes(x)).map(x => x.part);
  return { url: `/bloom/m/${id}.glb`, full: m.s, size: (m.u || m.s).map(Math.round), parts, follow, opens: !!m.o, things: !!m.t, set: !!m.x };
}
/** which measures of a product stretch the model, and along which sides: 0 width, 1 height, 2 depth */
const SIDES = { w: [0], l: [0], h: [1], d: [2], a: [0, 2] };
export const slides = p => (p.parts || !modelOf(p) || (p.size.includes('l') && p.size.includes('w')) ? [] : p.size.filter(k => SIDES[k]));
/** the size of the piece with the measures a visitor has chosen */
export function sizeOf(p, s, size) { const out = [...size]; slides(p).forEach(k => { if (s && s[k]) SIDES[k].forEach(i => { out[i] = s[k]; }); }); return out; }
export const sideOf = k => SIDES[k][0];
/** [BLOOM-TWO 2026-12-30] The shop has two sides: "Design your product" and "Ready-made products". A catalogue product crosses over when its model really changes like the seven made-to-size pieces
    (parts added and removed, not only stretched and coloured): it has a builder in ./build then, one by one. Until then it is sold as it is pictured. */
export const designed = p => !!buildOf(p);
/** the sizes a visitor may choose, around the size of the model */
export const rangeOf = size => size.map((v, i) => { const [a, b] = [[.7, 1.5], [.85, 1.2], [.8, 1.25]][i]; return [Math.max(1, Math.round(v * a)), Math.max(2, Math.round(v * b))]; });
/** part -> material for the 3D view */
export function wear(md, m) { const o = { ...m }; md.follow.forEach(k => { if (o[kindOf(k)]) o[k] = o[kindOf(k)]; }); return o; }
/** only parts and materials that exist */
export function choose(p, m, b) {
  const bd = buildOf(p), md = bd ? { parts: bd.make.parts(builtOf(bd, b), bd.id) } : modelOf(p), out = {}; if (!md || !m) return out;
  Object.keys(m).slice(0, 8).forEach(k => { const x = material(m[k]); if (x && /^[\w .-]{1,40}$/.test(k) && md.parts.some(q => q.part === k) && groupsOf(k).includes(x.group)) out[k] = x.id; }); return out;
}
/** true while the piece has the size it was priced in */
export function standard(p, a) { const bd = buildOf(p); return !bd || !a.b || a.b === startOf(bd); }
/** the word lists that the materials of a part replace: a covering or a colour is chosen on the piece itself */
const SAID = { cover: ['cover'], colour: ['cover', 'wood', 'paint'], wood: ['wood', 'paint'], tone: ['wood'], top: ['stone'], metal: ['metal'] };
export const asked = p => { if (buildOf(p)) return []; const md = modelOf(p); return p.options.filter(g => !(SAID[g] && md && md.parts.some(q => SAID[g].includes(q.part)))); };
/** what a visitor built, in words */
export const builtSpec = (p, a, L) => { const bd = a.b && buildOf(p); return bd ? bd.make.spec(builtOf(bd, a.b), L).map(([n, v]) => `${n}: ${v}`).join(L ? '، ' : ', ') : ''; };
/** a covering that costs more in Bonsai ("cover:leather") is still said when a leather is chosen on the piece */
export function said(p, o, m) {
  const out = { ...o }; if (!p.options.includes('cover') || asked(p).includes('cover')) return out; delete out.cover; const x = m && material(m.cover); if (!x) return out;
  const v = x.group === 'leather' ? 'leather' : x.tex === 'velvet' ? 'velvet' : 'fabric'; if (Number((p.extra || {})[`cover:${v}`])) out.cover = v; return out;
}
export const partSpec = (p, m, L) => Object.keys(m || {}).map(k => { const x = material(m[k]); return x ? `${partName(k)[L]}: ${x.n[L]}` : ''; }).filter(Boolean).join(L ? '، ' : ', ');
export { materialsOf };
