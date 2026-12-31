// The figures of the wallet, in one place and without a screen, so they can be tested.
const num = v => Number(v) || 0;
/** what the member can use today: points in BD and the money left on vouchers that still work (a percentage is not money) */
export function ready(vouchers, card) {
  const gifts = (vouchers || []).filter(v => !v.expired && !num(v.percent_off) && !/used|redeem|expired|void|cancel|block/i.test(v.status || '')).reduce((s, v) => s + Math.max(0, num(v.balance)), 0), points = num(card.value);
  return { points, gifts, total: Math.round((points + gifts) * 1000) / 1000 };
}
/** what is due now: invoiced payments of the orders, and open invoices that belong to no order (a service visit) */
export function due(orders, invoices) {
  const a = (orders || []).filter(o => num(o.due) > 0).map(o => ({ id: o.id, no: o.no || o.id, amount: num(o.due) }));
  const b = (invoices || []).filter(i => num(i.balance) > 0 && !i.job_id && !/draft|cancel|void|^paid|refund/i.test(i.status || '')).map(i => ({ id: i.id, no: i.invoice_number || i.id, amount: num(i.balance) }));
  return [...a, ...b];
}
/** a warranty as the page draws it: how much of it is left, 0..100 */
export function warranty(w) {
  const left = Math.max(0, num(w.days_left)), months = num(w.period_months) || 24, all = w.issue_date && w.expiry_date ? Math.max(1, (new Date(w.expiry_date) - new Date(w.issue_date)) / 864e5) : months * 30.4;
  const on = w.active !== false && !/expired|void/.test(w.status || '') && left > 0; return { on, left, pct: on ? Math.min(100, Math.max(2, left / all * 100)) : 0, soon: on && left <= 60 };
}
/** the next level, told only when the server and the page agree which one it is */
export function nextLevel(tiers, card, server) {
  const n = tiers[tiers.findIndex(l => l.id === card.tier) + 1]; if (!n) return null; const same = server && server.name === n.id;
  return { ...n, left: same ? num(server.to_next) : null, pct: same ? Math.min(100, Math.max(2, num(server.pct))) : null };
}
/** orders of both lists as one: the real step and the payments come from the wallet, the rest from the order list */
export function orderRows(orders, wallet) {
  const w = new Map((wallet || []).map(o => [o.id, o]));
  return (orders || []).map(o => { const m = w.get(o.id), s = String(o.status || ''); return { ...o, no: o.order_num || o.order_number || o.id, gone: /cancel|void|reject/i.test(s), step: m ? m.step : /deliver|install|complete/i.test(s) ? 4 : /ready|schedul/i.test(s) ? 3 : /produc|progress|quality/i.test(s) ? 2 : 0,
    done: m ? !!m.done : /deliver|install|complete/i.test(s), design_waits: !!(m && m.design_waits), money: m && (m.payments || []).length ? m : null }; });
}
