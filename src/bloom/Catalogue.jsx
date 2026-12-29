// The furniture catalogue of the Bloom eshop: rooms, search, category and product pages.
//   /bloom-eshop/all[?q=]                all rooms, search
//   /bloom-eshop/<category>              one category
//   /bloom-eshop/<category>/<product>    one product        ?line=<n> edits bag line n
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from '../App';
import { Icon } from '../design/Icon';
import { OPTIONS, categories, category, product, search } from './catalogue';
import { MAX_NOTE, addLine, ask, askText, fits, readLine } from './lines';
import { decode, preset } from './model';
import { B, K } from './text';

const hrefOf = (path, L) => (L ? '/ar' : '') + path;
export const designOf = p => { const x = p.design && preset(p.design); return x ? x.design : p.design ? decode(p.design) : null; };
/** a product is designed in 3D only while Bonsai offers that kind of piece */
export const canDesign = (p, keys) => p.mode === 'design' && keys.includes(designOf(p).k);

/** The picture of a product. The drawing behind it is always there, so a picture that has not arrived yet leaves a calm tile, with or without JavaScript. */
export function Pic({ p, eager, alt = '' }) {
  const ref = useRef(null), hide = () => { if (ref.current) ref.current.hidden = true; };
  useEffect(() => { const e = ref.current; if (e && e.complete && e.src && !e.naturalWidth) e.hidden = true; }, []);   // it failed before React was here
  return <span className="bl-pic"><Icon name={category(p.category).icon} size={44} /><img ref={ref} src={`/bloom/p/${p.id}.webp`} alt={alt} width="800" height="800" loading={eager ? 'eager' : 'lazy'} onError={hide} /></span>;
}

export function ProductCard({ p, ctx, level: H = 'h2' }) {
  const { L, keys } = ctx;
  return (<article className="bl-item"><Pic p={p} /><H className="bl-item__n"><Link to={hrefOf(p.path, L)}>{p.n[L]}</Link></H><p>{(canDesign(p, keys) ? K.design : K.later)[L]}</p></article>);
}

export function Find({ L, value = '', onType, autoFocus }) {
  const nav = useNavigate(), [q, setQ] = useState(value);
  useEffect(() => { setQ(value); }, [value]);
  const type = v => { setQ(v); if (onType) onType(v); };
  return (<form className="bl-find" role="search" onSubmit={e => { e.preventDefault(); if (!onType) nav(`${hrefOf('/bloom-eshop/all', L)}${q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''}`); }}>
    <label className="bl-search"><Icon name="search" size={18} /><input type="search" value={q} placeholder={K.find[L]} aria-label={K.find[L]} autoComplete="off" enterKeyHint="search" autoFocus={autoFocus} onChange={e => type(e.target.value)} /></label>
    {onType ? null : <button type="submit" className="bl-btn bl-btn--main">{K.go[L]}</button>}</form>);
}

/** the rooms as tiles, then components and materials on their own: parts are never mixed with finished furniture */
export function Rooms({ L, level: H = 'h3', skip }) {
  const rooms = categories.filter(c => !c.parts && c.id !== skip), parts = categories.filter(c => c.parts && c.id !== skip);
  return (<><ul className="bl-rooms">{rooms.map(c => <li key={c.id} className="bl-item"><Pic p={c.items[0]} /><H className="bl-item__n"><Link to={hrefOf(c.path, L)}>{c.s[L]}</Link></H><p>{K.kinds(c.items.length)[L]}</p></li>)}</ul>
    {parts.map(c => <div key={c.id} className="bl-parts"><div><p className="bl-eye">{K.parts[L]}</p><H className="bl-h3"><Link to={hrefOf(c.path, L)}>{c.n[L]}</Link></H><p className="bl-parts__p">{c.line[L]}</p></div><p className="bl-parts__c">{K.kinds(c.items.length)[L]}<Icon name="arrow" size={18} /></p></div>)}</>);
}

const Trail = ({ L, up = [] }) => <nav className="bl-trail" aria-label={K.trail[L]}>{[[B.home[L], '/bloom-eshop'], ...up].map(([n, path]) => <Link key={path} to={hrefOf(path, L)}>{n}</Link>)}</nav>;

export function AllPage({ ctx }) {
  const { L } = ctx, [sp, setSp] = useSearchParams(), q = sp.get('q') || '', list = search(q), done = list.filter(p => !p.parts), parts = list.filter(p => p.parts);
  const put = v => { const n = new URLSearchParams(sp); if (v) n.set('q', v); else n.delete('q'); setSp(n, { replace: true }); };
  return (<div className="bl-wrap bl-col"><Trail L={L} /><h1 className="bl-h1 bl-h1--s">{K.all[L]}</h1><p className="bl-lede">{K.lede[L]}</p><Find L={L} value={q} onType={put} />
    <p className="bl-found" role="status">{q.trim() ? (list.length ? K.found(list.length)[L] : K.none[L]) : ''}</p>
    {done.length ? <div className="bl-items">{done.map(p => <ProductCard key={p.id} p={p} ctx={ctx} />)}</div> : null}
    {parts.length ? <section className="bl-group"><h2 className="bl-h3">{categories.find(c => c.parts).n[L]}</h2><div className="bl-items">{parts.map(p => <ProductCard key={p.id} p={p} ctx={ctx} level="h3" />)}</div></section> : null}
    {list.length ? null : <Rooms L={L} level="h2" />}</div>);
}

export function CategoryPage({ c, ctx }) {
  const { L } = ctx;
  return (<div className="bl-wrap bl-col"><Trail L={L} up={[[K.all[L], '/bloom-eshop/all']]} /><h1 className="bl-h1 bl-h1--s">{c.n[L]}</h1><p className="bl-lede">{c.line[L]}</p>
    <div className="bl-items">{c.items.map(p => <ProductCard key={p.id} p={p} ctx={ctx} />)}</div>
    <nav className="bl-others" aria-labelledby="bl-others"><h2 id="bl-others" className="bl-h3">{K.others[L]}</h2><ul>{categories.filter(x => x.id !== c.id).map(x => <li key={x.id}><Link to={hrefOf(x.path, L)}>{x.s[L]}</Link></li>)}</ul></nav></div>);
}

const EMPTY = { o: {}, s: {}, q: '1', n: '' };
function AskForm({ p, ctx, line }) {
  const { L, bag, setBag, open } = ctx, [f, setF] = useState(EMPTY), old = line >= 0 && bag[line] !== undefined ? readLine(bag[line]) : null, mine = !!(old && old.ask && old.ask.id === p.id), code = mine ? bag[line] : '';
  useEffect(() => { if (code) { const a = readLine(code).ask; setF({ o: a.o, s: Object.fromEntries(Object.entries(a.s).map(([k, v]) => [k, String(v)])), q: String(a.q), n: a.n }); } }, [code]);
  const pick = (g, v) => setF(x => ({ ...x, o: { ...x.o, [g]: x.o[g] === v ? '' : v } })), q = ask({ id: p.id, q: f.q }).q, step = n => setF(x => ({ ...x, q: String(Math.max(1, q + n)) }));
  const send = e => {
    e.preventDefault(); const t = askText({ id: p.id, ...f }), next = mine ? bag.map((b, i) => (i === line ? t : b)) : addLine(bag, t);
    if (!next || !fits(next)) { toast(K.full[L], 'error'); open('bag'); return; }
    setBag(() => next); if (!mine) setF(EMPTY); toast(B.added[L], 'success'); open('bag');
  };
  return (<form className="bl-ask" onSubmit={send} noValidate>
    {p.options.map(g => <div key={g} className="bl-f" role="group" aria-labelledby={'bl-o-' + g}><p className="bl-f__l" id={'bl-o-' + g}>{OPTIONS[g].n[L]}</p><div className="bl-pills">{Object.keys(OPTIONS[g].v).map(v => <button key={v} type="button" className="bl-pill" aria-pressed={f.o[g] === v} onClick={() => pick(g, v)}>{OPTIONS[g].v[v][L]}</button>)}</div></div>)}
    {p.size.length ? <fieldset className="bl-dims"><legend>{K.size[L]}</legend><div>{p.size.map(k => <div key={k}><label htmlFor={'bl-s-' + k}>{K.dim[k][L]}</label><span className="bl-num"><input id={'bl-s-' + k} inputMode="decimal" autoComplete="off" dir="ltr" value={f.s[k] || ''} onChange={e => { const v = e.target.value.replace(/[^0-9٠-٩.,٫]/g, '').slice(0, 6); setF(x => ({ ...x, s: { ...x.s, [k]: v } })); }} /><i>{B.cm[L]}</i></span></div>)}</div></fieldset> : null}
    <div className="bl-f bl-qty"><label className="bl-f__l" htmlFor="bl-qty">{(p.unit ? K.metres : K.qty)[L]}</label><div className="bl-step">
      <button type="button" aria-label={`${B.less[L]}: ${K.qty[L]}`} disabled={q <= 1} onClick={() => step(-1)}><Icon name="minus" size={18} /></button><input id="bl-qty" inputMode="numeric" autoComplete="off" dir="ltr" value={f.q} onChange={e => { const v = e.target.value.replace(/[^0-9٠-٩]/g, '').slice(0, 4); setF(x => ({ ...x, q: v })); }} onBlur={() => setF(x => ({ ...x, q: String(q) }))} />
      <button type="button" aria-label={`${B.more[L]}: ${K.qty[L]}`} disabled={q >= 9999} onClick={() => step(1)}><Icon name="plus" size={18} /></button></div></div>
    <div className="bl-field"><label htmlFor="bl-note">{K.note[L]}</label><textarea id="bl-note" rows="3" maxLength={MAX_NOTE} placeholder={K.noteP[L]} value={f.n} onChange={e => { const v = e.target.value; setF(x => ({ ...x, n: v })); }} /></div>
    <button type="submit" className="bl-btn bl-btn--main bl-ask__go">{(mine ? K.update : K.ask)[L]}</button></form>);
}

export function ProductPage({ p, ctx }) {
  const { L, keys, go } = ctx, [sp] = useSearchParams(), c = category(p.category), design = canDesign(p, keys), line = sp.get('line') === null ? -1 : +sp.get('line'), [more, setMore] = useState(line >= 0);
  const at = c.items.indexOf(p), near = [1, 2, 3, 4].map(n => c.items[(at + n) % c.items.length]);
  return (<div className="bl-wrap bl-col"><Trail L={L} up={[[c.s[L], c.path]]} />
    <div className="bl-product"><div className="bl-product__pic"><Pic p={p} eager alt={p.n[L]} /></div>
      <div className="bl-product__side"><h1 className="bl-h1 bl-h1--s">{p.n[L]}</h1><p className="bl-lede">{p.t[L]}</p><p className="bl-product__price">{(design ? K.live : K.later)[L]}</p><p className="bl-hint">{(design ? K.liveP : K.laterP)[L]}</p>
        {design ? <><button type="button" className="bl-btn bl-btn--main bl-ask__go" onClick={() => go.design(designOf(p))}>{K.start[L]}</button>
          {more ? null : <p className="bl-instead">{K.instead[L]} <button type="button" onClick={() => setMore(true)}>{K.ask[L]}</button></p>}</> : null}
        {!design || more ? <AskForm p={p} ctx={ctx} line={line} /> : null}</div></div>
    <section className="bl-group"><h2 className="bl-h3">{K.more[L]} {c.s[L]}</h2><div className="bl-items">{near.map(x => <ProductCard key={x.id} p={x} ctx={ctx} level="h3" />)}</div></section></div>);
}

/** address after /bloom-eshop/ -> what to show; `move` = the one address of a product reached through another category */
export function resolve(rest) {
  const [a, b, more] = String(rest || '').toLowerCase().split('/').filter(Boolean); if (!a) return null;
  if (a === 'all' && !b) return { all: true };
  if (b) { const p = product(b); return p && !more && p.categories.includes(a) ? (p.category === a ? { p } : { move: p.path }) : { move: '/bloom-eshop' }; }
  const c = category(a); return c ? { c } : { move: '/bloom-eshop' };
}
