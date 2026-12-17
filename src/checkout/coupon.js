// [CPN-REDEEM 2026-12-17] Coupon code at website checkout. The page only PREVIEWS the discount (store_coupon_quote); the order is
// placed with store_checkout_coupon, which re-checks the code, sets the price and counts the use in one server transaction.
// Same contract as the mobile app (closets-app/src/lib/coupon.js in the hub repo). Pure logic, unit-tested.
export const COUPON_ERRORS = ['not_found', 'not_active', 'expired', 'not_started', 'used_up', 'customer_limit', 'customer_required',
  'min_order', 'not_applicable', 'empty_cart', 'too_many_lines', 'unavailable', 'enter_code'];

export const normCode = (s) => String(s || '').trim().toUpperCase();

/** RPC body -> { ok:true, code, discount, total, subtotal } | { ok:false, error, min_order?, start_date? } */
export function readCouponAnswer(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'unavailable' };
  if (body.ok === true) {
    return { ok: true, code: body.code || body.coupon_code, discount: Number(body.discount) || 0, total: Number(body.total) || 0, subtotal: Number(body.subtotal) || 0 };
  }
  const error = COUPON_ERRORS.includes(body.error) ? body.error : (body.code || body.message ? 'unavailable' : 'not_found');
  return { ok: false, error, min_order: body.min_order, start_date: body.start_date };
}

const MSG = {
  not_found: ['This code is not valid.', 'هذا الرمز غير صحيح.'],
  not_active: ['This code is not active.', 'هذا الرمز غير مفعّل.'],
  expired: ['This code has expired.', 'انتهت صلاحية هذا الرمز.'],
  not_started: ['This code is not active yet.', 'هذا الرمز لم يبدأ بعد.'],
  used_up: ['This code has been fully used.', 'تم استخدام هذا الرمز بالكامل.'],
  customer_limit: ['You have already used this code.', 'لقد استخدمت هذا الرمز من قبل.'],
  customer_required: ['Sign in or add your email to use this code.', 'سجّل الدخول أو أضف بريدك لاستخدام هذا الرمز.'],
  min_order: ['Your order is below the minimum for this code.', 'قيمة طلبك أقل من الحد الأدنى لهذا الرمز.'],
  not_applicable: ['This code does not apply to the items in your cart.', 'هذا الرمز لا ينطبق على منتجات سلتك.'],
  empty_cart: ['Your cart is empty.', 'سلتك فارغة.'],
  too_many_lines: ['Too many items for a code.', 'عدد المنتجات كبير لاستخدام رمز.'],
  unavailable: ['Codes are unavailable right now. Try again, or place the order without a code.', 'الرموز غير متاحة حالياً. حاول مرة أخرى أو أكمل الطلب بدون رمز.'],
  enter_code: ['Enter a code.', 'أدخل الرمز.'],
};
export function couponMessage(q, lang) {
  const e = (q && q.error) || 'not_found';
  const m = (MSG[e] || MSG.not_found)[lang === 'ar' ? 1 : 0];
  return e === 'min_order' && q.min_order != null ? m + ' (BHD ' + Number(q.min_order).toFixed(3) + ')' : m;
}

/** cart lines the quote prices (ids are re-priced server side) */
export const quoteItems = (items) => (Array.isArray(items) ? items : []).map((i) => ({ id: i.id, qty: i.qty || 1, price: i.price }));

export async function quoteCoupon(rpc, code, items, customer) {
  const c = normCode(code);
  if (!c) return { ok: false, error: 'enter_code' };
  const body = await rpc('store_coupon_quote', { p_code: c, p_cart: { items: quoteItems(items), ...(customer || {}) } }).catch(() => null);
  return readCouponAnswer(body);
}

/** store_checkout args -> the call to make. With a code: store_checkout_coupon (p_total stays the PRE-coupon total). */
export function checkoutCall(args, appliedCode) {
  const c = normCode(appliedCode);
  return c ? { fn: 'store_checkout_coupon', body: { ...args, p_coupon_code: c } } : { fn: 'store_checkout', body: args };
}
