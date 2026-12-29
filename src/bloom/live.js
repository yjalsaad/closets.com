// The Bloom eshop as it is run in Bonsai (page "Bloom shop"): products, prices, colours, pieces, starting designs, words. The list that ships with the site is the first picture
// and the fallback: when Bonsai does not answer, the shop still opens. The last answer is kept in this browser, so the next visit starts with it.
import { useEffect, useState } from 'react';
import { api } from '../App';
import { registerPages } from '../seo/routes';
import { pagesOf, setShop } from './catalogue';
import { setModel, shown } from './model';
import { B, K } from './text';

const KEY = 'tc.bloom.shop.v1', KINDS = ['category', 'product', 'option', 'finish', 'piece', 'preset'], FRESH = 5 * 60 * 1000;
const first = { B: { ...B }, K: { ...K } }, SHOP = { hero: ['b3', 'w1', 't1', 's1'], grid: ['w1', 'b1', 't1', 's1', 'c1', 'v1', 'n1', 'b3'], tones: ['b3', 'w1'], notice: null, closed: false, band: '' };
/** the words an administrator may change in Bonsai: "B.h1" -> [English, Arabic] */
export const wordAt = k => { const [t, id] = k.split('.'), x = (t === 'K' ? first.K : first.B)[id]; return Array.isArray(x) && typeof x[0] === 'string' ? x : null; };

let on = false, at = 0, seen = '', busy = null, done = false; const listeners = new Set();
export const shop = { ...SHOP };
export const shopReady = () => on;
const good = d => !!d && KINDS.every(k => Array.isArray(d[k])) && d.category.length > 0 && d.product.length > 0;

const fresh = new Set(); let stamp = 0;
/** called when the shop has changed; the stamp makes prices on the screen ask again */
export const onShop = f => { fresh.add(f); };
export const shopStamp = () => stamp;

export function applyShop(d) {
  if (!good(d)) return false; const s = d.shop || {}, t = s.texts || {};
  setModel(d); setShop(d); registerPages(pagesOf());
  Object.assign(B, first.B); Object.assign(K, first.K);
  if (shown().length !== 12) B.colH = ['Every finish, one tap', 'كل التشطيبات بلمسة'];
  Object.keys(t).forEach(k => { const w = wordAt(k), v = t[k]; if (w && Array.isArray(v)) (k[0] === 'K' ? K : B)[k.split('.')[1]] = [v[0] || w[0], v[1] || w[1]]; });
  Object.assign(shop, SHOP, { closed: !!s.closed, band: s.band || '', notice: s.notice && s.notice[0] ? s.notice : null }); ['hero', 'grid', 'tones'].forEach(k => { if (Array.isArray(s[k]) && s[k].length) shop[k] = s[k]; });
  on = true; stamp += 1; fresh.forEach(f => f()); return true;
}
const tell = () => listeners.forEach(f => f(n => n + 1));
export function loadShop() {
  if (busy || Date.now() - at < FRESH) return busy || Promise.resolve();
  if (!on) try { const t = window.localStorage.getItem(KEY); if (t && applyShop(JSON.parse(t))) { seen = t; tell(); } } catch (e) { /* no storage */ }
  busy = api('rpc/bloom_shop_public', { method: 'POST', body: {} }).then(d => {
    at = Date.now(); const t = JSON.stringify(d); if (t === seen || !applyShop(d)) return; seen = t; try { window.localStorage.setItem(KEY, t); } catch (e) { /* no room */ }
  }).catch(() => { at = Date.now() - FRESH + 20000; }).finally(() => { busy = null; done = true; tell(); });
  return busy;
}
/** draws again when the shop arrives. true once Bonsai has answered or could not: only then is an address that nobody knows really unknown */
export function useShop() {
  const [, set] = useState(0);
  useEffect(() => { listeners.add(set); loadShop(); const back = () => { if (!document.hidden) loadShop(); }; document.addEventListener('visibilitychange', back); return () => { listeners.delete(set); document.removeEventListener('visibilitychange', back); }; }, []);
  return done;
}
