// Bloom eshop: saved designs and the quotation bag (this browser only), prices and quotations (Bonsai).
import { useEffect, useState } from 'react';
import { api } from '../App';
import { designsOf, noteOf } from './lines';
import { KEYS, PIECES, decode, encode, selection } from './model';

let types = null, typesP = null;
/** ids of the product types Bonsai offers. A Bloom type that is switched off there disappears from the shop. */
export function loadTypes() {
  if (!typesP) typesP = api('rpc/db_read', { method: 'POST', body: { p_table: 'product_types' } }).then(a => { const l = Array.isArray(a) ? a.filter(x => x && !x.deleted_at) : []; types = { on: l.filter(x => x.active !== false).map(x => x.id), off: l.filter(x => x.active === false).map(x => x.id) }; return types; }).catch(() => { typesP = null; return { on: [], off: [] }; });
  return typesP;
}
export const offered = t => KEYS.filter(k => !(t && t.off.includes(PIECES[k].type)));
export function useTypes() { const [t, set] = useState(types); useEffect(() => { let on = true; loadTypes().then(x => { if (on) set(x); }); return () => { on = false; }; }, []); return t; }

const cache = new Map();
/** price of a list of designs with VAT; null when Bonsai cannot price it */
export function priceOf(list) {
  const key = list.map(encode).join('~'); if (cache.has(key)) return cache.get(key);
  const p = loadTypes().then(t => api('rpc/fn_config_price', { method: 'POST', body: { p_selection: selection(list, t.on) } })).then(r => { const v = Number(r && r.costing && r.costing.total); return v > 0 ? v : null; });
  cache.set(key, p); p.catch(() => cache.delete(key)); return p;
}
/** undefined while it is being worked out, null when there is none */
export function usePrice(d, wait = 0) {
  const key = Array.isArray(d) ? d.map(encode).join('~') : encode(d), [s, set] = useState({ key: '', v: undefined });
  useEffect(() => { let on = true; if (!key) return undefined; const t = setTimeout(() => priceOf(key.split('~').map(decode)).then(v => { if (on) set({ key, v }); }).catch(() => { if (on) set({ key, v: null }); }), wait); return () => { on = false; clearTimeout(t); }; }, [key, wait]);
  return { price: s.key === key ? s.v : undefined, last: s.v };
}

/** the bag -> one quotation in Bonsai. Designs are priced there; catalogue pieces without a price go in its note (./lines) */
export function sendQuote(lines, { name, phone, email }) {
  return loadTypes().then(t => api('rpc/config_quote_submit', { method: 'POST', body: { p_selection: selection(designsOf(lines), t.on), p_name: name.trim(), p_phone: phone.trim(), p_email: (email || '').trim() || null, p_notes: noteOf(lines) } }));
}
