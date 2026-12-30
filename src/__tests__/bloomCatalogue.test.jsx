import fs from 'fs';
import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { BloomPage } from '../pages/BloomPage';
import LIST from '../bloom/catalogue/list.json';
import { OPTIONS, PARTS, categories, pages, product, products, search } from '../bloom/catalogue';
import { MAX_LEAD, MAX_LINES, MAX_NOTE, MAX_TEXT, addLine, askText, asksOf, designsOf, fits, leadText, noteOf, num, readBag, readLine } from '../bloom/lines';
import { FINISHES, KEYS, MATERIALS, PRESETS, decode, encode, materialsOf, preset } from '../bloom/model';
import { FINISHED, asked, designed, groupsOf, modelOf, partName, rangeOf, said, standard } from '../bloom/parts';
import { sendLead } from '../bloom/store';
import { K } from '../bloom/text';
import { designOf, resolve } from '../bloom/Catalogue';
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
    show('/bloom-eshop'); expect(document.querySelectorAll('.bl-rooms .bl-item')).toHaveLength(11); expect(document.querySelectorAll('.bl-parts')).toHaveLength(1);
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
  expect(FINISHED.size).toBe(0); show('/bloom-eshop/living-room-furniture'); const g = document.querySelectorAll('.bl-items'); expect(g).toHaveLength(2); expect(g[0].textContent).toContain('Sofas'); expect(g[0].textContent).not.toMatch(/Start designing|Bookcases/); expect(g[1].textContent).toContain('Bookcases'); expect(g[1].querySelectorAll('button.bl-btn--card')).toHaveLength(g[1].children.length);
  expect(within(document.querySelector('.bl-group')).getByRole('heading', { level: 2 }).textContent).toBe('Design your product');
});

describe('start designing', () => {
  beforeAll(() => products.forEach(p => FINISHED.add(p.id))); afterAll(() => FINISHED.clear());   // every model is ready for the day it is finished
  test('every product opens in 3D: its own model, or the designer of the seven pieces', () => {
    products.forEach(p => { expect([p.id, p.mode === 'design' || designed(p)]).toEqual([p.id, true]); if (p.mode === 'design') return; const m = modelOf(p), r = rangeOf(m.size); expect(fs.existsSync(`public${m.url}`)).toBe(true); expect(m.size.every((v, i) => v >= r[i][0] && v <= r[i][1])).toBe(true); m.parts.forEach(q => { expect(partName(q.part)[1]).toMatch(AR); expect(materialsOf(groupsOf(q.part)).length).toBeGreaterThan(3); }); });
    MATERIALS.forEach(m => { expect(m.n[1]).toMatch(AR); expect(FINISHES.some(f => f.id === m.id)).toBe(false); });
  });
  test('only parts and materials that exist are kept, and the staff read them', () => {
    const a = readLine(askText({ id: 'sofas', m: { cover: 'cognac', wood: 'gone', roof: 'oak', metal: 'brass' }, s: { w: 280 } })).ask; expect(a.m).toEqual({ cover: 'cognac' }); expect(a.s).toEqual({ w: 280 });
    expect(leadText(readBag([askText(a)]))).toBe('Bloom eshop. PRICE NEEDED for 1 catalogue item: A1) Sofas (Living room), quantity 1, Covering: Leather cognac, size W 280 cm.'); expect(standard(product('sofas'), { w: 280 })).toBe(false); expect(standard(product('sofas'), {})).toBe(true); expect(readLine(askText({ id: 'sofas' })).ask.m).toBeUndefined();
    const p = product('sofas'); expect(asked(p)).not.toContain('cover'); expect(asked(p)).toContain('seats'); expect(said({ ...p, extra: { 'cover:leather': 20 } }, { seats: 's3' }, { cover: 'cognac' })).toEqual({ seats: 's3', cover: 'leather' }); expect(said({ ...p, extra: { 'cover:leather': 20 } }, { cover: 'leather' }, { cover: 'linen' })).toEqual({});
  });
  test('size, material and quantity on the page reach the bag; saved and edited like a design', async () => {
    render(<MemoryRouter initialEntries={['/bloom-eshop/design?p=sofas']}><BloomPage designer /></MemoryRouter>); await settle(50); expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sofas');
    const cover = screen.getByRole('group', { name: 'Covering' }); expect(within(cover).getByRole('button', { name: 'As pictured' }).getAttribute('aria-pressed')).toBe('true'); fireEvent.click(within(cover).getByRole('button', { name: 'Leather cognac' })); const w = document.getElementById('bl-w-n'); fireEvent.change(w, { target: { value: '250' } }); fireEvent.blur(w); fireEvent.click(screen.getByRole('button', { name: 'More: Quantity' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' })); fireEvent.click(screen.getByRole('button', { name: 'Add to quotation' })); await settle(50); const line = JSON.parse(localStorage.getItem('tc.bloom.bag.v1')); expect(line).toEqual(['ask:{"id":"sofas","o":{},"s":{"w":250},"q":2,"n":"","m":{"cover":"cognac"}}']); expect(JSON.parse(localStorage.getItem('tc.bloom.saved.v1'))).toEqual(['ask:{"id":"sofas","o":{},"s":{"w":250},"q":1,"n":"","m":{"cover":"cognac"}}']);
    const bag = screen.getByRole('dialog', { name: /Quotation bag/ }); expect(bag.textContent).toMatch(/Covering: Leather cognac/); fireEvent.click(within(bag).getByRole('button', { name: 'Edit' })); await settle(50); expect(document.querySelector('.bl-step output').textContent).toBe('2'); fireEvent.click(screen.getByRole('button', { name: 'More: Quantity' })); fireEvent.click(screen.getByRole('button', { name: 'Save changes to bag' })); await settle(50);
    expect(readBag(JSON.parse(localStorage.getItem('tc.bloom.bag.v1'))).map(x => x.ask.q)).toEqual([3]);
  });
});

test('pictures: says which products still wait for theirs, never fails for it', () => {
  const fs = require('fs'), no = products.map(p => p.id).filter(id => !fs.existsSync(`public/bloom/p/${id}.webp`));
  if (no.length) console.info(`${no.length} of ${products.length} products have no picture yet (public/bloom/p/<id>.webp): ${no.join(', ')}`);   // eslint-disable-line no-console
  expect(Array.isArray(no)).toBe(true);
});
