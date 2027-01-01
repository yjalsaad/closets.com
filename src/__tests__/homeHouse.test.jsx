import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import House, { STOPS, evening } from '../home/House';
import { RoomHero } from '../home/HomeScenes';
import { CELL, PLANS, ROOMS, dressed, linkOf, made, plan } from '../home/houseModel';
import { bevel } from '../bloom/build/draw';
import { BUILDS } from '../bloom/build';

test('the words of the walk and the rooms of the house are the same, and both plans hold every room', () => {
  expect(ROOMS.map(r => [r.id, r.to, r.main.id])).toEqual(STOPS.map(s => s.slice(0, 3))); Object.values(PLANS).forEach(p => expect(p.flat().sort()).toEqual(ROOMS.map(r => r.id).sort()));
  const w = plan('wide'), t = plan('tall'); expect([w.cols, w.rows, t.cols, t.rows]).toEqual([3, 2, 2, 3]); expect(w.at.doors[0]).toBe(0); STOPS.forEach(s => [3, 4, 5].forEach(k => { expect(s[k][0]).not.toMatch(/[\u0600-\u06ff]/); expect(s[k][1]).not.toMatch(/[A-Za-z]/); }));
});
test('every piece fits in its room, in a material that exists, and opens as it is in the designer', () => {
  ROOMS.forEach(r => { [r.main, ...r.more].forEach(x => { const q = made(x), turned = Math.abs(x.ry) === 90, [w, h, d] = turned ? [q.size[2], q.size[1], q.size[0]] : q.size; expect([r.id, x.id, Math.abs(x.x) + w / 2 <= CELL.w / 2 + 2, h <= CELL.h, d <= CELL.d]).toEqual([r.id, x.id, true, true, true]); expect(Object.keys(dressed(x.m))).toHaveLength(Object.keys(x.m).length); });
    expect(r.skins).toHaveLength(4); r.skins.forEach((s, i) => { expect(Object.keys(dressed(s.m))).toHaveLength(Object.keys(s.m).length); const u = new URL(linkOf(r, i), 'https://x'), c = JSON.parse(u.searchParams.get('c')), make = BUILDS[u.searchParams.get('p')]; expect(make.code(make.normal(c.b))).toBe(c.b); expect(make.normal(c.b)).toEqual(made(r.main).b); expect(Object.keys(c.m).length).toBeGreaterThan(0); }); });
});
test('a bevelled board keeps its size and has no hole', () => {
  const g = bevel([40, 20, 2], .5), p = g.attributes.position.array, e = {}; [0, 1, 2].forEach(k => expect(Math.max(...Array.from(p).filter((_, i) => i % 3 === k))).toBeCloseTo([20, 10, 1][k])); const I = Array.from(g.index.array); expect(I).toHaveLength(132);
  const key = i => [0, 1, 2].map(k => p[i * 3 + k].toFixed(3)).join(); for (let i = 0; i < I.length; i += 3) [[0, 1], [1, 2], [2, 0]].forEach(([a, b]) => { const k = [key(I[i + a]), key(I[i + b])].sort().join('|'); e[k] = (e[k] || 0) + 1; }); expect(Object.values(e).every(n => n === 2)).toBe(true);
});
test('evening in Bahrain', () => { expect([evening(new Date('2027-01-01T15:30:00Z')), evening(new Date('2027-01-01T09:00:00Z')), evening(new Date('2027-01-01T01:00:00Z'))]).toEqual([true, false, true]); });
test('without 3D the walk is there in words and pictures, in one language', () => {
  const see = L => render(<MemoryRouter><House lang={L} title={L === 'ar' ? 'مصنوعة لتناسب حياتك' : 'Made to fit your life'} lede="" cta={L === 'ar' ? 'احجز' : 'Book'} toPath={t => '/' + t} /></MemoryRouter>);
  const a = see('en'); expect(screen.getByRole('heading', { level: 1, hidden: true }).textContent).toBe('YAS HomeMade to fit your life'); expect(a.container.querySelectorAll('h2')).toHaveLength(6); expect(a.container.querySelector('.hh').dataset.flat).toBe('true'); expect(a.container.querySelector('.hh__pic img').getAttribute('src')).toBe(`/home/house-wide-0${evening() ? '-night' : ''}.webp`); window.scrollTo = jest.fn(); fireEvent.click(screen.getByRole('button', { name: 'Kitchens' })); expect(window.scrollTo).toHaveBeenCalled(); a.unmount();
  const b = see('ar'); expect(b.container.textContent).not.toMatch(/[A-Za-z]/); expect(b.container.querySelectorAll('a[href*="design?p="]')).toHaveLength(6);
});
test('the room pages keep their own hero', () => { ['kitchen', 'wardrobe', 'tv', 'door', 'office'].forEach(r => { const v = render(<RoomHero room={r} img="https://images.unsplash.com/x" title="Kitchens" sub="x" />); expect(v.container.querySelector('img').getAttribute('src')).toMatch(/^\/home\//); v.unmount(); }); });
