// Route chunk "EShopPage" — /e-shop, the evening-lit furniture shop (design option B).
// Home: a full-bleed room photo with tap points, a rail of rooms, "shop the look" scenes, new pieces.
// ?room=<id> opens a room; ?p=<product id> opens a product; ?view=list shows every piece.
// Products come live from Bonsai (website_products_public); a piece belongs to a room when its category equals the room's
// Bonsai store category. Price 0 or empty means "price on request": no cart button, a showroom button instead.
// Staff add products in Bonsai: Inventory -> new item -> type Product -> E-shop category, price, photos, active.
import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n, toast, prefersReducedMotionNow, SUPA_URL, SUPA_KEY } from '../App';
import { aiFetch } from '../privacy/ai';
import { formatBHD } from '../i18n/format';
import '../design/eshop.css';

/* Rooms. `cat` must equal the Bonsai store category name (store_categories.name). Scene photos live in public/eshop. */
const ROOMS = [
  { id: 'lounge',   cat: 'Living Room & Lounge', n: ['Living room & lounge', 'غرفة المعيشة والصالون'], t: ['Leather, boucle and brass for long evenings.', 'جلد وبوكليه ونحاس لأمسيات طويلة.'], sc: [2, 3] },
  { id: 'living',   cat: 'Living',               n: ['Living', 'غرفة الجلوس'],                       t: ['Sectionals, curved sofas and centre tables.', 'ركنات وكنبات منحنية وطاولات وسطية.'], sc: [21, 22, 19, 20] },
  { id: 'coffee',   cat: 'Coffee Tables',        n: ['Coffee tables', 'طاولات القهوة'],            t: ['Low tables in walnut, glass and black steel.', 'طاولات منخفضة من الجوز والزجاج والفولاذ الأسود.'], sc: [1, 22] },
  { id: 'dining',   cat: 'Dining Room',          n: ['Dining room', 'غرفة الطعام'],                  t: ['Tables for six and chairs you stay in.', 'طاولات لستة وكراسي تريد البقاء عليها.'], sc: [25, 6] },
  { id: 'adult',    cat: 'Adult Bedroom',        n: ['Bedroom', 'غرفة النوم'],                      t: ['Tall headboards, built-in light, wardrobes to the ceiling.', 'ظهور مرتفعة وإضاءة مدمجة وخزائن حتى السقف.'], sc: [9, 5, 0] },
  { id: 'kids',     cat: "Children's Room",      n: ["Children's room", 'غرفة الأطفال'],             t: ['Beds, desks and wardrobes sized for growing up.', 'أسرّة ومكاتب وخزائن تناسب النمو.'], sc: [4] },
  { id: 'storage',  cat: 'Beds with Storage',    n: ['Beds with storage', 'أسرّة بصندوق تخزين'],    t: ['Lift the base and the bed becomes a cupboard.', 'ارفع القاعدة فيصبح السرير خزانة.'], sc: [8] },
  { id: 'buffet',   cat: 'Buffets',              n: ['Buffets', 'البوفيهات'],                        t: ['Low sideboards for plates, glass and linen.', 'خزائن منخفضة للأطباق والزجاج والمفارش.'], sc: [7, 6] },
  { id: 'mattress', cat: 'Mattresses',           n: ['Mattresses', 'المراتب'],                       t: ['Firm, medium and soft, in every bed size.', 'صلبة ومتوسطة وناعمة بكل مقاسات الأسرّة.'], sc: [9] },
  { id: 'poufs',    cat: 'Poufs',                n: ['Poufs', 'البوفات'],                            t: ['Round, stacked and swivel seats.', 'مقاعد مستديرة ومكدّسة ودوّارة.'], sc: [5, 0] },
  { id: 'plants',   cat: 'Plants',               n: ['Plants', 'النباتات'],                          t: ['Palms, olive trees and figs for the corners.', 'نخيل وأشجار زيتون وتين للزوايا.'], sc: [7, 19] },
  { id: 'last',     cat: 'Last Pieces',          n: ['Last pieces', 'القطع الأخيرة'],              t: ['Single pieces that will not be made again.', 'قطع مفردة لن تُصنع مرة أخرى.'], sc: [3, 9] },
];
/* Tap points on the home photo (s2): fractions of the picture. */
const HOTSPOTS = [{ room: 'lounge', x: .61, y: .44 }, { room: 'living', x: .79, y: .62 }, { room: 'coffee', x: .52, y: .79 }];
const LOOKS = [{ room: 'dining', sc: 25, t: ['The round table dinner', 'عشاء الطاولة المستديرة'] }, { room: 'living', sc: 20, t: ['Soft boucle evenings', 'أمسيات البوكليه الناعمة'] }];

const S = {
  eyebrow: ['The living room edit', 'تشكيلة غرفة المعيشة'],
  h1: ['Warm light. Deep seats. Stay a while.', 'إضاءة دافئة. مقاعد عميقة. ابقَ قليلًا.'],
  lede: ['Tap any point in the room to start shopping. Everything here can be tried in our showrooms.', 'المس أي نقطة في الغرفة لتبدأ التسوّق. كل ما هنا يمكنك تجربته في معارضنا.'],
  shopRoom: ['Shop this room', 'تسوّق هذه الغرفة'], allRooms: ['All 12 rooms', 'كل الغرف الـ 12'],
  choose: ['Choose a room', 'اختر غرفة'], look: ['Shop the look', 'تسوّق الإطلالة'], lookH: ['Whole rooms, already styled.', 'غرف كاملة جاهزة التنسيق.'],
  newIn: ['New pieces', 'قطع جديدة'], seeAll: ['See all', 'عرض الكل'], all: ['All pieces', 'كل القطع'],
  back: ['Back to the shop', 'العودة إلى المتجر'], add: ['Add to cart', 'أضف إلى السلة'], added: ['Added to cart', 'تمت الإضافة إلى السلة'],
  ask: ['Ask in a showroom', 'اسأل في المعرض'], poa: ['Price on request', 'السعر عند الطلب'], out: ['Out of stock', 'غير متوفر'],
  empty: ['New pieces for this room are being added. Visit a showroom to see them in person.', 'تُضاف قطع جديدة لهذه الغرفة. زر أحد معارضنا لرؤيتها.'],
  showrooms: ['Visit a showroom', 'زر المعرض'], visitH: ['See it, touch it, then decide.', 'شاهدها، المسها، ثم قرّر.'],
  visitP: ['Every piece in the e-shop can be seen in person. Tell us what you liked and we will have it ready.', 'كل قطعة في المتجر يمكن رؤيتها في المعرض. أخبرنا بما أعجبك ونجهّزه لك.'],
  noall: ['Products appear here as soon as they are added in our store.', 'تظهر المنتجات هنا فور إضافتها إلى متجرنا.'],
  also: ['Also in this room', 'أيضًا في هذه الغرفة'], size: ['Materials', 'الخامات'], lead: ['Lead time', 'مدة التجهيز'],
  prev: ['Previous', 'السابق'], next: ['Next', 'التالي'], pieces: ['pieces', 'قطعة'], rooms: ['Rooms', 'الغرف'], photo: ['Photo', 'صورة'],
  shop: ['Shop', 'تسوّق'],
  tryH: ['See it in your room', 'شاهدها في غرفتك'], tryP: ['Add a photo of your room and we place this piece in it. A preview, not a measured drawing.', 'أضف صورة لغرفتك ونضع هذه القطعة فيها. معاينة وليست رسمًا بالمقاييس.'],
  tryAdd: ['Add a room photo', 'أضف صورة الغرفة'], tryBusy: ['Placing it in your room…', 'نضعها في غرفتك…'], tryAgain: ['Try another photo', 'جرّب صورة أخرى'],
  tryFail: ['Could not place it. Try a brighter, wider photo.', 'تعذّر وضعها. جرّب صورة أوضح وأوسع.'], tryOff: ['This preview is not switched on yet.', 'هذه المعاينة غير مفعّلة بعد.'],
  tryNet: ['Network error. Please try again.', 'خطأ في الاتصال. حاول مرة أخرى.'], before: ['Your room', 'غرفتك'], after: ['With this piece', 'مع هذه القطعة'],
  redesign: ['Redesign my whole room', 'أعد تصميم غرفتي بالكامل'],
};
const PRODUCT_IMG_RE = /^https:\/\/(www\.)?the-closets\.com\/eshop\/products\/[a-z0-9-]+\.webp$/;
const shrink = file => new Promise((res, rej) => { const rd = new FileReader(); rd.onerror = rej; rd.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => { const m = 1024; let { width: w, height: h } = im; if (w > h && w > m) { h = Math.round(h * m / w); w = m; } else if (h > m) { w = Math.round(w * m / h); h = m; } const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); const u = c.toDataURL('image/jpeg', 0.72); res({ dataUrl: u, base64: u.split(',')[1] }); }; im.src = rd.result; }; rd.readAsDataURL(file); });

function TryInRoom({ product, L }) {
  const [room, setRoom] = useState(null);
  const [out, setOut] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const pick = async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    setMsg(''); setOut(null); setBusy(true);
    try {
      const img = await shrink(f); setRoom(img.dataUrl);
      const r = await aiFetch(SUPA_URL + '/functions/v1/ai_room_place', { method: 'POST', headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ image_base64: img.base64, product_url: product.image_url, name: product.name }) });
      const d = await r.json().catch(() => ({}));
      if (d && d.ok && d.url) setOut(d.url); else setMsg(d && d.error === 'Render not configured' ? S.tryOff[L] : S.tryFail[L]);
    } catch (err) { setMsg(S.tryNet[L]); } finally { setBusy(false); }
  };
  return (
    <div className="es-try">
      <h2 className="es-h3">{S.tryH[L]}</h2>
      <p className="es-lede">{S.tryP[L]}</p>
      <label className={'es-btn es-btn--ghost' + (busy ? ' is-busy' : '')}>
        <input type="file" accept="image/*" hidden disabled={busy} onChange={pick} />
        {busy ? S.tryBusy[L] : out || room ? S.tryAgain[L] : S.tryAdd[L]}
      </label>
      {msg ? <p className="es-try__msg" role="status">{msg}</p> : null}
      {room ? (
        <div className="es-try__pair">
          <figure><img src={room} alt="" /><figcaption>{S.before[L]}</figcaption></figure>
          {out ? <figure><img src={out} alt={product.name} /><figcaption>{S.after[L]}</figcaption></figure> : null}
        </div>) : null}
    </div>
  );
}

const imgsOf = p => {
  const g = Array.isArray(p.gallery) ? p.gallery.map(x => (typeof x === 'string' ? x : x && x.url)).filter(Boolean) : [];
  return [p.image_url, ...g].filter(Boolean).filter((u, i, a) => a.indexOf(u) === i);
};

function ProductCard({ p, L, lang, onOpen }) {
  const priced = Number(p.price) > 0;
  return (
    <button type="button" className="es-card" onClick={() => onOpen(p)}>
      <span className="es-card__img">{p.image_url ? <img src={p.image_url} alt="" loading="lazy" /> : <span className="ph" aria-hidden="true" />}</span>
      <span className="es-card__row">
        <span className="es-card__name">{p.name}</span>
        <span className="es-card__price">{priced ? formatBHD(p.price, lang) : S.poa[L]}</span>
      </span>
    </button>
  );
}

export function EShopPage({ products, setPage, addToCart }) {
  const { lang } = useI18n();
  const L = lang === 'ar' ? 1 : 0;
  const [params, setParams] = useSearchParams();
  const roomId = params.get('room');
  const pid = params.get('p');
  const view = pid ? 'product' : params.get('view') === 'list' ? 'list' : roomId ? 'room' : 'home';
  const room = ROOMS.find(r => r.id === roomId) || null;
  const rail = useRef(null);
  const [si, setSi] = useState(0);
  const [gi, setGi] = useState(0);

  const byCat = useMemo(() => {
    const m = {};
    (products || []).forEach(p => { const k = String(p.category || '').trim().toLowerCase(); (m[k] = m[k] || []).push(p); });
    return m;
  }, [products]);
  const inRoom = r => byCat[r.cat.toLowerCase()] || [];
  const eshopAll = useMemo(() => ROOMS.flatMap(r => byCat[r.cat.toLowerCase()] || []), [byCat]);
  const product = pid ? (products || []).find(p => String(p.id) === String(pid)) : null;
  const productRoom = product ? ROOMS.find(r => r.cat.toLowerCase() === String(product.category || '').trim().toLowerCase()) : null;

  const go = useCallback(next => {
    const q = new URLSearchParams(); Object.entries(next).forEach(([k, v]) => v && q.set(k, v)); setParams(q);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: prefersReducedMotionNow() ? 'auto' : 'smooth' });
  }, [setParams]);
  useEffect(() => { setSi(0); }, [roomId]);
  useEffect(() => { setGi(0); }, [pid]);

  const add = p => { addToCart(p); toast(S.added[L] + ' ✓', 'success'); };
  const open = p => go({ p: p.id });
  const slide = d => { const el = rail.current; if (!el) return; el.scrollBy({ left: d * (L ? -1 : 1) * 320, behavior: prefersReducedMotionNow() ? 'auto' : 'smooth' }); };
  const step = d => { if (!room) return; const n = room.sc.length; setSi(i => (i + d + n) % n); };

  const roomCount = r => inRoom(r).length;
  const photo = n => `/eshop/s${n}.webp`;

  const railEl = (
    <section className="es-sec" id="rooms">
      <div className="es-sec__head">
        <h2 className="es-h2">{S.choose[L]}</h2>
        <div className="es-arrows">
          <button type="button" aria-label={S.prev[L]} onClick={() => slide(-1)}>‹</button>
          <button type="button" aria-label={S.next[L]} onClick={() => slide(1)}>›</button>
        </div>
      </div>
      <div className="es-rail" ref={rail} tabIndex={0} aria-label={S.rooms[L]}>
        {ROOMS.map(r => (
          <button type="button" key={r.id} className="es-tile" onClick={() => go({ room: r.id })}>
            <img src={photo(r.sc[0])} alt="" loading="lazy" />
            <span className="es-tile__row"><span className="es-tile__name">{r.n[L]}</span>
              <span className="es-tile__meta">{roomCount(r) ? roomCount(r) + ' ' + S.pieces[L] : '→'}</span></span>
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <main id="main" className="es" dir={L ? 'rtl' : 'ltr'}>
      {view === 'home' && (<>
        <section className="es-hero">
          <img className="es-hero__img" src={photo(2)} alt="" />
          <div className="es-hero__scrim" aria-hidden="true" />
          <div className="es-hero__copy">
            <p className="es-eyebrow">{S.eyebrow[L]}</p>
            <h1 className="es-h1">{S.h1[L]}</h1>
            <p className="es-lede">{S.lede[L]}</p>
            <div className="es-cta">
              <button type="button" className="es-btn es-btn--light" onClick={() => go({ room: 'lounge' })}>{S.shopRoom[L]}</button>
              <a className="es-btn es-btn--ghost" href="#rooms">{S.allRooms[L]}</a>
            </div>
          </div>
          {HOTSPOTS.map(h => { const r = ROOMS.find(x => x.id === h.room); return (
            <button type="button" key={h.room} className="es-hot" style={{ left: h.x * 100 + '%', top: h.y * 100 + '%' }} onClick={() => go({ room: h.room })}>
              <i aria-hidden="true" /><span>{r.n[L]}</span>
            </button>); })}
        </section>

        {railEl}

        <section className="es-sec">
          <p className="es-eyebrow">{S.look[L]}</p>
          <h2 className="es-h2">{S.lookH[L]}</h2>
          <div className="es-looks">
            {LOOKS.map(k => (
              <button type="button" key={k.room} className="es-look" onClick={() => go({ room: k.room })}>
                <img src={photo(k.sc)} alt="" loading="lazy" />
                <span className="es-look__cap"><span className="es-look__t">{k.t[L]}</span><span>{S.shop[L]}</span></span>
              </button>
            ))}
          </div>
        </section>

        {eshopAll.length > 0 && (
          <section className="es-sec">
            <div className="es-sec__head"><h2 className="es-h2">{S.newIn[L]}</h2>
              <button type="button" className="es-link" onClick={() => go({ view: 'list' })}>{S.seeAll[L]} →</button></div>
            <div className="es-grid">{eshopAll.slice(0, 8).map(p => <ProductCard key={p.id} p={p} L={L} lang={lang} onOpen={open} />)}</div>
          </section>
        )}

        <section className="es-sec es-visit">
          <div><h2 className="es-h2">{S.visitH[L]}</h2><p className="es-lede">{S.visitP[L]}</p></div>
          <button type="button" className="es-btn es-btn--light" onClick={() => setPage('showrooms')}>{S.showrooms[L]}</button>
        </section>
      </>)}

      {view === 'room' && room && (<>
        <section className="es-roomhero">
          <img key={room.id + si} className="es-hero__img" src={photo(room.sc[si])} alt="" />
          <div className="es-hero__scrim" aria-hidden="true" />
          <button type="button" className="es-back" onClick={() => go({})}>← {S.back[L]}</button>
          <div className="es-hero__copy es-hero__copy--room">
            <h1 className="es-h1 es-h1--sm">{room.n[L]}</h1>
            <p className="es-lede">{room.t[L]}</p>
          </div>
          {room.sc.length > 1 && (
            <div className="es-snav">
              <button type="button" aria-label={S.prev[L]} onClick={() => step(-1)}>‹</button>
              <span dir="ltr">{si + 1} / {room.sc.length}</span>
              <button type="button" aria-label={S.next[L]} onClick={() => step(1)}>›</button>
            </div>
          )}
        </section>
        <section className="es-sec">
          {inRoom(room).length
            ? <div className="es-grid">{inRoom(room).map(p => <ProductCard key={p.id} p={p} L={L} lang={lang} onOpen={open} />)}</div>
            : <div className="es-empty"><p>{S.empty[L]}</p><button type="button" className="es-btn es-btn--ghost" onClick={() => setPage('showrooms')}>{S.showrooms[L]}</button></div>}
        </section>
        {railEl}
      </>)}

      {view === 'list' && (
        <section className="es-sec es-sec--top">
          <button type="button" className="es-back es-back--flat" onClick={() => go({})}>← {S.back[L]}</button>
          <h1 className="es-h1 es-h1--sm">{S.all[L]}</h1>
          {eshopAll.length ? ROOMS.filter(r => roomCount(r)).map(r => (
            <div key={r.id} className="es-group"><h2 className="es-h3">{r.n[L]}</h2>
              <div className="es-grid">{inRoom(r).map(p => <ProductCard key={p.id} p={p} L={L} lang={lang} onOpen={open} />)}</div></div>
          )) : <p className="es-lede">{S.noall[L]}</p>}
        </section>
      )}

      {view === 'product' && (
        <section className="es-sec es-sec--top">
          <button type="button" className="es-back es-back--flat" onClick={() => go(productRoom ? { room: productRoom.id } : {})}>← {productRoom ? productRoom.n[L] : S.back[L]}</button>
          {product ? (() => {
            const imgs = imgsOf(product); const priced = Number(product.price) > 0; const out = priced && product.stock === 0;
            const sibs = productRoom ? inRoom(productRoom).filter(x => x.id !== product.id).slice(0, 3) : [];
            return (<>
              <div className="es-pdp">
                <div className="es-pdp__gal">
                  {imgs.length > 1 && (
                    <div className="es-thumbs">{imgs.map((u, i) => (
                      <button type="button" key={u} aria-label={S.photo[L] + ' ' + (i + 1)} aria-current={i === gi ? 'true' : undefined} onClick={() => setGi(i)}><img src={u} alt="" /></button>))}</div>)}
                  <div className="es-pdp__main">{imgs[gi] ? <img src={imgs[gi]} alt={product.name} /> : <span className="ph" aria-hidden="true" />}</div>
                </div>
                <div className="es-pdp__buy">
                  {productRoom && <p className="es-eyebrow">{productRoom.n[L]}</p>}
                  <h1 className="es-h1 es-h1--sm">{product.name}</h1>
                  <p className="es-pdp__price">{priced ? formatBHD(product.price, lang) : S.poa[L]}</p>
                  {product.description && <p className="es-lede">{product.description}</p>}
                  <div className="es-cta es-cta--col">
                    {priced && !out
                      ? <button type="button" className="es-btn es-btn--light" onClick={() => add(product)}>{S.add[L]}</button>
                      : out ? <span className="es-out">{S.out[L]}</span> : null}
                    <button type="button" className="es-btn es-btn--ghost" onClick={() => setPage('showrooms')}>{priced && !out ? S.showrooms[L] : S.ask[L]}</button>
                  </div>
                  {PRODUCT_IMG_RE.test(String(product.image_url || '')) && <TryInRoom product={product} L={L} />}
                  <button type="button" className="es-link" onClick={() => setPage('ai')}>{S.redesign[L]} →</button>
                  {(product.materials || product.lead_time) && (
                    <dl className="es-spec">
                      {product.materials ? <div><dt>{S.size[L]}</dt><dd>{product.materials}</dd></div> : null}
                      {product.lead_time ? <div><dt>{S.lead[L]}</dt><dd>{product.lead_time}</dd></div> : null}
                    </dl>)}
                </div>
              </div>
              {sibs.length > 0 && (<div className="es-group"><h2 className="es-h3">{S.also[L]}</h2>
                <div className="es-grid">{sibs.map(p => <ProductCard key={p.id} p={p} L={L} lang={lang} onOpen={open} />)}</div></div>)}
            </>);
          })() : <p className="es-lede">{S.noall[L]}</p>}
        </section>
      )}
    </main>
  );
}
