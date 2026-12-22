// The scenes of the home page after the hero. All pictures and film are our own (public/home). Copy comes in through props or T.
import React, { useEffect, useRef, useState } from 'react';
import { LangLink as Link } from '../seo/lang';
import { Icon } from '../design/Icon';
import { cutOf, nameOf, roomOf, kindOf } from '../shop/shopData';
import { headline, plain } from '../design/words';

/** a photograph that opens from a doorway to the full screen as you scroll (CSS scroll timeline; a plain picture elsewhere) */
export function OpenScene({ text, creds }) {
  return (<>
    <section className="os">
      <div className="os__stick"><div className="os__pic"><picture><source media="(max-width: 767px)" srcSet="/home/dress-m.webp" /><img src="/home/dress.webp" alt="" loading="lazy" width="1920" height="956" /></picture></div>
        <p className="os__text">{text}</p></div>
    </section>
    <ul className="container os__facts">{creds.map(([a, b]) => <li key={b} className="rv"><strong>{a}</strong><span>{b}</span></li>)}</ul>
  </>);
}

const PIC = { wardrobes: '/home/glass.webp', kitchen: '/home/kitchen.webp', tv: '/home/tv.webp', doors: '/home/doors.webp', office: '/home/office.webp' };
const stock = u => !u || /unsplash|pexels/.test(u);
/** five rooms as five wardrobe doors: one stands open, the others wait */
export function RoomDoors({ title, rooms, toPath, explore }) {
  const [on, setOn] = useState(0);
  return (
    <section className="rd" id="rooms" aria-labelledby="rd-h">
      <div className="container"><h2 id="rd-h" className="rv">{title}</h2></div>
      <div className="rd__row" id="collections">
        {rooms.map(([name, sub, img, route], i) => (
          <Link key={route + i} to={toPath(route)} className="rd__door" data-on={i === on || undefined} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
            <img src={stock(img) && PIC[route] ? PIC[route] : img} alt="" loading="lazy" />
            <span className="rd__cap"><b>{name}</b><i>{sub}</i><em>{explore}<Icon name="arrow" size={18} flip /></em></span>
          </Link>))}
      </div>
    </section>
  );
}

/** the making of it: real film from our factory, one clip per step */
export function FilmSteps({ title, steps, note }) {
  const [on, setOn] = useState(0); const refs = useRef([]); const vids = useRef([]); const [near, setNear] = useState(false); const root = useRef(null);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const a = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setOn(Number(e.target.dataset.i)); }), { rootMargin: '-50% 0px -50% 0px' });
    refs.current.forEach(n => n && a.observe(n));
    const b = new IntersectionObserver(es => setNear(es.some(e => e.isIntersecting)), { rootMargin: '600px 0px' }); if (root.current) b.observe(root.current);
    return () => { a.disconnect(); b.disconnect(); };
  }, []);
  useEffect(() => {
    let calm = false; try { calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData); } catch (e) { /* ignore */ }
    vids.current.forEach((v, i) => { if (!v) return; if (near && i === on && !calm) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause(); });
  }, [on, near]);
  return (
    <section className="fs" aria-labelledby="fs-h" ref={root}>
      <div className="fs__stick" aria-hidden="true">
        {steps.map((s, i) => <video key={i} ref={n => { vids.current[i] = n; }} data-on={i === on || undefined} muted loop playsInline preload={near ? 'auto' : 'none'} poster={`/home/film-${i + 1}.webp`} src={near ? `/home/film-${i + 1}.mp4` : undefined} tabIndex={-1} />)}
      </div>
      <div className="fs__steps container">
        <div className="fs__intro"><h2 id="fs-h">{title}</h2><p>{note}</p></div>
        <ol>{steps.map(([t, d], i) => <li key={t} ref={n => { refs.current[i] = n; }} data-i={i} data-on={i === on || undefined}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </div>
      <div className="fs__bar" aria-hidden="true">{steps.map((s, i) => <i key={i} data-on={i <= on || undefined} />)}</div>
    </section>
  );
}

/** real boards leaning on a wall */
const BOARDS = [['kaiser-walnut-102019-tx04', 'Kaiser Walnut', '102019', 100], ['cream-ss6017-tx01', 'Cream', 'SS6017', 84], ['celestine-oak-32374-tx04', 'Celestine Oak', '32374', 93], ['charcoal', 'Charcoal', '', 74], ['fribourg-oak-13840-tx04', 'Fribourg Oak', '13840', 88], ['volukus-marble-44201-tx03', 'Volukus Marble', '44201', 97], ['tobacco-ss6007-tx01', 'Tobacco', 'SS6007', 79], ['abisko-ash-30181-tx04', 'Abisko Ash', '30181', 91], ['lino-71184-tx02', 'Lino', '71184', 82], ['agostino-oak-13833-tx04', 'Agostino Oak', '13833', 96], ['cemento-serra-99063-tx03', 'Cemento Serra', '99063', 77], ['linia-ro-04927-002-tx05', 'Linia RO', '04927', 90]];
export function Boards({ title, body, cta }) {
  const [on, setOn] = useState(0);
  return (
    <section className="bw" aria-labelledby="bw-h">
      <div className="container bw__head"><div><h2 id="bw-h">{title}</h2><p>{body}</p></div><Link to="/showrooms" className="btn-line">{cta}</Link></div>
      <div className="bw__row">{BOARDS.map(([id, n, c, h], i) => (
        <button type="button" key={id} className="bw__b" data-on={i === on || undefined} style={{ '--h': h, '--i': i, backgroundImage: `url(/yas-bloom/collections/collection-2023-2025/${id}-thumb.webp)` }} aria-pressed={i === on} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)}><span lang="en" dir="ltr">{n}{c ? ' ' + c : ''}</span></button>))}</div>
      <p className="container bw__name" aria-live="polite" lang="en" dir="ltr"><b>{BOARDS[on][1]}</b>{BOARDS[on][2]}</p>
    </section>
  );
}

/** pieces from the e-shop, standing in a row */
export function ShopStrip({ products, L, title, cta }) {
  const pick = ['round-dining-table', 'dining-armchair', 'glass-door-wardrobe', 'walnut-nightstand', 'fluted-headboard-bed'];
  const items = pick.map(k => (products || []).find(p => (cutOf(p) || '').includes(k))).filter(Boolean);
  if (items.length < 3) return null;
  return (
    <section className="ss" aria-labelledby="ss-h">
      <div className="container ss__head"><h2 id="ss-h">{title}</h2><Link to="/e-shop" className="btn-ink">{cta}<Icon name="arrow" size={18} flip /></Link></div>
      <div className="ss__row">{items.map((p, i) => { const r = roomOf(p); return (
        <Link key={p.id} to={'/e-shop?p=' + encodeURIComponent(p.id)} className="ss__item rv" style={{ '--h': kindOf(p).h, '--d': i * .07 + 's' }}><img src={cutOf(p)} alt="" loading="lazy" /><b>{nameOf(p, L)}</b><span>{r ? r.n[L] : ''}</span></Link>); })}</div>
    </section>
  );
}

/** the last word on a page: a painted wall, one sentence, two buttons, and a chair waiting for you */
export function RoomCta({ title, body, wall = 'clay', piece = 'dining-armchair', children }) {
  return (
    <section className="rc" style={{ '--wall': `var(--c-wall-${wall})` }}>
      <div className="container rc__in"><div><h2>{headline(title)}</h2>{body && <p>{plain(body)}</p>}<div className="rc__acts">{children}</div></div>
        <img src={`/eshop/cut/${piece}.webp`} alt="" loading="lazy" /></div>
    </section>
  );
}

const HERO = {
  kitchen: ['/home/kitchen.webp', 'clay', 'fribourg-oak-13840-tx04'], wardrobe: ['/home/walkin.webp', 'sage', 'kaiser-walnut-102019-tx04'], tv: ['/home/tv.webp', 'straw', 'agostino-oak-13833-tx04'],
  door: ['/home/doors.webp', 'mist', 'agostino-oak-13833-tx04'], office: ['/home/office.webp', 'plain', 'celestine-oak-32374-tx04'],
};
// the /layouts/ pictures are brochure sheets with printed words: right for the layout picker, never for a full-height hero
/** the hero of a room page: two doors slide apart and the room is behind them */
export function RoomHero({ room, img, title, sub, children }) {
  const [pic, wall, board] = HERO[room];
  const src = !stock(img) && !/cloudfront|\/layouts\//.test(img || '') ? img : pic;
  return (
    <section className="rh" style={{ '--wall': `var(--c-wall-${wall})`, '--board': `url(/yas-bloom/collections/collection-2023-2025/${board}-thumb.webp)` }}>
      <div className="container rh__copy"><h1>{headline(title)}</h1><p>{plain(sub)}</p><div className="rh__acts">{children}</div></div>
      <div className="rh__pic" data-wide={room === 'wardrobe' || room === 'door' || undefined}><img src={src} alt="" fetchPriority="high" /><i /><i /></div>
    </section>
  );
}
