import { due, nextLevel, orderRows, ready, warranty } from '../sums';
import { REWARDS } from '../../content/rewards';
import { T } from '../texts';
import { qr } from '../qr';

test('ready to use: points and the money left on vouchers that still work', () => {
  const v = [{ balance: 40, status: 'active' }, { balance: 25, status: 'active', expired: true }, { balance: 10, status: 'redeemed' }, { balance: 5, percent_off: 10, status: 'active' }];
  expect(ready(v, { value: 54 })).toEqual({ points: 54, gifts: 40, total: 94 }); expect(ready(null, { value: null })).toEqual({ points: 0, gifts: 0, total: 0 });
});
test('due now: only invoiced payments, never a draft, a cancelled or an order invoice twice', () => {
  expect(due([{ id: 'a', no: 'SO-1', due: 10.5 }, { id: 'b', due: 0 }], [{ id: 'I1', balance: 5, status: 'Sent' }, { id: 'I2', balance: 5, status: 'Draft' }, { id: 'I3', balance: 5, status: 'Cancelled' }, { id: 'I4', balance: 5, status: 'Sent', job_id: 'J' }, { id: 'I5', balance: 5, status: 'Unpaid' }]).map(x => [x.no, x.amount])).toEqual([['SO-1', 10.5], ['I1', 5], ['I5', 5]]);
  expect(due(undefined, null)).toEqual([]);
});
test('a warranty says how much of it is left', () => {
  expect(warranty({ days_left: 365, issue_date: '2026-01-01', expiry_date: '2028-01-01', active: true, status: 'active' })).toMatchObject({ on: true, left: 365, pct: 50, soon: false });
  expect(warranty({ days_left: 30, period_months: 24, active: true, status: 'expiring' }).soon).toBe(true); expect(warranty({ days_left: -3, active: false, status: 'expired' })).toMatchObject({ on: false, left: 0, pct: 0 });
});
test('the next level never guesses a number', () => {
  expect(nextLevel(REWARDS.tiers, { tier: 'Bronze' }, { name: 'Silver', to_next: 900, pct: 10 })).toMatchObject({ id: 'Silver', left: 900, pct: 10 }); expect(nextLevel(REWARDS.tiers, { tier: 'Gold' }, { name: 'Silver', to_next: 900 })).toMatchObject({ id: 'Platinum', left: null }); expect(nextLevel(REWARDS.tiers, { tier: 'Platinum' }, null)).toBe(null);
});
test('an order shows the real step, and still works when the wallet does not answer', () => {
  const o = [{ id: '1', order_num: 'SO-1', status: 'Confirmed' }], w = [{ id: '1', step: 2, done: false, payments: [{}] }];
  expect(orderRows(o, w)[0]).toMatchObject({ no: 'SO-1', step: 2, done: false }); expect(orderRows(o, w)[0].money).toBeTruthy(); expect(orderRows(o, null)[0]).toMatchObject({ step: 0, money: null }); expect(orderRows([{ id: '2', status: 'Cancelled' }], [])[0].gone).toBe(true);
});
test('every word has both languages and no long dash', () => { Object.entries(T).forEach(([k, v]) => { expect([k, v.length]).toEqual([k, 2]); expect(v.join('')).not.toMatch(/[—!]/); if (!['other'].includes(k)) expect(v[1]).toMatch(/[\u0600-\u06ff]/); }); });
test('the code is a real QR square', () => { const q = qr('CUS-001763'); expect(q.n).toBe(21); expect(q.d.startsWith('M0 0h7v1h-7z')).toBe(true); });
