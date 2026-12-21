// Route chunk "EShopPage" — /e-shop, the walk-through furniture shop.
// A roof-off plan of the showroom (drawn in code), each room opens as a photographed scene,
// and the products of that room come live from Bonsai (website_products_public, category = the room's
// Bonsai store category). Add to cart uses the site's existing cart and checkout.
// Staff add products in Bonsai: Inventory -> new item -> type Product -> E-shop category, price, photos, active.
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n, toast, prefersReducedMotionNow } from '../App';
import { formatBHD } from '../i18n/format';
import '../design/eshop.css';

/* Rooms. `cat` must equal the Bonsai store category name (store_categories.name). Scene photos live in public/eshop. */
const ROOMS = [
  { id: 'coffee',   cat: 'Coffee Tables',        n: ['Coffee tables', 'طاولات القهوة'],            t: ['Low tables in walnut, glass and black steel.', 'طاولات منخفضة من الجوز والزجاج والفولاذ الأسود.'], sc: [1, 22] },
  { id: 'lounge',   cat: 'Living Room & Lounge', n: ['Living room & lounge', 'غرفة المعيشة والصالون'], t: ['Leather, boucle and brass for long evenings.', 'جلد وبوكليه ونحاس لأمسيات طويلة.'], sc: [2, 3] },
  { id: 'last',     cat: 'Last Pieces',          n: ['Last pieces', 'القطع الأخيرة'],              t: ['Single pieces that will not be made again.', 'قطع مفردة لن تُصنع مرة أخرى.'], sc: [3, 9] },
  { id: 'plants',   cat: 'Plants',               n: ['Plants', 'النباتات'],                          t: ['Palms, olive trees and figs for the corners.', 'نخيل وأشجار زيتون وتين للزوايا.'], sc: [7, 19] },
  { id: 'kids',     cat: "Children's Room",      n: ["Children's room", 'غرفة الأطفال'],             t: ['Beds, desks and wardrobes sized for growing up.', 'أسرّة ومكاتب وخزائن تناسب النمو.'], sc: [4] },
  { id: 'adult',    cat: 'Adult Bedroom',        n: ['Bedroom', 'غرفة النوم'],                      t: ['Tall headboards, built-in light, wardrobes to the ceiling.', 'ظهور مرتفعة وإضاءة مدمجة وخزائن حتى السقف.'], sc: [5, 0, 9] },
  { id: 'dining',   cat: 'Dining Room',          n: ['Dining room', 'غرفة الطعام'],                  t: ['Tables for six and chairs you stay in.', 'طاولات لستة وكراسي تريد البقاء عليها.'], sc: [6, 25] },
  { id: 'living',   cat: 'Living',               n: ['Living', 'غرفة الجلوس'],                       t: ['Sectionals, curved sofas and centre tables.', 'ركنات وكنبات منحنية وطاولات وسطية.'], sc: [21, 22, 19, 20] },
  { id: 'storage',  cat: 'Beds with Storage',    n: ['Beds with storage', 'أسرّة بصندوق تخزين'],    t: ['Lift the base and the bed becomes a cupboard.', 'ارفع القاعدة فيصبح السرير خزانة.'], sc: [8] },
  { id: 'mattress', cat: 'Mattresses',           n: ['Mattresses', 'المراتب'],                       t: ['Firm, medium and soft, in every bed size.', 'صلبة ومتوسطة وناعمة بكل مقاسات الأسرّة.'], sc: [9] },
  { id: 'buffet',   cat: 'Buffets',              n: ['Buffets', 'البوفيهات'],                        t: ['Low sideboards for plates, glass and linen.', 'خزائن منخفضة للأطباق والزجاج والمفارش.'], sc: [7, 6] },
  { id: 'poufs',    cat: 'Poufs',                n: ['Poufs', 'البوفات'],                            t: ['Round, stacked and swivel seats.', 'مقاعد مستديرة ومكدّسة ودوّارة.'], sc: [0, 5] },
];
/* Furniture blocks drawn inside each room of the plan: [x, y, w, d, h, tone] in room units (room is 10 x 8). */
const BLOCKS = {
  coffee:   [[2, 1, 6, 2, 1.4, 'b'], [3.5, 4.2, 3, 2, .7, 'w']],
  lounge:   [[1, 1, 7, 2, 1.5, 'b'], [1, 4, 2, 2, 1.4, 'a'], [4.5, 4.4, 2.5, 1.8, .7, 'w']],
  last:     [[3, 2.5, 3, 3, 1.6, 'a']],
  plants:   [[1.5, 1.5, 1.6, 1.6, 2.6, 'g'], [6, 1.5, 1.4, 1.4, 2, 'g'], [3.5, 4.5, 1.6, 1.6, 2.4, 'g']],
  kids:     [[1, 1, 3.5, 5.5, 1.1, 'b'], [6.5, 1, 2.5, 1.2, 1.6, 'w']],
  adult:    [[2, 1, 6, 5, 1.1, 'b'], [.6, 1, 1.2, 1.2, .9, 'w'], [8.2, 1, 1.2, 1.2, .9, 'w']],
  dining:   [[2, 2.5, 6, 3, 1.3, 'w'], [2.5, 1.2, 1, 1, 1.6, 'b'], [6.5, 1.2, 1, 1, 1.6, 'b']],
  living:   [[1, 1, 7.5, 2, 1.5, 'b'], [1, 3, 2, 4, 1.5, 'b'], [4.5, 4, 3, 2, .7, 'w']],
  storage:  [[2, 1, 6, 5, 1.4, 'w']],
  mattress: [[1.5, 1.5, 3.2, 5, .9, 'b'], [5.5, 1.5, 3.2, 5, .9, 'b']],
  buffet:   [[1.5, .8, 7, 1.6, 1.7, 'w']],
  poufs:    [[2, 2, 1.8, 1.8, 1.1, 'a'], [5, 3.5, 1.8, 1.8, 1.1, 'b'], [6.5, 1.2, 1.5, 1.5, 1.1, 'a']],
};
/* The roof-off showroom render (public/eshop/showroom.webp, 2720 x 1536). Pins are fractions of the picture. */
const RENDER = { src: '/eshop/showroom.webp', ratio: 2720 / 1536 };
const PINS = { coffee: [.30, .145], lounge: [.47, .155], last: [.63, .18], plants: [.81, .19], kids: [.25, .31], adult: [.44, .335],
  dining: [.62, .37], living: [.80, .40], storage: [.21, .49], mattress: [.40, .535], buffet: [.59, .56], poufs: [.79, .60] };
const COLS = 4, RW = 10, RD = 8, WH = 3.2;
const ISO = (x, y, z = 0) => [(x - y) * 0.866, (x + y) * 0.5 - z];
const P = pts => pts.map(p => ISO(...p).map(v => v.toFixed(2)).join(',')).join(' ');

const S = {
  walk: ['Walk', 'تجوّل'], plan: ['Plan', 'المخطط'], list: ['All products', 'كل المنتجات'],
  title: ['E-shop', 'المتجر'], intro: ['Walk the showroom. Pick a room on the plan, step inside and shop what you see.', 'تجوّل في المعرض. اختر غرفة من المخطط وادخلها وتسوّق ما تراه.'],
  enter: ['Enter', 'ادخل'], back: ['Back to plan', 'العودة إلى المخطط'], add: ['Add to cart', 'أضف إلى السلة'], added: ['Added to cart', 'تمت الإضافة إلى السلة'],
  empty: ['New pieces for this room are being added. Visit a showroom to see them in person.', 'تُضاف قطع جديدة لهذه الغرفة. زر أحد معارضنا لرؤيتها.'],
  showrooms: ['Visit a showroom', 'زر المعرض'], evening: ['Evening light', 'إضاءة المساء'], pieces: ['pieces', 'قطعة'],
  prev: ['Previous view', 'المنظر السابق'], next: ['Next view', 'المنظر التالي'], rooms: ['Rooms', 'الغرف'], view: ['View', 'طريقة العرض'],
  out: ['Out of stock', 'غير متوفر'], noall: ['Products appear here as soon as they are added in our store.', 'تظهر المنتجات هنا فور إضافتها إلى متجرنا.'],
};

function Plan({ lang, onPick, hover, setHover }) {
  const L = lang === 'ar' ? 1 : 0;
  const tiles = ROOMS.map((r, i) => ({ r, gx: (i % COLS) * RW, gy: Math.floor(i / COLS) * RD }));
  const draw = [...tiles].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  const W = COLS * RW, D = Math.ceil(ROOMS.length / COLS) * RD;
  const minX = ISO(0, D)[0] - 2, maxX = ISO(W, 0)[0] + 2, minY = ISO(0, 0, WH)[1] - 2, maxY = ISO(W, D)[1] + 2;
  return (
    <svg className="es-plan" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="group" aria-label={S.rooms[L]}>
      {draw.map(({ r, gx, gy }) => {
        const on = hover === r.id;
        return (
          <g key={r.id} className={'es-room' + (on ? ' is-on' : '')} tabIndex={0} role="button" aria-label={r.n[L]}
            onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(r.id)} onBlur={() => setHover(null)}
            onClick={e => onPick(r.id, e.currentTarget)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(r.id, e.currentTarget); } }}>
            <polygon className="es-floor" points={P([[gx, gy, 0], [gx + RW, gy, 0], [gx + RW, gy + RD, 0], [gx, gy + RD, 0]])} />
            <polygon className="es-wall es-wall--l" points={P([[gx, gy, 0], [gx + RW, gy, 0], [gx + RW, gy, WH], [gx, gy, WH]])} />
            <polygon className="es-wall es-wall--r" points={P([[gx, gy, 0], [gx, gy + RD, 0], [gx, gy + RD, WH], [gx, gy, WH]])} />
            {(BLOCKS[r.id] || []).map(([x, y, w, d, h, tone], k) => {
              const X = gx + x, Y = gy + y;
              return (<g key={k} className={'es-blk es-blk--' + tone}>
                <polygon className="es-blk-r" points={P([[X + w, Y, 0], [X + w, Y + d, 0], [X + w, Y + d, h], [X + w, Y, h]])} />
                <polygon className="es-blk-l" points={P([[X, Y + d, 0], [X + w, Y + d, 0], [X + w, Y + d, h], [X, Y + d, h]])} />
                <polygon className="es-blk-t" points={P([[X, Y, h], [X + w, Y, h], [X + w, Y + d, h], [X, Y + d, h]])} />
              </g>);
            })}
          </g>
        );
      })}
      <g className="es-labels" aria-hidden="true">
        {tiles.map(({ r, gx, gy }) => { const [cx, cy] = ISO(gx + RW / 2, gy + RD / 2); return (
          <text key={r.id} className={'es-label' + (hover === r.id ? ' is-on' : '')} x={cx} y={cy + 3.1} textAnchor="middle">{r.n[L]}</text>); })}
      </g>
    </svg>
  );
}

function Render({ lang, onPick, hover, setHover, onFail }) {
  const L = lang === 'ar' ? 1 : 0;
  return (
    <div className="es-render" style={{ '--ratio': RENDER.ratio }}>
      <img src={RENDER.src} alt={L ? 'المعرض من الأعلى بدون سقف' : 'The showroom from above, roof off'} onError={onFail} draggable="false" />
      {ROOMS.map(r => (
        <button type="button" key={r.id} className={'es-pin' + (hover === r.id ? ' is-on' : '')}
          style={{ left: PINS[r.id][0] * 100 + '%', top: PINS[r.id][1] * 100 + '%' }}
          onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(r.id)} onBlur={() => setHover(null)}
          onClick={e => onPick(r.id, e.currentTarget)}>{r.n[L]}</button>
      ))}
    </div>
  );
}

function ProductCard({ p, lang, onAdd, onOpen }) {
  const L = lang === 'ar' ? 1 : 0;
  const out = p.stock === 0;
  return (
    <article className="es-card">
      <button type="button" className="es-card__img" onClick={() => onOpen(p)} aria-label={p.name}>
        {p.image_url ? <img src={p.image_url} alt="" loading="lazy" /> : <span className="ph" aria-hidden="true" />}
      </button>
      <div className="es-card__body">
        <h3>{p.name}</h3>
        <div className="es-card__row">
          <span className="es-price">{p.price > 0 ? formatBHD(p.price, lang) : ''}</span>
          {out ? <span className="es-out">{S.out[L]}</span>
            : <button type="button" className="btn-clay es-add" onClick={() => onAdd(p)}>{S.add[L]}</button>}
        </div>
      </div>
    </article>
  );
}

export function EShopPage({ products, setPage, addToCart }) {
  const { lang } = useI18n();
  const L = lang === 'ar' ? 1 : 0;
  const [params, setParams] = useSearchParams();
  const roomId = params.get('room');
  const view = params.get('view') === 'list' ? 'list' : roomId ? 'walk' : 'plan';
  const room = ROOMS.find(r => r.id === roomId) || null;
  const [si, setSi] = useState(0);
  const [hover, setHover] = useState(null);
  const [zoom, setZoom] = useState(null);       // {ox, oy} transform-origin in % while flying into a room
  const [evening, setEvening] = useState(false);
  const [pan, setPan] = useState(0);
  const [noRender, setNoRender] = useState(false);
  const planRef = useRef(null);
  const drag = useRef(null);
  const stageRef = useRef(null);

  const byCat = useMemo(() => {
    const m = {};
    (products || []).forEach(p => { const k = String(p.category || '').trim().toLowerCase(); (m[k] = m[k] || []).push(p); });
    return m;
  }, [products]);
  const roomProducts = r => byCat[r.cat.toLowerCase()] || [];
  const allShop = useMemo(() => ROOMS.flatMap(r => roomProducts(r)), [byCat]); // eslint-disable-line

  useEffect(() => { setSi(0); setPan(0); }, [roomId]);

  const go = useCallback((next) => { const q = new URLSearchParams(); Object.entries(next).forEach(([k, v]) => v && q.set(k, v)); setParams(q); }, [setParams]);
  const pick = (id, el) => {
    if (prefersReducedMotionNow() || !el || !planRef.current) { go({ room: id }); return; }
    const a = el.getBoundingClientRect(), b = planRef.current.getBoundingClientRect();
    setZoom({ ox: ((a.left + a.width / 2 - b.left) / b.width) * 100, oy: ((a.top + a.height / 2 - b.top) / b.height) * 100 });
    setTimeout(() => { go({ room: id }); setZoom(null); }, 520);
  };
  const add = p => { addToCart(p); toast(S.added[L] + ' ✓', 'success'); };
  const open = p => setPage('product-' + p.id);
  const step = d => { if (!room) return; const n = room.sc.length; setSi(i => (i + d + n) % n); setPan(0); };

  useEffect(() => {
    const k = e => {
      if (view !== 'walk') return;
      if (e.key === 'Escape') go({});
      if (e.key === 'ArrowRight') step(L ? -1 : 1);
      if (e.key === 'ArrowLeft') step(L ? 1 : -1);
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }); // re-binds each render on purpose (reads current room)

  const maxPan = () => { const el = stageRef.current; if (!el) return 0; const w = el.clientWidth, h = el.clientHeight, a = 16 / 10; return Math.max(0, (h * a - w) / 2); };
  const onDown = e => { if (view !== 'walk' || e.target.closest('button,a,.es-drawer')) return; drag.current = { x: e.clientX, p: pan }; };
  const onMove = e => { if (!drag.current) return; const m = maxPan(); setPan(Math.max(-m, Math.min(m, drag.current.p + e.clientX - drag.current.x))); };
  const onUp = () => { drag.current = null; };

  const list = room ? roomProducts(room) : [];
  const scene = room ? room.sc[si] : null;

  return (
    <main id="main" className="es" dir={L ? 'rtl' : 'ltr'}>
      <section className={'es-stage es-stage--' + view + (evening ? ' is-evening' : '')} ref={stageRef}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>

        {/* Plan: the roof-off showroom */}
        <div ref={planRef} className={'es-planwrap' + (zoom ? ' is-flying' : '')} aria-hidden={view === 'walk'}
          style={zoom ? { transformOrigin: `${zoom.ox}% ${zoom.oy}%` } : undefined}>
          {noRender ? <Plan lang={lang} hover={hover} setHover={setHover} onPick={pick} />
            : <Render lang={lang} hover={hover} setHover={setHover} onPick={pick} onFail={() => setNoRender(true)} />}
        </div>

        {/* Walk: the room scene */}
        {room && view === 'walk' && (
          <div className="es-scene" key={room.id + si}>
            <img src={`/eshop/s${scene}.webp`} alt="" style={{ transform: `translateX(${pan}px)` }} draggable="false" />
            <div className="es-scrim" aria-hidden="true" />
          </div>
        )}

        <header className="es-head" aria-live="polite">
          <h1 className="es-title">{view === 'walk' && room ? room.n[L] : S.title[L]}</h1>
          <p>{view === 'walk' && room ? room.t[L] : S.intro[L]}</p>
        </header>

        <div className="es-modes" role="group" aria-label={S.view[L]}>
          <button type="button" aria-pressed={view === 'plan'} onClick={() => go({})}>{S.plan[L]}</button>
          <button type="button" aria-pressed={view === 'walk'} onClick={() => go({ room: (room || ROOMS[0]).id })}>{S.walk[L]}</button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => go({ view: 'list' })}>{S.list[L]}</button>
        </div>

        {view === 'walk' && room && (<>
          <div className="es-tools">
            <button type="button" className="es-back" onClick={() => go({})}>{S.back[L]}</button>
            <button type="button" role="switch" aria-checked={evening} className="es-switch" onClick={() => setEvening(v => !v)}><span>{S.evening[L]}</span><i aria-hidden="true" /></button>
          </div>
          {room.sc.length > 1 && (
            <div className="es-snav">
              <button type="button" aria-label={S.prev[L]} onClick={() => step(-1)}>‹</button>
              <span dir="ltr">{si + 1} / {room.sc.length}</span>
              <button type="button" aria-label={S.next[L]} onClick={() => step(1)}>›</button>
            </div>
          )}
          <div className="es-drawer">
            {list.length ? (
              <div className="es-rail">{list.map(p => <ProductCard key={p.id} p={p} lang={lang} onAdd={add} onOpen={open} />)}</div>
            ) : (
              <div className="es-empty"><p>{S.empty[L]}</p><button type="button" className="btn-line" onClick={() => setPage('showrooms')}>{S.showrooms[L]}</button></div>
            )}
          </div>
        </>)}

        <nav className="es-chips" aria-label={S.rooms[L]}>
          {ROOMS.map(r => (
            <button type="button" key={r.id} aria-current={room && room.id === r.id && view === 'walk' ? 'true' : undefined}
              onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}
              onClick={() => go({ room: r.id })}>
              {r.n[L]}{roomProducts(r).length ? <small>{roomProducts(r).length}</small> : null}
            </button>
          ))}
        </nav>
      </section>

      {view === 'list' && (
        <section className="es-list">
          {allShop.length ? ROOMS.filter(r => roomProducts(r).length).map(r => (
            <div key={r.id} className="es-group">
              <h2 className="es-title es-title--sm">{r.n[L]}</h2>
              <div className="es-grid">{roomProducts(r).map(p => <ProductCard key={p.id} p={p} lang={lang} onAdd={add} onOpen={open} />)}</div>
            </div>
          )) : <p className="es-noall">{S.noall[L]}</p>}
        </section>
      )}
    </main>
  );
}
