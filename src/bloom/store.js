// Bloom eshop: saved designs and the quotation bag (this browser only), prices and quotations (Bonsai).
import { useEffect, useRef, useState } from 'react';
import { api } from '../App';
import { asksOf, designsOf, fullText, leadText, noteOf } from './lines';
import { product } from './catalogue';
import { standard } from './parts';
import { loadShop, onShop, shopReady, shopStamp } from './live';
import { KEYS, PIECES, decode, encode, sections, selection } from './model';

let types = null, typesP = null;
/** ids of the product types Bonsai offers. A Bloom type that is switched off there disappears from the shop. */
export function loadTypes() {
  if (!typesP) typesP = api('rpc/db_read', { method: 'POST', body: { p_table: 'product_types' } }).then(a => { const l = Array.isArray(a) ? a.filter(x => x && !x.deleted_at) : []; types = { on: l.filter(x => x.active !== false).map(x => x.id), off: l.filter(x => x.active === false).map(x => x.id) }; return types; }).catch(() => { typesP = null; return { on: [], off: [] }; });
  return typesP;
}
export const offered = t => KEYS.filter(k => !PIECES[k].off && !(t && t.off.includes(PIECES[k].type)));
export function useTypes() { const [t, set] = useState(types); useEffect(() => { let on = true; loadTypes().then(x => { if (on) set(x); }); return () => { on = false; }; }, []); return t; }

/* A bag as Bonsai reads it: sizes and choices, never a price. bloom_price works the price out there. */
const itemOf = (x, t) => (x.design ? { k: x.design.k, q: x.design.q, d: encode(x.design), sections: sections(x.design, t.on) } : { id: x.ask.id, q: x.ask.q, o: x.ask.o, s: x.ask.s, n: x.ask.n, ...(x.ask.m ? { m: x.ask.m } : {}), ...(x.ask.b ? { b: x.ask.b } : {}), ...(x.ask.f ? { f: x.ask.f } : {}), ...(standard(product(x.ask.id), x.ask) ? {} : { c: true }) });
const cache = new Map();
/** price of bag lines with VAT: { total, open, lines: [{ total }] } */
export function priceLines(lines, key) {
  if (cache.has(key)) return cache.get(key);
  const designs = designsOf(lines);
  const p = Promise.all([loadTypes(), loadShop()]).then(([t]) => (shopReady() ? api('rpc/bloom_price', { method: 'POST', body: { p_items: lines.map(x => itemOf(x, t)) } })
    : designs.length ? api('rpc/fn_config_price', { method: 'POST', body: { p_selection: selection(designs, t.on) } }).then(r => ({ total: Number(r && r.costing && r.costing.total) || 0, open: lines.length - designs.length, lines: [] })) : { total: 0, open: lines.length, lines: [] }));
  cache.set(key, p); p.catch(() => cache.delete(key)); return p;
}
onShop(() => cache.clear());
/** price of a list of designs with VAT; null when Bonsai cannot price it */
export const priceOf = list => priceLines(list.map(design => ({ design })), list.map(encode).join('~')).then(r => (Number(r.total) > 0 && !r.open ? Number(r.total) : null));
/** the whole bag; undefined while it is being worked out, null when Bonsai does not answer */
export function useBag(lines, wait = 150) {
  const key = 'bag~' + lines.map(x => x.key.replace(/^\d+/, '')).join('~'), [s, set] = useState({ key: '', v: undefined }), last = useRef(lines), stamp = shopStamp(); last.current = lines;
  useEffect(() => { let on = true; if (!last.current.length) return undefined; const t = setTimeout(() => priceLines(last.current, key).then(v => { if (on) set({ key, v }); }).catch(() => { if (on) set({ key, v: null }); }), wait); return () => { on = false; clearTimeout(t); }; }, [key, wait, stamp]);
  return s.key === key ? s.v : undefined;
}
/** undefined while it is being worked out, null when there is none */
export function usePrice(d, wait = 0) {
  const key = Array.isArray(d) ? d.map(encode).join('~') : encode(d), [s, set] = useState({ key: '', v: undefined }), stamp = shopStamp();
  useEffect(() => { let on = true; if (!key) return undefined; const t = setTimeout(() => priceOf(key.split('~').map(decode)).then(v => { if (on) set({ key, v }); }).catch(() => { if (on) set({ key, v: null }); }), wait); return () => { on = false; clearTimeout(t); }; }, [key, wait, stamp]);
  return { price: s.key === key ? s.v : undefined, last: s.v };
}

/** a photo or a sketch, before the request that names it -> its number */
export const sendPicture = (data, kind) => api('rpc/bloom_picture_add', { method: 'POST', body: { p_data: data, p_kind: kind } }).then(r => { if (!r || !r.id) throw new Error('no number'); return r.id; });

/** the bag -> one request with its own number in Bonsai, priced there, and a lead for the team */
export function sendRequest(lines, c, lang, signal) {
  return loadTypes().then(t => api('rpc/bloom_request', { method: 'POST', signal, body: { p_items: lines.map(x => itemOf(x, t)), p_name: c.name.trim(), p_phone: c.phone.trim(), p_email: (c.email || '').trim() || null, p_text: fullText(lines), p_lang: lang } }))
    .then(r => { if (!r || !r.no) throw new Error('no number'); return r; });
}

/* The way of the first version, used while the shop in Bonsai cannot be read. */
/** the bag -> one quotation in Bonsai. Designs are priced there; catalogue pieces without a price go in its note (./lines) */
export function sendQuote(lines, { name, phone, email }) {
  return loadTypes().then(t => api('rpc/config_quote_submit', { method: 'POST', body: { p_selection: selection(designsOf(lines), t.on), p_name: name.trim(), p_phone: phone.trim(), p_email: (email || '').trim() || null, p_notes: noteOf(lines) } }));
}

/** a bag with catalogue pieces only -> one lead in Bonsai, the way the contact form sends one; `c` = its checked fields.
    On a second request from one phone within a day Bonsai keeps 1000 characters of the message on the first lead, so a longer list also travels whole in p_meta. */
export function sendLead(lines, c, signal) {
  const text = leadText(lines), n = asksOf(lines).length;
  return api('rpc/public_lead_submit', { method: 'POST', signal, body: { p_name: c.name, p_phone: c.phone || null, p_email: c.email || null, p_source: 'Website - Bloom eshop', p_interest: `Furniture catalogue, ${n} ${n === 1 ? 'item' : 'items'}`, p_message: text, p_budget: null,
    p_meta: { page: 'bloom-eshop', ...(text.length > 900 ? { full_request: text } : {}) } } });
}
