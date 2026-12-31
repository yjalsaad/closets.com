// Route chunk "HomeHub": the member's account. Five places: Home (the card), Orders, Wallet, Home care, Me.
// Shared app helpers are imported from ../App (live bindings; this chunk only loads after App has evaluated).
// [IDENTITY] every account call goes through src/account/api.js (session-token twin when signed in, legacy params otherwise).
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as acct from '../account/api';
import Activity from '../account/Activity';
import Care, { Request } from '../account/Care';
import { keepCard } from '../account/cardPicture';
import ClosetCard, { QrCode } from '../account/ClosetCard';
import Me from '../account/Me';
import { tierName } from '../account/MemberCard';
import Orders, { Order } from '../account/Orders';
import { docHtml } from '../account/printDoc';
import { due, nextLevel, orderRows, warranty } from '../account/sums';
import { statusWord, T } from '../account/texts';
import { Empty, Row, Sheet, Wait } from '../account/ui';
import Wallet from '../account/Wallet';
import { REWARDS } from '../content/rewards';
import { Icon } from '../design/Icon';
import { formatBHD, formatDate, formatNumber } from '../i18n/format';
import { api, cms, toast, useI18n } from '../App';
import '../design/account.css';

const TABS = [['home', 'home'], ['orders', 'bag'], ['wallet', 'wallet'], ['care', 'shield'], ['me', 'user']];
const byDate = l => [...l].sort((a, b) => new Date(b.created_at || b.issued_at || 0) - new Date(a.created_at || a.issued_at || 0));
const live = q => !/approved|draft|cancel|changes|reject|expired/i.test(q.status || '') && (!q.valid_until || new Date(q.valid_until) >= new Date(Date.now() - 864e5));

function HomeHub({ user, setUser, setPage, setLang }) {
  const { lang, dir } = useI18n(), L = lang === 'ar' ? 1 : 0, t = useCallback(k => T[k][L], [L]);
  const [tab, setTab] = useState('home'), [data, setData] = useState({}), [me, setMe] = useState(null), [form, setForm] = useState(null), [big, setBig] = useState(false), [keeping, setKeeping] = useState(false);
  const load = useCallback((k, f) => { f().then(r => setData(p => ({ ...p, [k]: r }))).catch(e => setData(p => ({ ...p, [k]: e && e.code === 'not_signed_in' ? [] : null }))); }, []);   // undefined = loading, null = failed
  const jobs = useMemo(() => { const l = f => () => f(user).then(r => byDate(Array.isArray(r) ? r : [])); return { orders: l(acct.myOrders), wallet: l(acct.wallet), invoices: l(acct.myInvoices), quotes: l(acct.quotes), papers: l(acct.papers), vouchers: l(acct.vouchers), warranties: l(acct.warranties), designs: l(acct.savedDesigns), bookings: l(acct.bookingsList), visits: l(acct.visits), requests: l(acct.myComplaints), tickets: l(acct.myTickets), activity: () => acct.activity(), addresses: () => acct.addresses(), rewards: () => acct.rewards(user) }; }, [user.id, user.email]); // eslint-disable-line react-hooks/exhaustive-deps -- the same member
  useEffect(() => { Object.entries(jobs).forEach(([k, f]) => load(k, f)); }, [jobs, load]);
  useEffect(() => {   // the card is always printed from what the server knows now
    let on = true; acct.member().then(m => { if (on) { setMe(m); setUser(acct.persistUser(m)); } }).catch(() => {}); return () => { on = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once per visit
  const card = me || { name: user.name, customer_no: user.customer_no || null, points: Number(user.points) || 0, tier: user.tier || 'Bronze', value: null }, bd = n => formatBHD(Number(n) || 0, lang), day = d => (d ? formatDate(d, lang) : '');
  const orders = useMemo(() => orderRows(data.orders, data.wallet), [data.orders, data.wallet]), next = nextLevel(REWARDS.tiers, card, data.rewards && data.rewards.membership && data.rewards.membership.next);
  const itemsOf = async (d, invoice) => {
    let r = []; try { r = invoice ? await api(`invoice_items?invoice_id=eq.${encodeURIComponent(d.id)}&select=*`) : await acct.orderItems(user, d.id); } catch (e) { /* shown as not listed */ }
    if (!Array.isArray(r) || !r.length) { try { const y = typeof (d.items || d.line_items) === 'string' ? JSON.parse(d.items || d.line_items) : d.items || d.line_items; r = Array.isArray(y) ? y : []; } catch (e) { r = []; } } return r;
  };
  const print = async (d, invoice) => {
    const w = window.open('', '_blank'); if (!w) { toast(t('popup'), 'error'); return; }   // opened in the tap itself, or the browser blocks it
    const r = await itemsOf(d, invoice); w.document.write(docHtml(d, r, { L, user, invoice, status: statusWord(d.payment_status || d.status, L), origin: window.location.origin })); w.document.close(); const ready = n => { try { if (n < 12 && [...w.document.images].some(i => !i.complete)) { setTimeout(() => ready(n + 1), 150); return; } w.focus(); w.print(); } catch (e) { /* closed */ } }; setTimeout(() => ready(0), 300);
  };
  const go = k => { setTab(k); window.scrollTo(0, 0); }, copy = (v, ok) => { try { navigator.clipboard.writeText(v).then(() => toast(t(ok), 'success'), () => {}); } catch (e) { /* not allowed here: it can be read on the page */ } };
  const keep = async () => { if (keeping) return; setKeeping(true); try { await keepCard({ name: card.name, no: card.customer_no, points: card.points, tier: card.tier, L }); } catch (e) { toast(t('failed'), 'error'); } finally { setKeeping(false); } };
  const x = { L, lang, dir, t, bd, day, data, user: { ...user, ...me }, card, orders, setPage, setLang, toast, copy, itemsOf, print, go, ask: setForm, waitsQuote: live, reload: k => { setData(p => ({ ...p, [k]: undefined })); load(k, jobs[k]); },
    rename: n => { const m = { ...user, ...me, name: n }; setMe(m); setUser(acct.persistUser(m)); }, signOut: () => { acct.signOut(); setUser(null); setPage('home'); } };

  /* what waits for the member, most urgent first; every line opens the place where it is done */
  const now = orders.filter(o => !o.done && !o.gone), pay = due(data.wallet, data.invoices), wars = (data.warranties || []).map(w => ({ w, y: warranty(w) }));
  const waits = [...pay.map(o => ['wPay', `${o.no} · ${bd(o.amount)}`, 'wallet', 'alert']), ...now.filter(o => o.design_waits).map(o => ['wDesign', o.no, 'orders', 'ruler']), ...(data.quotes || []).filter(live).slice(0, 3).map(q => ['wQuote', `${q.quote_no} · ${bd(q.total)}`, 'orders', 'layers']),
    ...(data.bookings || []).filter(b => b.price_approval_status === 'pending').map(b => ['wPrice', b.id, 'care', 'tools']), ...wars.filter(v => v.y.soon).map(v => ['wWar', v.w.warranty_num, 'care', 'shield'])];
  const logo = cms('header.logo', '') || '/brand/closets-logo-clear.png', first = String(card.name || '').trim().split(/\s+/)[0], sum = pay.reduce((s, o) => s + o.amount, 0);
  const facts = [['nPoints', formatNumber(card.points, lang), 'wallet'], ['nPay', bd(sum), 'wallet'], ['nOrd', data.orders ? now.length : '…', 'orders'], ['nWar', data.warranties ? wars.filter(v => v.y.on).length : '…', 'care']];
  return (
    <div className="ac" dir={dir}>
      <header className="ac-top"><div className="ac-in">
        <button type="button" className="ac-logo" onClick={() => setPage('home')} aria-label={t('site')}><img src={logo} alt="" /></button>
        <nav className="ac-tabs" aria-label={t('title')}>{TABS.map(([k, i]) => <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}><Icon name={i} /><span>{t(k)}</span></button>)}</nav>
        <button type="button" className="ac-link ac-back" onClick={() => setPage('home')}>{t('site')}</button>
      </div></header>

      <main className="ac-in ac-main" key={tab}>
        {tab === 'home' && <>
          <h1>{t('hello')}{L ? '، ' : ', '}{first}</h1>
          <section className="ac-member">
            <div className="ac-stage"><ClosetCard name={card.name} no={card.customer_no} points={card.points} tier={card.tier} L={L} /><p className="ac-tap">{t('tap')}</p></div>
            <div className="ac-member__t">
              <div className="ac-row"><button type="button" className="btn" disabled={!card.customer_no} onClick={() => setBig(true)}>{t('show')}</button><button type="button" className="btn-line" disabled={!card.customer_no || keeping} onClick={keep}>{t(keeping ? 'sending' : 'keep')}</button></div>
              {card.value ? <p className="ac-worth">{t('worth')} <b>{bd(card.value)}</b> {t('off')}</p> : null}
              {next ? <div className="ac-next">{next.pct != null && <div className="ac-bar"><i style={{ width: next.pct + '%' }} /></div>}<p>{next.left != null ? <><b>{formatNumber(next.left, lang)}</b> {t('toNext')} {tierName(next.id, L)}</> : <>{t('nextL')}: {tierName(next.id, L)}, {t('fromN')} {formatNumber(next.from, lang)} {t('points')}</>}</p></div> : <p>{t('top')}</p>}
            </div>
          </section>
          <ul className="ac-facts">{facts.map(([k, v, to]) => <li key={k}><button type="button" onClick={() => go(to)}><b>{v}</b><span>{t(k)}</span></button></li>)}</ul>
          {waits.length > 0 && <><h2>{t('waits')}</h2><ul className="ac-list">{waits.map(([k, p, to, i], n) => <Row key={n} icon={i} h={t(k)} p={<bdi>{p}</bdi>} onClick={() => go(to)} />)}</ul></>}
          <h2>{t('act')}</h2><p>{t('actP')}</p><Activity x={x} />
          <h2>{t('nowH')}</h2>
          <Wait x={x} k="orders">{() => (now.length ? now.slice(0, 2).map(o => <Order key={o.id} x={x} o={o} />) : <Empty h={t('noNow')} p={t('noNowP')}><button type="button" className="btn" onClick={() => setPage('bloom-eshop')}>{t('shop')}</button></Empty>)}</Wait>
          <h2>{t('need')}</h2>
          <ul className="ac-list ac-svc"><Row icon="calendar" h={t('qVisit')} p={t('qVisitP')} onClick={() => setForm({ kind: 'visit' })} /><Row icon="tools" h={t('qFix')} p={t('qFixP')} onClick={() => setForm({ kind: 'problem' })} /><Row icon="ruler" h={t('qDesign')} p={t('qDesignP')} onClick={() => setPage('bloom-design')} /></ul>
        </>}
        {tab === 'orders' && <Orders x={x} />}
        {tab === 'wallet' && <Wallet x={x} />}
        {tab === 'care' && <Care x={x} />}
        {tab === 'me' && <Me x={x} />}
      </main>
      {form && <Request x={x} f={form} onClose={() => setForm(null)} />}
      {big && <Sheet x={x} title={t('showH')} onClose={() => setBig(false)}><div className="ac-big"><QrCode text={card.customer_no} label={t('number')} /><b><bdi dir="ltr">{card.customer_no}</bdi></b><p>{card.name} · {tierName(card.tier, L)}</p></div><div className="ac-row"><button type="button" className="btn-line" onClick={() => copy(card.customer_no, 'copied')}>{t('copy')}</button></div></Sheet>}
    </div>
  );
}

export { HomeHub };
