// [HOUSE 2027-01-01] The home page opens with a house. Its front is two wardrobe doors; they swing open and the page walks from room to room as it scrolls. Everything in it comes from our own designer: change a colour here, open the same piece there.
// The words are always in the page. The 3D comes after them, and a picture of the house stands in until it is there, or for good where a browser cannot draw it.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LangLink as Link } from '../seo/lang';
import { Icon } from '../design/Icon';

/** the rooms in the order of the walk: id, page, the piece that is shown, name, what is in it */
export const STOPS = [
  ['doors', 'doors', 'solid-wood-doors', ['Come in', 'تفضّل'], ['It starts at the door: frame, leaf and panels, cut for your opening.', 'البداية من الباب: إطار ودرفة وألواح، مقصوصة على قياس فتحتك.'], ['Doors', 'الأبواب']],
  ['kitchen', 'kitchen', 'kitchen-cabinets', ['The kitchen', 'المطبخ'], ['Island, tall units and worktop, drawn to your walls.', 'جزيرة وخزائن طويلة وسطح عمل، مرسومة على قياس جدرانك.'], ['Kitchens', 'المطابخ']],
  ['tv', 'tv', 'wall-mounted-storage', ['The living room', 'غرفة الجلوس'], ['One wall for the screen, the books and everything else.', 'جدار واحد للشاشة والكتب وكل ما تبقّى.'], ['TV units', 'وحدات التلفاز']],
  ['bedroom', 'wardrobes', 'sliding-door-wardrobes', ['The bedroom', 'غرفة النوم'], ['Sliding doors need no space in front of them, so the bed can stay large.', 'الأبواب المنزلقة لا تحتاج مساحة أمامها، فيبقى السرير كبيرًا.'], ['Wardrobes', 'خزائن الملابس']],
  ['closet', 'wardrobes', 'walk-in-closets', ['The dressing room', 'غرفة الملابس'], ['A place for every thobe, shoe and bag.', 'مكان لكل ثوب وحذاء وحقيبة.'], ['Walk-in closets', 'غرف الملابس']],
  ['office', 'office', 'built-in-furniture', ['The office', 'المكتب'], ['Shelves up to the ceiling, and a desk in front of them.', 'رفوف حتى السقف، ومكتب أمامها.'], ['Office furniture', 'أثاث المكاتب']],
];
const T = { name: ['YAS Home', 'ياس هوم'], walk: ['Walk through the house', 'تجوّل في المنزل'], make: ['Make it yours', 'صمّمها على ذوقك'], see: ['See', 'شاهد'], colour: ['Colour', 'اللون'], nav: ['Rooms', 'الغرف'], out: ['Outside', 'الخارج'], night: ['Evening light', 'إضاءة المساء'], day: ['Daylight', 'ضوء النهار'], skip: ['Skip the tour', 'تجاوز الجولة'], pic: ['A house cut open, every room furnished by The Closets', 'منزل مفتوح تظهر غرفه كلها بأثاث ذا كلوزتس'] };
const media = q => { try { return window.matchMedia(q).matches; } catch (e) { return false; } };
/** is it evening in Bahrain? */
export const evening = (at = new Date()) => { const h = (at.getUTCHours() + 3) % 24; return h >= 18 || h < 6; };

export default function House({ lang, title, lede, cta, rooms = [], toPath }) {
  const L = lang === 'ar' ? 1 : 0, root = useRef(null), stage = useRef(null), host = useRef(null), house = useRef(null), on = useRef(0);
  const [at, setAt] = useState(0), [ready, setReady] = useState(false), [night, setNight] = useState(false), [skin, setSkin] = useState({}), [over, setOver] = useState(false), [flat, setFlat] = useState(false);
  const pads = useCallback(() => {
    const s = stage.current; if (!s) return [0, 0, 0, 0]; const b = s.getBoundingClientRect(), c = s.querySelector('.hh__copy[data-on]'), q = c && c.getBoundingClientRect(); if (!q) return [0, 0, 0, 0];
    if (b.width >= 900) return L ? [0, b.right - q.left + 12, 0, 40] : [q.right - b.left + 12, 0, 0, 40]; return on.current ? [0, 0, Math.min(b.height * .6, b.bottom - q.top), 64] : [0, 0, b.width < 768 ? 176 : 130, Math.min(b.height * .55, q.bottom - b.top + 26)];
  }, [L]);
  const jump = useCallback(i => { const e = root.current; if (!e) return; const step = (e.offsetHeight - stage.current.offsetHeight) / STOPS.length, top = e.getBoundingClientRect().top + window.scrollY + i * step; window.scrollTo({ top, behavior: media('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth' }); }, []);

  useEffect(() => { if (!window.__prerender) setNight(evening()); }, []);
  useEffect(() => { if (house.current) house.current.night(night); }, [night, ready]);
  useEffect(() => { on.current = at; if (house.current) house.current.pad(pads()); }, [at, ready, pads, skin]);
  // the scroll of the page is the walk
  useEffect(() => {
    let id = 0; const read = () => { id = 0; const e = root.current, s = stage.current; if (!e || !s) return; const step = (e.offsetHeight - s.offsetHeight) / STOPS.length || 1, p = Math.max(0, Math.min(STOPS.length, -e.getBoundingClientRect().top / step)); setAt(Math.round(p)); if (house.current) house.current.go(p); };
    const ask = () => { if (!id) id = requestAnimationFrame(read); }; read(); window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask); return () => { window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); cancelAnimationFrame(id); };
  }, [ready]);
  // the 3D, when the page itself is there
  useEffect(() => {
    if (window.__prerender) return undefined; let alive = true, made = null, t = 0, ro = null; const save = (() => { try { return navigator.connection && navigator.connection.saveData; } catch (e) { return false; } })(); if (save || typeof window.WebGLRenderingContext === 'undefined') { setFlat(true); return undefined; }
    const go = () => import(/* webpackChunkName: "home-house" */ './house3d').then(m => { if (!alive || !host.current) return null; return m.createHouse(host.current, { shape: host.current.clientWidth >= 900 ? 'wide' : 'tall', night: evening(), pad: pads(), alive: () => alive, onSlow: () => { setFlat(true); setReady(false); house.current = null; if (made) { made.destroy(); made = null; } } }); }).then(x => { if (!x) return; if (!alive) { x.destroy(); return; } made = x; house.current = x; setReady(true); x.pad(pads()); t = setTimeout(() => x.open(true), 700); if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(() => x.pad(pads())); ro.observe(stage.current); } }).catch(() => { if (alive) setFlat(true); });
    const idle = window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300);
    return () => { alive = false; clearTimeout(t); if (window.cancelIdleCallback) window.cancelIdleCallback(idle); else clearTimeout(idle); if (ro) ro.disconnect(); house.current = null; if (made) made.destroy(); };
  }, [pads]);

  const spot = e => { const b = host.current.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2]; }, hit = e => (house.current ? house.current.pick(...spot(e)) : '');
  const move = e => { if (e.pointerType !== 'mouse' || !house.current) return; house.current.point(...spot(e)); setOver(!!hit(e)); };
  const paint = (id, i) => { setSkin(s => ({ ...s, [id]: i })); house.current.skin(id, i); }, pic = s => `/home/house-${s}${flat ? '-' + at : ''}${night ? '-night' : ''}.webp`, pageOf = to => { const r = rooms.find(x => x[3] === to); return r && r[0]; };
  return (
    <section className="hh" ref={root} data-ready={ready || undefined} data-flat={flat || undefined} data-night={night || undefined} data-at={at} aria-labelledby="hh-h">
      <div className="hh__stage" ref={stage}>
        <picture className="hh__pic" key={(flat ? at : 'first') + (night ? 'n' : '')}><source media="(max-width: 899px)" srcSet={pic('tall')} /><img src={pic('wide')} alt={T.pic[L]} width="1600" height="900" fetchpriority="high" /></picture>
        <div className="hh__view" ref={host} data-over={over || undefined} onPointerMove={move} onPointerLeave={() => setOver(false)} onClick={e => { const r = hit(e), i = STOPS.findIndex(s => s[0] === r); if (i >= 0 && i + 1 !== at) jump(i + 1); }} />
        <div className="hh__copy" data-on={at === 0 || undefined}><h1 id="hh-h"><span>{T.name[L]}</span><em>{title}</em></h1><p>{lede}</p><div className="hh__acts"><Link to="/booking" className="btn-clay">{cta}</Link><button type="button" className="btn-line" onClick={() => jump(1)}>{T.walk[L]}</button></div></div>
        {STOPS.map(([id, to, p, name, line, page], i) => { const mine = at === i + 1, x = ready && house.current, k = skin[id] || 0, skins = x ? x.skins(id) : []; return (
          <div key={id} className="hh__copy hh__copy--room" data-on={mine || undefined}><h2>{name[L]}</h2><p>{line[L]}</p>
            {skins.length ? <div className="hh__skins" role="group" aria-label={`${T.colour[L]}, ${name[L]}`}>{skins.map((s, j) => <button key={s.hex} type="button" aria-pressed={j === k} aria-label={s.n[L]} style={{ '--sw': s.hex }} onClick={() => paint(id, j)} />)}<span>{skins[k].n[L]}</span></div> : null}
            <div className="hh__acts"><Link to={x ? x.link(id, k) : `/bloom-eshop/design?p=${p}`} className="btn-clay">{T.make[L]}</Link><Link to={toPath ? toPath(to) : '/'} className="btn-line">{id === 'closet' ? page[L] : pageOf(to) || page[L]}</Link></div></div>); })}
        <div className="hh__bar"><nav aria-label={T.nav[L]}>{[['out', T.out[L]], ...STOPS.map(s => [s[0], s[5][L]])].map(([id, n], i) => <button key={id} type="button" aria-current={at === i || undefined} aria-label={n} onClick={() => jump(i)}><i /><span>{n}</span></button>)}</nav>
          {ready || flat ? <button type="button" className="hh__sun" aria-pressed={night} aria-label={T[night ? 'day' : 'night'][L]} title={T[night ? 'day' : 'night'][L]} onClick={() => setNight(v => !v)}><Icon name={night ? 'sun' : 'moon'} size={20} /></button> : null}</div>
        <a className="hh__skip" href="#after-house">{T.skip[L]}<Icon name="chevron-down" size={18} /></a>
      </div>
      <span id="after-house" className="hh__end" />
    </section>);
}
