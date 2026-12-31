// Lines of the quotation bag. A designed piece is the text of its design (./model). A catalogue product without a price is "ask:" and its choices.
// Pure, like the model: the bag, the request to Bonsai and a later app read the same lines.
import { OPTIONS, category, optionText, product } from './catalogue';
import { LIMITS } from '../forms/validate';
import { decode, encode, spec } from './model';
import { buildOf, builtOf } from './build';
import { builtSpec, choose, partSpec, standard } from './parts';

export const MAX_LINES = 12, MAX_NOTE = 200, MAX_TEXT = 3000, MAX_LEAD = LIMITS.message;   // MAX_TEXT: the note of a quotation. MAX_LEAD: the message of a lead, the same limit as the contact form
export const MAX_PICS = 3, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;   // the photos and sketches of a piece, by their number in Bonsai
export const DIMS = ['w', 'h', 'd', 'l', 'a', 't'];
const DIM_EN = { w: 'W', h: 'H', d: 'D', l: 'L', a: 'across', t: 'thickness' };

/** what a person typed, Arabic digits too -> a number of centimetres with one decimal, or 0 */
export const num = v => { const n = parseFloat(String(v ?? '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫,]/g, '.')); return Number.isFinite(n) && n > 0 && n < 10000 ? Math.round(n * 10) / 10 : 0; };
export const count = v => Math.min(9999, Math.max(1, Math.round(num(v)) || 1));

/** any input -> a valid ask, or null when the product is not in the catalogue */
export function ask(x) {
  const p = x && product(x.id); if (!p) return null; const o = {}, s = {};
  p.options.forEach(g => { const v = x.o && x.o[g]; if (v && Object.prototype.hasOwnProperty.call(OPTIONS[g].v, v)) o[g] = v; });
  const bd = buildOf(p), b = bd && x.b ? bd.make.code(builtOf(bd, String(x.b).slice(0, 200))) : ''; (b ? [] : p.size).forEach(k => { const v = num(x.s && x.s[k]); if (v) s[k] = v; }); const m = bd ? choose(p, x.m, b) : {}, f = (Array.isArray(x.f) ? x.f : []).filter((v, i, l) => UUID.test(v) && l.indexOf(v) === i).slice(0, MAX_PICS);
  return { id: p.id, o, s, q: count(x.q), n: String(x.n || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOTE), ...(b ? { b } : {}), ...(Object.keys(m).length ? { m } : {}), ...(f.length ? { f } : {}) };
}
export const askText = x => 'ask:' + JSON.stringify(ask(x));
/** bag text -> { ask } | { design } | null */
export function readLine(t) {
  const v = String(t || ''); if (!v.startsWith('ask:')) return { design: decode(v) };
  try { const a = ask(JSON.parse(v.slice(4))); return a ? { ask: a } : null; } catch (e) { return null; }
}
export const readBag = bag => bag.map((t, i) => { const x = readLine(t); return x && { ...x, i, key: i + t }; }).filter(Boolean);
export const designsOf = lines => lines.filter(x => x.design).map(x => x.design);
export const asksOf = lines => lines.filter(x => x.ask).map(x => x.ask);

/** the choices of an ask in words, for the bag */
export const choicesOf = (a, L) => Object.keys(a.o).map(g => optionText(g, a.o[g], L)).join(L ? '، ' : ', ');

/** one ask in words for the staff, in English like the designs; the customer's own note stays as it was written */
function askSpec(a) {
  const p = product(a.id), size = Object.keys(a.s).map(k => `${DIM_EN[k]} ${a.s[k]}`).join(' x ');
  return [`${p.n[0]} (${category(p.category).s[0]}), quantity ${a.q}${p.unit ? ' m' : ''}`, ...Object.keys(a.o).map(g => `${OPTIONS[g].n[0]}: ${optionText(g, a.o[g], 0)}`), builtSpec(p, a, 0), partSpec(p, a.m, 0), size ? `size ${size} cm` : a.b ? '' : 'size not given', a.n ? `customer note: "${a.n}"` : '', a.f ? `${a.f.length} ${a.f.length === 1 ? 'picture' : 'pictures'} from the customer, in Bonsai` : ''].filter(Boolean).join(', ');
}
/* config_quote_submit prices sections only and has no place for a piece without a price: those pieces travel in its note, before the designs, which it also gets as sections. */
function askPart(asks, more = '') { return asks.length ? `PRICE NEEDED for ${asks.length} catalogue ${asks.length === 1 ? 'item' : 'items'}${more}: ${asks.map((a, i) => `A${i + 1}) ${askSpec(a)}.`).join(' ')} ` : ''; }
/** a bag without a single designed piece: Bonsai refuses it as a quotation (its total is 0), so it goes in as a lead. Never cut: `fits` keeps it within MAX_LEAD */
export const leadText = lines => `Bloom eshop. ${askPart(asksOf(lines))}`.trim();
export function noteOf(lines) {
  const ds = designsOf(lines), asks = askPart(asksOf(lines), ', not in the total');
  return (`Bloom eshop. ${asks}${asks && ds.length ? 'DESIGNED PIECES, priced in the total: ' : ''}` + ds.map((d, i) => `${i + 1}) ${spec(d)}`).join(' ')).trim().slice(0, MAX_TEXT);
}
/** price of one piece with its choices, 0 when it is priced after the request. A changed size, or a material, is priced by Bonsai: see useBag */
export const eachOf = a => { const p = product(a.id); return p && p.price && !(a.m && Object.keys(a.m).length) && (p.anysize || standard(p, a)) ? Object.keys(a.o).reduce((t, g) => t + (Number(p.extra[`${g}:${a.o[g]}`]) || 0), p.price) : 0; };
/** the whole bag in words, in its own order, for the request in Bonsai */
export const fullText = lines => lines.map((x, i) => `${i + 1}) ${x.design ? spec(x.design) : askSpec(x.ask) + (eachOf(x.ask) ? '' : ', PRICE NEEDED')}`).join('\n');
/** true when a bag can be sent whole: no piece and no word of the customer is ever cut off */
export const fits = bag => { const lines = readBag(bag); return lines.length <= MAX_LINES && leadText(lines).length <= MAX_LEAD; };

/** adds a line; the same product with the same choices adds up. null when the bag is full */
export function addLine(bag, t) {
  const x = readLine(t); if (!x) return bag;
  if (x.ask) { const same = v => { const y = readLine(v); return !!(y && y.ask) && askText({ ...y.ask, q: 1 }) === askText({ ...x.ask, q: 1 }); }, i = bag.findIndex(same);
    if (i >= 0) return bag.map((v, n) => (n === i ? askText({ ...x.ask, q: readLine(v).ask.q + x.ask.q }) : v)); }
  const next = [...bag, x.ask ? askText(x.ask) : encode(x.design)]; return fits(next) ? next : null;
}
