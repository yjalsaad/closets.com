// The pieces of the e-shop inside the Bloom shop, under Ready-made products: with their price and "Add to cart", in the room they belong to. They stay e-shop products: same cart, same stock, edited in Bonsai as before.
import React from 'react';
import { Link } from 'react-router-dom';
import { toast } from '../App';
import { formatBHD } from '../i18n/format';
import { S, canBuy, forShow, kindOf, nameOf, priced, roomOf, soldOut } from '../shop/shopData';
import { K } from './text';

/* room of the e-shop -> category of this shop; a wardrobe also stands with the wardrobes */
const ROOM = { dining: 'kitchen-dining-furniture', buffet: 'kitchen-dining-furniture', adult: 'bedroom-furniture', storage: 'bedroom-furniture', mattress: 'bedroom-furniture', kids: 'children-s-furniture', lounge: 'living-room-furniture', living: 'living-room-furniture', coffee: 'living-room-furniture', poufs: 'living-room-furniture', plants: 'living-room-furniture' };
const fold = s => String(s || '').toLowerCase();
/** the e-shop pieces of a category (all of them without one) that answer a search: what can be bought first */
export function stockOf(products, id, q = '') {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return (products || []).filter(p => forShow(p) && p.image_url && (!id || ROOM[(roomOf(p) || {}).id] === id || (id === 'wardrobes-storage' && kindOf(p).id === 'wardrobe')) && words.every(w => fold(`${p.name} ${nameOf(p, 1)} ${p.category}`).includes(w))).sort((a, b) => Number(canBuy(b)) - Number(canBuy(a)));
}
export function StockCard({ p, ctx }) {
  const { L, lang, addToCart } = ctx, to = `${L ? '/ar' : ''}/e-shop?p=${encodeURIComponent(p.id)}`;
  return (<article className="bl-card"><Link to={to} className="bl-card__pic bl-card__pic--photo" tabIndex={-1} aria-hidden="true"><img src={p.image_url} alt="" loading="lazy" /></Link><p className="bl-card__name"><Link to={to}>{nameOf(p, L)}</Link></p>
    <p className="bl-card__price">{soldOut(p) ? K.sold[L] : priced(p) ? formatBHD(p.price, lang) : S.poa[L]}</p>{canBuy(p) ? <button type="button" className="bl-btn bl-btn--small" aria-label={`${S.add[L]}: ${nameOf(p, L)}`} onClick={() => { addToCart(p); toast(S.added[L], 'success'); }}>{S.add[L]}</button> : <Link className="bl-btn bl-btn--small" to={to} aria-label={`${K.see[L]}: ${nameOf(p, L)}`}>{K.see[L]}</Link>}</article>);
}
/** one shelf of them with its title; nothing when there is none */
export function Stock({ ctx, id, q, max, more }) {
  const { L } = ctx, all = stockOf(ctx.products, id, q), list = max ? all.slice(0, max) : all; if (!list.length) return null;
  return (<section className="bl-stock"><div className="bl-headrow"><div><h2 className="bl-h2">{K.stock[L]}</h2><p className="bl-lede">{K.stockP[L]}</p></div>{more && all.length > list.length ? <Link className="bl-btn bl-btn--line" to={(L ? '/ar' : '') + '/e-shop'}>{K.stockAll(all.length)[L]}</Link> : null}</div><div className="bl-grid">{list.map(p => <StockCard key={p.id} p={p} ctx={ctx} />)}</div></section>);
}
