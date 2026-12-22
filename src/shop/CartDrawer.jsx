// The cart: grouped lines with quantities. The cart itself stays an array with one row per unit (checkout sends one row per unit).
// Closing is backed by history (?cart=1): never call setOpen(false) next to setPage(), the back step would cancel the navigation.
import React, { useMemo, useRef } from 'react';
import { useDialog } from '../a11y/dialog';
import { computeTotal } from '../checkout/checkout';
import { Icon } from '../design/Icon';
import { formatBHD } from '../i18n/format';
import { str } from '../safety/sanitize';
import { cutOf, nameOf, roomOf, S } from './shopData';

const T = { checkout: ['Checkout', 'إتمام الطلب'], browse: ['Go to the e-shop', 'اذهب إلى المتجر'] };
const keyOf = i => (i && i.id != null ? 'id:' + i.id : 'n:' + str(i && (i.name || i.product_name)));

/** one line per piece, in the order they were added */
export function groupCart(cart) {
  const m = new Map();
  (Array.isArray(cart) ? cart : []).forEach(i => { const k = keyOf(i); const g = m.get(k); if (g) g.qty += 1; else m.set(k, { key: k, item: i, qty: 1 }); });
  return [...m.values()];
}
const removeOne = (cart, k) => { let at = -1; cart.forEach((i, n) => { if (keyOf(i) === k) at = n; }); return cart.filter((_, n) => n !== at); };

export default function CartDrawer({ cart, setCart, open, setOpen, setPage, lang, t }) {
  const L = lang === 'ar' ? 1 : 0;
  const ref = useRef(null);
  useDialog(ref, { open, onClose: () => setOpen(false) });
  const lines = useMemo(() => groupCart(cart), [cart]);
  return (
    <div className="cart" data-open={open || undefined}>
      <div className="cart__shade" aria-hidden="true" onClick={() => setOpen(false)} />
      <div className="cart__panel" ref={ref} role="dialog" aria-modal="true" aria-labelledby="cart-title" tabIndex={-1} inert={!open} aria-hidden={!open}>
        <div className="cart__head">
          <h2 id="cart-title">{t('cart')}{cart.length > 0 ? ` (${cart.length})` : ''}</h2>
          <button type="button" className="cart__x" aria-label={t('closeCart')} onClick={() => setOpen(false)}><Icon name="close" size={20} /></button>
        </div>
        {lines.length === 0 ? (
          <div className="cart__empty"><p>{t('sw3CartEmpty')}</p><button type="button" className="cart__go cart__go--ink" onClick={() => setPage('e-shop')}>{T.browse[L]}</button></div>
        ) : (<>
          <ul className="cart__lines">{lines.map(({ key, item, qty }) => {
            const name = nameOf({ ...item, name: str(item.name || item.product_name) }, L); const cut = cutOf(item); const room = roomOf(item);
            return (
              <li key={key}>
                <span className="cart__img" style={{ '--wall': `var(--c-wall-${(room && room.wall) || 'plain'})` }}>{(cut || item.image_url) && <img src={cut || item.image_url} alt="" data-cut={cut ? '' : undefined} />}</span>
                <div className="cart__what">
                  <b>{name}</b><span>{room ? room.n[L] : str(item.category)}</span>
                  <div className="cart__qty" role="group" aria-label={S.qty[L] + ': ' + name}>
                    <button type="button" aria-label={qty > 1 ? S.less[L] : S.remove[L] + ' ' + name} onClick={() => setCart(c => removeOne(c, key))}><Icon name={qty > 1 ? 'minus' : 'close'} size={16} /></button>
                    <output>{qty}</output>
                    <button type="button" aria-label={S.more[L]} disabled={qty > 19} onClick={() => setCart(c => [...c, item])}><Icon name="plus" size={16} /></button>
                  </div>
                </div>
                <span className="cart__price">{formatBHD((Number(item.price) || 0) * qty, lang)}</span>
              </li>);
          })}</ul>
          <div className="cart__foot">
            <p className="cart__total"><span>{t('total')}</span><b>{formatBHD(computeTotal(cart), lang)}</b></p>
            <button type="button" className="cart__go" onClick={() => setPage('checkout')}>{T.checkout[L]}</button>
            <p className="cart__note"><Icon name="truck" size={18} />{t('sw3FreeDelivery')}</p>
          </div>
        </>)}
      </div>
    </div>
  );
}
