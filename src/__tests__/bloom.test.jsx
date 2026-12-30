import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BloomPage } from '../pages/BloomPage';
import { FINISHES, KEYS, PIECES, PRESETS, STYLES, boards, cells, change, colRange, cycle, decode, encode, normal, sections, spec } from '../bloom/model';

beforeEach(() => { localStorage.clear(); global.fetch = jest.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) })); });
const near = (a, b) => expect(Math.abs(a - b)).toBeLessThan(.01);

test('every size, style and finish gives a piece that can be made', () => {
  KEYS.forEach(k => { const P = PIECES[k]; [P.w[0], P.w[1]].forEach(w => [P.h[0], P.h[1]].forEach(h => Object.keys(STYLES).forEach(s => { const d = normal({ k, w, h, s, c: 99, r: 99, f: 'dw' }), cs = cells(d);
    near(cs.filter(c => c.r === 0).reduce((a, c) => a + c.w, 0), w); expect(d.c).toBeLessThanOrEqual(colRange(d)[1]);
    boards(d).forEach(b => { ['w', 'h', 'd'].forEach(x => expect(b[x]).toBeGreaterThan(0)); expect(b.x).toBeGreaterThanOrEqual(-.01); expect(b.x + b.w).toBeLessThanOrEqual(w + .01); expect(b.y + b.h).toBeLessThanOrEqual(h + .01); });
    sections(d).forEach(x => { expect(x.width_mm).toBeGreaterThanOrEqual(200); expect(x.width_mm).toBeLessThanOrEqual(6000); expect(x.height_mm).toBeLessThanOrEqual(3200); }); }))); });
});
test('a design survives the link, and a broken link still opens a valid one', () => {
  PRESETS.forEach(p => expect(encode(decode(encode(p.design)))).toBe(encode(p.design)));
  ['', 'x', '<script>', 'bookcase_-5_NaN_9', 'wardrobe_99999_1_1_77_9_zz_zz'].forEach(t => { const d = decode(t); expect(normal(d)).toEqual(d); });
});
test('changing the size keeps the doors that still fit', () => {
  const d = PRESETS.find(p => p.id === 'b2').design, wide = change(d, { w: 180, c: 4 });
  expect(wide.f.slice(0, 4)).toBe('ddoo'); expect(cycle(d, 0).f[0]).toBe('w');
});
test('priced area equals the front of the piece, and staff can read the design', () => {
  PRESETS.filter(p => p.design.k !== 'wardrobe').forEach(({ design: d }) => { const m2 = sections(d).reduce((a, s) => a + s.width_mm * s.height_mm, 0) / 1e2, want = d.w * (d.h - (d.l === 'legs' ? 10 : 0)); expect(Math.abs(m2 - want) / want).toBeLessThan(.3); });
  expect(spec(PRESETS[0].design)).toContain('240 × 250 × 60 cm');
  expect(sections(PRESETS[4].design, ['bl_bookcase'])[0].product_type).toBe('bl_bookcase');
  FINISHES.forEach(f => expect(f.body && f.front).toBeTruthy());
});
test('every picture of the shop exists, large and small', () => {
  const fs = require('fs'); PRESETS.map(p => p.id).concat(['b3', 'w1'].flatMap(id => FINISHES.filter(f => !f.img).map(f => `${id}-${f.id}`))).forEach(id => ['', '-s'].forEach(x => expect(fs.existsSync(`public/bloom/${id}${x}.webp`)).toBe(true)));
});
test('the man beside a piece has a picture for every side', () => {
  for (let a = -80; a <= 80; a += 10) expect(require('fs').existsSync(`public/bloom/man-${a < 0 ? 'm' : 'p'}${Math.abs(a)}.webp`)).toBe(true);
});
test('home offers every piece; saving a design keeps it', () => {
  render(<MemoryRouter initialEntries={['/bloom-eshop?piece=chest']}><BloomPage products={[]} addToCart={() => {}} setPage={() => {}} /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Chests of drawers');
  fireEvent.click(screen.getAllByRole('button', { name: /^Save: / })[0]);
  expect(JSON.parse(localStorage.getItem('tc.bloom.saved.v1'))).toHaveLength(1);
});
