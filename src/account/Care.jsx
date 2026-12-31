// Home care: the warranties with the time that is left, and every way to ask for service. One form at a time.
import { useState } from 'react';
import { Icon } from '../design/Icon';
import Field from '../forms/Field';
import * as acct from './api';
import { warranty } from './sums';
import { CATS } from './texts';
import Place from './Place';
import { writeLine } from './address';
import { Empty, Pill, Row, Sheet, Short, Wait, why } from './ui';

const Pick = ({ legend, opts, v, set }) => <fieldset className="ac-kinds"><legend>{legend}</legend>{opts.map(([k, n]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(k)}>{n}</button>)}</fieldset>;
const today = () => { const d = new Date(Date.now() + 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

/** one sheet for every request: a warranty report, maintenance, moving, a question, a visit. `f` = { kind, w } */
export function Request({ x, f, onClose }) {
  const { t, L } = x, visit = f.kind === 'visit', [v, set] = useState({ text: '', sub: f.kind === 'ask' ? 'INQ' : 'CMP', what: f.what || 'measurement', date: '', slot: 'Morning (9–12)', where: '' }), [s, setS] = useState({}), put = (k, y) => { set(p => ({ ...p, [k]: y })); setS({}); };
  const homes = x.data.addresses || [], where = v.where || (homes.find(a => a.is_default) || homes[0] || {}).id || 'new', home = homes.find(a => a.id === where);
  const title = t(visit ? 'sVisit' : f.kind === 'move' ? 'sMove' : f.kind === 'ask' ? 'sAsk' : f.kind === 'fix' ? 'sFix' : 'claim');
  const send = async e => {
    e.preventDefault(); if (s.busy) return; const text = v.text.trim(), at = home || { line1: writeLine(v), area: v.area, lat: v.lat, lng: v.lng }, place = at.line1 ? [at.line1, at.area].filter(Boolean).join(', ') : '';
    if (visit ? !place : text.length < 10) { setS({ err: t(visit ? 'aNeed' : 'short'), at: visit ? 'line' : 'text' }); return; }
    setS({ busy: true });
    try {
      const plain = type => acct.sendRequest(x.user, { type, text: f.w ? `[Warranty ${f.w.warranty_num}] ${text}` : text });
      const r = visit ? await acct.bookVisit({ type: v.what, date: v.date, slot: v.slot, address: place, lat: at.lat, lng: at.lng, notes: text })
        : f.w ? await acct.claimWarranty(f.w.warranty_num, text, x.user.phone).catch(er => { if (er && /not_found/.test(er.message)) return plain('CMP'); throw er; })   // an older warranty that is not tied to an order goes to the same team
          : await plain({ fix: 'MNT', move: 'MOV', ask: v.sub, problem: 'CMP' }[f.kind] || 'CMP');
      setS({ ref: r.id || '✓' }); x.reload(visit ? 'visits' : 'requests'); if (f.w) x.reload('warranties');
    } catch (er) { setS({ err: why(x, er), at: 'form' }); }
  };
  if (s.ref) return <Sheet x={x} title={title} onClose={onClose}><p className="ac-done" role="status"><Icon name="check" size={32} />{t(visit ? 'vOk' : f.w ? 'claimed' : 'got')}<b><bdi dir="ltr">{s.ref}</bdi></b></p><div className="ac-row"><button type="button" className="btn" onClick={onClose}>{t('close')}</button></div></Sheet>;
  return (<Sheet x={x} title={title} onClose={onClose}><form className="ac-form" noValidate onSubmit={send}>
    {f.w && <p><bdi dir="ltr">{f.w.warranty_num}</bdi>{itemsText(f.w) ? ' · ' + itemsText(f.w) : ''}</p>}
    {f.kind === 'ask' && <Pick legend={t('about')} v={v.sub} set={k => put('sub', k)} opts={[['INQ', L ? 'سؤال' : 'A question'], ['SUG', L ? 'اقتراح' : 'A suggestion'], ['CMP', t('problem')]]} />}
    {visit && <><Pick legend={t('vWhat')} v={v.what} set={k => put('what', k)} opts={[['measurement', t('vMeasure')], ['maintenance', t('vRepair')]]} />
      <Field id="ac-day" type="date" label={t('vDay')} min={today()} value={v.date} onChange={e => put('date', e.target.value)} />
      <Pick legend={t('vTime')} v={v.slot} set={k => put('slot', k)} opts={[['Morning (9–12)', t('morning')], ['Afternoon (12–4)', t('noon')], ['Evening (4–7)', t('evening')]]} />
      {homes.length > 0 && <Pick legend={t('vWhere')} v={where} set={k => put('where', k)} opts={[...homes.map(a => [a.id, a.label || a.area || a.line1]), ['new', t('addAddr')]]} />}
      {!home && <fieldset className="ac-kinds ac-where">{!homes.length && <legend>{t('vWhere')}</legend>}<Place x={x} v={v} put={p => { set(o => ({ ...o, ...p })); setS({}); }} err={s.at === 'line' ? s.err : ''} id="ac-v" /></fieldset>}</>}
    <Field id="ac-ask" as="textarea" rows={visit ? 2 : 5} label={t(visit ? 'vNote' : f.kind === 'ask' ? 'text' : f.kind === 'move' ? 'text' : 'what')} hint={f.w ? t('whatP') : undefined} required={!visit} error={s.at === 'text' ? s.err : ''} maxLength={visit ? 900 : 1400} value={v.text} onChange={e => put('text', e.target.value)} />
    {s.at === 'form' && <p className="field-error" role="alert">{s.err}</p>}
    <div className="ac-row"><button type="submit" className="btn" disabled={!!s.busy} aria-busy={!!s.busy}>{t(s.busy ? 'sending' : visit ? 'vSend' : 'send')}</button><a className="btn-line" href="tel:+97317555095">{t('call')} <bdi dir="ltr">17555095</bdi></a></div>
  </form></Sheet>);
}
const itemsText = w => (Array.isArray(w.items) ? w.items : []).map(i => i && (i.product || i.description || i.name)).filter(Boolean).join(', ');

export default function Care({ x }) {
  const { t, L, day } = x, open = f => x.ask(f);
  const all = [...(x.data.requests || []).map(c => ({ id: c.id, h: t(CATS[String(c.category || '').toLowerCase()] || CATS[String(c.id || '').slice(0, 3).toLowerCase()] || 'service'), p: c.description, s: c.status || 'Open', d: c.created_at })), ...(x.data.tickets || []).map(c => ({ id: c.id, h: t('sAsk'), p: c.subject || c.title, s: c.status || 'Open', d: c.created_at })),
    ...(x.data.visits || []).map(v => ({ id: v.id, h: t('visit'), p: v.address, s: v.status, d: v.created_at, on: v.scheduled_date })), ...(x.data.bookings || []).map(b => ({ id: b.id, h: L ? t('service') : b.category_name || t('service'), p: [b.area, b.slot || (b.mode === 'on_demand' ? t('soon') : '')].filter(Boolean).join(' · '), s: b.status || 'requested', d: b.created_at, w: b.price_approval_status === 'pending' ? t('wPrice') : null }))].sort((a, b) => new Date(b.d || 0) - new Date(a.d || 0));
  return (<>
    <h1>{t('care')}</h1>
    <ul className="ac-list ac-svc"><Row icon="calendar" h={t('sVisit')} p={t('qVisitP')} onClick={() => open({ kind: 'visit' })} /><Row icon="tools" h={t('sFix')} p={t('qFixP')} onClick={() => open({ kind: 'fix' })} /><Row icon="truck" h={t('sMove')} onClick={() => open({ kind: 'move' })} /><Row icon="chat" h={t('sAsk')} onClick={() => open({ kind: 'ask' })} /><Row icon="sparkle" h={t('allSvc')} onClick={() => x.setPage('services')} /></ul>
    <h2>{t('war')}</h2>
    <Wait x={x} k="warranties">{l => (l.length ? l.map(w => { const y = warranty(w), terms = L ? w.terms_ar : w.terms; return (<article key={w.warranty_num} className="ac-war" data-off={!y.on || undefined}>
      <header><Icon name="shield" size={28} /><div><h3>{itemsText(w) || <bdi dir="ltr">{w.warranty_num}</bdi>}</h3><p><bdi dir="ltr">{w.warranty_num}</bdi>{w.order_no ? <> · <bdi dir="ltr">{w.order_no}</bdi></> : null}</p></div><div className="ac-war__n">{y.on ? <><b>{y.left.toLocaleString('en-US')}</b><small>{t('daysLeft')}</small></> : <Pill x={x} s="closed" w={t('ended')} />}</div></header>
      <div className="ac-bar" data-soon={y.soon || undefined}><i style={{ width: y.pct + '%' }} /></div><p>{t(y.on ? 'ends' : 'ended')} {day(w.expiry_date)}</p>
      {terms && <details><summary>{t('terms')}</summary><p>{terms}</p></details>}
      {(w.claims || []).length > 0 && <ul className="ac-items">{w.claims.map(c => <li key={c.id}><span><bdi dir="ltr">{c.id}</bdi></span><Pill x={x} s={c.status || 'open'} /></li>)}</ul>}
      <div className="ac-row"><button type="button" className={y.on ? 'btn' : 'btn-line'} onClick={() => open(y.on ? { kind: 'claim', w } : { kind: 'fix' })}>{t(y.on ? 'claim' : 'sFix')}</button></div></article>); }) : <Empty h={t('noWar')} p={t('noWarP')} />)}</Wait>
    <h2>{t('mine')}</h2>
    <Wait x={x} k="requests">{() => (all.length ? <Short x={x} list={all}>{s => <ul className="ac-list">{s.map(c => <li key={c.id}><span>{c.h}<small>{String(c.p || '').slice(0, 90)}</small><small><bdi dir="ltr">{c.id}</bdi>{c.on ? ' · ' + day(c.on) : c.d ? ' · ' + day(c.d) : ''}</small>{c.w && <small>{c.w}</small>}</span><Pill x={x} s={c.s} /></li>)}</ul>}</Short> : <Empty h={t('noMine')} />)}</Wait>
  </>);
}
