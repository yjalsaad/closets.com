import fs from 'fs';
import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { BloomPage } from '../pages/BloomPage';
import LIST from '../bloom/catalogue/list.json';
import { OPTIONS, PARTS, categories, pages, product, products, search } from '../bloom/catalogue';
import { MAX_LEAD, MAX_LINES, MAX_NOTE, MAX_TEXT, addLine, askText, asksOf, designsOf, fits, leadText, noteOf, num, readBag, readLine } from '../bloom/lines';
import { FINISHES, KEYS, MATERIALS, PRESETS, decode, encode, preset } from '../bloom/model';
import { said, standard } from '../bloom/parts';
import * as bed from '../bloom/build/bed';
import * as cabinet from '../bloom/build/cabinet';
import * as chair from '../bloom/build/chair';
import * as component from '../bloom/build/component';
import * as counter from '../bloom/build/counter';
import * as door from '../bloom/build/door';
import * as kitchen from '../bloom/build/kitchen';
import * as seat from '../bloom/build/seat';
import * as sofa from '../bloom/build/sofa';
import * as table from '../bloom/build/table';
import { BUILDS } from '../bloom/build';
import * as special from '../bloom/build/special';
import { sendLead } from '../bloom/store';
import { K } from '../bloom/text';
import { carry, designOf, resolve } from '../bloom/Catalogue';
import { INDEXABLE, buildHead } from '../seo/routes';

const AR = /[؀-ۿ]/;
let sent, leadDown;
beforeEach(() => { localStorage.clear(); sent = []; leadDown = false; global.fetch = jest.fn((u, o) => { const body = o && o.body ? JSON.parse(o.body) : {}; sent.push([String(u), body]);
  const r = /fn_config_price/.test(u) ? { costing: { total: 250 } } : /config_quote_submit/.test(u) ? (body.p_selection.sections.length ? { ok: true, quote_no: 'QUO-TEST-9', total: 250 } : { ok: false, error: 'Could not price this configuration' }) : /public_lead_submit/.test(u) ? 'LEAD-TEST-9' : []; if (leadDown && /public_lead_submit/.test(u)) return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) }); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(r), text: () => Promise.resolve(JSON.stringify(r)) }); }); });
const show = url => render(<MemoryRouter initialEntries={[url]}><BloomPage products={[]} addToCart={() => {}} setPage={() => {}} /></MemoryRouter>);
const settle = (ms = 400) => act(() => new Promise(r => setTimeout(r, ms)));

describe('the list', () => {
  test('every product of the owner is there once, with words in both languages', () => {
    const ids = new Set(LIST.flatMap(c => c.items.map(i => i.id)));
    expect(ids.size).toBe(165); expect(products.map(p => p.id).sort()).toEqual([...ids].sort()); expect(categories).toHaveLength(12);
    [...products, ...categories].forEach(p => { expect(p.n[0]).not.toMatch(AR); expect(p.n[1]).toMatch(AR); });
    products.forEach(p => { expect(p.t[0]).toMatch(/\.$/); expect(p.t[1]).toMatch(AR); p.options.forEach(g => expect(OPTIONS[g]).toBeTruthy()); p.size.forEach(k => expect(K.dim[k]).toBeTruthy()); expect(p.words.every(Boolean)).toBe(true); });
    [0, 1].forEach(L => { expect(new Set(products.map(p => p.n[L])).size).toBe(165); expect(new Set(products.map(p => p.t[L])).size).toBe(165); });
  });
  test('house style: no exclamation mark, no em dash, no price and no promise', () => {
    const all = JSON.stringify([products.map(p => [p.n, p.t]), categories.map(c => [c.n, c.s, c.line]), OPTIONS, pages.map(p => p.meta)]) + JSON.stringify(K);
    expect(all).not.toMatch(/[!！—]/); expect(all).not.toMatch(/\bBD\b|BHD|د\.ب|in stock|free delivery|\bdays\b|\bweeks\b|guarantee|warranty/i);
  });
  test('storage cabinets: one product in two categories, one address', () => {
    expect(product('storage-cabinets').categories).toEqual(['wardrobes-storage', 'office-furniture']);
    expect(resolve('office-furniture/storage-cabinets')).toEqual({ move: '/bloom-eshop/wardrobes-storage/storage-cabinets' });
  });
  test('components stay apart from furniture', () => { products.forEach(p => expect(p.parts).toBe(p.categories.includes(PARTS))); expect(categories.filter(c => c.parts).map(c => c.id)).toEqual([PARTS]); });
  test('a product marked for the designer opens a piece the designer makes as it is written', () => {
    const d = products.filter(p => p.mode === 'design'); expect(d).toHaveLength(19);
    d.forEach(p => { const x = designOf(p); expect(KEYS).toContain(x.k); if (!preset(p.design)) expect(encode(x)).toBe(encode(decode(p.design))); if (!preset(p.design)) expect(encode(x).split('_').slice(0, 12)).toEqual(p.design.split('_').slice(0, 12)); });
  });
});

test('search finds the everyday word in both languages', () => {
  const first = q => (search(q)[0] || {}).id;
  expect(first('Sofa')).toBe('sofas'); expect(search('couch').map(p => p.id)).toContain('sofas'); expect(search('دولاب').map(p => p.id)).toContain('wardrobes'); expect(first('كومودينة')).toBeTruthy();
  expect(first('طاوله سفره')).toBe('dining-tables'); expect(first("children's beds")).toBe('childrens-beds'); expect(first('الأبواب المنزلقة')).toBeTruthy(); expect(search('')).toEqual([]); expect(search('qqqq')).toEqual([]);
  products.forEach(p => [0, 1].forEach(L => expect(search(p.n[L]).map(x => x.id)).toContain(p.id)));
});

test('every address has its own title and description, and a trail home', () => {
  expect(pages).toHaveLength(178); expect(INDEXABLE.filter(p => p.path.startsWith('/bloom-eshop/'))).toHaveLength(178);
  ['en', 'ar'].forEach(L => { expect(new Set(pages.map(p => p.meta[L][0])).size).toBe(178); expect(new Set(pages.map(p => p.meta[L][1])).size).toBe(178); pages.forEach(p => { expect(p.meta[L][0].length).toBeLessThanOrEqual(75); expect(p.meta[L][1].length).toBeGreaterThanOrEqual(50); expect(p.meta[L][1].length).toBeLessThanOrEqual(200); }); });
  const crumbs = buildHead('bloom-eshop/living-room-furniture/sofas', 'en').jsonld['@graph'].find(n => n['@type'] === 'BreadcrumbList').itemListElement.map(x => x.name);
  expect(crumbs).toEqual(['Home', 'Bloom eshop', 'Living room furniture', 'Sofas']);
  pages.filter(p => !/\/all$/.test(p.path)).forEach(p => { const r = resolve(p.path.replace('/bloom-eshop/', '')); expect(r && (r.c || r.p)).toBeTruthy(); });
  expect(resolve('no-such-room')).toEqual({ move: '/bloom-eshop' }); expect(resolve('')).toBe(null);
});

describe('pieces without a price in the bag', () => {
  const sofa = { id: 'sofas', o: { seats: 's3', cover: 'velvet', colour: 'nonsense' }, s: { w: '٢٢٠', d: '95,5', h: 'x' }, q: '2', n: ' near \n the window ' };
  test('only choices that exist are kept, Arabic digits are read', () => {
    expect(readLine(askText(sofa)).ask).toEqual({ id: 'sofas', o: { seats: 's3', cover: 'velvet' }, s: { w: 220, d: 95.5 }, q: 2, n: 'near the window' });
    expect(readLine('ask:{"id":"gone"}')).toBe(null); expect(readLine('ask:{broken')).toBe(null); expect(num('-4')).toBe(0);
  });
  test('the same choice adds up, other choices are another line, designs stay one by one', () => {
    let b = addLine([], askText(sofa)); b = addLine(b, askText(sofa)); expect(b).toHaveLength(1); expect(readLine(b[0]).ask.q).toBe(4);
    b = addLine(b, askText({ ...sofa, o: {} })); b = addLine(b, encode(PRESETS[0].design)); b = addLine(b, encode(PRESETS[0].design)); expect(b).toHaveLength(4); expect(designsOf(readBag(b))).toHaveLength(2); expect(asksOf(readBag(b))).toHaveLength(2);
  });
  test('the staff read every ask in full; a full bag refuses instead of dropping a piece', () => {
    let b = [], n = 0; for (const p of products) { const next = addLine(b, askText({ id: p.id, q: 3, n: String(n % 10).repeat(MAX_NOTE), o: Object.fromEntries(p.options.map(g => [g, Object.keys(OPTIONS[g].v)[0]])), s: Object.fromEntries(p.size.map(k => [k, 123.4])) })); if (!next) break; b = next; n += 1; }
    expect(n).toBeGreaterThan(3); expect(n).toBeLessThanOrEqual(MAX_LINES); expect(fits(b)).toBe(true); const lead = leadText(readBag(b)); expect(lead.length).toBeLessThanOrEqual(MAX_LEAD); asksOf(readBag(b)).forEach(a => expect(lead).toContain(`customer note: "${a.n}"`));
    const withDesign = readBag([...b, encode(PRESETS[0].design)]), t = noteOf(withDesign); expect(t.length).toBeLessThanOrEqual(MAX_TEXT); asksOf(withDesign).forEach(a => { expect(t).toContain(product(a.id).n[0]); expect(t).toContain(a.n); });
    let m = []; for (const p of products) { const next = addLine(m, askText({ id: p.id })); if (!next) break; m = next; } expect(m).toHaveLength(MAX_LINES);
  });
});

describe('on screen', () => {
  test('the home shows eleven rooms, and components on their own', () => {
    show('/bloom-eshop'); expect(document.querySelectorAll('.bl-wall .bl-tile')).toHaveLength(12); expect(screen.getByRole('heading', { name: 'Shop by room' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Living room' })[0].getAttribute('href')).toBe('/bloom-eshop/living-room-furniture');
  });
  test('Arabic category page: Arabic names and Arabic addresses', async () => {
    window.history.pushState({}, '', '/ar/bloom-eshop/office-furniture'); render(<App />); expect((await screen.findByRole('heading', { level: 1 }, { timeout: 4000 })).textContent).toBe('أثاث المكاتب'); expect(document.title).toMatch(/^أثاث المكاتب/); expect(document.querySelectorAll('.bl-items .bl-item')).toHaveLength(15);
    document.querySelectorAll('.bl-items a').forEach(a => { expect(a.getAttribute('href')).toMatch(/^\/ar\/bloom-eshop\//); });
  });
  test('search results keep components apart', () => {
    show('/bloom-eshop/all?q=drawer'); expect(screen.getByRole('heading', { level: 2, name: 'Components and materials' })).toBeTruthy(); expect(document.querySelector('.bl-items').textContent).not.toMatch(/Drawer boxes/);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'qqqq' } }); expect(screen.getByText(/Nothing matches/)).toBeTruthy(); expect(document.querySelectorAll('.bl-rooms .bl-item')).toHaveLength(11);
  });
  test('only pieces without a price: one lead like the contact form, never a quotation', async () => {
    show('/bloom-eshop/living-room-furniture/sofas'); expect(document.querySelector('.bl-product__price').textContent).toBe('Price after your request');
    expect(screen.getByRole('button', { name: 'Start designing' })).toBeTruthy(); fireEvent.click(document.querySelector('.bl-instead button'));
    fireEvent.click(screen.getByRole('button', { name: '3 seats' })); fireEvent.change(screen.getByLabelText('Width'), { target: { value: '220' } }); fireEvent.click(screen.getByRole('button', { name: 'More: Quantity' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ask for a price' })); await settle();
    const bag = screen.getByRole('dialog', { name: /Quotation bag/ }); expect(within(bag).getByText('1 item is priced after your request')).toBeTruthy(); expect(bag.textContent).not.toMatch(/BD|Total/);
    fireEvent.change(within(bag).getByLabelText('Your name'), { target: { value: 'Test Person' } }); fireEvent.change(within(bag).getByLabelText('Mobile number'), { target: { value: '33000000' } }); const go = within(bag).getByRole('button', { name: 'Send my request' });
    leadDown = true; fireEvent.click(go); await settle(); expect(within(bag).getByRole('alert').textContent).toMatch(/could not send/i); expect(bag.querySelectorAll('.bl-lines li')).toHaveLength(1); leadDown = false; sent.length = 0;
    fireEvent.click(go); fireEvent.click(go); await settle(); const q = sent.filter(x => /_submit/.test(x[0])); expect(q).toHaveLength(1); expect(q[0][0]).toMatch(/rpc\/public_lead_submit$/);
    expect(q[0][1]).toEqual({ p_name: 'Test Person', p_phone: '33000000', p_email: null, p_source: 'Website - Bloom eshop', p_interest: 'Furniture catalogue, 1 item', p_message: 'Bloom eshop. PRICE NEEDED for 1 catalogue item: A1) Sofas (Living room), quantity 2, Seats: 3 seats, size W 220 cm.', p_budget: null, p_meta: { page: 'bloom-eshop' } });
    expect(within(bag).getByText('Your request is sent')).toBeTruthy(); expect(within(bag).getByText('Our team will send you the prices.')).toBeTruthy(); expect(bag.textContent).not.toMatch(/BD|LEAD|QUO|number/); expect(JSON.parse(localStorage.getItem('tc.bloom.bag.v1'))).toEqual([]);
  });
  test('a mixed bag: the total is only the designed pieces and says so', async () => {
    localStorage.setItem('tc.bloom.bag.v1', JSON.stringify([encode(PRESETS[0].design), askText({ id: 'armchairs', q: 2 }), 'ask:{"id":"gone"}']));
    show('/bloom-eshop'); await settle(50); fireEvent.click(screen.getByRole('button', { name: /^Quotation bag/ })); await settle(700); const bag = screen.getByRole('dialog', { name: /Quotation bag/ });
    expect(bag.querySelectorAll('.bl-lines li')).toHaveLength(2); expect(within(bag).getByText('Total of priced pieces')).toBeTruthy(); expect(bag.querySelector('.bl-buy__t b').textContent).toMatch(/250/);
    const priced = sent.filter(x => /fn_config_price/.test(x[0])).map(x => x[1].p_selection.sections.map(s => s.name).join()); priced.forEach(n => expect(n).not.toMatch(/Armchair/));
  });
  test('a mixed bag is one quotation, with the unpriced pieces in its note; a long lead also travels whole in p_meta', async () => {
    localStorage.setItem('tc.bloom.bag.v1', JSON.stringify([encode(PRESETS[0].design), askText({ id: 'armchairs', q: 2 })])); show('/bloom-eshop'); await settle(50); fireEvent.click(screen.getByRole('button', { name: /^Quotation bag/ })); await settle(300); const bag = screen.getByRole('dialog', { name: /Quotation bag/ });
    fireEvent.change(within(bag).getByLabelText('Your name'), { target: { value: 'Test Person' } }); fireEvent.change(within(bag).getByLabelText('Mobile number'), { target: { value: '33000000' } }); fireEvent.click(within(bag).getByRole('button', { name: 'Get my quotation' })); await settle();
    const q = sent.filter(x => /_submit/.test(x[0])); expect(q).toHaveLength(1); expect(q[0][0]).toMatch(/config_quote_submit$/); expect(q[0][1].p_notes).toContain('PRICE NEEDED for 1 catalogue item, not in the total: A1) Armchairs'); expect(within(bag).getByText('QUO-TEST-9')).toBeTruthy();
    sent.length = 0; const long = readBag(['sofas', 'beds', 'foam', 'locks', 'hinges'].map(id => askText({ id, n: 'x'.repeat(MAX_NOTE) }))); await sendLead(long, { name: 'A', phone: '33000000', email: '' }); expect(sent[0][1].p_message.length).toBeGreaterThan(1000); expect(sent[0][1].p_meta.full_request).toBe(sent[0][1].p_message);
  });
  test('a piece for the designer opens the designer, and can still be asked for', () => {
    show('/bloom-eshop/bedroom-furniture/wardrobes'); expect(screen.getByRole('button', { name: 'Start designing' })).toBeTruthy(); expect(screen.queryByLabelText('Width')).toBe(null); fireEvent.click(screen.getByRole('button', { name: 'Ask for a price' })); expect(screen.getByLabelText('Width')).toBeTruthy();
  });
});

test('two sides: what is designed and what is ready-made never mix', () => {
  const own = product('custom-joinery'), was = own.model; own.model = 'none'; try { show('/bloom-eshop/doors-joinery'); const g = document.querySelectorAll('.bl-items'); expect(g).toHaveLength(2); expect(g[0].textContent).toContain('Custom joinery'); expect(g[0].textContent).not.toMatch(/Start designing|Wooden doors|Pocket/); expect(g[1].textContent).toContain('Wooden doors'); expect(g[1].textContent).toContain('Pocket doors'); expect(g[1].querySelectorAll('button.bl-btn--card')).toHaveLength(g[1].children.length);
  expect(within(document.querySelector('.bl-group')).getByRole('heading', { level: 2 }).textContent).toBe('Design your product'); } finally { own.model = was; }
});

const SHAPES = { i: 1, hl: 1, hr: 1, cl: 1, cr: 1 };
describe('start designing: products with a builder', () => {
  const all = Object.keys(SHAPES).flatMap(shape => ['wide', 'slim', 'round', 'none'].flatMap(arm => [1, 4].map(n => sofa.normal({ shape, arm, n, m: 2 }))));
  test('any text becomes a sofa the workshop can make, and stays the same afterwards', () => {
    ['', 'x.99.9.9999.1.1.1.1.a.b.c.d.99.9', 'constructor.2', sofa.START.sofas, sofa.START['sectional-sofas'], ...all].forEach(x => { const o = sofa.normal(x), r = sofa.range(o); expect(sofa.normal(sofa.code(o))).toEqual(o); ['w', 'd', 'h', 'sh', 'n'].forEach(k => { expect(o[k]).toBeGreaterThanOrEqual(r[k][0]); expect(o[k]).toBeLessThanOrEqual(r[k][1]); }); expect(sofa.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn is as large as it says, stands on the floor and has no broken block', () => {
    all.concat(sofa.normal(sofa.START.sofas)).forEach(o => { const B = sofa.blocks({ ...o, pc: 0 }), [W, H, Z] = sofa.size(o), pads = B.filter(b => b.t === 'pad' && !b.ry && !b.rx), lo = i => Math.min(...pads.map(b => b.c[i] - b.s[i] / 2)), hi = i => Math.max(...pads.map(b => b.c[i] + b.s[i] / 2)); expect(JSON.stringify(B)).not.toMatch(/null/); B.forEach(b => b.s && b.s.forEach(v => expect(v).toBeGreaterThan(1)));
      expect(Math.abs(hi(0) - lo(0) - W)).toBeLessThan(4); expect(Math.abs(hi(2) - lo(2) - Z)).toBeLessThan(5); expect(lo(1)).toBeGreaterThan(0); expect(hi(1)).toBeLessThanOrEqual(H + 1); });
    const [l, r] = ['cl', 'cr'].map(shape => sofa.blocks(sofa.normal({ shape, n: 2, pc: 0 })).filter(b => b.c).map(b => b.c[0])); expect(l.length).toBe(r.length); l.forEach((x, i) => expect(x + r[i]).toBeCloseTo(0, 6));
  });
  test('a seat more keeps the width of the seats; a corner and back is the same size of sofa', () => {
    const o = sofa.normal(sofa.START.sofas), three = sofa.change(o, 'n', 3); expect((three.w - 38) / 3).toBeCloseTo((o.w - 38) / 2, 0); const c = sofa.change(three, 'shape', 'cr'); expect([c.n, c.m]).toEqual([2, 1]); expect(sofa.change(c, 'shape', 'i').n).toBe(3); expect(sofa.change(o, 'sh', 50).h).toBeGreaterThanOrEqual(76);
    [0, 1].forEach(L => sofa.spec(c, L).forEach(([n, v]) => { if (L) expect(n + v).not.toMatch(/[A-Za-z]/); })); Object.values(sofa.controls(c)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([, n]) => expect(n[1]).toMatch(AR)); });
  });
  test('only parts and materials that exist are kept, and the staff read the whole sofa', () => {
    const a = readLine(askText({ id: 'sofas', b: sofa.START.sofas, m: { cover: 'cognac', wood: 'gone', roof: 'oak', metal: 'brass' } })).ask; expect(a.m).toEqual({ cover: 'cognac' }); expect(a.b).toBe(sofa.START.sofas); expect(leadText(readBag([askText(a)]))).toMatch(/quantity 1, Shape: Straight, Seats: 2, Width: 219 cm, Depth: 94 cm.*Arms: Wide.*Covering: Leather cognac/);
    const p = { ...product('sofas'), extra: { 'cover:leather': 20 } }; expect(said(p, { seats: 's3' }, { cover: 'cognac' })).toEqual({ seats: 's3', cover: 'leather' }); expect(standard(p, a)).toBe(true); expect(standard(p, { ...a, b: sofa.code(sofa.change(sofa.normal(a.b), 'n', 3)) })).toBe(false); expect(readLine(askText({ id: 'custom-joinery', b: sofa.START.sofas })).ask.b).toMatch(/^j\./);
    MATERIALS.forEach(m => { expect(m.n[1]).toMatch(AR); expect(FINISHES.some(f => f.id === m.id)).toBe(false); });
  });
  test('shape, size, material and quantity on the page reach the bag; saved and edited like a design', async () => {
    render(<MemoryRouter initialEntries={['/bloom-eshop/design?p=sofas']}><BloomPage designer /></MemoryRouter>); await settle(50); expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sofas'); const click = name => fireEvent.click(screen.getByRole('button', { name }));
    click('Corner right'); click('More: Seats'); click('Slim'); click('Metal'); fireEvent.click(within(screen.getByRole('group', { name: 'Covering' })).getByRole('button', { name: 'Leather cognac' })); const w = document.getElementById('bl-w-n'); fireEvent.change(w, { target: { value: '290' } }); fireEvent.blur(w); fireEvent.click(screen.getByRole('switch', { name: 'Footstool' })); click('More: Quantity');
    click('Add to quotation'); await settle(50); const [line] = readBag(JSON.parse(localStorage.getItem('tc.bloom.bag.v1'))), o = sofa.normal(line.ask.b); expect(o).toMatchObject({ shape: 'cr', n: 2, m: 1, arm: 'slim', legs: 'metal', w: 290, ott: 1 }); expect(line.ask).toMatchObject({ q: 2, m: { cover: 'cognac' } });
    const bag = screen.getByRole('dialog', { name: /Quotation bag/ }); expect(bag.textContent).toMatch(/Shape: Corner right.*Covering: Leather cognac/); fireEvent.click(within(bag).getByRole('button', { name: 'Edit' })); await settle(50); expect(screen.getByRole('button', { name: 'Corner right' }).getAttribute('aria-pressed')).toBe('true'); click('More: Quantity'); click('Save changes to bag'); await settle(50); expect(readBag(JSON.parse(localStorage.getItem('tc.bloom.bag.v1'))).map(x => x.ask.q)).toEqual([3]);
  });
});

describe('beds, headboards, bunk beds and cots', () => {
  const ids = Object.keys(bed.START), heads = ['plain', 'channel', 'tiles', 'arch', 'wing', 'wood', 'flute', 'slat', 'none'], all = [...ids.map(id => bed.normal(bed.START[id])), ...['b', 'h', 'f'].flatMap(kind => heads.flatMap(head => ['up', 'wood', 'store'].flatMap(base => [0, 1].map(x => bed.normal({ kind, head, base, w: x ? 180 : 80, foot: x, nt: x, lamp: x, bd: x, pw: x * 6, rn: x, dr: 4 }))))), ...['arch', 'flat', 'house'].map(end => bed.normal({ kind: 'd', end, dr: 1, bd: 1, gd: 1, pw: 3, h: 165 })), ...['bed', 'desk', 'open'].flatMap(low => ['l', 'r'].map(side => bed.normal({ kind: 'k', low, side, dr: 1, bd: 1 }))), ...[0, 1].map(open => bed.normal({ kind: 'c', open, dr: 1, bd: 1 }))];
  test('all nine products have it, each with its own kind', () => { expect(ids).toHaveLength(9); ids.forEach(id => { expect(BUILDS[id]).toBe(bed); expect(product(id)).toBeTruthy(); expect(bed.code(bed.normal(bed.START[id]))).toBe(bed.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => {
    ['', 'z.9999.1.1.1', 'constructor.2', 'k.1.1.1.1.none.up.x.y.z.9.9.9.9.99.9.9.9.9', ...all].forEach(x => { const o = bed.normal(x), r = bed.range(o); expect(bed.normal(bed.code(o))).toEqual(o); Object.keys(r).forEach(k => { expect(o[k]).toBeGreaterThanOrEqual(r[k][0]); expect(o[k]).toBeLessThanOrEqual(r[k][1]); }); expect(bed.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn fits the size it says, stands on the floor and has no broken block', () => {
    const reach = b => { if (b.a) return [0, 1, 2].map(i => [Math.min(b.a[i], b.b[i]) - (i === 1 ? 0 : 1), Math.max(b.a[i], b.b[i]) + (i === 1 ? 0 : 1)]); const s = b.ry === 90 && b.t === 'pane' ? [b.s[2], b.s[1], b.s[0]] : b.s; return [0, 1, 2].map(i => (b.t === 'pane' && i === 1 ? [b.c[1], b.c[1] + s[1]] : [b.c[i] - s[i] / 2, b.c[i] + s[i] / 2])); };
    all.forEach(o => { const B = bed.blocks(o), [W, H, D] = bed.size(o), at = bed.code(o); expect(JSON.stringify(B)).not.toMatch(/null/); B.forEach(b => b.s && b.s.forEach(v => expect(v).toBeGreaterThan(.5)));
      const hard = B.filter(b => b.t !== 'pillow' && !b.part.startsWith('linen') && b.part !== 'throw').map(reach), lo = i => Math.min(...hard.map(x => x[i][0])), hi = i => Math.max(...hard.map(x => x[i][1])); expect([at, lo(1) >= -.01, hi(1) <= H + 1.5, Math.abs(hi(0) - lo(0) - W) < 7, Math.abs(hi(2) - lo(2) - D) < 9]).toEqual([at, true, true, true, true]); });
  });
  test('a choice brings what it needs with it', () => {
    const o = bed.normal(bed.START.beds), s = bed.change(o, 'base', 'store'); expect(s.dr).toBe(2); expect(s.bh).toBeGreaterThanOrEqual(38); expect(bed.change(o, 'nt', 1).lamp).toBe(1); expect(bed.change(bed.change(o, 'nt', 1), 'head', 'none')).toMatchObject({ nt: 0, lamp: 0 }); expect(bed.size(bed.change(o, 'w', 200))[0] - bed.size(o)[0]).toBe(20);
    const k = bed.change(bed.normal(bed.START['bunk-beds']), 'low', 'desk'); expect(k.h).toBeGreaterThanOrEqual(180); expect(k.dr).toBe(0);
  });
  test('Arabic has no English in it, and the bedding is drawn but never offered', () => {
    all.forEach(o => { bed.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); Object.values(bed.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([, n]) => expect(n[1]).toMatch(/[\u0600-\u06ff]|^\d+$/)); });
      const given = bed.parts(o, 'beds').map(p => p.part), drawn = [...given, ...bed.fixed(o).map(p => p.part)]; bed.fixed(o).forEach(p => expect(given).not.toContain(p.part)); bed.blocks(o).forEach(b => expect(drawn).toContain(b.part)); });
  });
  test('the staff read the whole bed', () => { expect(leadText(readBag([askText({ id: 'beds', b: bed.START.beds, q: 1, m: { cover: 'cognac' } })]))).toMatch(/Mattress: 180 x 200 cm.*Headboard: Channels.*Base: Upholstered.*Outside size: 192 x 218 x 115 cm.*Covering: Leather cognac/); });
});

describe('cabinets, wardrobes, walk-in closets, boxes and racks', () => {
  const ids = Object.keys(cabinet.START), extras = { sc: 1, lk: 1, sl: 1, sr: 1, tr: 1, tb: 1, jt: 1, pd: 1 }, all = [...ids.map(id => cabinet.normal(cabinet.START[id])), ...['door', 'glass', 'open', 'draw', 'flap'].flatMap(up => ['same', 'door', 'draw', 'open'].flatMap((lo, i) => ['shelf', 'hang', 'both', 'rack'].map((ins, j) => cabinet.normal({ kind: 'c', w: [40, 120, 200, 460][i], h: [60, 120, 210, 300][j], d: 45, up, lo, in: ins, fc: ['flat', 'frame', 'flute', 'slat'][i], base: ['plinth', 'legs', 'metal', 'hang'][j], hd: ['bar', 'knob', 'cut'][i % 3], mid: ['same', 'open', 'glass', 'draw'][j], sh: 8, dn: 8, lit: 1, see: i % 2, st: 'cdftsgb'[(i + j) % 7] })))),
    ...['slide', 'gslide', 'mslide', 'mirror'].flatMap(up => ['same', 'slide', 'draw'].flatMap(lo => [0, 1].map(see => cabinet.normal({ kind: 'c', w: lo === 'same' ? 90 : 300, h: 230, d: 25, n: lo === 'same' ? 2 : 4, up, lo, mid: lo === 'draw' ? 'gslide' : 'same', see, in: 'both', lit: 1, hd: 'edge', ...extras })))), ...['door', 'mirror', 'glass'].flatMap(up => [0, 1].map(see => cabinet.normal({ kind: 's', ...extras, w: 260, h: 240, d: 65, n: 4, up, see, mid: 'mirror', lit: 1 }))), ...['i', 'l', 'p', 'u'].flatMap(lay => ['open', 'door', 'glass'].map(up => cabinet.normal({ kind: 'w', w: 380, h: 240, d: 300, lay, up, x: 1, lit: 1 }))), ...[0, 1].flatMap(x => [0, 1].flatMap(see => ['x', 'r', 't'].map(kind => cabinet.normal({ kind, x, see, fc: 'slat' }))))];
  test('all twenty-eight products have it, each with its own start', () => { expect(ids).toHaveLength(28); ids.forEach(id => { expect(BUILDS[id]).toBe(cabinet); expect(product(id)).toBeTruthy(); expect(cabinet.code(cabinet.normal(cabinet.START[id]))).toBe(cabinet.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => {
    ['', 'z.9999.1.1.1', 'constructor.2', 'c.9999.9999.9999.99.flap.draw.999.rack.x.both.hang.999.y.u.99.99.9.9.9.9.zz', 'c.30.40.20.9.draw.draw.1.open.flat.hang.hang.200', 'w.120.200.45.1.x.x.1.x.x.x.x.x.x.u', ...all].forEach(x => { const o = cabinet.normal(x), r = cabinet.range(o); expect(cabinet.normal(cabinet.code(o))).toEqual(o); Object.keys(r).forEach(k => { expect([k, o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([k, true, true]); }); expect(cabinet.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn fits the size it says, stands on the floor and has no broken board', () => {
    all.forEach(o => { const B = cabinet.blocks(o), [W, H, D] = cabinet.size(o), at = cabinet.code(o); expect(JSON.stringify(B)).not.toMatch(/null/); expect(B.length).toBeLessThan(2600); B.forEach(b => b.s && b.s.forEach(v => expect(v).toBeGreaterThan(0)));
      const e = B.filter(b => ['body', 'front', 'top'].includes(b.part) && b.s).map(b => [0, 1, 2].map(i => [b.c[i] - b.s[i] / 2, b.c[i] + b.s[i] / 2])), lo = i => Math.min(...e.map(x => x[i][0])), hi = i => Math.max(...e.map(x => x[i][1])), open = o.kind === 'x' && !!o.see;
      expect([at, lo(1) >= -.01, open || hi(1) <= H + 1, Math.abs(hi(0) - lo(0) - W) < 3, Math.abs(hi(2) - lo(2) - D) < 12]).toEqual([at, true, true, true, true]); });
  });
  test('every cabinet and closet can have sliding doors, mirrors, a lock and soft closing', () => {
    ids.forEach(id => { const o = cabinet.normal(cabinet.START[id]); if (!'ctw'.includes(o.kind) || o.w < 60) return; ['slide', 'gslide', 'mslide', 'mirror'].forEach(up => { const x = cabinet.change(o, 'up', up); expect([id, x.up]).toEqual([id, up]); expect(cabinet.spec(x, 0).some(([, v]) => v === { slide: 'Sliding doors', gslide: 'Sliding glass', mslide: 'Sliding mirror', mirror: 'Mirror doors' }[up])).toBe(true); expect([cabinet.change(x, 'lk', 1).lk, cabinet.change(x, 'sc', 1).sc]).toEqual([1, 1]); if (up === 'mslide') expect(cabinet.blocks(x).some(b => b.part === 'mirror')).toBe(true); }); });
  });
  test('a choice brings what it needs with it', () => {
    const o = cabinet.normal(cabinet.START['storage-cabinets']), up = cabinet.change(o, 'base', 'hang'); expect(up.gp).toBeGreaterThan(0); expect(cabinet.change(up, 'gp', 50).h - up.h).toBe(50 - up.gp); expect(cabinet.change(o, 'w', 180).n).toBe(4);
    const w = cabinet.normal(cabinet.START['walk-in-wardrobes']), u = cabinet.change(w, 'lay', 'u'); expect(u).toMatchObject({ lay: 'u', d: 280 }); expect(cabinet.change(u, 'x', 1).x).toBe(1); expect(cabinet.change(u, 'lay', 'i').d).toBe(55); expect(cabinet.change(cabinet.normal(cabinet.START['blanket-boxes']), 'see', 1).see).toBe(1);
  });
  test('Arabic has no English in it, and glass and the things inside are never offered', () => {
    all.forEach(o => { cabinet.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); Object.values(cabinet.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([v, n]) => { expect(n[1]).toMatch(AR); expect(x.k + v).toBeTruthy(); }); if (x.t === 'pills') expect([cabinet.code(o), x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([cabinet.code(o), x.k, true]); });
      const given = cabinet.parts(o, 'storage-cabinets').map(p => p.part), extra = cabinet.fixed(o).map(p => p.part); extra.forEach(p => expect(given).not.toContain(p)); cabinet.blocks(o).forEach(b => expect([cabinet.code(o), b.part, [...given, ...extra].includes(b.part)]).toEqual([cabinet.code(o), b.part, true])); });
  });
  test('the staff read the whole cabinet', () => { expect(leadText(readBag([askText({ id: 'pantry-cabinets', b: cabinet.START['pantry-cabinets'], q: 1, m: { front: 'navy' } })]))).toMatch(/Width: 120 cm, Height: 230 cm, Depth: 60 cm, Columns: 2, Fronts: Doors, Lower part: Drawers.*Lighting: Yes.*Fronts: Navy/); });
});

describe('sliding doors, fronts drawn by hand, the boards of YAS Wood', () => {
  const c = x => cabinet.normal({ kind: 'c', w: 240, h: 220, d: 60, n: 4, up: 'slide', in: 'shelf', ...x }), doors = o => cabinet.blocks(o).filter(b => b.part === 'front' && b.s[1] > 100).map(b => Math.round(b.c[0]));
  test('as many sliding doors as wanted, never one for each space; the size suggests a number', () => {
    expect(c({}).ds).toBe(3); expect(c({ w: 120, n: 2 }).ds).toBe(2); expect(cabinet.change(c({}), 'w', 400).ds).toBe(4); [1, 2, 3, 5].forEach(ds => expect([ds, doors(c({ ds, hd: 'cut' })).length]).toEqual([ds, ds])); expect(cabinet.spec(c({ ds: 2 }), 0)).toContainEqual(['Sliding doors', '2']); expect(c({ up: 'door' }).ds).toBe(0);
    const one = cabinet.blocks(c({ ds: 1 })); expect(one.filter(b => /^i\d/.test(b.part)).length).toBeGreaterThan(5);
  });
  test('opened, every door is still there and stands behind another one', () => { [1, 2, 3, 4, 6].forEach(ds => { const a = doors(c({ ds, w: 360, n: 6, hd: 'cut' })), b = doors(c({ ds, w: 360, n: 6, hd: 'cut', see: 1 })); expect(b).toHaveLength(a.length); expect(b).not.toEqual(a); if (ds > 1) expect(new Set(b.map(x => Math.round(x / 12))).size).toBeLessThan(ds); }); const w = cabinet.normal(cabinet.START['sliding-door-wardrobes']), f = o => cabinet.blocks(o).filter(b => ['front', 'mirror'].includes(b.part) && b.s[1] > 100).length; expect(f({ ...w, see: 1 })).toBe(f({ ...w, see: 0 })); });
  test('each compartment its own front, kept when the size changes, told to the staff', () => {
    const o = cabinet.change(c({ up: 'door', lo: 'draw' }), 'map', 'dgooowwd'); expect(o.map).toBe('dgooowwd'); expect(cabinet.normal(cabinet.code(o))).toEqual(o); expect(cabinet.spec(o, 0)).toContainEqual(['Upper row, left to right', 'Doors, Glass doors, Open ×2']); expect(cabinet.spec(o, 0)).toContainEqual(['Lower row, left to right', 'Open, Drawers ×2, Doors']); cabinet.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/));
    const p = cabinet.change(o, 'n', 5); expect(p.map).toBe('dgoooowwdd'); expect(cabinet.change(o, 'up', 'glass').map).toBe(''); expect(cabinet.normal({ ...o, map: 'dxoo' }).map).toBe(''); const s = cabinet.normal(cabinet.START['sliding-door-wardrobes']), t = cabinet.change(s, 'map', 'lab'); expect(t.map).toBe('lab'); expect(cabinet.change(t, 'ds', 2).map).toBe('la');
    ['s', 'h', 'n'].forEach(k => expect(cabinet.normal({ ...c({ w: 90, n: 3 }), map: `${k}dd` }).map[0]).toMatch(/[dgm]/)); expect(cabinet.blocks(o).every(b => !/null|NaN/.test(JSON.stringify(b)))).toBe(true);
  });
  test('kitchen runs are drawn by hand too', () => {
    const b = kitchen.change(kitchen.normal(kitchen.START['base-cabinets']), 'map', 'sswd'); expect(b).toMatchObject({ map: 'sswd', n: 4 }); expect(b.ds).toBe(2); expect(kitchen.spec(b, 0)).toContainEqual(['Fronts, left to right', 'Sliding doors ×2, Drawers, Doors']); expect(kitchen.change(b, 'n', 3).map).toBe('ssw'); expect(kitchen.change(b, 'fr', 'door').map).toBe(''); expect(kitchen.normal(kitchen.code(b))).toEqual(b);
    const w = kitchen.change(kitchen.normal(kitchen.START['wall-cabinets']), 'map', 'gohd'); expect(w.map).toBe('gohd'); expect(kitchen.blocks(w).some(x => x.part === 'glass')).toBe(true); [b, w].forEach(o => { expect(JSON.stringify(kitchen.blocks(o))).not.toMatch(/null|NaN/); kitchen.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); });
  });
  test('36 real boards with a photo, a code and both languages', () => { const y = FINISHES.filter(f => /^yas/.test(f.id)); expect(y).toHaveLength(36); expect(new Set(y.map(f => f.id)).size).toBe(36); expect(new Set(y.map(f => f.n[0])).size).toBe(36); y.forEach(f => { expect(f.n[1]).toMatch(AR); expect(f.img).toMatch(/^https:.*\.jpg$/); expect(f.id).toMatch(/^[a-z0-9]+$/); expect(['wood', 'board']).toContain(f.group); }); });
  test('another shape of the same room keeps the size and the materials that fit', () => {
    const o = cabinet.change(cabinet.normal(cabinet.START['bedroom-cabinets']), 'w', 200), a = readLine(askText({ id: 'bedroom-cabinets', b: cabinet.code(o), q: 1, m: { front: 'navy' } })).ask, k = carry(a, product('linen-cabinets')); expect(cabinet.normal(k.b).w).toBe(200); expect(k.m).toEqual({ front: 'navy' }); expect(carry(a, product('beds')).m).toBeUndefined();
  });
  test('the shapes of a room stand first in the designer; a tap changes the shape', async () => {
    render(<MemoryRouter initialEntries={['/bloom-eshop/design?p=bedroom-cabinets']}><BloomPage designer /></MemoryRouter>); await settle(50); const kinds = screen.getByRole('group', { name: 'Choose the shape first' }); expect(within(kinds).getAllByRole('button').length).toBeGreaterThan(5); fireEvent.click(within(kinds).getByRole('button', { name: /^Beds$/ })); await settle(50); expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Beds');
  });
});
describe('kitchens, islands, pantries and worktops', () => {
  const ids = Object.keys(kitchen.START), ups = ['door', 'slide', 'glass', 'gslide', 'open', 'shelf', 'none'], all = [...ids.map(id => kitchen.normal(kitchen.START[id])), ...['k', 'b', 'w', 't', 'i', 'c'].flatMap(kind => ['door', 'draw', 'mix', 'slide', 'open'].flatMap((fr, i) => ups.map((up, j) => kitchen.normal({ kind, fr, up, lay: ['i', 'l', 'u'][(i + j) % 3], w: [90, 200, 380, 520, 700][(i * 2 + j) % 5], d: [62, 200, 300, 420, 600][(i + j) % 5], uh: [40, 75, 110][j % 3], ch: 90, tt: 4, tall: j % 4, tu: ['pantry', 'oven', 'fridge', 'both'][i % 4], fc: ['flat', 'frame', 'flute', 'slat'][j % 4], hd: ['bar', 'knob', 'edge', 'cut'][(i + j) % 4], hood: ['built', 'chim', 'none'][j % 3], sp: ['none', 'low', 'full'][i % 3], st: 3, sink: 1, hob: i % 4 ? 1 : 0, oven: j % 2, dw: 1, wf: i % 2, isl: (i + j) % 2, lit: 1, see: j % 2, fill: 1, sc: 1, bin: 1, cut: 1, crn: 1 }))))];
  test('all seven products have it, each with its own start', () => { expect(ids).toHaveLength(7); ids.forEach(id => { expect(BUILDS[id]).toBe(kitchen); expect(product(id)).toBeTruthy(); expect(kitchen.code(kitchen.normal(kitchen.START[id]))).toBe(kitchen.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => {
    ['', 'z.9.9.9', 'k.9999.9999.9999.u.999.999.99.draw.gslide.9.both.x.y.z.99.full.99.1.1.1.1.1.1.1.1.1.1.1.1.1', 'k.1.1.1.u.1.1.1.x.none.3', 'constructor.1', ...all].forEach(x => { const o = kitchen.normal(x), r = kitchen.range(o); expect(kitchen.normal(kitchen.code(o))).toEqual(o); Object.keys(r).forEach(k => expect([kitchen.code(o), k, o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([kitchen.code(o), k, true, true])); expect(kitchen.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn fits the size it says, stands on the floor and has no broken board', () => {
    all.forEach(o => { const B = kitchen.blocks(o), [W, H, D] = kitchen.size(o), at = kitchen.code(o); expect(JSON.stringify(B)).not.toMatch(/null/); B.forEach(b => b.s && b.s.forEach(v => expect([at, v > 0]).toEqual([at, true]))); const e = B.filter(b => b.s).map(b => [0, 1, 2].map(i => [b.c[i] - b.s[i] / 2, b.c[i] + b.s[i] / 2])), lo = i => Math.min(...e.map(x => x[i][0])), hi = i => Math.max(...e.map(x => x[i][1]));
      expect([at, lo(1) >= -.01, hi(1) <= H + 8 || o.hood === 'chim' || o.up === 'none', Math.abs(hi(0) - lo(0) - W) < 9, hi(2) - lo(2) - D < 26, D - hi(2) + lo(2) < 14]).toEqual([at, true, true, true, true, true]); });
  });
  test('an island, a hob and tall cabinets bring what they need', () => {
    const o = kitchen.normal(kitchen.START['kitchen-cabinets']), i = kitchen.change(o, 'isl', 1); expect(i).toMatchObject({ isl: 1, st: 2 }); ['i', 'l', 'u'].forEach(lay => expect(kitchen.change(kitchen.change(o, 'lay', lay), 'isl', 1).isl).toBe(1)); expect(kitchen.change(kitchen.change(kitchen.change(o, 'tall', 0), 'hob', 0), 'hob', 1)).toMatchObject({ hob: 1, oven: 1, hood: 'built' }); ['slide', 'gslide'].forEach(up => expect(kitchen.change(o, 'up', up).up).toBe(up));
  });
  test('Arabic has no English in it, and appliances are never offered as a material', () => {
    all.forEach(o => { kitchen.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); Object.values(kitchen.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([, n]) => expect(n[1]).toMatch(AR)); if (x.t === 'pills') expect([kitchen.code(o), x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([kitchen.code(o), x.k, true]); if (x.r) expect([x.k, x.r[1] >= x.r[0]]).toEqual([x.k, true]); }); const given = kitchen.parts(o, 'kitchen-cabinets').map(p => p.part), extra = kitchen.fixed(o).map(p => p.part); extra.forEach(p => expect(given).not.toContain(p)); kitchen.blocks(o).forEach(b => expect([kitchen.code(o), b.part, [...given, ...extra].includes(b.part)]).toEqual([kitchen.code(o), b.part, true])); });
  });
  test('[BLOOM-KITCHEN-DRAW] a whole kitchen is drawn by hand, wall by wall', () => {
    const o = kitchen.normal(kitchen.START['kitchen-cabinets']), f = kitchen.change(o, 'free', 1), W = kitchen.walls(f); expect(W.map(w => w.id)).toEqual(['b', 'l']); expect(f).toMatchObject({ sink: 1, hob: 1, dw: 1, oven: o.oven, tall: 2, tu: 'both', hood: 'built' });
    expect(kitchen.change(f, 'free', 0).map).toBe(''); const put = kitchen.change(f, 'wall', 'b:' + 'fkmwd_nnggl'.slice(0, 99)); expect(kitchen.walls(put)[0]).toEqual({ id: 'b', low: 'fkmwd', up: 'nnggl' }); expect(kitchen.walls(put)[1]).toEqual(W[1]);
    const less = kitchen.change(put, 'cols', 'b:4'); expect(kitchen.walls(less)[0].low).toBe('fkmw'); expect(kitchen.walls(kitchen.change(put, 'w', 250))[0].low).toContain('k'); expect(kitchen.walls(kitchen.change(put, 'lay', 'u')).map(w => w.id)).toEqual(['b', 'l', 'r']); expect(kitchen.walls(kitchen.change(put, 'lay', 'i'))).toHaveLength(1);
    const lows = 'dwxsokmcvnpef', ups2 = 'dsgholun'; let z = 7; const rnd = n => { z = (z * 1103515245 + 12345) % 2147483648; return Math.floor(z / 65536) % n; };
    for (let i = 0; i < 160; i++) {
      const lay = ['i', 'l', 'u'][i % 3], wall = () => { const n = 1 + rnd(12); return Array.from({ length: n }, () => lows[rnd(13)]).join('') + '_' + Array.from({ length: n }, () => ups2[rnd(8)]).join(''); }, x = kitchen.normal({ ...o, lay, w: 180 + rnd(520), d: 160 + rnd(440), isl: i % 2, st: 3, see: i % 5 === 0, hood: i % 4 ? 'built' : 'chim', lit: 1, fill: 1, map: [wall(), wall(), wall()].join('-') }), at = kitchen.code(x);
      expect(kitchen.normal(at)).toEqual(x); expect(at.length).toBeLessThan(200); expect([at, kitchen.walls(x).length]).toEqual([at, { i: 1, l: 2, u: 3 }[lay]]); const Bk = kitchen.blocks(x); expect(JSON.stringify(Bk)).not.toMatch(/null|NaN/); Bk.forEach(b => b.s && b.s.forEach(v => expect([at, b, v > 0]).toEqual([at, b, true])));
      const given = kitchen.parts(x, 'kitchen-cabinets').map(p => p.part), extra = kitchen.fixed(x).map(p => p.part); Bk.forEach(b => expect([at, b.part, [...given, ...extra].includes(b.part)]).toEqual([at, b.part, true])); const [bw, , bd] = kitchen.size(x); Bk.filter(b => b.s).forEach(b => expect([at, b.part, Math.abs(b.c[0]) + b.s[0] / 2 <= bw / 2 + 5, Math.abs(b.c[2]) + b.s[2] / 2 <= bd / 2 + 26]).toEqual([at, b.part, true, true]));
      kitchen.spec(x, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); Object.values(kitchen.controls(x)).flat().forEach(c => expect(c.n[1]).toMatch(AR)); expect(leadText(readBag([askText({ id: 'kitchen-cabinets', b: at, q: 1 })])).length).toBeLessThan(2000);
    }
    expect(kitchen.spec(put, 0)).toContainEqual(['Back wall, below', '5 × 64 cm: Fridge, Sink, Dishwasher, Drawers, Doors']); expect(kitchen.spec(put, 0)).toContainEqual(['Back wall, on the wall', 'Nothing, Glass doors ×2, Floating shelves']);
  });
  test('[BLOOM-PAD] the drawing board: ready units stand, hang and sit against each other, with sizes in steps of 5', () => {
    const M = require('../bloom/padModel'), paper = { w: 320, h: 251.7 }; let l = []; const add = k => { const u = M.place(l, k, paper, 'wood'); l = [...l, u]; return u; };
    const a = add('base'), b = add('sink'), c = add('wall'), t = add('tall'); expect([a.x + a.w, a.y + a.h]).toEqual([b.x, paper.h - M.FLOOR]); expect(c.x).toBe(a.x); expect(c.y + c.h).toBeLessThan(a.y); expect(t.h % 5).toBe(0); for (let i = 0; i < 14; i++) { const u = add(M.UNITS[i % 12].k); expect(u.x >= 0 && u.x + u.w <= paper.w && u.y >= 0).toBe(true); }
    M.UNITS.forEach(u => expect(u.n[1]).toMatch(AR)); const w = { t: 'unit', k: 'wall', x: 0, y: 0, w: 60, h: 70 }; expect(M.settle(w, [a, w], a.x + a.w + 5, 33, paper)).toEqual({ x: a.x + a.w, y: 35 }); expect(M.settle(w, [w], 900, -40, paper)).toEqual({ x: 260, y: 0 });
    const g = M.resize(a, 5, 10, paper); expect([g.w, g.h, g.y + g.h]).toEqual([65, 100, a.y + a.h]); expect(M.straight([0, 0], [100, 5])).toEqual([100, 0]); expect(M.length([0, 0], [30, 40])).toBe(50); expect(M.hit([a], [a.x + 5, a.y + 5], 3)).toBe(0); expect(M.hit([{ t: 'line', a: [0, 0], b: [100, 0] }], [50, 2], 3)).toBe(0); expect(M.hit([a], [300, 3], 3)).toBe(-1); expect(M.move({ t: 'pen', p: [[1, 1]] }, 2, 3).p).toEqual([[3, 4]]);
  });
  test('the staff read the whole kitchen', () => { expect(leadText(readBag([askText({ id: 'kitchen-cabinets', b: kitchen.START['kitchen-cabinets'], q: 1, m: { front2: 'navy' } })]))).toMatch(/Layout: Corner, Width: 380 cm, Worktop height: 90 cm, Depth of the room: 300 cm.*Tall cabinets: 2, Inside the tall cabinets: Fridge and oven.*Sink: Yes, Hob: Yes.*Upper fronts: Navy/); });
});

describe('doors, wall panels, partitions, skirting and mirrors', () => {
  const ids = Object.keys(door.START), on = { tr: 1, sd: 1, see: 1, lk: 1, cl: 1, kp: 1, ac: 1, sc: 1, hh: 1, lit: 1, cap: 1, pl: 1, wh: 1, shf: 1 }, styles = { d: 'flat one two four six hline vline flute louv barn', s: 'flat one two four six hline vline flute louv barn', p: 'flat one two six vline', j: 'flat', a: 'flat', c: 'board flute slat square plain tile soft', n: 'slat turn bar grid shelf', o: 'none top full', k: 'flat bevel classic shadow', m: 'rect arch pill oval round' };
  const all = [...ids.map(id => door.normal(door.START[id])), ...Object.keys(styles).flatMap(kind => styles[kind].split(' ').flatMap((st, i) => [0, 1, 2, 3, 4].map(j => door.normal({ kind, st, gl: ['none', 'top', 'full', 'grid', 'strip'][j], hd: ['lever', 'knob', 'pull', 'cut'][j % 4], hand: j % 2 ? 'r' : 'l', fm: ['flat', 'classic', 'round', 'none'][(i + j) % 4], tk: j % 2 ? 'box' : 'rail', fire: [0, 30, 60, 90, 120][j], n: 1 + (j % 3), w: [70, 120, 200, 330, 480][(i + j) % 5], h: [60, 120, 200, 240, 300][j], dir: j % 2 ? 'h' : 'v', lay: ['i', 'l', 'u'][j % 3], mt: ['wall', 'lean', 'stand'][j % 3], fw: j * 3, ...(j % 2 ? on : {}) }))))];
  test('all fifteen products have it, each with its own start', () => { expect(ids).toHaveLength(15); ids.forEach(id => { expect(BUILDS[id]).toBe(door); expect(product(id)).toBeTruthy(); expect(door.code(door.normal(door.START[id]))).toBe(door.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => {
    ['', 'z.9', 'd.9999.9999.999.9.x.y.z', 'o.9999.1.1.99.top', 'm.9999.1.1.1.round', 'constructor', ...all].forEach(x => { const o = door.normal(x), r = door.range(o); expect(door.normal(door.code(o))).toEqual(o); Object.keys(r).forEach(k => expect([door.code(o), k, o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([door.code(o), k, true, true])); expect(door.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn stands on the floor, keeps its size and has no broken block', () => {
    all.forEach(o => { const B = door.blocks(o), [W, H] = door.size(o), at = door.code(o); expect(JSON.stringify(B)).not.toMatch(/null/); B.forEach(b => b.s && b.s.forEach(v => expect([at, v > 0]).toEqual([at, true]))); const e = B.filter(b => b.s && !b.ry && !b.rx && !b.rz && b.t !== 'pillow'), lo = Math.min(...e.map(b => (b.t === 'pane' ? b.c[1] : b.c[1] - b.s[1] / 2))); expect([at, lo >= -2]).toEqual([at, true]);
      if ('cno'.includes(o.kind)) { const x = e.filter(b => b.part !== 'glow'), hi = i => Math.max(...x.map(b => b.c[i] + b.s[i] / 2)), low = i => Math.min(...x.map(b => b.c[i] - b.s[i] / 2)); expect([at, Math.abs(hi(0) - low(0) - W) < 9, Math.abs(hi(1) - H) < 2]).toEqual([at, true, true]); } });
  });
  test('two doors are twice as wide, glass and style never contradict each other', () => {
    const o = door.normal(door.START['wooden-doors']), two = door.change(o, 'n', 2); expect(two).toMatchObject({ n: 2, w: 180 }); expect(door.change(two, 'n', 1).w).toBe(90); const b = door.change(o, 'st', 'barn'); expect(door.change(b, 'gl', 'full')).toMatchObject({ gl: 'full', st: 'flat' }); expect(door.change(door.normal(door.START['dressing-mirrors']), 'st', 'round')).toMatchObject({ mt: 'wall' });
    ['four', 'louv', 'hline'].forEach(st => expect(door.change(o, 'st', st).st).toBe(st)); ['top', 'full', 'grid', 'strip'].forEach(gl => expect(door.change(o, 'gl', gl).gl).toBe(gl));
  });
  test('Arabic has no English in it, and the wall around is never offered as a material', () => {
    all.forEach(o => { door.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); Object.values(door.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([, n]) => expect(n[1]).toMatch(AR)); if (x.t === 'pills') expect([door.code(o), x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([door.code(o), x.k, true]); if (x.r) expect([x.k, x.r[1] >= x.r[0]]).toEqual([x.k, true]); }); const given = door.parts(o, 'wooden-doors').map(p => p.part), extra = door.fixed(o).map(p => p.part); extra.forEach(p => expect(given).not.toContain(p)); door.blocks(o).forEach(b => expect([door.code(o), b.part, [...given, ...extra].includes(b.part)]).toEqual([door.code(o), b.part, true])); });
  });
  test('the staff read the whole door, with the fire rating as a wish of the customer', () => { expect(leadText(readBag([askText({ id: 'fire-rated-doors', b: door.START['fire-rated-doors'], q: 2, m: { leaf: 'navy' } })]))).toMatch(/quantity 2, Doors: 1, Width: 100 cm, Height: 210 cm, Wall thickness: 14 cm.*Glass: Narrow window.*Fire rating you need: 60 minutes.*Door closer: Yes, Kick plate: Yes.*Door: Navy/); });
});

describe('tables and desks', () => {
  const ids = Object.keys(table.START), on = Object.fromEntries('sf gt ex wh pw sl bx fo mo sc aj so lit cb lk tu fill'.split(' ').map((k, i) => [k, i])), legs = 'four taper block frame tleg cross tres ped drum panel'.split(' ');
  const all = [...ids.map(id => table.normal(table.START[id])), ...['t', 'v', 'd', 'w'].flatMap(kind => legs.flatMap((lg, i) => ['rect', 'soft', 'round', 'oval', 'boat'].map((sh, j) => table.normal({ kind, lg, sh, ed: ['flat', 'round', 'thin'][(i + j) % 3], w: [60, 110, 160, 240, 480][(i + j) % 5], d: [45, 80, 120][(i + j) % 3], h: [36, 52, 74, 75, 100][(i * 2 + j) % 5], tt: 4, lay: j % 2 ? 'l' : 'i', hand: i % 2 ? 'r' : 'l', l: 200, dn: j, pd: ['none', 'l', 'r', 'b'][(i + j) % 4], mi: ['none', 'round', 'arch', 'rect', 'three'][j], hu: ['none', 'low', 'high'][i % 3], pp: 1 + j * 2, st: i * 2, ...Object.fromEntries(Object.keys(on).map((k, n) => [k, (n + i + j) % 2])) }))))];
  test('all eighteen products have it, each with its own start', () => { expect(ids).toHaveLength(18); ids.forEach(id => { expect(BUILDS[id]).toBe(table); expect(product(id)).toBeTruthy(); expect(table.code(table.normal(table.START[id]))).toBe(table.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => {
    ['', 'z.9', 't.9999.9999.999.round.thin.99.tres.l.999.r.9.b.x.y.9.99.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1', 't.30.30.20', 'd.90.120.70.rect.flat.2.tleg.l.10', 'constructor', ...all].forEach(x => { const o = table.normal(x), r = table.range(o); expect(table.normal(table.code(o))).toEqual(o); Object.keys(r).forEach(k => expect([table.code(o), k, o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([table.code(o), k, true, true])); expect(table.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn stands on the floor, has the size of its top and as many chairs as it says', () => {
    all.forEach(o => { const B = table.blocks(o), [W, H, D] = table.size(o), at = table.code(o); expect(JSON.stringify(B)).not.toMatch(/null/); B.forEach(b => b.s && b.s.forEach(v => expect([at, v > 0]).toEqual([at, true]))); const y = B.flatMap(b => (b.a ? [b.a[1], b.b[1]] : b.s && b.t !== 'pane' ? [b.c[1] - b.s[1] / 2] : [])); expect([at, Math.min(...y) >= -.2]).toEqual([at, true]);
      const T = B.filter(b => ['top', 'pane'].includes(b.part) && b.c[1] > H - o.tt - 2 && b.c[1] < H + .5), q = b => (Math.abs(((b.ry || 0) / 90) % 2) === 1 ? [b.s[2], b.s[1], b.s[0]] : b.s), span = i => Math.max(...T.map(b => b.c[i] + q(b)[i] / 2)) - Math.min(...T.map(b => b.c[i] - q(b)[i] / 2)); expect([at, Math.abs(span(0) - W) < 1.5, Math.abs(span(2) - D) < 3, Math.abs(Math.max(...T.map(b => b.c[1] + b.s[1] / 2)) - H) < .2]).toEqual([at, true, true, true]);
      if (o.kind === 't') expect([at, B.filter(b => b.part === 'cover').length / 2]).toEqual([at, o.st]); });
  });
  test('a round table stays round, a corner desk has a return, people come in pairs', () => {
    const d = table.normal(table.START['dining-tables']), r = table.change(d, 'sh', 'round'); expect(r.w).toBe(r.d); expect(table.change(r, 'w', 140).d).toBe(140); expect(table.change(r, 'sh', 'rect').w).toBeGreaterThan(r.w); const k = table.change(table.normal(table.START['office-desks']), 'lay', 'l'); expect(k.lay).toBe('l'); expect(k.l).toBeGreaterThan(k.d); expect(table.size(k)[2]).toBe(k.l); expect(table.normal({ kind: 'w', pp: 5 }).pp).toBe(6); expect(table.size(table.normal({ kind: 'w', w: 140, d: 70, pp: 6 }))[0]).toBe(420);
  });
  test('Arabic has no English in it, every choice shown can be made, and the things on the table are never offered', () => {
    all.forEach(o => { table.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); Object.values(table.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([v, n]) => { expect(n[1]).toMatch(/[\u0600-\u06ff]|^\d$/); if (x.k !== 'pd' && x.k !== 'pp') expect([table.code(o), x.k, v, table.change(o, x.k, v)[x.k]]).toEqual([table.code(o), x.k, v, v]); }); if (x.t === 'pills') expect([table.code(o), x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([table.code(o), x.k, true]); if (x.r) expect([x.k, x.r[1] >= x.r[0]]).toEqual([x.k, true]); }); const given = table.parts(o, 'dining-tables').map(p => p.part), extra = table.fixed(o).map(p => p.part); extra.forEach(p => expect(given).not.toContain(p)); table.blocks(o).forEach(b => expect([table.code(o), b.part, [...given, ...extra].includes(b.part)]).toEqual([table.code(o), b.part, true])); });
  });
  test('the staff read the whole table', () => { expect(leadText(readBag([askText({ id: 'dining-tables', b: table.START['dining-tables'], q: 1, m: { top: 'travertine' } })]))).toMatch(/Shape: Rounded corners, Width: 220 cm, Depth: 100 cm, Height: 75 cm.*Legs: Trestle, Chairs: 6.*Top: Travertine/); });
});

/* every corner of every block, bent and turned as it is drawn */
const points = b => { if (b.a) return [b.a, b.b]; if (b.p) return b.p.map(q => [b.c[0], b.c[1] + q[1], b.c[2]]); if (!b.s) return []; const t = [-.5, -.25, 0, .25, .5], c = (b.ry || 0) * Math.PI / 180, x = (b.rx || 0) * Math.PI / 180; return t.flatMap(i => [-.5, .5].flatMap(j => [-.5, .5].map(k => { let p = [i * b.s[0], j * b.s[1], k * b.s[2]]; if (b.bend) { const a = p[0] / b.bend, r = b.bend - p[2]; p = [Math.sin(a) * r, p[1], b.bend - Math.cos(a) * r]; } p = [p[0], p[1] * Math.cos(x) - p[2] * Math.sin(x), p[1] * Math.sin(x) + p[2] * Math.cos(x)]; return [b.c[0] + p[0] * Math.cos(c) + p[2] * Math.sin(c), b.c[1] + p[1], b.c[2] + p[2] * Math.cos(c) - p[0] * Math.sin(c)]; }))); };
describe('armchairs, recliners, poufs, banquettes and curved sofas', () => {
  const ids = Object.keys(seat.START), sw = 'op ott el cu sg tr pl rl wp'.split(' '), all = [...ids.map(id => seat.normal(seat.START[id])), ...[...'arpbocls'].flatMap(kind => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => seat.normal({ kind, w: [60, 90, 150, 240, 420, 700][i % 6], d: [40, 85, 110][i % 3], h: [30, 70, 90, 140][i % 4], sh: [38, 44, 50][i % 3], st: { a: ['tub', 'classic', 'wing', 'frame'], p: ['plain', 'tuft', 'ribs'], o: ['slat', 'pipe'], s: ['pull', 'fold', 'click'] }[kind]?.[i % 3 + (kind === 'a' && i > 8 ? 1 : 0)], back: ['tight', 'channel', 'tuft', 'loose'][(i >> 1) % 4], arm: ['slim', 'wide', 'round', 'none'][i % 4], legs: ['wood', 'metal', 'base', 'turn', 'rock'][i % 5], lay: ['i', 'l', 'u'][i % 3], l: 220, n: 1 + i % 5 + (kind === 'l' ? 4 : 0), ang: 20 + i * 15, pc: i % 7, tb: i % 3, ...Object.fromEntries(sw.map((k, n) => [k, (n + i) % 2])) })))];
  test('all twelve products have it, each with its own start', () => { expect(ids).toHaveLength(11); expect(BUILDS.loveseats).toBe(sofa); expect(product('loveseats')).toBeTruthy(); expect(sofa.code(sofa.normal(sofa.START.loveseats))).toBe(sofa.START.loveseats); ids.forEach(id => { expect(BUILDS[id]).toBe(seat); expect(product(id)).toBeTruthy(); expect(seat.code(seat.normal(seat.START[id]))).toBe(seat.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => {
    ['', 'z.9', 'c.9999.999.999.99.x.y.z.q.w.9999.99.999.99.9.1.1.1.1.1.1.1.1.1', 'c.10.10.10.10.a.a.a.a.a.1.1.360', 'constructor', ...all].forEach(x => { const o = seat.normal(x), r = seat.range(o); expect(seat.normal(seat.code(o))).toEqual(o); Object.keys(r).forEach(k => expect([seat.code(o), k, r[k][0] <= r[k][1], o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([seat.code(o), k, true, true, true])); expect(seat.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn stands on the floor and is as large as it says, open or closed', () => {
    all.forEach(o => { const B = seat.blocks(o), [W, H, D] = seat.outer(o), at = seat.code(o), P = B.filter(b => !['leafy', 'cushion', 'cushion2'].includes(b.part)).flatMap(points), hi = i => Math.max(...P.map(p => p[i])), lo = i => Math.min(...P.map(p => p[i])); expect(JSON.stringify(B)).not.toMatch(/null/); B.forEach(b => b.s && b.s.forEach(v => expect([at, v > 0]).toEqual([at, true])));
      expect([at, 'floor', lo(1) >= -1, lo(1) < 5]).toEqual([at, 'floor', true, true]); expect([at, 'wide', Math.round(hi(0) - lo(0)), Math.abs(hi(0) - lo(0) - W) < 14]).toEqual([at, 'wide', expect.any(Number), true]); expect([at, 'deep', Math.round(hi(2) - lo(2)), Math.abs(hi(2) - lo(2) - D) < 14]).toEqual([at, 'deep', expect.any(Number), true]); if (o.kind !== 'p' && !(o.kind === 'r' && o.op)) expect([at, 'high', o.h, Math.abs(Math.max(...B.filter(b => ['cover', 'trim'].includes(b.part)).flatMap(points).map(p => p[1])) - o.h) < 9]).toEqual([at, 'high', o.h, true]); });
  });
  test('a tub stays round enough, a corner has a side, a curve never bends tighter than the sofa allows, the bed needs room', () => {
    const a = seat.normal(seat.START.armchairs); expect(seat.change(a, 'w', 100).d).toBeGreaterThanOrEqual(88); expect(seat.change(a, 'st', 'wing').h).toBeGreaterThan(100); const b = seat.change(seat.normal(seat.START['banquette-seating']), 'lay', 'u'); expect(b.l).toBeGreaterThan(b.d); expect(seat.size(b)[2]).toBe(b.l); expect(seat.change(b, 'lay', 'i').l).toBe(0);
    const c = seat.normal(seat.START['curved-furniture']); expect(seat.change(c, 'w', 150).ang).toBeLessThan(c.ang); const s = seat.normal(seat.START['sofa-beds']); expect(seat.outer(s)[2]).toBeGreaterThan(200); expect(seat.outer(seat.change(s, 'op', 0))[2]).toBe(s.d); expect(seat.spec(s, 0)).toContainEqual(['Bed size', '194 x 200 cm']); expect(seat.change(s, 'n', 2).w).toBeLessThan(s.w);
  });
  test('Arabic has no English in it, every choice shown can be made, and what only stands around is never offered', () => {
    all.forEach(o => { seat.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); Object.values(seat.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([v, n]) => { expect(n[1]).toMatch(AR); expect([seat.code(o), x.k, v, seat.change(o, x.k, v)[x.k]]).toEqual([seat.code(o), x.k, v, v]); }); if (x.t === 'pills' && x.k !== 'ang') expect([seat.code(o), x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([seat.code(o), x.k, true]); if (x.t === 'switch') expect([seat.code(o), x.k, seat.change(o, x.k, o[x.k] ? 0 : 1)[x.k]]).toEqual([seat.code(o), x.k, o[x.k] ? 0 : 1]); if (x.r) expect([x.k, x.r[1] >= x.r[0]]).toEqual([x.k, true]); }); const given = seat.parts(o, 'armchairs').map(p => p.part), extra = seat.fixed(o).map(p => p.part); extra.forEach(p => expect(given).not.toContain(p)); const drawn = seat.blocks(o); drawn.forEach(b => expect([seat.code(o), b.part, [...given, ...extra].includes(b.part)]).toEqual([seat.code(o), b.part, true])); given.filter(p => !/cushion/.test(p)).forEach(p => expect([seat.code(o), p, drawn.some(b => b.part === p)]).toEqual([seat.code(o), p, true])); });
  });
  test('the staff read the whole chair', () => { expect(leadText(readBag([askText({ id: 'recliners', b: seat.START.recliners, q: 1, m: { cover: 'cognac' } })]))).toMatch(/Seats: 1, Width: 98 cm, Depth: 96 cm, Height: 104 cm, Seat height: 46 cm, Depth when open: 1\d\d cm, Electric: Yes, Cup holders: Yes.*Covering: Leather cognac/); });
});
describe('chairs, benches, stools and outdoor seats', () => {
  const ids = Object.keys(chair.START), sw = 'ar hd aj sk ft wt sg cu op cv cr tb li wh wp'.split(' '), S = { c: ['pad', 'wrap', 'slats', 'ply'], o: ['pad', 'mesh'], k: ['bear', 'round', 'ply'], s: ['pad', 'wrap', 'none'], e: ['rope', 'slats'], b: ['none', 'slats', 'pad'], g: ['slats', 'pad'], a: ['pad', 'ply'] };
  const all = [...ids.map(id => chair.normal(chair.START[id])), ...[...'cokseblgyua'].flatMap(kind => Array.from({ length: 16 }, (_, i) => chair.normal({ kind, w: [30, 52, 70, 180, 420][i % 5], d: [30, 60, 110, 260][i % 4], h: [60, 85, 115, 160, 260][(i * 2) % 5], sh: [28, 44, 50, 80][i % 4], st: S[kind] && S[kind][i % S[kind].length], ss: ['pad', 'board', 'slat'][(i >> 1) % 3], legs: { c: ['wood', 'metal', 'sled', 'ped'], o: ['cast', 'sled'], b: ['wood', 'cross', 'metal', 'box'] }[kind]?.[(i >> 2) % 4] || ['wood', 'metal', 'ped'][i % 3], lay: ['i', 'l', 'u'][i % 3], n: 1 + i, um: 180 + i * 15, ang: [0, 30, 55][i % 3], pc: i % 7, ...Object.fromEntries(sw.map((q, m) => [q, (m + i + (i >> 2)) % 2])) })))];
  test('all sixteen products have it, each with its own start', () => { expect(ids).toHaveLength(16); ids.forEach(id => { expect(BUILDS[id]).toBe(chair); expect(product(id)).toBeTruthy(); expect(chair.code(chair.normal(chair.START[id]))).toBe(chair.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => {
    ['', 'z.9', 'cokse.9', 'u.9999.999.999.99.x.y.z.q.99.999.99.99.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1', 'l.1.1.1.1.a.b.c.d.0.0.7', 'constructor', ...all].forEach(x => { const o = chair.normal(x), r = chair.range(o); expect(chair.normal(chair.code(o))).toEqual(o); Object.keys(r).forEach(k => expect([chair.code(o), k, r[k][0] <= r[k][1], o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([chair.code(o), k, true, true, true])); expect(chair.code(o).length).toBeLessThan(120); });
  });
  test('what is drawn stands on the floor and is as large as it says', () => {
    const out = []; all.forEach(o => { const B = chair.blocks(o), [W, H, D] = chair.outer(o), at = chair.code(o), free = o.kind === 'u' || o.op, off = (x, y, n) => (free ? x - y > n : Math.abs(x - y) > n), P = B.filter(b => !['cushion', 'cushion2', 'towel'].includes(b.part)).flatMap(b => (b.t === 'turn' ? b.p.flatMap(([r, y]) => [[b.c[0] - r, b.c[1] + y, b.c[2]], [b.c[0] + r, b.c[1] + y, b.c[2] - r], [b.c[0], b.c[1] + y, b.c[2] + r]]) : b.t === 'shell' ? [[b.c[0] - b.s[0] / 2, b.c[1], b.c[2]], [b.c[0] + b.s[0] / 2, b.c[1] + b.s[1], b.c[2] - b.s[2] / 2]] : points(b))), lo = i => Math.min(...P.map(p => p[i])), hi = i => Math.max(...P.map(p => p[i])); expect(JSON.stringify(B)).not.toMatch(/null/); B.forEach(b => b.s && b.s.forEach(v => expect([at, b.t, v > 0]).toEqual([at, b.t, true])));
      if (lo(1) < -.5 || lo(1) > 3) out.push(`${at} floor ${lo(1)}`); const w = hi(0) - lo(0), d = hi(2) - lo(2); if (off(w, W, 10)) out.push(`${at} wide ${w} ${W}`); if (off(d, D, 11)) out.push(`${at} deep ${d} ${D}`); if (Math.abs(hi(1) - H) > 7) out.push(`${at} high ${hi(1)} ${H}`); }); expect(out).toEqual([]);
  });
  test('a choice brings what it needs with it', () => {
    const c = chair.normal(chair.START['dining-chairs']), b = chair.normal(chair.START['bedroom-benches']), u = chair.normal(chair.START['patio-furniture']); expect(chair.change(c, 'wt', 1)).toMatchObject({ wt: 1, ar: 1 }); expect(chair.change(chair.change(c, 'wt', 1), 'ar', 0).wt).toBe(0); expect(chair.change(c, 'sh', 50).h).toBe(c.h + 3); expect(chair.change(b, 'sg', 1).legs).toBe('box'); expect(chair.change(b, 'st', 'slats').h).toBeGreaterThan(b.sh + 27); expect(chair.change(b, 'st', 'slats').d).toBeGreaterThanOrEqual(48);
    expect(chair.change(u, 'lay', 'l').w).toBeGreaterThan(u.w); expect(chair.outer(chair.change(u, 'cv', 0))[1]).toBeLessThan(100); const l = chair.normal(chair.START['sun-loungers']); expect(chair.change(l, 'ang', 0).h).toBeLessThan(l.h); expect(chair.size(chair.change(l, 'n', 2))[0]).toBe(199); expect(chair.size(chair.normal({ kind: 'a', n: 10, w: 55 }))[0]).toBe(558);
  });
  test('Arabic has no English in it, every choice shown can be made, and what only stands around is never offered', () => {
    all.forEach(o => { chair.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); chair.spec(o, 0).forEach(([n, v]) => expect(n + v).not.toMatch(/undefined|[\u0600-\u06ff]/)); const at = chair.code(o); Object.values(chair.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([v, n]) => { expect(n[1]).toMatch(AR); expect([at, x.k, v, chair.change(o, x.k, v)[x.k]]).toEqual([at, x.k, v, v]); }); if (x.t === 'pills') expect([at, x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([at, x.k, true]); if (x.t === 'switch') expect([at, x.k, chair.change(o, x.k, o[x.k] ? 0 : 1)[x.k]]).toEqual([at, x.k, o[x.k] ? 0 : 1]); if (x.r) expect([x.k, x.r[1] >= x.r[0]]).toEqual([x.k, true]); }); const given = chair.parts(o, 'dining-chairs').map(p => p.part), extra = chair.fixed(o).map(p => p.part); extra.forEach(p => expect(given).not.toContain(p)); chair.blocks(o).forEach(b => expect([at, b.part, [...given, ...extra].includes(b.part)]).toEqual([at, b.part, true])); });
  });
  test('the staff read the whole set', () => { expect(leadText(readBag([askText({ id: 'patio-furniture', b: chair.START['patio-furniture'], q: 1, m: {} })]))).toMatch(/Seat: Upholstered, Table shape: Round, Chairs: 4, Across: 100 cm, Table height: 74 cm, Parasol width: 270 cm, Shade: Yes, Water-resistant fabric: Yes/); });
});
describe('components and materials', () => {
  const ids = Object.keys(component.START), all = ids.flatMap(id => { const o = component.normal(component.START[id]), out = [o]; Object.values(component.controls(o)).flat().forEach(x => { (x.v || []).forEach(([v]) => { const c = component.change(o, x.k, v); out.push(c); Object.entries(component.range(c)).forEach(([k, r]) => r.forEach(q => out.push(component.change(c, k, q)))); }); if (x.t === 'switch') out.push(component.change(o, x.k, o[x.k] ? 0 : 1)); }); return out; });
  test('all twenty-two products have it, each with its own start', () => { expect(ids).toHaveLength(22); ids.forEach(id => { expect(BUILDS[id]).toBe(component); expect(product(id).parts).toBe(true); expect(component.code(component.normal(component.START[id]))).toBe(component.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => { ['', 'z.9', 't.x.9999.9.9.1.2.3.4.5', 'g.butt.1.1.1.9999.a.b.9.9', 'constructor', 'a.toString.1', ...all].forEach(x => { const o = component.normal(x), r = component.range(o), at = component.code(o); expect(component.normal(at)).toEqual(o); Object.keys(r).forEach(k => expect([at, k, r[k][0] <= r[k][1], o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([at, k, true, true, true])); expect(at.length).toBeLessThan(60); }); });
  test('it stands on the floor, every material that is offered is on it, and nothing is broken', () => {
    const out = []; all.forEach(o => { const B = component.blocks(o), at = component.code(o), lo = Math.min(...B.filter(b => !b.rx && b.t !== 'leg').flatMap(b => (b.t === 'turn' ? b.p.map(q => b.c[1] + q[1]) : points(b).map(q => q[1])))), P = component.parts(o).map(x => x.part), F = component.fixed().map(x => x.part); if (/null|NaN/.test(JSON.stringify(B))) out.push(`${at} broken`); if (lo < -.6) out.push(`${at} floor ${lo}`); B.forEach(b => { if (!P.includes(b.part) && !F.includes(b.part)) out.push(`${at} ${b.part}`); if (b.s && Math.min(...b.s) <= 0) out.push(`${at} flat ${b.s}`); }); P.forEach(q => { if (!B.some(b => b.part === q)) out.push(`${at} no ${q}`); }); [...component.size(o), ...component.outer(o)].forEach(n => { if (!(n > 0)) out.push(`${at} size`); }); });
    expect(out.slice(0, 12)).toEqual([]);
  });
  test('a round top has one size, a sofa frame grows with its seats, a knob has no screw distance', () => { const t = component.change(component.normal(component.START['table-tops']), 'ty', 'round'); expect(component.size(t)[0]).toBe(component.size(t)[2]); expect(component.range(t).d).toBeUndefined(); const a = component.normal(component.START['sofa-frames']); expect(component.change(a, 'ty', '4').w).toBeGreaterThan(a.w); expect(component.change(a, 'ty', '1').w).toBeLessThan(120); const h = component.change(component.normal(component.START['handles-and-knobs']), 'ty', 'ball'); expect(component.spec(h, 0).map(x => x[0])).not.toContain('Between the screws'); expect(component.rule(h)).toBe(''); });
  test('Arabic has no English in it and every choice shown can be made', () => { all.forEach(o => { const at = component.code(o); component.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]|undefined/)); component.spec(o, 0).forEach(([n, v]) => expect(n + v).not.toMatch(/undefined|[\u0600-\u06ff]/)); Object.values(component.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([v]) => expect([at, x.k, component.change(o, x.k, v)[x.k]]).toEqual([at, x.k, v])); if (x.t === 'pills') expect([at, x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([at, x.k, true]); }); }); });
  test('the staff read the whole component', () => { expect(leadText(readBag([askText({ id: 'cabinet-doors', b: component.START['cabinet-doors'], q: 6, m: { front: 'navy', metal: 'brass' } })]))).toMatch(/quantity 6, Front: Framed, Handle: Bar, Width: 45 cm, Height: 72 cm, Thickness: 18 mm, Hinges on: The left, Fronts: Navy, Metal parts: Brass/); expect(leadText(readBag([askText({ id: 'edge-banding', b: component.START['edge-banding'], q: 30 })]))).toMatch(/quantity 30 m, Glue: With glue, Width: 22 mm, Thickness: 1 mm/); });
});
describe('counters, stands, kiosks and booths', () => {
  const ids = Object.keys(counter.START), sw = 'lo rs ca gl fo si sg li lk cb fl rf ct tv pc tb wl pw'.split(' ');
  const all = [...ids.map(id => counter.normal(counter.START[id])), ...[...'rbstekm'].flatMap(kind => Array.from({ length: 16 }, (_, i) => counter.normal({ kind, w: [90, 180, 260, 420, 700][i % 5], d: [40, 70, 160, 300][i % 4], h: [80, 100, 140, 220, 300][(i * 2) % 5], lay: (kind === 'e' ? ['o', 'i', 'l', 'u'] : ['i', 'l', 'j', 'u'])[(i >> 1) % 4], l: 200 + i * 9, sh: i % 2 ? 'rd' : 'sq', fr: ['ribs', 'flat', 'panels', 'lines'][i % 4], bk: ['shelf', 'doors', 'drawers', 'open'][(i >> 2) % 4], n: [2, 4, 6][i % 3], st: i % 5, ...Object.fromEntries(sw.map((q, k) => [q, (k + i + (i >> 2)) % 2])) })))];
  test('all nine products have it, each with its own start', () => { expect(ids).toHaveLength(9); ids.forEach(id => { expect(BUILDS[id]).toBe(counter); expect(product(id)).toBeTruthy(); expect(counter.code(counter.normal(counter.START[id]))).toBe(counter.START[id]); }); });
  test('any text becomes one the workshop can make, and stays the same afterwards', () => { ['', 'z.9', 'r.9999.999.999.u.9999.a.b.c.9.9.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1', 'm.1.1.1.x.0.0.0.0.9', 'constructor', ...all].forEach(x => { const o = counter.normal(x), r = counter.range(o); expect(counter.normal(counter.code(o))).toEqual(o); Object.keys(r).forEach(k => expect([counter.code(o), k, r[k][0] <= r[k][1], o[k] >= r[k][0], o[k] <= r[k][1]]).toEqual([counter.code(o), k, true, true, true])); expect(counter.code(o).length).toBeLessThan(120); }); });
  test('what is drawn stands on the floor and is as large as it says', () => {
    const out = []; all.forEach(o => { const B = counter.blocks(o), [W, , D] = counter.size(o), at = counter.code(o), P = B.flatMap(b => (b.t === 'turn' ? b.p.flatMap(([r, y]) => [[b.c[0] - r, b.c[1] + y, b.c[2]], [b.c[0] + r, b.c[1] + y, b.c[2]]]) : points(b))), lo = i => Math.min(...P.map(p => p[i])), hi = i => Math.max(...P.map(p => p[i])); if (/null|NaN/.test(JSON.stringify(B))) out.push(`${at} broken`); if (lo(1) < -.5 || lo(1) > .5) out.push(`${at} floor ${lo(1)}`); const e = o.kind === 'e', off = (x, y, n) => (e ? x - y > n : Math.abs(x - y) > n); if (off(hi(0) - lo(0), W, 9)) out.push(`${at} wide ${hi(0) - lo(0)} ${W}`); if (off(hi(2) - lo(2), D, 13)) out.push(`${at} deep ${hi(2) - lo(2)} ${D}`); if (!'rbst'.includes(o.kind) && o.h > 100 && Math.abs(hi(1) - o.h) > 4) out.push(`${at} high ${hi(1)} ${o.h}`); }); expect(out).toEqual([]);
  });
  test('a choice brings what it needs with it', () => { const r = counter.normal(counter.START['reception-desks']); expect(counter.change(r, 'rs', 1)).toMatchObject({ rs: 1, sh: 'sq' }); expect(counter.change(r, 'lk', 1).bk).toBe('drawers'); expect(counter.change(r, 'lay', 'l').l).toBeGreaterThan(r.d + 59); const m = counter.normal(counter.START['meeting-booths']); expect(counter.change(m, 'rf', 1).h).toBeGreaterThan(190); expect(counter.change(m, 'n', 6).d).toBeGreaterThan(m.d); expect(counter.change(m, 'tv', 1).wl).toBe(1); });
  test('Arabic has no English in it, every choice shown can be made, and what only stands on it is never offered', () => {
    all.forEach(o => { counter.spec(o, 1).forEach(([n, v]) => expect(n + v).not.toMatch(/[A-Za-z]/)); counter.spec(o, 0).forEach(([n, v]) => expect(n + v).not.toMatch(/undefined|[\u0600-\u06ff]/)); const at = counter.code(o); Object.values(counter.controls(o)).flat().forEach(x => { expect(x.n[1]).toMatch(AR); (x.v || []).forEach(([v]) => expect([at, x.k, v, counter.change(o, x.k, v)[x.k]]).toEqual([at, x.k, v, v])); if (x.t === 'pills') expect([at, x.k, x.v.some(([v]) => v === o[x.k])]).toEqual([at, x.k, true]); if (x.t === 'switch') expect([at, x.k, counter.change(o, x.k, o[x.k] ? 0 : 1)[x.k]]).toEqual([at, x.k, o[x.k] ? 0 : 1]); if (x.r) expect([at, x.k, x.r[1] >= x.r[0]]).toEqual([at, x.k, true]); }); const given = counter.parts(o, 'reception-desks').map(p => p.part), extra = counter.fixed(o).map(p => p.part); extra.forEach(p => expect(given).not.toContain(p)); counter.blocks(o).forEach(b => expect([at, b.part, [...given, ...extra].includes(b.part)]).toEqual([at, b.part, true])); });
  });
  test('the staff read the whole counter', () => { expect(leadText(readBag([askText({ id: 'bar-counters', b: counter.START['bar-counters'], q: 1, m: {} })]))).toMatch(/Layout: Straight, Shape: Square corners, Front: Framed, Width: 240 cm, Depth: 65 cm, Height: 108 cm, Staff side: Open shelves, Foot rail: Yes, Sink: Yes/); });
});
test('pictures: says which products still wait for theirs, never fails for it', () => {
  const fs = require('fs'), no = products.map(p => p.id).filter(id => !fs.existsSync(`public/bloom/p/${id}.webp`));
  if (no.length) console.info(`${no.length} of ${products.length} products have no picture yet (public/bloom/p/<id>.webp): ${no.join(', ')}`);   // eslint-disable-line no-console
  expect(Array.isArray(no)).toBe(true);
});

describe('a colour for every category, and the e-shop among the ready-made products', () => {
  const { toneOf, NAMES } = require('../bloom/tones'), { stockOf } = require('../bloom/Stock'), { categories } = require('../bloom/catalogue');
  test('no two categories share a colour, each has its rule, a new category keeps the one it gets', () => {
    const css = require('fs').readFileSync(require('path').join(__dirname, '../design/bloom.css'), 'utf8'), t = categories.map(c => toneOf(c.id)); expect(new Set(t).size).toBe(categories.length); NAMES.forEach(n => expect(css).toContain(`.bl[data-tone="${n}"]`)); expect(NAMES).toContain(toneOf('majlis')); expect(toneOf('majlis')).toBe(toneOf('majlis')); expect(toneOf('constructor')).toBeTruthy(); expect(toneOf('')).toBeUndefined();
  });
  const S = [{ id: '1', name: 'Round Dining Table', category: 'Dining Room', price: 100, stock: 2, image_url: 'a' }, { id: '2', name: 'Glass-Door Wardrobe', category: 'Adult Bedroom', price: 0, image_url: 'a' }, { id: '3', name: 'Low-Profile Bed', category: 'Adult Bedroom', price: 90, stock: 1, image_url: 'a' }, { id: '4', name: 'Base unit', category: '', price: 5, image_url: 'a' }, { id: '5', name: 'Odd piece', category: 'Last Pieces', price: 9, stock: 0, image_url: 'a' }], ids = (...a) => stockOf(S, ...a).map(p => p.id);
  test('each e-shop piece stands in its room; factory parts never show; what can be bought comes first', () => {
    expect(ids('kitchen-dining-furniture')).toEqual(['1']); expect(ids('bedroom-furniture')).toEqual(['3', '2']); expect(ids('wardrobes-storage')).toEqual(['2']); expect(ids('office-furniture')).toEqual([]); expect(ids('')).toEqual(['1', '3', '2', '5']); expect(ids('', 'bed')).toEqual(['3', '2']); expect(ids('', 'سرير')).toEqual(['3']); expect(stockOf(null, '')).toEqual([]);
  });
  test('one tap puts it in the cart of the e-shop, never in the quotation bag; sold out cannot be bought', () => {
    const add = jest.fn(); render(<MemoryRouter initialEntries={['/bloom-eshop/all']}><BloomPage products={S} addToCart={add} /></MemoryRouter>); fireEvent.click(screen.getByRole('button', { name: 'Add to cart: Round Dining Table' })); expect(add).toHaveBeenCalledWith(S[0]); expect(JSON.parse(localStorage.getItem('tc.bloom.bag.v1') || '[]')).toEqual([]); expect(screen.queryByRole('button', { name: 'Add to cart: Odd piece' })).toBeNull(); expect(screen.getByText('Sold out')).toBeTruthy(); expect(screen.getByRole('link', { name: 'See the product: Glass-Door Wardrobe' }).getAttribute('href')).toBe('/e-shop?p=2');
  });
});

test('the customize sign stands on every piece that can be changed, on no other, and counts them per room', () => {
  const { fitsIn, canDesign } = require('../bloom/Catalogue'), { designed } = require('../bloom/parts'), { categories } = require('../bloom/catalogue'), { PIECES } = require('../bloom/model'); const keys = Object.keys(PIECES), living = categories.find(c => c.id === 'living-room-furniture');
  const { unmount } = render(<MemoryRouter initialEntries={['/bloom-eshop/living-room-furniture']}><BloomPage products={[]} addToCart={() => {}} /></MemoryRouter>);
  const cards = [...document.querySelectorAll('article.bl-item')]; expect(cards).toHaveLength(living.items.length); cards.forEach(c => { const p = living.items.find(x => x.n[0] === c.querySelector('h2, h3').textContent); expect(!!c.querySelector('.bl-fit')).toBe(canDesign(p, keys) || designed(p)); }); const n = fitsIn(living, keys); expect(document.querySelectorAll('article .bl-fit')).toHaveLength(n); expect(n).toBeGreaterThan(0); unmount();
  render(<MemoryRouter initialEntries={['/bloom-eshop']}><BloomPage products={[]} addToCart={() => {}} /></MemoryRouter>); expect(document.querySelectorAll('.bl-wall .bl-fit')).toHaveLength(categories.filter(c => fitsIn(c, keys)).length); expect(screen.getAllByText(`${n} to customize`).length).toBeGreaterThan(0);
});

describe('the eight special pieces', () => {
  const ids = Object.keys(special.START), all = ids.flatMap(id => { const o = special.normal(special.START[id]), c = special.controls(o), out = [o]; Object.values(c).flat().forEach(x => { const v = x.t === 'pills' ? x.v.map(y => y[0]) : x.t === 'switch' ? [0, 1] : x.t === 'map' ? x.v.map(([k]) => k.repeat(x.at.length)) : x.r; v.forEach(y => out.push(special.change(o, x.k, y))); }); return out; });
  test('each has its own start, and any text becomes a piece that can be made', () => {
    expect(ids).toHaveLength(8); ids.forEach(id => { expect(BUILDS[id]).toBe(special); expect(product(id)).toBeTruthy(); }); expect(new Set(ids.map(id => special.START[id][0])).size).toBe(8);
    [...all, ...['', 'x.1', 'constructor.2', 'j.9.9.9.9.9.9', 'a.99.99.zzz.1.1', 'm.slope.l.plain.1.1.1.1.99.1.q', 'd.art.9.pppp.x.9999.1'].map(special.normal)].forEach(o => { expect(special.normal(special.code(o))).toEqual(o); expect(special.code(o).length).toBeLessThanOrEqual(120); });
  });
  test('every choice can be drawn, stands on the floor and has a material for every part', () => {
    all.forEach(o => { const B = special.blocks(o), P = [...special.parts(o), ...special.fixed()].map(p => p.part), [w, h, d] = special.size(o); expect(JSON.stringify(B)).not.toMatch(/null|NaN/); B.forEach(b => { expect([special.code(o), b.part, P.includes(b.part)]).toEqual([special.code(o), b.part, true]); }); special.parts(o).forEach(p => expect([special.code(o), p.part, B.some(b => b.part === p.part)]).toEqual([special.code(o), p.part, true])); expect(Math.min(w, h, d)).toBeGreaterThan(5); });
  });
  test('both languages, no mixed words, and the staff read it all', () => {
    all.forEach(o => { special.spec(o, 0).flat().forEach(x => expect(x).not.toMatch(/[؀-ۿ]|undefined/)); special.spec(o, 1).flat().forEach(x => expect(x).not.toMatch(/[A-Za-z]|undefined/)); });
    expect(leadText(readBag([askText({ id: 'made-to-measure-furniture', b: special.START['made-to-measure-furniture'], q: 1, f: ['00000000-0000-4000-8000-000000000001', 'no', '00000000-0000-4000-8000-000000000001'] })]))).toMatch(/Sloping ceiling.*Lower part, left to right: Doors, Drawers ×2, Doors.*1 picture from the customer/);
  });
  test('a change keeps what was drawn', () => {
    const o = special.normal(special.START['architectural-furniture']), t = special.change(special.change(o, 'map', 'arcaracua'), 'n', 4); expect(t.map).toHaveLength(12); expect(t.map.startsWith('arc')).toBe(true); const m = special.normal(special.START['made-to-measure-furniture']); expect(special.change(m, 'w', 390).n).toBe(6); expect(special.change(m, 'n', 5).map.slice(5)).toMatch(/^dwwd/);
  });
});
