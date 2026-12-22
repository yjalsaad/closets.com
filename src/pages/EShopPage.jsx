// Route chunk "EShopPage" — /e-shop, "the long wall": furniture stands along painted showroom walls you walk past.
//   (home)          the wall, every piece with search / type / room filters, a styled look, rooms, how it works
//   ?view=list      the pieces only        ?room=<id>  one room        ?kind= &q= &sort=  filters        ?p=<id>  one piece
// Products come live from Bonsai (website_products_public); a piece belongs to the room whose Bonsai store category it has.
// Price 0 or empty = "price on request": no cart button, a WhatsApp price request instead. Saved pieces stay in this browser.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { useI18n, toast, prefersReducedMotionNow } from '../App';
import { useDialog } from '../a11y/dialog';
import { Icon } from '../design/Icon';
import { formatBHD } from '../i18n/format';
import useStored from '../shop/useStored';
import { ROOMS, KINDS, LOOK, S, photo, roomOf, kindOf, kindById, nameOf, descOf, cutOf, imgsOf, priced, soldOut, canBuy, whatsappFor } from '../shop/shopData';
import '../design/eshop.css';

const wall = w => ({ '--wall': `var(--c-wall-${w || 'plain'})` });
const wallOf = p => { const r = roomOf(p); return wall(r && r.wall); };
const smooth = () => (prefersReducedMotionNow() ? 'auto' : 'smooth');

/** The piece itself: a transparent cut-out when we have one, otherwise its photo blended onto the wall. */
function Piece({ p, className = '', alt = '', eager }) {
  const cut = cutOf(p);
  if (!cut && !p.image_url) return <span className={'es-piece es-piece--none ' + className} aria-hidden="true"><Icon name="image" size={28} /></span>;
  return <img className={'es-piece ' + (cut ? '' : 'es-piece--photo ') + className} src={cut || p.image_url} alt={alt} loading={eager ? 'eager' : 'lazy'} draggable="false" />;
}
const Price = ({ p, L, lang }) => (<>
  {priced(p) ? formatBHD(p.price, lang) : S.poa[L]}
  {priced(p) && Number(p.original_price) > Number(p.price) ? <s>{formatBHD(p.original_price, lang)}</s> : null}
</>);

function Heart({ on, L, name, onClick }) {
  return (
    <button type="button" className="es-heart" aria-pressed={on} aria-label={(on ? S.unsave[L] : S.save[L]) + ': ' + name} onClick={onClick}><Icon name="heart" size={20} /></button>
  );
}

function Card({ p, ctx }) {
  const { L, lang, open, saved, toggle, add } = ctx;
  const name = nameOf(p, L);
  return (
    <article className="es-card" style={wallOf(p)}>
      <div className="es-card__wall">
        <Piece p={p} />
        <Heart on={saved.includes(String(p.id))} L={L} name={name} onClick={() => toggle(p)} />
        {canBuy(p)
          ? <button type="button" className="es-card__quick" onClick={() => add(p)}>{S.add[L]}</button>
          : !priced(p) && <a className="es-card__quick" href={whatsappFor([p], L)} target="_blank" rel="noopener noreferrer">{S.askShort[L]}</a>}
      </div>
      <button type="button" className="es-card__open" onClick={e => open(p, e.currentTarget.closest('.es-card'))}>{name}</button>
      <p className="es-card__price">{soldOut(p) ? S.out[L] : <Price p={p} L={L} lang={lang} />}</p>
    </article>
  );
}
const Grid = ({ items, ctx, children }) => <div className="es-grid">{items.map(p => <Card key={p.id} p={p} ctx={ctx} />)}{children}</div>;

/** The long wall: one painted section per room that has pieces, in one sideways scroller. */
function Wall({ sections, ctx, onRoom }) {
  const { L, open } = ctx;
  const ref = useRef(null);
  const [at, setAt] = useState('');
  const move = d => { const el = ref.current; if (el) el.scrollBy({ left: d * (L ? -1 : 1) * el.clientWidth * .7, behavior: smooth() }); };
  const to = id => { const el = ref.current && ref.current.querySelector(`[data-sec="${id}"]`); if (el) el.scrollIntoView({ inline: 'start', block: 'nearest', behavior: smooth() }); };
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setAt(e.target.dataset.sec); }), { root: el, rootMargin: '0px -49% 0px -49%' });
    el.querySelectorAll('[data-sec]').forEach(x => io.observe(x));
    return () => io.disconnect();
  }, [sections]);
  return (
    <section className="es-wall" aria-label={S.shop[L]}>
      <div className="es-wall__run" ref={ref} tabIndex={0} role="group" aria-label={S.walk[L]}>
        <div className="es-sec es-sec--intro" data-sec="intro" style={wall('plain')}>
          <div className="es-intro">
            <h1 className="es-h1">{S.h1[L]}</h1>
            <p className="es-lede">{S.lede[L]}</p>
            <div className="es-row">
              <button type="button" className="es-btn es-btn--ink" onClick={() => move(1)}>{S.walk[L]}<Icon name="arrow" size={18} flip /></button>
              <a className="es-btn es-btn--line" href="#pieces">{S.seeAll[L]}</a>
            </div>
          </div>
        </div>
        {sections.map(({ room, items }) => (
          <div className="es-sec" key={room.id} data-sec={room.id} style={wall(room.wall)}>
            <button type="button" className="es-sec__name" onClick={() => onRoom(room.id)}>{room.n[L]}</button>
            <div className="es-stand">
              {items.map((p, i) => (
                <button type="button" className="es-item" key={p.id} style={{ '--h': kindOf(p).h }} onClick={e => open(p, e.currentTarget)}>
                  <Piece p={p} eager={room === sections[0].room && i < 3} />
                  <span className="es-item__tag"><b>{nameOf(p, L)}</b><span><Price p={p} L={L} lang={ctx.lang} /></span></span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="es-wall__bar">
        <nav className="es-wall__nav" aria-label={S.roomsH[L]}>
          {sections.map(({ room }) => <button type="button" key={room.id} aria-current={at === room.id ? 'true' : undefined} onClick={() => to(room.id)}>{room.n[L]}</button>)}
        </nav>
        <div className="es-arrows">
          <button type="button" aria-label={S.prev[L]} onClick={() => move(-1)}><Icon name="chevron" size={20} className="es-back" /></button>
          <button type="button" aria-label={S.next[L]} onClick={() => move(1)}><Icon name="chevron" size={20} flip /></button>
        </div>
      </div>
    </section>
  );
}

/** Saved pieces: one panel, one WhatsApp message for all of them. */
function SavedPanel({ open, onClose, items, ctx }) {
  const { L, lang } = ctx;
  const ref = useRef(null);
  useDialog(ref, { open, onClose });
  return (
    <div className="es-panelwrap" data-open={open || undefined}>
      <div className="es-panelwrap__shade" aria-hidden="true" onClick={onClose} />
      <div className="es-panel" ref={ref} role="dialog" aria-modal="true" aria-labelledby="es-saved" tabIndex={-1} inert={!open}>
        <div className="es-panel__head"><h2 id="es-saved" className="es-h3">{S.saved[L]}{items.length ? ` (${items.length})` : ''}</h2>
          <button type="button" className="es-round" aria-label={S.close[L]} onClick={onClose}><Icon name="close" size={20} /></button></div>
        {items.length ? (<>
          <ul className="es-lines">{items.map(p => (
            <li key={p.id}>
              <button type="button" className="es-lines__img" style={wallOf(p)} aria-label={nameOf(p, L)} onClick={() => { onClose(); ctx.open(p); }}><Piece p={p} /></button>
              <div><b>{nameOf(p, L)}</b><span><Price p={p} L={L} lang={lang} /></span></div>
              <button type="button" className="es-round" aria-label={S.remove[L] + ': ' + nameOf(p, L)} onClick={() => ctx.toggle(p, true)}><Icon name="close" size={18} /></button>
            </li>))}</ul>
          <div className="es-panel__foot"><a className="es-btn es-btn--clay" href={whatsappFor(items, L)} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} />{S.askAll[L]}</a></div>
        </>) : <p className="es-panel__empty">{S.savedEmpty[L]}</p>}
      </div>
    </div>
  );
}

function Product({ p, all, ctx, go, setPage, seen }) {
  const { L, lang, saved, toggle, add } = ctx;
  const imgs = imgsOf(p); const cut = cutOf(p); const room = roomOf(p);
  const [gi, setGi] = useState(0); const [qty, setQty] = useState(1); const [zoom, setZoom] = useState(false);
  const zref = useRef(null);
  useDialog(zref, { open: zoom, onClose: () => setZoom(false) });
  const name = nameOf(p, L); const isSaved = saved.includes(String(p.id));
  const near = all.filter(x => x.id !== p.id && roomOf(x) === room);
  const goes = [...near.filter(x => kindOf(x) !== kindOf(p)), ...near.filter(x => kindOf(x) === kindOf(p))].slice(0, 4);
  const back = seen.map(id => all.find(x => String(x.id) === id)).filter(x => x && x.id !== p.id && !goes.includes(x)).slice(0, 4);
  const inLook = room && room.id === LOOK.room && LOOK.points.some(k => k.name === p.name);
  const share = async () => { const url = window.location.href; try { if (navigator.share) await navigator.share({ title: name, url }); else { await navigator.clipboard.writeText(url); toast(S.copied[L], 'success'); } } catch (e) { /* closed by the visitor */ } };
  const buy = canBuy(p)
    ? <button type="button" className="es-btn es-btn--clay" onClick={() => add(p, qty)}><Icon name="cart" size={18} />{S.add[L]}</button>
    : priced(p) ? <span className="es-out">{S.out[L]}</span>
      : <a className="es-btn es-btn--clay" href={whatsappFor([p], L)} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} />{S.ask[L]}</a>;
  const facts = [[S.materials, p.materials], [S.lead, p.lead_time], [S.room, room && room.n[L]], [S.delivery, S.deliveryV[L]], [S.code, p.sku && <bdi dir="ltr">{p.sku}</bdi>]].filter(f => f[1]);
  return (<>
    <div className="es-pdp" style={wallOf(p)}>
      <div className="es-pdp__stage">
        {gi === 0 ? <Piece p={p} alt={name} eager className="es-pdp__piece" /> : <img className="es-pdp__photo" src={imgs[gi]} alt={name} />}
        {imgs.length > 0 && <button type="button" className="es-round es-pdp__zoom" aria-label={S.zoom[L]} onClick={() => setZoom(true)}><Icon name="expand" size={20} /></button>}
        {imgs.length > 1 && <div className="es-thumbs">{imgs.map((u, i) => (
          <button type="button" key={u} aria-label={S.photoW[L] + ' ' + (i + 1)} aria-current={i === gi ? 'true' : undefined} onClick={() => setGi(i)}><img src={i === 0 && cut ? cut : u} alt="" /></button>))}</div>}
      </div>
      <div className="es-pdp__side">
        <nav className="es-crumbs" aria-label={S.shop[L]}>
          <button type="button" onClick={() => go({})}>{S.shop[L]}</button>{room && <><span aria-hidden="true">/</span><button type="button" onClick={() => go({ room: room.id })}>{room.n[L]}</button></>}
        </nav>
        <h1 className="es-h2">{name}</h1>
        <p className="es-pdp__price"><Price p={p} L={L} lang={lang} /></p>
        {descOf(p, L) && <p className="es-pdp__desc">{descOf(p, L)}</p>}
        {canBuy(p) && (
          <div className="es-qty" role="group" aria-label={S.qty[L]}>
            <button type="button" aria-label={S.less[L]} disabled={qty < 2} onClick={() => setQty(q => q - 1)}><Icon name="minus" size={18} /></button>
            <output aria-live="polite">{qty}</output>
            <button type="button" aria-label={S.more[L]} disabled={qty > 19} onClick={() => setQty(q => q + 1)}><Icon name="plus" size={18} /></button>
          </div>)}
        <div className="es-pdp__buy">
          {buy}
          <button type="button" className="es-btn es-btn--line" aria-pressed={isSaved} onClick={() => toggle(p)}><Icon name="heart" size={18} />{isSaved ? S.saved[L] : S.save[L]}</button>
        </div>
        <dl className="es-spec">{facts.map(([k, v]) => <div key={k[0]}><dt>{k[L]}</dt><dd>{v}</dd></div>)}</dl>
        <div className="es-row es-row--links">
          <button type="button" className="es-link" onClick={() => setPage('showrooms')}><Icon name="pin" size={18} />{S.showrooms[L]}</button>
          <button type="button" className="es-link" onClick={share}><Icon name="link" size={18} />{S.share[L]}</button>
        </div>
      </div>
    </div>
    <div className="es-buybar"><div><b>{name}</b><span><Price p={p} L={L} lang={lang} /></span></div>{buy}</div>
    {inLook && <Look all={all} ctx={ctx} />}
    {goes.length > 0 && <section className="es-band"><h2 className="es-h3">{S.goes[L]}</h2><Grid items={goes} ctx={ctx} /></section>}
    {back.length > 0 && <section className="es-band"><h2 className="es-h3">{S.seen[L]}</h2><Grid items={back} ctx={ctx} /></section>}
    {zoom && (
      <div className="es-zoom" ref={zref} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} onClick={() => setZoom(false)}>
        <img src={imgs[gi]} alt={name} /><button type="button" className="es-round" aria-label={S.close[L]}><Icon name="close" size={20} /></button>
      </div>)}
  </>);
}

/** A styled room whose pieces are really in the shop: tap a piece in the picture. */
function Look({ all, ctx }) {
  const { L, lang, open, saveAll } = ctx;
  const pts = LOOK.points.map(k => ({ ...k, p: all.find(x => x.name === k.name) })).filter(k => k.p);
  if (!pts.length) return null;
  return (
    <section className="es-look">
      <div className="es-look__pic">
        <img src={photo(LOOK.sc)} alt={S.lookH[L]} loading="lazy" />
        {pts.map((k, i) => <button type="button" key={k.p.id} className="es-dot" style={{ left: k.x * 100 + '%', top: k.y * 100 + '%' }} aria-label={nameOf(k.p, L)} onClick={() => open(k.p)}><span>{i + 1}</span></button>)}
      </div>
      <div className="es-look__side">
        <h2 className="es-h2">{S.lookH[L]}</h2>
        {pts.length === LOOK.points.length && <p className="es-lede">{S.lookP[L]}</p>}
        <ol className="es-lines">{pts.map(k => (
          <li key={k.p.id}><button type="button" className="es-lines__img" style={wallOf(k.p)} aria-label={nameOf(k.p, L)} onClick={() => open(k.p)}><Piece p={k.p} /></button>
            <div><b>{nameOf(k.p, L)}</b><span><Price p={k.p} L={L} lang={lang} /></span></div></li>))}</ol>
        <button type="button" className="es-btn es-btn--ink" onClick={() => saveAll(pts.map(k => k.p))}><Icon name="heart" size={18} />{S.lookAll[L]}</button>
      </div>
    </section>
  );
}

export function EShopPage({ products, setPage, addToCart }) {
  const { lang } = useI18n();
  const L = lang === 'ar' ? 1 : 0;
  const [params, setParams] = useSearchParams();
  const [saved, setSaved] = useStored('tc.eshop.saved');
  const [seen, setSeen] = useStored('tc.eshop.seen');
  const [panel, setPanel] = useState(false);
  const pid = params.get('p'); const kind = kindById(params.get('kind')); const q = params.get('q') || ''; const sort = params.get('sort') || '';
  const room = ROOMS.find(r => r.id === params.get('room')) || null;
  const view = pid ? 'product' : room ? 'room' : params.get('view') === 'list' ? 'list' : 'home';

  const all = useMemo(() => (products || []).filter(roomOf), [products]);
  const sections = useMemo(() => ROOMS.map(r => ({ room: r, items: all.filter(p => roomOf(p) === r) })).filter(s => s.items.length), [all]);
  const product = pid ? (products || []).find(p => String(p.id) === String(pid)) : null;
  const scoped = room ? all.filter(p => roomOf(p) === room) : all;
  const kinds = useMemo(() => [...KINDS, kindById('other')].map(k => ({ k, n: scoped.filter(p => kindOf(p) === k).length })).filter(x => x.n), [scoped]);   // eslint-disable-line react-hooks/exhaustive-deps
  const anyPriced = all.some(priced);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const l = scoped.filter(p => (!kind || kindOf(p) === kind) && (!t || [p.name, nameOf(p, 1), p.description, p.category, p.sku, roomOf(p).n[1], kindOf(p).n.join(' ')].join(' ').toLowerCase().includes(t)));
    if (sort === 'name') return [...l].sort((a, b) => nameOf(a, L).localeCompare(nameOf(b, L), lang));
    if (sort === 'low' || sort === 'high') return [...l].sort((a, b) => (priced(b) - priced(a)) || (sort === 'low' ? a.price - b.price : b.price - a.price));   // unpriced pieces last
    return l;
  }, [scoped, kind, q, sort, L, lang]);

  /** Go to a shop view. With `el`, its picture travels into the next view (View Transitions, where supported). */
  const go = useCallback((next, el) => {
    const u = new URLSearchParams(); Object.entries(next).forEach(([k, v]) => v && u.set(k, v));
    const act = () => { setParams(u); };
    const img = el && el.querySelector && el.querySelector('.es-piece');
    if (img && document.startViewTransition && !prefersReducedMotionNow()) {
      img.style.viewTransitionName = 'es-piece';
      document.startViewTransition(() => { flushSync(act); window.scrollTo(0, 0); });
    } else { act(); if (typeof window !== 'undefined') window.scrollTo(0, 0); }
  }, [setParams]);
  /** Change a filter without leaving the page or adding a history step. */
  const filter = patch => { const u = new URLSearchParams(params); Object.entries(patch).forEach(([k, v]) => (v ? u.set(k, v) : u.delete(k))); setParams(u, { replace: true, preventScrollReset: true }); };

  useEffect(() => { if (product) setSeen(c => [String(product.id), ...c.filter(x => x !== String(product.id))].slice(0, 9)); }, [product && product.id, setSeen]);   // eslint-disable-line react-hooks/exhaustive-deps

  const ctx = {
    L, lang, saved,
    open: (p, el) => go({ p: p.id }, el),
    add: (p, n = 1) => { for (let i = 0; i < n; i += 1) addToCart(p); toast(S.added[L], 'success'); },
    toggle: (p, quiet) => { const id = String(p.id); const on = saved.includes(id); setSaved(c => (on ? c.filter(x => x !== id) : [...c, id])); if (!on && !quiet) toast(S.savedToast[L], 'success'); },
    saveAll: ps => { setSaved(c => [...c, ...ps.map(p => String(p.id)).filter(id => !c.includes(id))]); setPanel(true); },
  };
  const savedItems = saved.map(id => (products || []).find(p => String(p.id) === id)).filter(Boolean);
  const filtered = !!(kind || q);

  const tools = (
    <div className="es-tools">
      <label className="es-search"><Icon name="search" size={18} /><input id="es-q" type="search" value={q} maxLength={60} placeholder={S.search[L]} aria-label={S.search[L]} onChange={e => filter({ q: e.target.value })} /></label>
      <div className="es-chips" role="group" aria-label={S.filter[L]}>
        <button type="button" aria-pressed={!kind} onClick={() => filter({ kind: '' })}>{S.everything[L]}</button>
        {kinds.map(({ k, n }) => <button type="button" key={k.id} aria-pressed={kind === k} onClick={() => filter({ kind: kind === k ? '' : k.id })}>{k.n[L]}<i>{n}</i></button>)}
      </div>
      <label className="es-sort"><span className="sr-only">{S.sort[L]}</span>
        <select id="es-sort" value={sort} onChange={e => filter({ sort: e.target.value })}>
          <option value="">{S.sFeat[L]}</option><option value="name">{S.sName[L]}</option>
          {anyPriced && <option value="low">{S.sLow[L]}</option>}{anyPriced && <option value="high">{S.sHigh[L]}</option>}
        </select></label>
    </div>
  );
  const pieces = !all.length ? <p className="es-lede">{S.noall[L]}</p> : (<>
    {tools}
    <p className="es-count" role="status">{shown.length} {shown.length === 1 ? S.one[L] : S.many[L]}</p>
    {shown.length ? <Grid items={shown} ctx={ctx} />
      : <div className="es-none"><p className="es-h3">{S.none[L]}</p><button type="button" className="es-btn es-btn--line" onClick={() => filter({ q: '', kind: '' })}>{S.reset[L]}</button></div>}
  </>);

  return (
    <main id="main" className="es" data-view={view} dir={L ? 'rtl' : 'ltr'}>
      {view === 'home' && (<>
        <Wall sections={sections} ctx={ctx} onRoom={id => go({ room: id })} />
        <section className="es-band" id="pieces"><h2 className="es-h2">{S.all[L]}</h2>{pieces}</section>
        {!filtered && (<>
          <Look all={all} ctx={ctx} />
          <section className="es-band">
            <h2 className="es-h2">{S.roomsH[L]}</h2>
            {sections.length > 0 && <div className="es-rooms">{sections.map(({ room: r, items }) => (
              <button type="button" key={r.id} className="es-room" onClick={() => go({ room: r.id })}><img src={photo(r.sc[0])} alt="" loading="lazy" /><span><b>{r.n[L]}</b><i>{items.length} {items.length === 1 ? S.one[L] : S.many[L]}</i></span></button>))}</div>}
            {sections.length < ROOMS.length && (<div className="es-soon">
              <div><h3 className="es-h3">{S.soonH[L]}</h3><p>{S.soonP[L]}</p></div>
              <ul>{ROOMS.filter(r => !sections.some(s => s.room === r)).map(r => <li key={r.id}><button type="button" onClick={() => go({ room: r.id })}><img src={photo(r.sc[0])} alt="" loading="lazy" />{r.n[L]}</button></li>)}</ul>
            </div>)}
          </section>
          <section className="es-how" style={wall('plain')}>
            <h2 className="es-h2">{S.howH[L]}</h2>
            <ol>{S.how.map(([h, d]) => <li key={h[0]}><h3>{h[L]}</h3><p>{d[L]}</p></li>)}</ol>
            <button type="button" className="es-btn es-btn--ink" onClick={() => setPage('showrooms')}><Icon name="pin" size={18} />{S.showrooms[L]}</button>
          </section>
        </>)}
      </>)}

      {view === 'list' && <section className="es-band es-band--top"><h1 className="es-h1 es-h1--page">{S.all[L]}</h1>{pieces}</section>}

      {view === 'room' && (<>
        <section className="es-roomhead" style={wall(room.wall)}>
          <div><nav className="es-crumbs" aria-label={S.shop[L]}><button type="button" onClick={() => go({})}>{S.shop[L]}</button></nav>
            <h1 className="es-h1 es-h1--page">{room.n[L]}</h1><p className="es-lede">{room.t[L]}</p></div>
          <div className="es-roomhead__pics" data-n={Math.min(room.sc.length, 2)}>{room.sc.slice(0, 2).map(n => <img key={n} src={photo(n)} alt="" />)}</div>
        </section>
        <section className="es-band">{scoped.length ? pieces
          : <div className="es-none"><p className="es-lede">{S.empty[L]}</p><button type="button" className="es-btn es-btn--ink" onClick={() => setPage('showrooms')}>{S.showrooms[L]}</button></div>}</section>
        <nav className="es-band es-hop" aria-label={S.roomsH[L]}>{ROOMS.filter(r => r !== room).map(r => <button type="button" key={r.id} style={wall(r.wall)} onClick={() => go({ room: r.id })}>{r.n[L]}</button>)}</nav>
      </>)}

      {view === 'product' && (product
        ? <Product key={product.id} p={product} all={all} ctx={ctx} go={go} setPage={setPage} seen={seen} />
        : <section className="es-band es-band--top"><p className="es-h3" role="status">{(products || []).length ? S.gone[L] : S.loading[L]}</p><button type="button" className="es-btn es-btn--line" onClick={() => go({})}>{S.reset[L]}</button></section>)}

      {savedItems.length > 0 && <button type="button" className="es-savedbtn" onClick={() => setPanel(true)}><Icon name="heart" size={20} /><span>{S.saved[L]}</span><i>{savedItems.length}</i></button>}
      <SavedPanel open={panel} onClose={() => setPanel(false)} items={savedItems} ctx={ctx} />
    </main>
  );
}
