// Route chunk "BloomPage": the Bloom eshop, made-to-size furniture priced and quoted by Bonsai.
//   /bloom-eshop                       home        ?view=all | ?piece=<key>  collection (&q= &fin= &sort=)
//   /bloom-eshop/design?d=<design>     designer    &bag=<n> edits bag line n
//   /bloom-eshop/all, /<category>, /<category>/<product>   the furniture catalogue (src/bloom/Catalogue.jsx)
// Designs live as short text (src/bloom/model.js), so a link, the saved list and the bag all hold the same thing. Ready pieces come from the e-shop.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import { toast, useI18n } from '../App';
import { useDialog } from '../a11y/dialog';
import { Icon } from '../design/Icon';
import { formatBHD } from '../i18n/format';
import { FACTS } from '../content/facts';
import useStored from '../shop/useStored';
import Designer from '../bloom/Designer';
import Studio, { studioCode, studioRead } from '../bloom/Studio';
import { thumbOf } from '../bloom/Attach';
import { builtSpec, designed, partSpec } from '../bloom/parts';
import Elevation from '../bloom/Elevation';
import { AllPage, CategoryPage, Find, Fit, Kinds, Pic, canDesign, designOf, fitsIn, srcOf, Price, ProductCard, ProductPage, Shelf, Trail, resolve, useSeen } from '../bloom/Catalogue';
import { categories, pages, product, products, products as catalogue } from '../bloom/catalogue';
import { shop, shopReady, useShop } from '../bloom/live';
import { addLine, askText, choicesOf, fits, designsOf, asksOf, eachOf, leadText, readBag, readLine, MAX_LEAD } from '../bloom/lines';
import { hydration } from '../hydration';
import { applyHead } from '../seo/head';
import { buildHead, registerPages, splitLangPath } from '../seo/routes';
import { Stock } from '../bloom/Stock';
import { B, K, G } from '../bloom/text';
import { toneOf } from '../bloom/tones';
import { PIECES, PRESETS, change, decode, encode, finish, pictured, preset, shown, sizeText, titleOf } from '../bloom/model';
import { useSubmit } from '../forms/useSubmit';
import Phone from '../forms/Phone';
import { msg, validateForm } from '../forms/validate';
import { keepRequest, loadUser } from '../account/api';
import { offered, sendLead, sendQuote, sendRequest, useBag, useTypes } from '../bloom/store';
import '../design/bloom.css';

registerPages(pages);   // titles, descriptions and breadcrumbs of the catalogue travel with this chunk
const pic = id => `/bloom/${id}.webp?v=2`;   // raise v when the pictures are made again: browsers keep the old ones
const useGo = L => { const nav = useNavigate(), base = L ? '/ar/bloom-eshop' : '/bloom-eshop'; return useMemo(() => ({ home: () => nav(base), all: () => nav(base + '?view=all'), ask: (p, n) => nav(`${L ? '/ar' : ''}${p.path}${n === undefined ? '' : `?line=${n}`}`), piece: k => nav(`${base}?piece=${k}`), design: (d, n, swap) => nav(`${base}/design?d=${encode(d)}${n === undefined ? '' : '&bag=' + n}`, { replace: !!swap }), studio: (a, n, swap, free) => nav(`${base}/design?p=${a.id}${a.o || a.s || a.m || a.b ? '&c=' + encodeURIComponent(studioCode({ o: {}, s: {}, ...a })) : ''}${n === undefined ? '' : '&bag=' + n}`, { replace: !!swap, state: free ? { free: 1 } : undefined }), back: () => (window.history.state && window.history.state.idx > 0 ? nav(-1) : nav(base)) }), [nav, base, L]); };

/** the picture of a starting point; its own drawing when the photo is missing or the finish differs */
const some = ids => ids.map(preset).filter(Boolean);
const photoOf = (p, q) => (q ? (pictured(p, q) ? `${p.id}-${q}` : '') : pictured(p) ? p.id : '');
function Shot({ id, img, d, alt = '', eager, sizes = '(max-width: 760px) 50vw, 310px' }) { const [bad, setBad] = useState(false); return img && !bad ? <img className="bl-shot" src={img} alt={alt} width="1000" height="1000" loading={eager ? 'eager' : 'lazy'} onError={() => setBad(true)} /> : bad || !id ? <Elevation d={d} className="bl-shot bl-shot--draw" label={alt || undefined} /> : <img className="bl-shot" src={pic(id)} srcSet={`${pic(id + '-s')} 480w, ${pic(id)} 1000w`} sizes={sizes} alt={alt} width="1000" height="1000" loading={eager ? 'eager' : 'lazy'} onError={() => setBad(true)} />; }

function Card({ p, ctx }) {
  const { L, lang, go, saved, toggle } = ctx, d = p.design, code = encode(d), on = saved.includes(code), [ref, seen] = useSeen();
  return (<article className="bl-card" ref={ref}>
    <div className="bl-card__pic"><Shot id={p.id && photoOf(p)} img={p.img} d={d} /><Fit L={L} /><button type="button" className="bl-heart" aria-pressed={on} aria-label={`${(on ? B.unsave : B.save)[L]}: ${titleOf(d, L)}`} onClick={() => toggle(code)}><Icon name="heart" size={20} /></button></div>
    <button type="button" className="bl-card__open" onClick={() => go.design(d)}>{titleOf(d, L)}</button>
    <p className="bl-card__size"><bdi dir="ltr">{sizeText(d)}</bdi> {B.cm[L]}</p><p className="bl-card__price">{seen ? <Price d={d} L={L} lang={lang} /> : <span className="bl-wait" />}</p><button type="button" className="bl-btn bl-btn--card" aria-label={`${K.start[L]}: ${titleOf(d, L)}`} onClick={() => go.design(d)}>{K.start[L]}</button>
  </article>);
}

function Panel({ id, title, open, onClose, children, L }) {
  const ref = useRef(null); useDialog(ref, { open, onClose });
  return (<div className="bl-panel" data-open={open || undefined}><div className="bl-panel__shade" aria-hidden="true" onClick={onClose} />
    <div className="bl-panel__box" ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} inert={!open}><div className="bl-panel__head"><h2 id={id} className="bl-h3">{title}</h2><button type="button" className="bl-round" aria-label={B.close[L]} onClick={onClose}><Icon name="close" size={20} /></button></div>{open ? children : null}</div></div>);
}
const Line = ({ d, L, lang, children }) => <li><span className="bl-line__pic"><Elevation d={d} /></span><div><b>{titleOf(d, L)}</b><span><bdi dir="ltr">{sizeText(d)}</bdi> {B.cm[L]}</span><span className="bl-line__p"><Price d={d} L={L} lang={lang} /></span><div className="bl-line__a">{children}</div></div></li>;

/** a catalogue piece without a price */
function AskLine({ a, L, plain, children }) {
  const p = product(a.id), size = Object.keys(a.s).map(k => `${K.dim[k][L]} ${a.s[k]}`).join(L ? '، ' : ', '), words = [builtSpec(p, a, L), choicesOf(a, L), partSpec(p, a.m, L)].filter(Boolean).join(L ? '، ' : ', ');
  return <li><Pic p={p} /><div><b>{p.n[L]}</b>{plain ? null : <span>{(p.unit ? K.metres : K.qty)[L]}: {a.q}</span>}{words ? <span>{words}</span> : null}{size ? <span>{size} {B.cm[L]}</span> : null}{a.n ? <span className="bl-line__n" dir="auto">{a.n}</span> : null}{a.f ? <span className="bl-line__pics">{a.f.map((id, i) => (thumbOf(id) ? <img key={id} src={thumbOf(id)} alt={`${G.pic[L]} ${i + 1}`} /> : <Icon key={id} name="image" size={22} />))}</span> : null}<span className="bl-line__p">{eachOf(a) ? formatBHD(eachOf(a) * a.q, L ? 'ar' : 'en') : K.later[L]}</span><div className="bl-line__a">{children}</div></div></li>;
}

function Bag({ bag, setBag, ctx, onClose }) {
  const { L, lang, go } = ctx, list = useMemo(() => readBag(bag), [bag]), designs = useMemo(() => designsOf(list), [list]), asks = asksOf(list), known = useBag(list), later = known && shopReady() ? known.open : asks.filter(a => !eachOf(a)).length, priced = list.length > later, price = known === undefined ? undefined : known && Number(known.total) > 0 ? Number(known.total) : null, [f, setF] = useState(() => { const m = loadUser() || {}; return { name: m.name || '', phone: String(m.phone || '').replace(/^\+?973(?=\d{8}$)/, ''), email: m.email || '' }; }), [err, setErr] = useState({}), [busy, setBusy] = useState(false), [done, setDone] = useState(null), lock = useRef(false), lead = useSubmit();
  const put = k => e => { setF(x => ({ ...x, [k]: e.target.value })); setErr(x => ({ ...x, [k]: '', all: '' })); };
  const send = async e => {
    e.preventDefault(); const bad = {}; if (f.name.trim().length < 2) bad.name = B.needName[L]; if (f.phone.replace(/\D/g, '').length < 8) bad.phone = B.needPhone[L];
    setErr(bad); if (bad.name || bad.phone) { const el = document.getElementById('bl-q-' + (bad.name ? 'name' : 'phone')); if (el) el.focus(); return; }
    if (shopReady()) {   // the shop in Bonsai: one request with its number, whatever is in the bag
      if (lock.current || !list.length) return; const v = validateForm(f, { name: { type: 'name', required: true }, phone: { type: 'phone', required: true }, email: { type: 'email' } }, lang);
      if (!v.ok) { setErr({ ...v.errors }); const el = document.getElementById('bl-q-' + v.first); if (el) el.focus(); return; }
      let got = null; lock.current = true; const r = await lead.run(signal => sendRequest(list, v.clean, lang, signal).then(x => { got = x; return x; })); lock.current = false;
      if (r.ok && got) { keepRequest(got.no, v.clean.phone); setDone({ no: got.no, total: got.total, later: got.open, drawn: designs.length }); setBag(() => []); } else if (!r.skipped) setErr({ all: r.offline ? msg('offline', lang) : B.fail[L] });
      return;
    }
    if (!designs.length) {   // nothing to price: a lead, checked and sent like the contact form
      if (lock.current || !list.length) return; const v = validateForm({ ...f, message: leadText(list) }, { name: { type: 'name', required: true }, phone: { type: 'phone', required: true }, email: { type: 'email' }, message: { type: 'text', max: MAX_LEAD } }, lang);
      if (!v.ok) { setErr({ ...v.errors, all: v.errors.message || '' }); const el = document.getElementById('bl-q-' + v.first); if (el) el.focus(); return; }
      lock.current = true; const r = await lead.run(signal => sendLead(list, v.clean, signal)); lock.current = false;
      if (r.ok) { setDone({ designs: 0 }); setBag(() => []); } else if (!r.skipped) setErr({ all: r.offline ? msg('offline', lang) : B.fail[L] });
      return;
    }
    if (lock.current) return; lock.current = true; setBusy(true);
    try { const r = await sendQuote(list, f); if (!r || !r.ok || !r.quote_no) throw new Error((r && r.error) || 'no quote'); setDone({ ...r, designs: designs.length, later }); setBag(() => []); } catch (x) { setErr({ all: B.fail[L] }); } finally { lock.current = false; setBusy(false); }
  };
  if (done) return (<div className="bl-done" role="status"><Icon name="check" size={36} /><h3 className="bl-h3">{(done.designs ? B.doneH : K.doneH)[L]}</h3>{done.no || done.designs ? <><p>{(done.no ? K.num : B.num)[L]}</p><p className="bl-done__n"><bdi dir="ltr">{done.no || done.quote_no}</bdi></p></> : null}{(done.no || done.designs) && Number(done.total) > 0 ? <p className="bl-done__t">{formatBHD(done.total, lang)}</p> : null}{done.later ? <p>{K.wait(done.later)[L]}</p> : null}<p>{(done.designs || (done.no && done.drawn && !done.later) ? B.doneP : done.no && !done.later ? K.callP : K.doneP)[L]}</p>
    <a className="bl-btn bl-btn--main" target="_blank" rel="noopener noreferrer" href={`${FACTS.whatsappHref}?text=${encodeURIComponent(done.no ? K.waNo[L] + done.no : done.designs ? (L ? 'السلام عليكم، رقم عرض السعر: ' : 'Hello, my Bloom quotation is ') + done.quote_no : K.waHello[L])}`}><Icon name="chat" size={18} />{B.wa[L]}</a>{done.designs || Number(done.total) > 0 ? <p className="bl-hint">{(done.designs || done.drawn ? B.incl : K.vat)[L]}</p> : null}</div>);
  if (!list.length) return <p className="bl-panel__empty">{B.bagNo[L]}</p>;
  const field = (k, type, more) => <div className="bl-field"><label htmlFor={'bl-q-' + k}>{B[k][L]}</label><input id={'bl-q-' + k} type={type} value={f[k]} onChange={put(k)} aria-invalid={!!err[k]} aria-describedby={err[k] ? `bl-e-${k}` : undefined} {...more} />{err[k] ? <p id={`bl-e-${k}`} className="bl-err">{err[k]}</p> : null}</div>;
  return (<form className="bl-bag" onSubmit={send} noValidate>
    <ul className="bl-lines">{list.map(({ design: d, ask: a, i, key }) => { const R = d ? Line : AskLine, p = a && product(a.id); return <R key={key} d={d} a={a} L={L} lang={lang}><button type="button" onClick={() => { onClose(); setTimeout(() => (d ? go.design(d, i) : designed(p) ? go.studio(a, i) : go.ask(p, i)), 0); }}>{B.edit[L]}</button><button type="button" aria-label={`${B.remove[L]}: ${d ? titleOf(d, L) : p.n[L]}`} onClick={() => setBag(b => b.filter((_, n) => n !== i))}>{B.remove[L]}</button></R>; })}</ul>
    {priced ? <><p className="bl-buy__t"><span>{(later ? K.sum : B.total)[L]}</span><b aria-live="polite">{price === undefined ? '…' : price === null ? B.noPrice[L] : formatBHD(price, lang)}</b></p><p className="bl-hint">{(designs.length ? B.incl : K.vat)[L]}</p></> : null}{later ? <p className="bl-later">{K.wait(later)[L]}</p> : null}
    {shop.closed ? <><p className="bl-later" role="note">{K.closed[L]}</p><a className="bl-btn bl-btn--main" target="_blank" rel="noopener noreferrer" href={FACTS.whatsappHref}><Icon name="chat" size={18} />{B.wa[L]}</a></> : <>
    {field('name', 'text', { autoComplete: 'name', maxLength: 80 })}<Phone id="bl-q-phone" lang={lang} label={B.phone[L]} value={f.phone} onChange={put('phone')} error={err.phone} />{field('email', 'email', { autoComplete: 'email', dir: 'ltr', maxLength: 120 })}
    {err.all ? <p className="bl-err" role="alert">{err.all}</p> : null}<button type="submit" className="bl-btn bl-btn--main" disabled={busy || lead.busy}>{(busy || lead.busy ? B.sending : designs.length ? B.send : K.send)[L]}</button></>}
  </form>);
}

function Bar({ ctx, piece }) {
  const { L, go, saved, bag, open, view } = ctx, here = view && (view.c ? view.c.id : view.p ? view.p.category : ''), all = (L ? '/ar' : '') + '/bloom-eshop/all';
  return (<><div className="bl-bar"><Link to={L ? '/ar' : '/'} className="bl-bar__logo"><img src={ctx.logo} alt={L ? 'ذا كلوزتس، الصفحة الرئيسية' : 'The Closets, home page'} /></Link><button type="button" className="bl-bar__name" onClick={go.home}>{B.home[L]}</button>
    <nav aria-label={B.home[L]}><button type="button" className="bl-bar__side" aria-current={piece === 'all' ? 'page' : undefined} data-on={piece ? '' : undefined} onClick={go.all}>{K.pieces[L]}</button><Link to={all} className="bl-bar__side" aria-current={view && view.all ? 'page' : undefined} data-on={view ? '' : undefined}>{K.all[L]}</Link><i aria-hidden="true" />
      {piece ? ctx.keys.map(k => <button key={k} type="button" aria-current={piece === k ? 'page' : undefined} onClick={() => go.piece(k)}>{PIECES[k].p[L]}</button>).concat(products.filter(designed).map(p => <button key={p.id} type="button" onClick={() => go.studio({ id: p.id })}>{p.n[L]}</button>)) : categories.map(c => <Link key={c.id} to={(L ? '/ar' : '') + c.path} aria-current={here === c.id ? 'page' : undefined}>{c.s[L]}</Link>)}</nav>
    <div className="bl-bar__a">{ctx.setLang ? <button type="button" className="bl-bar__lang" lang={L ? 'en' : 'ar'} onClick={() => ctx.setLang(L ? 'en' : 'ar')}>{L ? 'English' : 'العربية'}</button> : null}<Link to={all} className="bl-round" aria-label={K.find[L]}><Icon name="search" size={20} /></Link><button type="button" className="bl-round" aria-label={`${B.saved[L]} (${saved.length})`} onClick={() => open('saved')}><Icon name="heart" size={20} />{saved.length ? <i>{saved.length}</i> : null}</button><button type="button" className="bl-round" aria-label={`${B.bag[L]} (${bag.length})`} onClick={() => open('bag')}><Icon name="bag" size={20} />{bag.length ? <i>{bag.length}</i> : null}</button></div></div>
    {view ? <nav className="bl-chips" aria-label={K.byRoom[L]} ref={n => { const e = n && n.querySelector('[aria-current]'); if (e && !n.dataset.at) { n.dataset.at = 1; n.scrollLeft += e.getBoundingClientRect().left + e.offsetWidth / 2 - n.getBoundingClientRect().left - n.clientWidth / 2; } }}>{categories.map(c => <Link key={c.id} to={(L ? '/ar' : '') + c.path} aria-current={here === c.id ? 'page' : undefined}>{c.s[L]}</Link>)}</nav> : null}</>);
}

function Colours({ ctx }) {
  const { L, go } = ctx;
  return (<section className="bl-sec bl-wrap bl-tones"><p className="bl-eye">{B.colE[L]}</p><h2 className="bl-h2">{B.colH[L]}</h2><div className="bl-two">{some(shop.tones).filter(p => ctx.keys.includes(p.design.k)).map((p, i) => <Tone key={p.id} p={p} q0={['sage', 'mist'][i]} L={L} go={go} />)}</div></section>);
}
function Tone({ p, q0, L, go }) {
  const list = shown().filter(f => !f.img), [q1, setQ] = useState(q0), q = list.some(x => x.id === q1) ? q1 : p.design.q, d = useMemo(() => change(p.design, { q }), [p, q]);
  return (<div className="bl-tone"><Shot key={q} id={photoOf(p, q)} d={d} alt={titleOf(d, L)} sizes="(max-width: 760px) 100vw, 640px" /><p className="bl-tone__n">{PIECES[d.k].n[L]}, <b>{finish(q).n[L]}</b></p>
    <div className="bl-swatches" role="group" aria-label={B.colE[L]}>{list.map(x => <button key={x.id} type="button" className="bl-swatch" aria-pressed={x.id === q} aria-label={x.n[L]} title={x.n[L]} style={{ '--sw': x.hex }} onClick={() => setQ(x.id)} />)}</div><button type="button" className="bl-btn bl-btn--line" onClick={() => go.design(d)}>{B.explore[L]}</button></div>);
}

/* The first screen: the title and the search beside one large photo; then every room as a clear photo with its name below. */
function Wall({ ctx }) {
  const { L, go, keys } = ctx, top = some(shop.hero).find(p => keys.includes(p.design.k)) || preset('b1') || PRESETS[0];
  return (<><section className="bl-open bl-wrap"><div className="bl-open__t"><p className="bl-eye">{B.eyebrow[L]}</p><h1 className="bl-h1">{B.h1[L]}</h1><p className="bl-lede">{B.lede[L]}</p><Find L={L} /><div className="bl-row"><button type="button" className="bl-btn bl-btn--main" onClick={go.all}>{B.start[L]}</button><Link className="bl-btn bl-btn--line" to={(L ? '/ar' : '') + '/bloom-eshop/all'}>{K.all[L]}</Link></div>
      <div className="bl-ways"><button type="button" onClick={go.all}><Shot id={photoOf(top)} img={top.img} d={top.design} sizes="50vw" /><b>{K.yours[L]}</b><span>{K.wayP[L]}</span></button><Link to={(L ? '/ar' : '') + '/bloom-eshop/all'}><Pic p={product('beds') || catalogue[0]} eager /><b>{K.all[L]}</b><span>{K.wayR[L]}</span></Link></div></div>
    <Shot id={photoOf(top)} img={top.img} d={top.design} eager sizes="(max-width: 760px) 100vw, 640px" /></section>
    <section className="bl-wall bl-wrap"><h2 className="bl-h2">{K.byRoom[L]}</h2><ul className="bl-wall__rooms">{categories.map((c, i) => <li key={c.id} className="bl-tile"><Pic p={c.items[0]} src={c.img || srcOf(c.items[0])} icon={c.icon} eager={i < 4}><Fit L={L} n={fitsIn(c, keys)} /></Pic><h3 className="bl-tile__n"><Link to={(L ? '/ar' : '') + c.path}>{c.s[L]}</Link></h3><p>{K.kinds(c.items.length)[L]}</p></li>)}</ul></section></>);
}
/* what can be designed: the pieces with a builder and the made-to-size pieces of Bonsai's first page */
function Yours({ ctx }) {
  const { L, go, keys } = ctx, own = products.filter(designed).slice(0, 2), hero = some(shop.hero).filter(p => keys.includes(p.design.k)).slice(0, 4 - own.length);
  return (<section className="bl-yours"><div className="bl-wrap"><h2 className="bl-h2">{K.yours[L]}</h2><p className="bl-lede">{K.yoursP[L]}</p><div className="bl-yours__g">
    {own.map(p => <article key={p.id}><Pic p={p} /><h3 className="bl-h3">{p.n[L]}</h3><button type="button" className="bl-btn bl-btn--light" aria-label={`${B.start[L]}: ${p.n[L]}`} onClick={() => go.studio({ id: p.id })}>{B.start[L]}</button></article>)}
    {hero.map(p => <article key={p.id}><Shot id={photoOf(p)} img={p.img} d={p.design} sizes="(max-width: 760px) 100vw, 640px" /><h3 className="bl-h3">{PIECES[p.design.k].p[L]}</h3><button type="button" className="bl-btn bl-btn--light" aria-label={`${B.start[L]}: ${PIECES[p.design.k].p[L]}`} onClick={() => go.design(p.design)}>{B.start[L]}</button></article>)}</div>
    <div className="bl-words">{keys.map(k => <button key={k} type="button" onClick={() => go.piece(k)}>{PIECES[k].p[L]}</button>)}<button type="button" onClick={go.all}>{B.all[L]}</button></div></div></section>);
}
function Home({ ctx }) {
  const { L, go, keys } = ctx;
  return (<>
    <Wall ctx={ctx} />
    <div className="bl-wrap"><Stock ctx={ctx} max={8} more /></div>
    <Yours ctx={ctx} />
    <Colours ctx={ctx} />
    {shop.band ? <section className="bl-band bl-wrap"><img src={shop.band} alt="" loading="lazy" /><h2 className="bl-h2">{B.bandH[L]}</h2></section> : null}
    <section className="bl-sec bl-wrap bl-starts"><div className="bl-headrow"><div><p className="bl-eye">{B.gridE[L]}</p><h2 className="bl-h2">{B.gridH[L]}</h2></div><button type="button" className="bl-btn bl-btn--line" onClick={go.all}>{B.browse[L]}</button></div>
      <div className="bl-grid">{some(shop.grid).filter(x => keys.includes(x.design.k)).map(x => <Card key={x.id} p={x} ctx={ctx} />)}</div></section>
    <section className="bl-sec bl-wrap"><p className="bl-eye">{B.howE[L]}</p><h2 className="bl-h2">{B.howH[L]}</h2><ol className="bl-how">{B.how.map(([h, t]) => <li key={h[0]}><h3 className="bl-h3">{h[L]}</h3><p>{t[L]}</p></li>)}</ol>
      <div className="bl-meas"><h3 className="bl-h3">{B.measH[L]}</h3><ol>{B.meas.map(m => <li key={m[0]}>{m[L]}</li>)}</ol></div></section>
    <section className="bl-end"><div className="bl-wrap"><h2 className="bl-h2">{B.endH[L]}</h2><button type="button" className="bl-btn bl-btn--light" onClick={() => go.design((preset('b1') || PRESETS[0]).design)}>{B.start[L]}</button></div></section>
  </>);
}

function Collection({ ctx, piece, sp, setSp }) {
  const built = products.filter(designed);
  const { L, go, keys } = ctx, q = (sp.get('q') || '').toLowerCase().trim(), fin = sp.get('fin') || '', sort = sp.get('sort') || '';
  const put = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };
  const list = PRESETS.filter(p => keys.includes(p.design.k) && (piece === 'all' || p.design.k === piece) && (!q || [...PIECES[p.design.k].n, ...PIECES[p.design.k].p, ...finish(p.design.q).n].join(' ').toLowerCase().includes(q))).map(p => (fin && p.design.q !== fin ? { id: '', design: change(p.design, { q: fin }), key: p.id } : { ...p, key: p.id }));
  const area = p => p.design.w * p.design.h * p.design.d;                       // the price follows the size: sorting needs no wait for every price
  if (sort) list.sort((a, b) => (sort === 'low' ? area(a) - area(b) : area(b) - area(a)));
  const blank = piece === 'all' ? 'bookcase' : piece;
  return (<div className="bl-wrap bl-col"><Trail L={L} up={piece === 'all' ? [] : [[K.pieces[L], '/bloom-eshop?view=all']]} /><h1 className="bl-h1 bl-h1--s">{piece === 'all' ? K.pieces[L] : PIECES[piece].p[L]}</h1><p className="bl-lede">{(piece === 'all' ? K.piecesP : B.colLede)[L]}</p>
    <Shelf L={L} q={sp.get('q') || ''} onQ={v => put('q', v)} sort={sort} onSort={v => put('sort', v)} ways={[['low', K.small], ['high', K.large]]}>
      <select aria-label={B.colE[L]} value={fin} onChange={e => put('fin', e.target.value)}><option value="">{B.anyF[L]}</option>{shown().map(f => <option key={f.id} value={f.id}>{f.n[L]}</option>)}</select></Shelf>
    {piece === 'all' && !sp.get('q') && !fin && !sort && built.length ? <div className="bl-items bl-built">{built.map(p => <ProductCard key={p.id} p={p} ctx={ctx} />)}</div> : null}
    {list.length ? <div className="bl-grid">{list.map(p => <Card key={p.key + fin} p={p} ctx={ctx} />)}</div> : <p className="bl-panel__empty">{B.none[L]}</p>}
    <div className="bl-row bl-row--c"><button type="button" className="bl-btn bl-btn--main" onClick={() => { const P = PIECES[blank]; go.design(decode(`${blank}_${Math.round((P.w[0] + P.w[1]) / 2)}_${Math.round((P.h[0] + P.h[1]) / 2)}`)); }}><Icon name="plus" size={18} />{B.blank[L]}</button></div><nav className="bl-others" aria-labelledby="bl-others"><h2 id="bl-others" className="bl-h3">{K.otherP[L]}</h2><ul>{keys.filter(k => k !== piece).map(k => <li key={k}><button type="button" onClick={() => go.piece(k)}>{PIECES[k].p[L]}</button></li>)}</ul></nav></div>);
}

/** one catalogue product in 3D: /bloom-eshop/design?p=<product>&c=<choices>&bag=<line> */
function StudioRoom({ ctx, known }) {
  const { L, lang, go, saved, bag, setBag, toggle, open, sp, setSp } = ctx, p = product(sp.get('p')), at = sp.get('bag') === null ? -1 : +sp.get('bag'), was = at >= 0 && bag[at] !== undefined ? readLine(bag[at]) : null, mine = !!(was && was.ask && p && was.ask.id === p.id);
  const [a, setA] = useState(null), can = designed(p), now = can ? a || (mine && !sp.get('c') ? was.ask : { ...studioRead(p, sp.get('c')), ...(mine ? { q: was.ask.q, n: was.ask.n, f: was.ask.f } : {}) }) : null;
  if (!p && !known) return <div className="bl-wrap bl-col" role="status"><span className="bl-wait" aria-label={L ? 'جارٍ التحميل' : 'Loading'} /></div>;
  if (!can) return <Navigate to={(L ? '/ar' : '') + (p ? p.path : '/bloom-eshop/all')} replace />;
  const set = x => { setA(x); const n = new URLSearchParams(sp); n.set('c', studioCode(x)); setSp(n, { replace: true }); }, text = askText(now), heart = askText({ ...now, q: 1, n: '', f: [] });
  const add = () => { const next = addLine(bag, text); if (!next) { toast(K.full[L], 'error'); open('bag'); return; } setBag(() => next); toast(B.added[L], 'success'); open('bag'); };
  const update = () => { const next = bag.map((x, i) => (i === at ? text : x)); if (!fits(next)) { toast(K.full[L], 'error'); return; } setBag(() => next); open('bag'); };
  return <Studio p={p} a={now} set={set} L={L} lang={lang} saved={saved.includes(heart)} onSave={() => toggle(heart)} onAdd={add} onUpdate={mine ? update : null} onBack={go.back} kinds={mine ? null : <Kinds p={p} a={now} ctx={ctx} />} />;
}

const NONE = new URLSearchParams();
/** the ready page was made without ?...: the first pass must match it, the second one reads the address */
function useAddress() { const [sp, setSp] = useSearchParams(), [first, set] = useState(() => hydration.active); useEffect(() => { set(false); }, []); return [first ? NONE : sp, setSp]; }

export function BloomPage({ products = [], addToCart, setPage, setLang, siteLogo, designer }) {
  const { lang } = useI18n(), L = lang === 'ar' ? 1 : 0, [sp, setSp] = useAddress(), go = useGo(L), types = useTypes(), known = useShop(), keys = offered(types), { pathname } = useLocation(), path = splitLangPath(pathname).path.replace(/\/+$/, '').toLowerCase(), view = designer ? null : resolve(path.split('/bloom-eshop/')[1]);
  const [saved, setSaved] = useStored('tc.bloom.saved.v1'), [bag, setBag] = useStored('tc.bloom.bag.v1'), [panel, open] = useState('');
  const toggle = code => { const on = saved.includes(code); setSaved(s => (on ? s.filter(x => x !== code) : [code, ...s])); if (!on) toast(B.savedT[L], 'success'); };
  const ctx = { products, addToCart, L, lang, go, keys, saved, bag, setBag, toggle, open, view, sp, setSp, setLang, logo: siteLogo || '/brand/closets-logo-clear.png' };
  useEffect(() => { if (view && !view.move) applyHead(buildHead(path.slice(1), lang)); }, [path, lang, known]);   // eslint-disable-line react-hooks/exhaustive-deps -- App.js writes the head before this chunk is there
  const code = sp.get('d') || '', [d, setD] = useState(() => decode(code || encode((PRESETS[4] || PRESETS[0]).design)));
  useEffect(() => { if (designer && code && code !== encode(d)) setD(decode(code)); /* only when the address itself changes */ }, [code, designer]);   // eslint-disable-line react-hooks/exhaustive-deps
  const set = x => { setD(x); const n = new URLSearchParams(sp); n.set('d', encode(x)); setSp(n, { replace: true }); };
  const old = sp.get('bag') !== null && bag[+sp.get('bag')] !== undefined ? readLine(bag[+sp.get('bag')]) : null, line = old && old.design ? +sp.get('bag') : -1, piece = keys.includes(sp.get('piece')) ? sp.get('piece') : sp.get('view') === 'all' ? 'all' : '';
  const was = useRef(piece); useEffect(() => { if (was.current !== piece) { was.current = piece; if (!hydration.active) window.scrollTo(0, 0); } }, [piece]);   // ?piece= changes the page without a new address, so App.js does not go to the top
  const add = () => { const next = addLine(bag, encode(d)); if (!next) { toast(K.full[L], 'error'); open('bag'); return; } setBag(() => next); toast(B.added[L], 'success'); open('bag'); };
  const update = () => { setBag(b => b.map((x, i) => (i === line ? encode(d) : x))); open('bag'); };
  if (view && view.move && !known) return <div className="bl"><div className="bl-wrap bl-col" role="status"><span className="bl-wait" aria-label={L ? 'جارٍ التحميل' : 'Loading'} /></div></div>;   // perhaps a product that was added in Bonsai today
  if (view && view.move) return <Navigate to={(L ? '/ar' : '') + view.move} replace />;
  return (<div className={'bl' + (designer ? ' bl--designer' : '')} data-tone={toneOf(view && (view.c ? view.c.id : view.p ? view.p.category : ''))}>
    {designer && sp.get('p') ? <StudioRoom key={sp.get('p') + (sp.get('bag') || '')} ctx={ctx} known={known} /> : designer ? <Designer d={d} set={set} L={L} lang={lang} saved={saved.includes(encode(d))} onSave={() => toggle(encode(d))} onAdd={add} onUpdate={line >= 0 ? update : null} onBack={go.back} kinds={line >= 0 ? null : <Kinds p={catalogue.find(p => canDesign(p, keys) && designOf(p).k === d.k)} ctx={ctx} />} />
      : <><Bar ctx={ctx} piece={piece} />{shop.notice ? <p className="bl-notice" role="note">{shop.notice[L] || shop.notice[0]}</p> : null}{view ? (view.all ? <AllPage ctx={ctx} /> : view.c ? <CategoryPage key={view.c.id} c={view.c} ctx={ctx} /> : <ProductPage key={path + (sp.get('line') || '')} p={view.p} ctx={ctx} />) : piece ? <Collection ctx={ctx} piece={piece} sp={sp} setSp={setSp} /> : <Home ctx={ctx} />}</>}
    <Panel id="bl-bag-t" title={`${B.bag[L]}${bag.length ? ` (${bag.length})` : ''}`} open={panel === 'bag'} onClose={() => open('')} L={L}><Bag bag={bag} setBag={setBag} ctx={ctx} onClose={() => open('')} /></Panel>
    <Panel id="bl-saved-t" title={B.saved[L]} open={panel === 'saved'} onClose={() => open('')} L={L}>{saved.length ? <ul className="bl-lines">{saved.map(c => { const one = readLine(c), a = one && one.ask; if (!one) return null; if (a) return <AskLine key={c} a={a} L={L} plain><button type="button" onClick={() => { open(''); setTimeout(() => (designed(product(a.id)) ? go.studio(a) : go.ask(product(a.id))), 0); }}>{B.edit[L]}</button><button type="button" onClick={() => toggle(c)}>{B.remove[L]}</button></AskLine>; const x = one.design; return <Line key={c} d={x} L={L} lang={lang}><button type="button" onClick={() => { open(''); setTimeout(() => go.design(x), 0); }}>{B.edit[L]}</button><button type="button" onClick={() => toggle(c)}>{B.remove[L]}</button></Line>; })}</ul> : <p className="bl-panel__empty">{B.savedNo[L]}</p>}</Panel>
  </div>);
}
export default BloomPage;
