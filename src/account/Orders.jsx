// Orders: quotations, orders with their real step and payments, saved designs and the official papers.
import { useState } from 'react';
import { Icon } from '../design/Icon';
import Activity from './Activity';
import * as acct from './api';
import { line } from './printDoc';
import { PAPER } from './texts';
import { Ask, Empty, Pill, Row, Sheet, Short, Steps, Wait } from './ui';

/** the official document, exactly as it was issued. Its page may not run anything (no scripts), only be looked at and printed */
export function Paper({ x, doc, onClose, children }) {
  const [html, setHtml] = useState(undefined), [frame, setFrame] = useState(null);
  if (html === undefined) { setHtml(''); acct.paper(doc.id).then(r => setHtml((r && r.html_snapshot) || null)).catch(() => setHtml(null)); }
  return (<Sheet x={x} wide title={<>{(PAPER[doc.doc_type] || PAPER.quote)[x.L]} <bdi dir="ltr">{doc.doc_no}</bdi></>} onClose={onClose}>
    {html ? <iframe ref={setFrame} className="ac-paper" title={doc.doc_no} sandbox="allow-same-origin allow-modals" srcDoc={html} /> : <p className="ac-wait" role={html === null ? 'alert' : 'status'}>{x.t(html === null ? 'failed' : 'loading')}</p>}
    <div className="ac-row">{html && <button type="button" className="btn" onClick={() => { try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch (e) { /* closed */ } }}>{x.t('print')}</button>}{children}</div>
  </Sheet>);
}
const papersOf = (x, no) => (x.data.papers || []).find(p => /quote/.test(p.doc_type) && String(p.doc_no || '').split(/[ /]/)[0] === no);

export function Quotes({ x, only }) {
  const [open, setOpen] = useState(null), l = (x.data.quotes || []).filter(q => (only ? x.waitsQuote(q) : !/draft|cancel/i.test(q.status || ''))); if (!l.length) return null;
  return (<><h2>{x.t('quotes')}</h2><Short x={x} list={l} n={3}>{s => s.map(q => { const old = q.valid_until && new Date(q.valid_until) < new Date(Date.now() - 864e5), ok = /approved/i.test(q.status || ''), p = papersOf(x, q.quote_no);
    return (<article key={q.id} className="ac-doc"><header><div><h3><bdi dir="ltr">{q.quote_no}</bdi></h3><p>{ok ? x.day(q.approved_at || q.created_at) : q.valid_until ? (old ? x.t('expired') : `${x.t('valid')} ${x.day(q.valid_until)}`) : x.day(q.created_at)}</p></div><div className="ac-doc__e"><b>{x.bd(q.total)}</b><Pill x={x} s={q.status} /></div></header>
      <div className="ac-row">{p && <button type="button" className="ac-link" onClick={() => setOpen(p)}>{x.t('openQ')}</button>}
        {!ok && !/changes/i.test(q.status || '') && <Ask x={x} className="ac-link" label={x.t(old ? 'askQ' : 'okQ')} ok={x.t(old ? 'askedQ' : 'okedQ')} text={old ? `Please renew quotation ${q.quote_no}.` : `I want to approve quotation ${q.quote_no} (BD ${Number(q.total || 0).toFixed(3)}). Please send me the approval page.`} />}</div></article>); })}</Short>
    {open && <Paper x={x} doc={open} onClose={() => setOpen(null)} />}</>);
}

export function Order({ x, o }) {
  const { t, bd, L } = x, [on, setOn] = useState(false), [its, setIts] = useState(undefined), m = o.money;
  const show = () => { setOn(v => !v); if (its === undefined) x.itemsOf(o).then(setIts); };
  return (<article className="ac-doc">
    <header><div><h3><bdi dir="ltr">{o.no}</bdi></h3><p>{x.day(o.order_date || o.created_at)}</p></div><div className="ac-doc__e"><b>{bd(o.total)}</b>{o.gone ? <Pill x={x} s="cancelled" /> : o.done ? <Pill x={x} s="completed" /> : null}</div></header>
    {!o.gone && !o.done && <Steps x={x} n={o.step} />}
    {m && <div className="ac-money"><div className="ac-bar"><i style={{ width: Math.min(100, (Number(m.paid) || 0) / (Number(o.total) || 1) * 100) + '%' }} /></div><p><span>{t('paid')} <b>{bd(m.paid)}</b></span>{Number(o.total) - Number(m.paid) > 0.0005 && <span>{t('left')} <b>{bd(Number(o.total) - Number(m.paid))}</b></span>}</p></div>}
    <div className="ac-row"><button type="button" className="ac-link" aria-expanded={on} onClick={show}>{t(on ? 'hide' : 'items')}</button><button type="button" className="ac-link" onClick={() => x.print(o)}>{t('print')}</button></div>
    {on && <>{its === undefined ? <p className="ac-wait" role="status">{t('loading')}</p> : its.length ? <ul className="ac-items">{its.map((i, k) => { const r = line(i, L); return <li key={k}><span>{r.name}</span><span><bdi dir="ltr">{r.qty} × {bd(r.unit)}</bdi></span><b>{bd(r.total)}</b></li>; })}</ul> : <p className="ac-wait">{t('noItems')}</p>}
      {m && <><h4>{t('payments')}</h4><ul className="ac-items">{m.payments.map((p, k) => <li key={k}><span>{(L ? p.ar : p.en) || t('payments')}</span><Pill x={x} s={p.state === 'paid' ? 'paid' : p.state === 'due' ? 'unpaid' : 'later'} w={t(p.state === 'paid' ? 'stPaid' : p.state === 'due' ? 'stDue' : 'stLater')} /><b>{bd(p.amount)}</b></li>)}</ul></>}</>}
  </article>);
}

export default function Orders({ x }) {
  const { t, bd, day } = x, [shown, setShown] = useState(null), [paper, setPaper] = useState(null), pic = d => (d.render_url ? <img src={d.render_url} alt="" loading="lazy" /> : <Icon name="wardrobe" size={48} />);
  return (<>
    <h1>{t('orders')}</h1>
    <Wait x={x} k="orders">{() => (x.orders.length ? <Short x={x} list={x.orders}>{s => s.map(o => <Order key={o.id} x={x} o={o} />)}</Short> : <Empty h={t('noOrders')} p={t('noNowP')}><button type="button" className="btn" onClick={() => x.setPage('bloom-eshop')}>{t('shop')}</button></Empty>)}</Wait>
    {(x.data.activity && (x.data.activity.requests || []).length) ? <><h2>{t('kAsk')}</h2><Activity x={x} only={['ask']} n={3} /></> : null}
    <Quotes x={x} />
    <h2>{t('papers')}</h2><p>{t('papersP')}</p>
    <Wait x={x} k="papers">{l => (l.length ? <Short x={x} list={l}>{s => <ul className="ac-list">{s.map(d => <Row key={d.id} icon="layers" h={(PAPER[d.doc_type] || PAPER.quote)[x.L]} p={<><bdi dir="ltr">{d.doc_no}</bdi> · {day(d.issued_at)}</>} e={Number(d.amount) ? <span className="ac-amt">{bd(d.amount)}</span> : null} onClick={() => setPaper(d)} />)}</ul>}</Short> : <Empty h={t('noPapers')} />)}</Wait>
    <h2>{t('designs')}</h2>
    <Wait x={x} k="designs">{l => (l.length ? <div className="ac-grid">{l.map(d => <button key={d.id} type="button" className="ac-design" onClick={() => setShown(d)}><span className="ac-design__p">{pic(d)}</span><b>{d.product_name || t('piece')}</b><span>{Number(d.total_price) ? bd(d.total_price) : ''}</span><small>{day(d.created_at)}</small></button>)}</div>
      : <Empty h={t('noDesigns')} p={t('noDesignsP')}><button type="button" className="btn" onClick={() => x.setPage('bloom-design')}>{t('design')}</button></Empty>)}</Wait>
    {paper && <Paper x={x} doc={paper} onClose={() => setPaper(null)} />}
    {shown && <Sheet x={x} title={shown.product_name || t('piece')} onClose={() => setShown(null)}>
      <div className="ac-design__p">{pic(shown)}</div><p>{day(shown.created_at)}</p>
      {!x.L && shown.configuration && typeof shown.configuration === 'object' && <dl>{Object.entries(shown.configuration).filter(([, v]) => v != null && typeof v !== 'object').map(([k, v]) => <div key={k}><dt>{k.replace(/_/g, ' ')}</dt><dd>{String(v)}</dd></div>)}</dl>}
      {Number(shown.total_price) ? <p className="ac-worth">{t('total')} <b>{bd(shown.total_price)}</b></p> : null}
      <div className="ac-row"><button type="button" className="btn" onClick={() => { setShown(null); x.setPage('bloom-design'); }}>{t('again')}</button></div></Sheet>}
  </>);
}
