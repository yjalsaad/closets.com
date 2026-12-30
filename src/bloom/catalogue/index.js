/* The furniture catalogue of the Bloom eshop: list.json (the owner's list, fixed ids) joined with its words. CommonJS and pure, see products.js. */
const LIST = require('./list.json');
const { OPTIONS, P, C } = require('./products');

/* Pieces the 3D designer can really make today: the design it opens with, a preset id of ../model or a design as text. Everything else is asked for. */
const DESIGN = {
  'tv-units': 't1', 'tv-cabinets': 't2', bookcases: 'b1', 'wall-units': 'v1',
  'bedside-tables': 'n1', nightstands: 'n2', wardrobes: 'w1', 'chest-of-drawers': 'c1',
  'built-in-wardrobes': 'w3', 'hinged-door-wardrobes': 'w2',
  sideboards: 's1', buffets: 's2',
  credenzas: 'sideboard_180_75_50_3_2_even_walnut_1_bar_flat_dddwww_',
  'hotel-wardrobes': 'wardrobe_120_220_60_2_1_even_oak_1_bar_flat_hs_1', 'hotel-nightstands': 'bedside_50_50_40_1_2_even_oak_1_push_flat_ow_', 'hotel-tv-units': 'tv_160_60_50_3_2_even_oak_1_push_flat_dwdooo_',
  'childrens-wardrobes': 'wardrobe_160_200_60_2_1_even_mist_1_bar_flat_ms_1', 'childrens-bookshelves': 'bookcase_120_120_32_3_3_even_sage_1_bar_flat_dddoooooo_',
  'library-shelves': 'bookcase_360_220_32_5_6_even_oak_1_bar_flat_oooooooooooooooooooooooooooooo_',
};
const PARTS = 'furniture-components-accessories';
const ROOT = '/bloom-eshop';

let byId = {};
const products = [];
const categories = [];
LIST.forEach(c => {
  const [n, s, line, icon] = C[c.id], cat = { id: c.id, no: c.n, n, s, line, icon, parts: c.id === PARTS, path: `${ROOT}/${c.id}`, items: [] };
  c.items.forEach(({ id }) => {
    if (!byId[id]) {
      const [en, ar, tEn, tAr, options, size, wEn, wAr, unit] = P[id];
      byId[id] = { id, n: [en, ar], t: [tEn, tAr], options: options ? options.split(' ') : [], size: size.split(''), words: [wEn, wAr], unit: unit || '', category: c.id, categories: [], parts: cat.parts,
        mode: DESIGN[id] ? 'design' : 'ask', design: DESIGN[id] || '', path: `${ROOT}/${c.id}/${id}` };   // a product in two categories has one address: under the first
      products.push(byId[id]);
    }
    byId[id].categories.push(c.id); cat.items.push(byId[id]);
  });
  categories.push(cat);
});
const category = id => categories.find(c => c.id === id) || null;
const product = id => (Object.prototype.hasOwnProperty.call(byId, id) ? byId[id] : null);
const optionText = (group, value, L) => { const g = OPTIONS[group], v = g && g.v[value]; return v ? v[L] : ''; };

/* ---- search: both languages at once, whatever the language of the page ---- */
const fold = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/['’]/g, '').replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ').trim();
const stem = w => { const a = /^[\u0600-\u06FF]/.test(w); if (a) return w.length > 4 && w.startsWith('ال') ? w.slice(2) : w; return w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w; };
const words = s => fold(s).split(' ').filter(Boolean).map(stem);
const reindex = () => products.map(p => ({ p, name: words(p.n.join(' ')), rest: words([...p.words, ...p.categories.flatMap(c => [...category(c).n, ...category(c).s])].join(' ')) }));
let index = reindex();
/** products that answer every word of the question, the best first */
function search(text) {
  const q = words(text); if (!q.length) return [];
  const score = (list, w) => (list.includes(w) ? 3 : list.some(x => x.startsWith(w)) ? 2 : w.length > 2 && list.some(x => x.includes(w)) ? 1 : 0);
  return index.map(({ p, name, rest }, i) => { let t = 0; for (const w of q) { const a = score(name, w), b = score(rest, w); if (!a && !b) return null; t += a ? a * 10 - name.length : b; } return { p, t, i }; }).filter(Boolean).sort((a, b) => b.t - a.t || a.i - b.i).map(x => x.p);
}

/* ---- addresses: the entries src/seo/routes.js needs for titles, descriptions, sitemap and prerender ---- */
const page = path => path.slice(1);   // the page id App.js works out from the address
const tail = { ask: ['Ask for a price online from The Closets Co. in Bahrain.', 'اطلب السعر من ذا كلوزتس في البحرين.'], design: ['Design it in 3D and see the price. The Closets Co., Bahrain.', 'صمّمها بالأبعاد الثلاثية وشاهد السعر. ذا كلوزتس، البحرين.'] };
const kinds = n => (n < 11 ? `${n} أنواع` : `${n} نوعًا`);
const both = (en, ar) => ({ en, ar });
const pagesOf = () => [
  { page: 'bloom-eshop/all', path: `${ROOT}/all`, index: true, parent: 'bloom-eshop', label: both('Ready-made products', 'منتجات جاهزة'),
    meta: both(['Ready-made products | Bloom eshop, The Closets Co.', 'Search the whole furniture catalogue or choose a room. Design a piece in 3D or ask for a price in Bahrain.'], ['كل الأثاث | متجر بلوم، ذا كلوزتس', 'ابحث في كتالوج الأثاث كاملًا أو اختر غرفة. صمّم قطعتك بالأبعاد الثلاثية أو اطلب السعر في البحرين.']) },
  ...categories.map(c => ({ page: page(c.path), path: c.path, index: true, parent: 'bloom-eshop', label: both(c.n[0], c.n[1]),
    meta: both([`${c.n[0]} | Bloom eshop, The Closets Co.`, `${c.line[0]} ${c.items.length} kinds to choose from. Design online or ask for a price in Bahrain.`], [`${c.n[1]} | متجر بلوم، ذا كلوزتس`, `${c.line[1]} تصفّح ${kinds(c.items.length)}، وصمّم عبر الموقع أو اطلب السعر في البحرين.`]) })),
  ...products.map(p => ({ page: page(p.path), path: p.path, index: true, parent: page(category(p.category).path), label: both(p.n[0], p.n[1]),
    meta: both([`${p.n[0]} | Bloom eshop, The Closets Co.`, `${p.t[0]} ${tail[p.mode === 'design' ? 'design' : 'ask'][0]}`], [`${p.n[1]} | متجر بلوم، ذا كلوزتس`, `${p.t[1]} ${tail[p.mode === 'design' ? 'design' : 'ask'][1]}`]) })),
];
const pages = pagesOf();

/* ---- the shop as it is written in Bonsai (../live.js). The arrays stay the same objects, so everybody who imported them sees the new shop. ---- */
const swap = (a, b) => { a.length = 0; b.forEach(x => a.push(x)); };
function setShop({ category: cats, product: list, option }) {
  Object.keys(OPTIONS).forEach(k => delete OPTIONS[k]);
  option.forEach(o => { OPTIONS[o.id] = { n: o.n, v: Object.fromEntries(o.v.map(v => [v.id, v.n])) }; });
  const C2 = cats.map((c, i) => ({ id: c.id, no: i + 1, n: c.n, s: c.s, line: c.t || ['', ''], icon: c.icon || 'image', img: c.img || '', parts: !!c.parts, path: `${ROOT}/${c.id}`, items: [] })), by = Object.fromEntries(C2.map(c => [c.id, c])), next = {}, out = [];
  list.forEach(x => {
    const on = (x.cats || []).filter(c => by[c]); if (!on.length) return;      // all its categories are switched off
    const p = next[x.id] = { id: x.id, n: x.n, t: x.t || ['', ''], options: (x.opts || []).filter(g => OPTIONS[g]), size: String(x.size || '').split(''), words: x.words || ['', ''], unit: x.unit || '', category: on[0], categories: on, parts: by[on[0]].parts,
      mode: x.mode, design: x.mode === 'design' ? x.design : '', price: x.mode === 'price' ? Number(x.price) : 0, was: x.mode === 'price' ? Number(x.was) || 0 : 0, extra: x.extra || {}, tag: x.tag && x.tag[0] ? x.tag : null, imgs: x.imgs || [], model: x.model || '', anysize: !!x.anysize, path: `${ROOT}/${on[0]}/${x.id}` };
    out.push(p); on.forEach(c => by[c].items.push(p));
  });
  byId = next; swap(categories, C2.filter(c => c.items.length)); swap(products, out); index = reindex();
}
module.exports = { pagesOf, setShop, OPTIONS, PARTS, categories, products, category, product, optionText, search, fold, pages };
