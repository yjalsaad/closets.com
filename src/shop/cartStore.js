// Keeps the cart across a refresh. Only product ids are stored: price and stock always come from the live list, never from the browser.
import { canBuy } from './shopData';

const KEY = 'tc.cart.v1';
export function saveCart(cart, products) {
  const live = new Set((products || []).map(p => String(p.id)));
  try { const ids = (cart || []).map(i => i && i.id).filter(id => id != null && live.has(String(id))).map(String).slice(0, 200); if (ids.length) window.localStorage.setItem(KEY, JSON.stringify(ids)); else window.localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
}
export function loadCart(products) {
  try {
    const ids = JSON.parse(window.localStorage.getItem(KEY) || '[]'); if (!Array.isArray(ids)) return [];
    const by = new Map((products || []).map(p => [String(p.id), p]));
    return ids.slice(0, 200).map(id => by.get(String(id))).filter(p => p && canBuy(p));
  } catch (e) { return []; }
}
