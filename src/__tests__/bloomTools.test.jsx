import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { BUILDS, builtOf } from '../bloom/build';
import * as C from '../bloom/build/cabinet';
import * as Kit from '../bloom/build/kitchen';
import { extent, lines } from '../bloom/measure';
import { PartPanel, useHistory } from '../bloom/Tools';
import { TL } from '../bloom/text';
import { back, inUnit, num, say, setUnit } from '../bloom/units';
import { activity } from '../account/sums';
import { linkOf } from '../account/Activity';

const own = id => ({ make: BUILDS[id], b: builtOf({ id, make: BUILDS[id] }, BUILDS[id].START[id]) });
test('a size in every unit, and back', () => {
  expect([num(400, 'cm'), num(400, 'mm'), num(400, 'm'), num(400, 'in')]).toEqual(['400', '4000', '4.00', '157.5']); expect(say(240, 1, 'm')).toBe('2.40 م'); expect(num(1.8, 'cm', true)).toBe('1.8');
  expect([back('4000', 'mm'), back('4.05', 'm'), back('٤٫٠٥', 'm'), back('157.5', 'in'), back('400', 'cm')]).toEqual([400, 405, 405, 400, 400]); expect(back('x', 'cm')).toBeNaN();
  for (const u of ['cm', 'mm', 'm', 'in']) for (let n = 20; n < 600; n += 7) expect(Math.abs(back(num(n, u), u) - n)).toBeLessThanOrEqual(1);
  expect(inUnit('400 cm', 0, 'mm')).toBe('4000 mm'); expect(inUnit('240 سم', 1, 'm')).toBe('2.40 م'); expect(inUnit('Doors ×3', 0, 'mm')).toBe('Doors ×3'); setUnit('cm');
});
test('every measuring line touches the piece it measures', () => {
  Object.keys(BUILDS).forEach(id => { const { make, b } = own(id); if (make.rule && make.rule(b) !== undefined) return; const bl = make.blocks(b), it = make.size(b), q = lines(bl, it, (make.at && make.at(b)) || [0, 0]);
    ['w', 'h', 'd'].forEach((k, n) => { const [p, r] = q[k]; expect([id, k, Math.round(Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]))]).toEqual([id, k, Math.round(it[n])]); });   // the line is as long as the number on it
    if (!q.hollow) return; const E = bl.map(extent).filter(Boolean), near = ([x, , z]) => E.some(([a, , c]) => x > a[0] - 14 && x < a[1] + 14 && z > c[0] - 14 && z < c[1] + 14); expect([id, near(q.w[0]), near(q.h[0])]).toEqual([id, true, true]); });
});
test('a corner closet: the width lies on the back run and the height stands at its end, not in the middle of the room', () => {
  const b = C.normal('w.400.240.280.1.gslide.same.60.same.flat.mix.plinth.0.bar.l.4.3.0.0.1.0.c'), q = lines(C.blocks(b), C.size(b)); expect(q.hollow).toBe(true); expect(q.w[0][2]).toBeLessThan(-70); expect(q.h[0][2]).toBeLessThan(-70); expect(q.d[0][0]).toBeLessThan(-130);
  const straight = C.normal(C.START['sliding-door-wardrobes']); expect(lines(C.blocks(straight), C.size(straight)).hollow).toBe(false);
});
test('a tap changes one part, moves it, copies it to all, adds and removes', () => {
  let o = C.normal(C.START['storage-cabinets']), i; const n = o.n; expect(C.cells(o)).toHaveLength(C.part(o, 0).n); [o, i] = C.edit(o, 1, 'set', 'w'); expect(C.part(o, 1).now).toBe('w'); expect(C.part(o, 0).now).not.toBe('w');
  [o, i] = C.edit(o, 1, 'left'); expect([C.part(o, 0).now, i]).toEqual(['w', 0]); [o, i] = C.edit(o, 0, 'add'); expect([o.n, i, C.part(o, 1).now]).toEqual([n + 1, 1, 'w']); [o] = C.edit(o, 0, 'remove'); expect(o.n).toBe(n); [o] = C.edit(o, 0, 'all', 'o'); expect(new Set(o.map)).toEqual(new Set(['o']));
  let w = C.normal(C.START['walk-in-closets']); const k = C.cells(w).length; [w] = C.edit(w, k - 1, 'set', 'l'); expect(C.part(w, k - 1).now).toBe('l'); expect(C.normal(C.code(w))).toEqual(w); expect(C.change(w, 'w', 480).map).toHaveLength(C.cells(C.change(w, 'w', 480)).length); expect(C.change(w, 'in', 'hang').map).toBe('');
});
test('a tap changes one cabinet of a kitchen; it takes the hood or the whole tall unit along', () => {
  let o = Kit.tap(Kit.normal(Kit.START['kitchen-cabinets'])), i; const all = () => Kit.cells(o).map((c, j) => Kit.part(o, j)), at = (n, k) => all().findIndex(p => p.name[0].startsWith(n) && p.now === k); expect(all().every(Boolean)).toBe(true); expect(Kit.part(o, all().length)).toBe(null); expect(Kit.cells(Kit.normal(Kit.START['kitchen-cabinets']))).toEqual(Kit.cells(o));
  i = at('Back wall, below', 'k'); const j = Kit.part(o, i).at; [o, i] = Kit.edit(o, i, 'left'); expect(Kit.part(o, i)).toMatchObject({ now: 'k', at: j - 1 }); [o, i] = Kit.edit(o, i, 'add'); expect(Kit.part(o, i).now).toBe('d'); [o] = Kit.edit(o, i, 'remove');
  i = at('Left wall, below', 'c'); const hood = () => { const w = Kit.walls(o)[1]; return w.low.indexOf('c') === w.up.indexOf('u'); }; expect(hood()).toBe(true); [o, i] = Kit.edit(o, i, 'left'); expect(hood()).toBe(true); expect(Kit.part(o, i).now).toBe('c');
  i = at('Back wall, tall', 'f'); [o, i] = Kit.edit(o, i, 'left'); expect(Kit.part(o, i).now).toBe('f'); [o] = Kit.edit(o, at('Back wall, on the wall', 'd'), 'all', 'g'); expect(Kit.walls(o)[0].up).toContain('g'); expect(Kit.normal(Kit.code(o))).toEqual(o);
  expect(Kit.part(Kit.change(o, 'isl', 1), Kit.cells(Kit.change(o, 'isl', 1)).length - 1)).toMatchObject({ of: 1, name: ['Island', 'جزيرة'] });
});
test('the sink of a straight run can be moved, added and taken away; an older design stays as it was', () => {
  const old = Kit.normal('b.240.90.62.i.90.75.4.mix.none.0.pantry.frame.bar.none.3.low.0.1.0.0.0.0.0.0.0.1.1.0.1.0.0.dwds'); expect(old).toMatchObject({ sink: 1, map: 'dwds' }); expect(Kit.part(old, 2).now).toBe('k');
  let [o] = Kit.edit(old, 2, 'right'); expect(o.map).toBe('dwsk'); [o] = Kit.edit(o, 0, 'set', 'v'); expect(o).toMatchObject({ map: 'vwsk', sink: 1, hob: 1, oven: 1 }); expect(Kit.change(o, 'sink', 0)).toMatchObject({ sink: 0, hob: 1, map: 'vwsd' }); expect(Kit.change(o, 'fr', 'draw').map).toBe('vwwk'); [o] = Kit.edit(o, 3, 'set', 'd'); expect(o.sink).toBe(0);
  let t = Kit.normal(Kit.START['tall-cabinets']); expect([0, 1, 2].map(i => Kit.part(t, i).now)).toEqual(['e', 'f', 'd']); [t] = Kit.edit(t, 0, 'right'); expect(t).toMatchObject({ map: 'fed', tu: 'both' }); expect(Kit.blocks(t).length).toBeGreaterThan(20);
});
test('the panel of a kitchen cabinet says the wall, in one language', () => {
  const o = Kit.tap(Kit.normal(Kit.START['kitchen-cabinets'])), f = jest.fn(), { container } = render(<PartPanel L={1} i={0} p={Kit.part(o, 0)} act={f} onClose={f} />); expect(container.textContent).not.toMatch(/[A-Za-z]/); expect(screen.getByRole('heading').textContent).toMatch(/الجدار الخلفي، في الأسفل 1 من/); expect(container.querySelectorAll('.bl-part__t svg')).toHaveLength(13); fireEvent.click(screen.getByText('حوض')); expect(f).toHaveBeenCalledWith('set', 'k');
});
test('undo and redo; a slider is one step', () => {
  jest.useFakeTimers(); let h; const Host = () => { const [v, set] = useState({ n: 0 }); h = useHistory(v, set); return <output>{v.n}</output>; }; render(<Host />); const see = () => screen.getByRole('status').textContent;
  act(() => { h.put({ n: 1 }); h.put({ n: 2 }); h.put({ n: 3 }); }); act(() => { jest.advanceTimersByTime(900); }); act(() => h.put({ n: 9 })); expect(see()).toBe('9'); act(() => h.undo()); expect(see()).toBe('3'); act(() => h.undo()); expect(see()).toBe('0'); expect(h.canUndo).toBe(false); act(() => h.redo()); expect(see()).toBe('3'); act(() => h.put({ n: 5 })); expect(h.canRedo).toBe(false); jest.useRealTimers();
});
test('the panel of a part speaks one language and every button has a name', () => {
  const f = jest.fn(), p = C.part(C.normal(C.START['storage-cabinets']), 0); render(<PartPanel L={1} i={0} p={p} act={f} onClose={f} />); screen.getAllByRole('button').forEach(b => { const n = b.getAttribute('aria-label') || b.textContent; expect(n).toMatch(/[\u0600-\u06ff]/); expect(n).not.toMatch(/[A-Za-z]/); });
  fireEvent.click(screen.getByText('أدراج')); expect(f).toHaveBeenCalledWith('set', 'w'); Object.values(TL).forEach(([en, ar]) => { expect(en).not.toMatch(/[\u0600-\u06ff]/); expect(ar).toMatch(/[\u0600-\u06ff]/); });
});
test('requests and transactions: one list, newest first, a receipt once', () => {
  const l = activity({ activity: { requests: [{ no: 'BL-1', created_at: '2026-12-31T10:00:00Z', status: 'new', total: 0 }], receipts: [{ no: 'R1', date: '2026-12-01', amount: 100 }] }, quotes: [{ quote_no: 'Q1', created_at: '2026-12-20', status: 'Sent', total: 50 }, { quote_no: 'Q2', status: 'Draft' }], papers: [{ doc_type: 'receipt', doc_no: 'R1', issued_at: '2026-12-01', amount: 100 }, { doc_type: 'quote', doc_no: 'Q1' }], invoices: null }, [{ no: 'SO-1', created_at: '2026-12-25', status: 'Confirmed', total: 80 }]);
  expect(l.map(x => x.no)).toEqual(['BL-1', 'SO-1', 'Q1', 'R1']); expect(l[0]).toMatchObject({ k: 'ask', amount: null, s: 'received' }); expect(activity({}, undefined)).toEqual([]);
  expect(linkOf({ id: 'sofas', b: 'x.1' }, 1)).toBe('/ar/bloom-eshop/design?p=sofas&c=%7B%22b%22%3A%22x.1%22%7D'); expect(linkOf({ id: 'sofas' }, 0)).toBe(null); expect(linkOf({ k: 'bookcase', d: 'bookcase_1' }, 0)).toBe('/bloom-eshop/design?d=bookcase_1');
});
