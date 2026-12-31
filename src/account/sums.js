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
/** everything the member asked for or paid, newest first: { k: kind, id, no, at, amount, s: status, to: the tab it lives in, x: the record } */
export function activity(d, orders) {
  const l = [], v = k => (Array.isArray(d[k]) ? d[k] : []), a = d.activity || {}, seen = new Set(), add = (k, no, at, x, more) => { const id = `${k}:${no}`; if (!no || seen.has(id)) return; seen.add(id); l.push({ k, id, no: String(no), at: at || null, x, ...more }); };
  (a.requests || []).forEach(r => add('ask', r.no, r.created_at, r, { amount: num(r.total) || null, s: { new: 'received', contacted: 'in progress', quoted: 'price sent', won: 'approved', lost: 'closed' }[r.status] || 'received' }));
  v('quotes').filter(q => !/draft/i.test(q.status || '')).forEach(q => add('quote', q.quote_no, q.created_at, q, { amount: num(q.total) || null, s: q.status, to: 'orders' }));
  (orders || []).forEach(o => add('order', o.no, o.order_date || o.created_at, o, { amount: num(o.total) || null, s: o.gone ? 'cancelled' : o.done ? 'completed' : o.status, to: 'orders' }));
  (a.receipts || []).forEach(r => add('paid', r.no, r.date, r, { amount: num(r.amount), s: 'paid', to: 'wallet' })); v('papers').filter(p => p.doc_type === 'receipt').forEach(p => add('paid', p.doc_no, p.issued_at, p, { amount: num(p.amount) || null, s: 'paid', to: 'orders' }));
  v('invoices').filter(i => !/draft/i.test(i.status || '')).forEach(i => add('invoice', i.invoice_number || i.id, i.created_at, i, { amount: num(i.total_amount) || null, s: i.status, to: 'orders' }));
  (a.questions || []).forEach(q => add('question', q.id, q.created_at, q, { s: 'received', hide: true })); v('requests').forEach(c => add('service', c.id, c.created_at, c, { s: c.status, to: 'care' })); v('visits').forEach(c => add('visit', c.id, c.created_at, c, { s: c.status, to: 'care' })); v('bookings').forEach(b => add('service', b.id, b.created_at, b, { s: b.status || 'requested', to: 'care' })); v('designs').forEach(x => add('design', x.id, x.created_at, x, { amount: num(x.total_price) || null, to: 'orders', hide: true }));
  const t = x => { const n = new Date(x.at || 0).getTime(); return Number.isFinite(n) ? n : 0; }; return l.sort((p, q) => t(q) - t(p));
}
