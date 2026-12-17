import { placeOrder, clearAttempt, failureMessage } from '../checkout/checkout';
import { readCouponAnswer, couponMessage, checkoutCall, normCode, quoteCoupon } from '../checkout/coupon';

const cart = [{ id: 'p1', name: 'Oak wardrobe', category: 'Wardrobes', price: 400 }, { id: 'p2', name: 'Shelf', category: 'Shelves', price: 400 }];
const form = { name: 'Amina', email: 'a@b.com', phone: '36123456', address: 'Road 1', city: 'Manama', payment: 'Cash', notes: '' };
function deps(over = {}) {
  const calls = []; const bodies = {};
  const rpc = jest.fn(async (fn, body) => { calls.push(fn); bodies[fn] = body; if (over[fn]) return over[fn](body);
    if (fn === 'public_order_submit') return 'SO-1'; if (fn === 'store_checkout' || fn === 'store_checkout_coupon') return { ok: true, id: 'ORD-9', total: 720 }; return null; });
  return { rpc, calls, bodies, award: jest.fn(), redeem: jest.fn() };
}
const run = (d, extra = {}) => placeOrder({ deps: d, cart, form, user: null, months: 0, monthly: 0, payable: 800, pointsUsed: 0, loyalty: null, lang: 'en', ...extra });
beforeEach(() => { sessionStorage.clear(); clearAttempt(); });

describe('coupon helpers', () => {
  test('answers are normalised', () => {
    expect(readCouponAnswer({ ok: true, code: 'A', discount: '80', total: 720, subtotal: 800 })).toMatchObject({ ok: true, discount: 80, total: 720 });
    expect(readCouponAnswer({ ok: false, error: 'expired' })).toEqual({ ok: false, error: 'expired', min_order: undefined, start_date: undefined });
    expect(readCouponAnswer({ ok: false, error: 'weird', message: 'x' }).error).toBe('unavailable');
    expect(readCouponAnswer(null).error).toBe('unavailable');
  });
  test('messages exist in English and Arabic', () => {
    expect(couponMessage({ error: 'expired' }, 'en')).toMatch(/expired/);
    expect(couponMessage({ error: 'expired' }, 'ar')).toMatch(/صلاحية/);
    expect(couponMessage({ error: 'min_order', min_order: 50 }, 'en')).toMatch(/50\.000/);
  });
  test('checkoutCall picks the function by code', () => {
    expect(checkoutCall({ a: 1 }, '').fn).toBe('store_checkout');
    expect(checkoutCall({ a: 1 }, ' sale10 ')).toEqual({ fn: 'store_checkout_coupon', body: { a: 1, p_coupon_code: 'SALE10' } });
    expect(normCode(' x ')).toBe('X');
  });
  test('quote with an empty code never calls the server; a network failure is "unavailable"', async () => {
    const rpc = jest.fn(async () => { throw new Error('net'); });
    expect(await quoteCoupon(rpc, '  ', cart)).toEqual({ ok: false, error: 'enter_code' }); expect(rpc).not.toHaveBeenCalled();
    expect((await quoteCoupon(rpc, 'abc', cart)).error).toBe('unavailable');
  });
});

describe('placeOrder with a coupon', () => {
  test('uses store_checkout_coupon with the code and the PRE-coupon total', async () => {
    const d = deps(); const r = await run(d, { couponCode: 'sale10', payable: 720, payableBeforeCoupon: 800 });
    expect(d.calls).toEqual(['public_order_submit', 'store_checkout_coupon']);
    expect(d.bodies.store_checkout_coupon).toMatchObject({ p_coupon_code: 'SALE10', p_total: 800 });
    expect(r.ok).toBe(true); expect(r.total).toBe(720);
  });
  test('without a code it is the plain store_checkout', async () => {
    const d = deps(); await run(d);
    expect(d.calls).toEqual(['public_order_submit', 'store_checkout']);
    expect(d.bodies.store_checkout.p_coupon_code).toBeUndefined();
  });
  test('a refused code creates no order, says so even for cash, and a retry without the code does not repeat the ERP step', async () => {
    const d = deps({ store_checkout_coupon: async () => ({ ok: false, error: 'used_up' }) });
    await expect(run(d, { couponCode: 'SALE10' })).rejects.toMatchObject({ name: 'CheckoutError', step: 'coupon' });
    let err; try { await run(d, { couponCode: 'SALE10' }); } catch (e) { err = e; }
    expect(failureMessage(err, 'en')).toMatch(/code could not be applied/);
    expect(failureMessage(err, 'ar')).toMatch(/الرمز/);
    const r = await run(d);                                  // code removed
    expect(r.ok).toBe(true);
    expect(d.calls.filter((c) => c === 'public_order_submit')).toHaveLength(1);
  });
});
