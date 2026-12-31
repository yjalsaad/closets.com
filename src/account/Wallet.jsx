// Wallet: what the member can use (points, vouchers, coupons), what is to pay, and the levels.
import { REWARDS } from '../content/rewards';
import { Icon } from '../design/Icon';
import { formatNumber } from '../i18n/format';
import { FACE } from './ClosetCard';
import { Ask, Empty, Pill, Short, Wait } from './ui';
import { ready, due } from './sums';

export default function Wallet({ x }) {
  const { t, L, lang, bd, day, card } = x, r = ready(x.data.vouchers, card), d = due(x.data.wallet, x.data.invoices), coupons = (x.data.rewards && x.data.rewards.coupons) || [], at = REWARDS.tiers.findIndex(l => l.id === card.tier);
  return (<>
    <h1>{t('wallet')}</h1>
    <section className="ac-purse"><p>{t('use')}</p><b>{bd(r.total)}</b><span>{t('useP')}</span>
      <dl><div><dt>{t('myPoints')} · {formatNumber(card.points, lang)}</dt><dd>{bd(r.points)}</dd></div><div><dt>{t('gifts')}</dt><dd>{bd(r.gifts)}</dd></div></dl></section>

    <h2>{t('toPay')}</h2>
    <Wait x={x} k="wallet">{() => (d.length ? <ul className="ac-list">{d.map(o => <li key={o.id} className="ac-due"><span><b><bdi dir="ltr">{o.no}</bdi></b><small>{o.what || t('stDue')}</small></span><b>{bd(o.amount)}</b>
      <Ask x={x} label={t('payLink')} ok={t('payOk')} text={`Please send me an online payment link for ${o.no}: BD ${o.amount.toFixed(3)}. (Sent from the wallet in my account)`} /></li>)}</ul> : <p className="ac-calm"><Icon name="check" />{t('nothing')}</p>)}</Wait>

    <h2>{t('gifts')}</h2>
    <Wait x={x} k="vouchers">{l => (l.length ? <div className="ac-tix">{l.map(v => { const left = Number(v.balance) || 0, face = Number(v.face_value) || 0, pct = Number(v.percent_off) || 0, dead = v.expired || /used|redeem|expired|void/i.test(v.status || '') || (!pct && left <= 0);
      return (<article key={v.id} className="ac-tick" data-dead={dead || undefined}><b>{pct ? <><bdi dir="ltr">{pct}%</bdi> {t('offPct')}</> : bd(left)}</b>{!pct && face > left && <small>{t('ofFace')} {bd(face)}</small>}
        {!pct && face > 0 && <div className="ac-bar"><i style={{ width: Math.min(100, left / face * 100) + '%' }} /></div>}
        <p>{t('ending')} <bdi dir="ltr">{v.code_last4}</bdi></p><p>{dead ? t(v.expired ? 'ended' : 'usedUp') : v.expires_at ? `${t('until')} ${day(v.expires_at)}` : t('noEnd')}</p></article>); })}</div> : <p>{t('noGift')}</p>)}</Wait>
    {coupons.length > 0 && <><h2>{t('coupons')}</h2><ul className="ac-list">{coupons.map(c => <li key={c.id}><span>{c.title || c.code}{c.expires_at && <small>{t('until')} {day(c.expires_at)}</small>}</span><button type="button" className="ac-link" onClick={() => x.copy(c.code, 'codeOk')} aria-label={t('copyCode') + ' ' + c.code}><bdi dir="ltr">{c.code}</bdi></button></li>)}</ul></>}

    <h2>{t('levels')}</h2><p>{t('levelsP')} {t('rule')}</p>
    <ul className="ac-doors">{REWARDS.tiers.map((l, i) => <li key={l.id} aria-current={i === at ? 'true' : undefined} data-far={i > at || undefined}><img src={FACE[l.id]} alt="" loading="lazy" /><b>{l.n[L]}</b><small>{l.from ? `${t('fromN')} ${formatNumber(l.from, lang)} ${t('points')}` : ''}</small><span>{l.perk[L]}</span></li>)}</ul>

    <h2>{t('history')}</h2>
    <Wait x={x} k="rewards">{w => { const h = (w && w.history) || []; return h.length ? <Short x={x} list={h}>{s => <ul className="ac-list">{s.map((m, i) => { const minus = m.type !== 'earned' && !(m.type === 'adjusted' && m.points > 0); return <li key={i}><span>{m.description}<small>{day(m.created_at)}</small></span><b data-tone={minus ? 'bad' : 'ok'}><bdi dir="ltr">{minus ? '−' : '+'}{formatNumber(Math.abs(m.points), lang)}</bdi></b></li>; })}</ul>}</Short> : <Empty h={t('noHistory')} />; }}</Wait>
    {(x.data.invoices || []).length > 0 && <><h2>{L ? 'الفواتير' : 'Invoices'}</h2><Short x={x} list={x.data.invoices}>{s => <ul className="ac-list">{s.map(i => <li key={i.id}><span><bdi dir="ltr">{i.invoice_number || i.id}</bdi><small>{day(i.created_at)}</small></span><b>{bd(i.total ?? i.total_amount)}</b><Pill x={x} s={i.status} /><button type="button" className="ac-link" onClick={() => x.print(i, true)}>{t('print')}</button></li>)}</ul>}</Short></>}
  </>);
}
