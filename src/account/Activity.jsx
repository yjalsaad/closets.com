// "My requests and transactions": every price request, quotation, order, payment, invoice, visit and service request of the member in one list, newest first.
// A price request opens here with its pieces; everything else opens where it lives.
import { useEffect, useState } from 'react';
import { FACTS } from '../content/facts';
import { Icon } from '../design/Icon';
import { activity } from './sums';
import { Empty, Pill, Row, Sheet, Short } from './ui';

const LOOK = { ask: ['tag', 'kAsk'], quote: ['layers', 'kQuote'], order: ['bag', 'kOrder'], paid: ['receipt', 'kPaid'], invoice: ['receipt', 'kInvoice'], question: ['chat', 'kQuestion'], service: ['tools', 'kService'], visit: ['calendar', 'kVisit'], design: ['ruler', 'kDesign'] };
/** the address that opens this piece again, exactly as it was asked for */
export const linkOf = (i, L) => { const at = (L ? '/ar' : '') + '/bloom-eshop/design'; if (i.d) return `${at}?d=${encodeURIComponent(i.d)}`; if (!i.id || !i.b) return null; const c = {}; ['b', 'o', 's', 'm'].forEach(k => { if (i[k]) c[k] = i[k]; }); return `${at}?p=${encodeURIComponent(i.id)}&c=${encodeURIComponent(JSON.stringify(c))}`; };

function Asked({ x, r, onClose }) {
  const { t, L, bd, day } = x, [name, setName] = useState(null), wa = `${FACTS.whatsappHref}?text=${encodeURIComponent(t('waNo') + r.no)}`;
  useEffect(() => { let on = true; Promise.all([import('../bloom/catalogue'), import('../bloom/model')]).then(([c, m]) => { if (on) setName(() => i => { try { return i.d ? m.titleOf(m.decode(i.d), L) : (c.product(i.id) || {}).n[L]; } catch (e) { return t('piece'); } }); }).catch(() => { if (on) setName(() => () => t('piece')); }); return () => { on = false; }; }, [L, t]);
  return (<Sheet x={x} title={<>{t('kAsk')} <bdi dir="ltr">{r.no}</bdi></>} onClose={onClose}><p>{t(r.status === 'quoted' ? 'kAskQ' : 'kAskP')}</p>
    <ul className="ac-list">{(r.items || []).map((i, k) => { const u = linkOf(i, L); return <li key={k}><span>{name ? name(i) : t('loading')}<small>{t('qtyT')}: {Number(i.q) || 1}</small></span>{i.total ? <b className="ac-amt">{bd(i.total)}</b> : null}{u ? <a className="ac-link" href={u}>{t('seeIt')}</a> : null}</li>; })}</ul>
    <dl className="ac-act__d"><div><dt>{t('date')}</dt><dd>{day(r.created_at)}</dd></div><div><dt>{t('total')}</dt><dd>{Number(r.total) > 0 && !r.open ? bd(r.total) : t('later')}</dd></div></dl>
    <div className="ac-row"><a className="btn" href={wa} target="_blank" rel="noopener noreferrer"><Icon name="chat" />{t('wa')}</a></div></Sheet>);
}
export default function Activity({ x, only, n = 5 }) {
  const { t, bd, day } = x, [open, setOpen] = useState(null), all = activity(x.data, x.orders), list = only ? all.filter(e => only.includes(e.k)) : all, busy = ['activity', 'quotes', 'orders', 'invoices'].some(k => x.data[k] === undefined);
  if (!list.length) return busy ? <p className="ac-wait" role="status">{t('loading')}</p> : only ? null : <Empty h={t('noAct')} p={t('noActP')}><button type="button" className="btn" onClick={() => x.setPage('bloom-eshop')}>{t('shop')}</button></Empty>;
  return (<><Short x={x} list={list} n={n}>{s => <ul className="ac-list ac-act">{s.map(e => { const [icon, k] = LOOK[e.k]; return <Row key={e.id} icon={icon} h={t(k)} p={<>{e.hide ? (e.x.about || e.x.product_name || null) : <bdi dir="ltr">{e.no}</bdi>}{e.at ? <><br />{day(e.at)}</> : null}</>} e={<span className="ac-act__e">{e.amount ? <span className="ac-amt">{bd(e.amount)}</span> : null}<Pill x={x} s={e.s} /></span>} onClick={() => (e.k === 'ask' ? setOpen(e.x) : e.k === 'question' ? x.ask({ kind: 'ask' }) : x.go(e.to))} />; })}</ul>}</Short>
    {open && <Asked x={x} r={open} onClose={() => setOpen(null)} />}</>);
}
