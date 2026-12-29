import { OPTIONS, categories, product, products, search } from '../bloom/catalogue';
import { eachOf, readBag, askText } from '../bloom/lines';
import { applyShop, shop } from '../bloom/live';
import { FINISHES, PIECES, PRESETS, decode, encode, finish, pictured, preset, shown } from '../bloom/model';
import { B, K } from '../bloom/text';

const row = p => ({ id: p.id, n: p.n, t: p.t, cats: p.categories, mode: p.mode, design: p.design, opts: p.options, size: p.size.join(''), words: p.words });
const now = () => ({ category: categories.map(c => ({ id: c.id, n: c.n, s: c.s, t: c.line, icon: c.icon, parts: c.parts })), product: products.map(row), option: Object.keys(OPTIONS).map(k => ({ id: k, n: OPTIONS[k].n, v: Object.keys(OPTIONS[k].v).map(id => ({ id, n: OPTIONS[k].v[id] })) })),
  finish: FINISHES.map(f => ({ id: f.id, n: f.n, hex: f.hex, g: f.group, body: f.body, front: f.front })), piece: Object.keys(PIECES).map(k => ({ id: k, n: PIECES[k].n, p: PIECES[k].p, w: PIECES[k].w, h: PIECES[k].h, d: PIECES[k].d })), preset: PRESETS.map(p => ({ id: p.id, design: encode(p.design) })), shop: {} });

test('nothing useful from Bonsai changes nothing', () => { const n = products.length; [null, [], {}, { product: [] }].forEach(x => expect(applyShop(x)).toBe(false)); expect(products).toHaveLength(n); });
test('the same shop again is the same shop', () => { const a = JSON.stringify(products.map(row)); expect(applyShop(JSON.parse(JSON.stringify(now())))).toBe(true); expect(JSON.stringify(products.map(row))).toBe(a); expect(PRESETS.every(p => pictured(p))).toBe(true); });
test('prices, new things, hidden things, words', () => {
  const d = JSON.parse(JSON.stringify(now())), old = 'bookcase_120_210_32_3_6_offset_rose_1_bar_flat_dodooooodoooodoodo_', sofa = d.product.find(p => p.id === 'sofas');
  Object.assign(sofa, { mode: 'price', price: 450, extra: { 'cover:leather': 50 } }); d.product = d.product.filter(p => p.id !== 'armchairs'); d.product.push({ id: 'reading-bench', n: ['Reading bench', 'مقعد قراءة'], cats: ['gone', 'living-room-furniture'], mode: 'ask' });
  d.finish.find(f => f.id === 'rose').off = true; d.finish.push({ id: 'olive', n: ['Olive', 'زيتوني'], hex: '#6b6b3a', g: 'paint', body: 'a', front: 'b' }); d.finish.find(f => f.id === 'sage').hex = '#000000'; d.shop = { texts: { 'B.h1': ['New title', ''], 'B.how': ['x', 'x'], 'K.nothing': ['x', 'x'] }, notice: ['Hi', 'أهلًا'], hero: ['w1'] };
  applyShop(d);
  expect(eachOf({ id: 'sofas', o: { cover: 'leather' }, q: 1 })).toBe(500); expect(product('armchairs')).toBe(null); expect(readBag(['ask:{"id":"armchairs"}', askText({ id: 'sofas', q: 2 })])).toHaveLength(1); expect(product('reading-bench').path).toBe('/bloom-eshop/living-room-furniture/reading-bench'); expect(search('reading bench')[0].id).toBe('reading-bench');
  expect(shown().map(f => f.id)).not.toContain('rose'); expect(decode(old).q).toBe('rose'); expect(finish('olive').hex).toBe('#6b6b3a'); expect(pictured(preset('b1'))).toBe(false);
  expect(B.h1[0]).toBe('New title'); expect(B.h1[1]).toMatch(/[؀-ۿ]/); expect(Array.isArray(B.how[0][0])).toBe(true); expect(K.nothing).toBeUndefined(); expect(shop.notice[0]).toBe('Hi'); expect(shop.hero).toEqual(['w1']); expect(shop.grid.length).toBeGreaterThan(3);
});
