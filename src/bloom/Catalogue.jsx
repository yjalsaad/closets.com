// The furniture catalogue of the Bloom eshop: rooms, search, category and product pages.
//   /bloom-eshop/all[?q=]                all rooms, search
//   /bloom-eshop/<category>              one category
//   /bloom-eshop/<category>/<product>    one product        ?line=<n> edits bag line n
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from '../App';
import { Icon } from '../design/Icon';
import { formatBHD } from '../i18n/format';
import { OPTIONS, categories, category, product, search } from './catalogue';
import { MAX_NOTE, addLine, ask, askText, eachOf, fits, readLine } from './lines';
import { decode, encode, preset, sizeText } from './model';
import { buildOf, builtOf } from './build';
import { choose, designed } from './parts';
import { usePrice } from './store';
import { Stock, stockOf } from './Stock';
import { B, K } from './text';

const hrefOf = (path, L) => (L ? '/ar' : '') + path;
export const designOf = p => { const x = p.design && preset(p.design); return x ? x.design : p.design ? decode(p.design) : null; };
/** a product is designed in 3D only while Bonsai offers that kind of piece */
export const canDesign = (p, keys) => p.mode === 'design' && keys.includes(designOf(p).k);
/** the two sides of the shop: what a visitor designs, and what is sold as it is pictured */
const sides = (list, keys) => { const mine = p => canDesign(p, keys) || designed(p); return [list.filter(p => !mine(p)), list.filter(mine)]; };
const Yours = ({ list, ctx, level }) => (list.length ? <section className="bl-group"><h2 className="bl-h3">{K.pieces[ctx.L]}</h2><p className="bl-lede">{K.piecesP[ctx.L]}</p><div className="bl-items">{list.map(p => <ProductCard key={p.id} p={p} ctx={ctx} level={level || 'h3'} />)}</div></section> : null);

/** The picture of a product. The drawing behind it is always there, so a picture that has not arrived yet leaves a calm tile, with or without JavaScript. */
export const srcOf = p => (p.imgs && p.imgs[0]) || `/bloom/p/${p.id}.webp`;
/** the sign on a picture: this can be changed to your size, shape and colour. n: how many of them a room has */
export const Fit = ({ L, n }) => (n === 0 ? null : <span className="bl-fit"><Icon name="ruler" size={16} />{(n ? K.fitN(n) : K.fit)[L]}</span>);
export const fitsIn = (c, keys) => sides(c.items, keys)[1].length;
export function Pic({ p, eager, alt = '', icon = 'image', src = srcOf(p), children }) {
  const ref = useRef(null), hide = () => { if (ref.current) ref.current.hidden = true; };
  useEffect(() => { const e = ref.current; if (e && e.complete && e.src && !e.naturalWidth) e.hidden = true; }, [src]);   // it failed before React was here
  return <span className="bl-pic"><Icon name={icon} size={44} /><img key={src} ref={ref} src={src} alt={alt} width="800" height="800" loading={eager ? 'eager' : 'lazy'} onError={hide} />{children}</span>;
}

const money = (v, L) => formatBHD(v, L ? 'ar' : 'en');
const PriceOf = ({ p, L, v = p.price }) => <span className="bl-price"><b>{money(v, L)}</b>{p.was > p.price ? <s aria-label={`${K.was[L]} ${money(p.was + v - p.price, L)}`}>{money(p.was + v - p.price, L)}</s> : null}</span>;

export function useSeen() { const ref = useRef(null), [seen, set] = useState(false); useEffect(() => { if (seen || !ref.current) return undefined; if (typeof IntersectionObserver === 'undefined') { set(true); return undefined; } const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) set(true); }, { rootMargin: '300px' }); o.observe(ref.current); return () => o.disconnect(); }, [seen]); return [ref, seen]; }
export function Price({ d, L, lang }) { const { price } = usePrice(d); return <>{price === undefined ? <span className="bl-wait" aria-label={B.pricing[L]} /> : price === null ? B.noPrice[L] : formatBHD(price, lang)}</>; }

/** one card for every category: picture, heart, name, size, price, Start designing */
export function ProductCard({ p, ctx, level: H = 'h2' }) {
  const { L, lang, go, keys, saved = [], toggle } = ctx, d = canDesign(p, keys) ? designOf(p) : null, three = !d && designed(p), code = d ? encode(d) : askText({ id: p.id }), on = saved.includes(code), [ref, seen] = useSeen(), size = d ? sizeText(d) : three && !p.parts ? (bd => bd.make.size(builtOf(bd)))(buildOf(p)).join(' × ') : '';
  return (<article className="bl-item" ref={ref}><Pic p={p}>{d || three ? <Fit L={L} /> : null}</Pic><button type="button" className="bl-heart" aria-pressed={on} aria-label={`${(on ? B.unsave : B.save)[L]}: ${p.n[L]}`} onClick={() => toggle(code)}><Icon name="heart" size={20} /></button><H className="bl-item__n"><Link to={hrefOf(p.path, L)}>{p.n[L]}</Link></H>
    {size ? <p className="bl-item__s"><bdi dir="ltr">{size}</bdi> {B.cm[L]}</p> : null}<p className="bl-item__p">{d ? (seen ? <Price d={d} L={L} lang={lang} /> : <span className="bl-wait" />) : p.price ? <PriceOf p={p} L={L} /> : <small>{K.later[L]}</small>}</p>
    {d || three ? <button type="button" className="bl-btn bl-btn--card" aria-label={`${K.start[L]}: ${p.n[L]}`} onClick={() => (d ? go.design(d) : go.studio({ id: p.id }))}>{K.start[L]}</button> : <Link className="bl-btn bl-btn--card" tabIndex={-1} aria-hidden="true" to={hrefOf(p.path, L)}>{K.see[L]}</Link>}{p.tag ? <span className="bl-tag">{p.tag[L] || p.tag[0]}</span> : null}</article>);
}

/** the shapes of a room side by side: choose one, keep the size and the materials that fit it */
export function Kinds({ p, a, ctx }) {
  const { L, keys, go } = ctx, c = p && category(p.category), ref = useRef(null), list = c ? sides(c.items, keys)[1] : [], id = p ? p.id : '';
  useEffect(() => { const e = ref.current && ref.current.querySelector('[aria-pressed="true"]'); if (e && ref.current.scrollTo) { const box = ref.current.getBoundingClientRect(), r = e.getBoundingClientRect(); ref.current.scrollBy({ left: r.left + r.width / 2 - box.left - box.width / 2 }); } }, [id]);
  if (list.length < 2) return null; const pick = x => { if (x.id === id) return; const d = canDesign(x, keys) ? designOf(x) : null; if (d) { go.design(d, undefined, true); return; } go.studio({ id: x.id, ...(a ? carry(a, x) : {}) }, undefined, true, true); };
  return (<fieldset className="bl-kinds"><legend>{B.kinds[L]}</legend><div ref={ref}>{list.map(x => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => pick(x)}><Pic p={x} /><span>{x.n[L]}</span></button>)}</div></fieldset>);
}
/** what stays when the shape changes: the measures and the materials that the new one also has */
export function carry(a, to) {
  const from = buildOf(product(a.id)), bd = buildOf(to); if (!from || !bd) return {}; const o = builtOf(from, a.b), same = from.make === bd.make; let b = builtOf(bd); if (same && o.kind === b.kind) ['w', 'd', 'h'].forEach(k => { const r = bd.make.range(b)[k]; if (r && Number.isFinite(o[k]) && o[k] >= r[0] && o[k] <= r[1]) b = bd.make.change(b, k, o[k]); });
  const m = choose(to, a.m, bd.make.code(b)); return { b: bd.make.code(b), ...(Object.keys(m).length ? { m } : {}) };
}
/** the row above every category: search, the filters it needs, order */
export const Shelf = ({ L, q, onQ, sort, onSort, ways, children }) => (<div className="bl-tools2"><label className="bl-search"><Icon name="search" size={18} /><input type="search" value={q} placeholder={B.search[L]} aria-label={B.search[L]} onChange={e => onQ(e.target.value)} /></label>{children}
  <select aria-label={B.sort[L]} value={sort} onChange={e => onSort(e.target.value)}><option value="">{B.sF[L]}</option>{ways.map(([k, n]) => <option key={k} value={k}>{n[L]}</option>)}</select></div>);
/** the way to every other category, at the foot of each one */
export const Others = ({ L, skip }) => <nav className="bl-others" aria-labelledby="bl-others"><h2 id="bl-others" className="bl-h3">{K.others[L]}</h2><ul>{categories.filter(x => x.id !== skip).map(x => <li key={x.id}><Link to={hrefOf(x.path, L)}>{x.s[L]}</Link></li>)}</ul></nav>;

export function Find({ L, value = '', onType, autoFocus }) {
  const nav = useNavigate(), [q, setQ] = useState(value);
  useEffect(() => { setQ(value); }, [value]);
  const type = v => { setQ(v); if (onType) onType(v); };
  return (<form className="bl-find" role="search" onSubmit={e => { e.preventDefault(); if (!onType) nav(`${hrefOf('/bloom-eshop/all', L)}${q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''}`); }}>
    <label className="bl-search"><Icon name="search" size={18} /><input type="search" value={q} placeholder={K.find[L]} aria-label={K.find[L]} autoComplete="off" enterKeyHint="search" autoFocus={autoFocus} onChange={e => type(e.target.value)} /></label>
    {onType ? null : <button type="submit" className="bl-btn bl-btn--main">{K.go[L]}</button>}</form>);
}

/** the rooms as tiles, then components and materials on their own: parts are never mixed with finished furniture */
export function Rooms({ L, level: H = 'h3', skip, keys = [] }) {
  const rooms = categories.filter(c => !c.parts && c.id !== skip), parts = categories.filter(c => c.parts && c.id !== skip);
  return (<><ul className="bl-rooms">{rooms.map(c => <li key={c.id} className="bl-item bl-tile"><Pic p={c.items[0]} src={c.img || srcOf(c.items[0])} icon={c.icon}><Fit L={L} n={fitsIn(c, keys)} /></Pic><H className="bl-item__n"><Link to={hrefOf(c.path, L)}>{c.s[L]}</Link></H><p>{K.kinds(c.items.length)[L]}</p></li>)}</ul>
    {parts.map(c => <div key={c.id} className="bl-parts"><div><p className="bl-eye">{K.parts[L]}</p><H className="bl-h3"><Link to={hrefOf(c.path, L)}>{c.n[L]}</Link></H><p className="bl-parts__p">{c.line[L]}</p></div><p className="bl-parts__c">{K.kinds(c.items.length)[L]}<Icon name="arrow" size={18} /></p></div>)}</>);
}

export const Trail = ({ L, up = [] }) => <nav className="bl-trail" aria-label={K.trail[L]}>{[[B.home[L], '/bloom-eshop'], ...up].map(([n, path]) => <Link key={path} to={hrefOf(path, L)}>{n}</Link>)}</nav>;

export function AllPage({ ctx }) {
  const { L, sp, setSp } = ctx, q = sp.get('q') || '', list = search(q), [done, yours] = sides(list.filter(p => !p.parts), ctx.keys), parts = list.filter(p => p.parts), stock = stockOf(ctx.products, '', q), n = list.length + stock.length;
  const put = v => { const n = new URLSearchParams(sp); if (v) n.set('q', v); else n.delete('q'); setSp(n, { replace: true }); };
  return (<div className="bl-wrap bl-col"><Trail L={L} /><h1 className="bl-h1 bl-h1--s">{K.all[L]}</h1><p className="bl-lede">{K.allP[L]}</p><Find L={L} value={q} onType={put} />
    <p className="bl-found" role="status">{q.trim() ? (n ? K.found(n)[L] : K.none[L]) : ''}</p>
    <Stock ctx={ctx} q={q} max={q.trim() ? 0 : 12} more />{stock.length && (!list.length || !q.trim()) ? <div className="bl-stock"><h2 className="bl-h2">{K.order[L]}</h2><p className="bl-lede">{K.orderP[L]}</p></div> : null}
    {done.length ? <div className="bl-items">{done.map(p => <ProductCard key={p.id} p={p} ctx={ctx} />)}</div> : null}
    <Yours list={yours} ctx={ctx} />
    {parts.length ? <section className="bl-group"><h2 className="bl-h3">{(categories.find(c => c.parts) || { n: K.parts }).n[L]}</h2><div className="bl-items">{parts.map(p => <ProductCard key={p.id} p={p} ctx={ctx} level="h3" />)}</div></section> : null}
    {list.length ? null : <Rooms L={L} level="h2" keys={ctx.keys} />}</div>);
}

export function CategoryPage({ c, ctx }) {
  const { L, sp, setSp } = ctx, q = sp.get('q') || '', sort = sp.get('sort') || '', put = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };
  const found = q.trim() ? search(q) : null, list = c.items.filter(p => !found || found.includes(p)), cost = p => p.price || Infinity; if (sort === 'name') list.sort((a, b) => a.n[L].localeCompare(b.n[L], L ? 'ar' : 'en')); if (sort === 'low') list.sort((a, b) => (cost(a) === cost(b) ? 0 : cost(a) - cost(b)));
  const [ready, yours] = sides(list, ctx.keys), stock = stockOf(ctx.products, c.id, q);
  return (<div className="bl-wrap bl-col"><Trail L={L} up={[[K.all[L], '/bloom-eshop/all']]} /><header className="bl-room"><div><h1 className="bl-h1">{c.n[L]}</h1><p className="bl-lede">{c.line[L]}</p></div>{c.items[0] ? <Pic p={c.items[0]} src={c.img || srcOf(c.items[0])} icon={c.icon} eager /> : null}</header>
    <Shelf L={L} q={q} onQ={v => put('q', v)} sort={sort} onSort={v => put('sort', v)} ways={[['name', K.az], ...(c.items.some(p => p.price) ? [['low', K.cheap]] : [])]} />
    {yours.length > 1 && !q.trim() ? <section className="bl-free"><div><h2 className="bl-h3">{B.free[L]}</h2><p className="bl-lede">{B.freeP[L]}</p></div><button type="button" className="bl-btn bl-btn--main" onClick={() => { const p = yours[0]; if (canDesign(p, ctx.keys)) ctx.go.design(designOf(p)); else ctx.go.studio({ id: p.id }, undefined, false, true); }}><Icon name="ruler" size={18} />{B.free[L]}</button></section> : null}
    {stock.length ? <><Stock ctx={ctx} id={c.id} q={q} />{ready.length ? <div className="bl-stock"><h2 className="bl-h2">{K.order[L]}</h2><p className="bl-lede">{K.orderP[L]}</p></div> : null}</> : null}
    {ready.length ? <div className="bl-items">{ready.map(p => <ProductCard key={p.id} p={p} ctx={ctx} />)}</div> : null}<Yours list={yours} ctx={ctx} />{list.length || stock.length ? null : <p className="bl-panel__empty">{K.none[L]}</p>}<Others L={L} skip={c.id} /></div>);
}

const EMPTY = { o: {}, s: {}, q: '1', n: '' };
function AskForm({ p, ctx, line }) {
  const { L, bag, setBag, open } = ctx, [f, setF] = useState(EMPTY), plus = (g, v) => (p.price ? Number(p.extra[`${g}:${v}`]) || 0 : 0), old = line >= 0 && bag[line] !== undefined ? readLine(bag[line]) : null, mine = !!(old && old.ask && old.ask.id === p.id), code = mine ? bag[line] : '';
  useEffect(() => { if (code) { const a = readLine(code).ask; setF({ o: a.o, s: Object.fromEntries(Object.entries(a.s).map(([k, v]) => [k, String(v)])), q: String(a.q), n: a.n }); } }, [code]);
  const pick = (g, v) => setF(x => ({ ...x, o: { ...x.o, [g]: x.o[g] === v ? '' : v } })), q = ask({ id: p.id, q: f.q }).q, step = n => setF(x => ({ ...x, q: String(Math.max(1, q + n)) }));
  const send = e => {
    e.preventDefault(); const t = askText({ id: p.id, ...f }), next = mine ? bag.map((b, i) => (i === line ? t : b)) : addLine(bag, t);
    if (!next || !fits(next)) { toast(K.full[L], 'error'); open('bag'); return; }
    setBag(() => next); if (!mine) { setF(EMPTY); toast(B.added[L], 'success'); } open('bag');
  };
  return (<form className="bl-ask" onSubmit={send} noValidate>
    {p.options.map(g => <div key={g} className="bl-f" role="group" aria-labelledby={'bl-o-' + g}><p className="bl-f__l" id={'bl-o-' + g}>{OPTIONS[g].n[L]}</p><div className="bl-pills">{Object.keys(OPTIONS[g].v).map(v => <button key={v} type="button" className="bl-pill" aria-pressed={f.o[g] === v} onClick={() => pick(g, v)}>{OPTIONS[g].v[v][L]}{plus(g, v) ? <small>{`+ ${money(plus(g, v), L)}`}</small> : null}</button>)}</div></div>)}
    {p.size.length ? <fieldset className="bl-dims"><legend>{K.size[L]}</legend><div>{p.size.map(k => <div key={k}><label htmlFor={'bl-s-' + k}>{K.dim[k][L]}</label><span className="bl-num"><input id={'bl-s-' + k} inputMode="decimal" autoComplete="off" dir="ltr" value={f.s[k] || ''} onChange={e => { const v = e.target.value.replace(/[^0-9٠-٩.,٫]/g, '').slice(0, 6); setF(x => ({ ...x, s: { ...x.s, [k]: v } })); }} /><i>{B.cm[L]}</i></span></div>)}</div></fieldset> : null}
    <div className="bl-f bl-qty"><label className="bl-f__l" htmlFor="bl-qty">{(p.unit ? K.metres : K.qty)[L]}</label><div className="bl-step">
      <button type="button" aria-label={`${B.less[L]}: ${K.qty[L]}`} disabled={q <= 1} onClick={() => step(-1)}><Icon name="minus" size={18} /></button><input id="bl-qty" inputMode="numeric" autoComplete="off" dir="ltr" value={f.q} onChange={e => { const v = e.target.value.replace(/[^0-9٠-٩]/g, '').slice(0, 4); setF(x => ({ ...x, q: v })); }} onBlur={() => setF(x => ({ ...x, q: String(q) }))} />
      <button type="button" aria-label={`${B.more[L]}: ${K.qty[L]}`} disabled={q >= 9999} onClick={() => step(1)}><Icon name="plus" size={18} /></button></div></div>
    <div className="bl-field"><label htmlFor="bl-note">{K.note[L]}</label><textarea id="bl-note" rows="3" maxLength={MAX_NOTE} placeholder={K.noteP[L]} value={f.n} onChange={e => { const v = e.target.value; setF(x => ({ ...x, n: v })); }} /></div>
    {p.price ? <p className="bl-buy__t"><span>{B.total[L]}</span><b aria-live="polite">{money(eachOf(ask({ id: p.id, ...f })) * q, L)}</b></p> : null}
    <button type="submit" className="bl-btn bl-btn--main bl-ask__go">{(mine ? K.update : p.price ? B.add : K.ask)[L]}</button></form>);
}

export function ProductPage({ p, ctx }) {
  const { L, keys, go, sp } = ctx, c = category(p.category), design = canDesign(p, keys), studio = designed(p), line = sp.get('line') === null ? -1 : +sp.get('line'), [more, setMore] = useState(line >= 0);
  const at = c.items.indexOf(p), near = [...c.items.slice(at + 1), ...c.items.slice(0, at)].slice(0, 4), pics = p.imgs || [], [show, setShow] = useState(0);
  return (<div className="bl-wrap bl-col"><Trail L={L} up={[[c.s[L], c.path]]} />
    <div className="bl-product"><div className="bl-product__pic"><Pic p={p} src={pics[show] || srcOf(p)} eager alt={p.n[L]} />{pics.length > 1 ? <div className="bl-thumbs" role="group" aria-label={K.pics[L]}>{pics.map((u, i) => <button key={u} type="button" aria-label={K.picture(i + 1)[L]} aria-pressed={i === show} onClick={() => setShow(i)}><img src={u} alt="" loading="lazy" /></button>)}</div> : null}</div>
      <div className="bl-product__side"><h1 className="bl-h1 bl-h1--s">{p.n[L]}</h1><p className="bl-lede">{p.t[L]}</p>{p.tag ? <p className="bl-tag bl-tag--in">{p.tag[L] || p.tag[0]}</p> : null}<p className="bl-product__price">{p.price ? <PriceOf p={p} L={L} /> : (design ? K.live : K.later)[L]}</p><p className="bl-hint">{(p.price ? K.vat : design ? K.liveP : K.laterP)[L]}</p>
        {design || studio ? <><button type="button" className="bl-btn bl-btn--main bl-ask__go" onClick={() => (design ? go.design(designOf(p)) : go.studio({ id: p.id }))}>{K.start[L]}</button>{studio ? <p className="bl-hint">{K.change[L]}</p> : null}
          {more ? null : <p className="bl-instead">{K.instead[L]} <button type="button" onClick={() => setMore(true)}>{K.ask[L]}</button></p>}</> : null}
        {!(design || studio) || more ? <AskForm p={p} ctx={ctx} line={line} /> : null}</div></div>
    {near.length ? <section className="bl-group"><h2 className="bl-h3">{K.more[L]}</h2><div className="bl-items">{near.map(x => <ProductCard key={x.id} p={x} ctx={ctx} level="h3" />)}</div></section> : null}</div>);
}

/** address after /bloom-eshop/ -> what to show; `move` = the one address of a product reached through another category */
export function resolve(rest) {
  const [a, b, more] = String(rest || '').toLowerCase().split('/').filter(Boolean); if (!a) return null;
  if (a === 'all' && !b) return { all: true };
  if (b) { const p = product(b); return p && !more && p.categories.includes(a) ? (p.category === a ? { p } : { move: p.path }) : { move: '/bloom-eshop' }; }
  const c = category(a); return c ? { c } : { move: '/bloom-eshop' };
}
