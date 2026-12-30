// Route chunk "HomeHub": the member's account page. Card and points first, then orders, designs, bookings, help and the profile.
// Shared app helpers are imported from ../App (live bindings; this chunk only loads after App has evaluated).
// [IDENTITY] every account call goes through src/account/api.js (session-token twin when signed in, legacy params otherwise).
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as acct from '../account/api';
import MemberCard, { tierName } from '../account/MemberCard';
import { docHtml, docNo, docTotal, line } from '../account/printDoc';
import { ModalPanel } from '../a11y/dialog';
import { errMsg, handleError } from '../errors';
import { REWARDS } from '../content/rewards';
import { Icon } from '../design/Icon';
import Field from '../forms/Field';
import { validateForm } from '../forms/validate';
import { formatBHD, formatDate, formatNumber } from '../i18n/format';
import { api, cms, toast, useI18n } from '../App';
import { HUB_ORIGIN } from './shared_HomeHub_DirectoryPage_plus1';
import '../design/account.css';

const T = {
  title: ['My account', 'حسابي'], site: ['Back to the site', 'العودة إلى الموقع'], out: ['Sign out', 'تسجيل الخروج'],
  home: ['Overview', 'نظرة عامة'], orders: ['Orders', 'الطلبات'], designs: ['My designs', 'تصاميمي'], rewards: ['Rewards', 'المكافآت'], bookings: ['Bookings', 'الحجوزات'], help: ['Help', 'المساعدة'], profile: ['Profile', 'الملف الشخصي'],
  hello: ['Hello', 'أهلاً'], cardH: ['Your member card', 'بطاقة عضويتك'], cardP: ['Give your customer number in the showroom to collect and use your points.', 'اذكر رقمك كعميل في المعرض لجمع نقاطك واستخدامها.'], 
  copy: ['Copy my number', 'نسخ رقمي'], copied: ['Customer number copied', 'تم نسخ رقم العميل'], open: ['Open my digital card', 'فتح بطاقتي الرقمية'],
  worth: ['Worth', 'تساوي'], off: ['off in the showroom', 'خصماً في المعرض'], toNext: ['points to', 'نقطة للوصول إلى'], top: ['You are at the highest level', 'أنت في أعلى مستوى'], points: ['points', 'نقطة'],
  nowH: ['Orders in progress', 'طلبات قيد التنفيذ'], noNow: ['No order in progress', 'لا توجد طلبات قيد التنفيذ'], noNowP: ['Your next order shows here with its progress.', 'سيظهر طلبك القادم هنا مع مراحل تنفيذه.'], shop: ['Open the shop', 'افتح المتجر'], design: ['Design a piece', 'صمّم قطعة'],
  all: ['All orders', 'كل الطلبات'], noOrders: ['No orders yet', 'لا توجد طلبات بعد'], invoices: ['Invoices', 'الفواتير'], items: ['See the items', 'عرض البنود'], hide: ['Hide the items', 'إخفاء البنود'], noItems: ['The items are not listed for this order. Call us and we send them to you.', 'بنود هذا الطلب غير مدرجة. اتصل بنا لنرسلها إليك.'], print: ['Print or save', 'طباعة أو حفظ'], popup: ['Please allow pop-ups to open the page', 'يرجى السماح بالنوافذ المنبثقة لفتح الصفحة'],
  noDesigns: ['No saved designs yet', 'لا توجد تصاميم محفوظة بعد'], noDesignsP: ['Design a piece and keep it here.', 'صمّم قطعة واحتفظ بها هنا.'], again: ['Design another', 'صمّم قطعة أخرى'], spec: ['Specification', 'المواصفات'], total: ['Total', 'الإجمالي'], piece: ['Design', 'تصميم'],
  levels: ['Levels', 'المستويات'], history: ['Points history', 'سجل النقاط'], noHistory: ['No points movements yet', 'لا توجد حركات نقاط بعد'], from: ['from', 'من'], coupons: ['Your coupons', 'قسائمك'], rule: [`${REWARDS.perBd} point for every BD 1 you spend. ${REWARDS.redeem} points take BD 1 off.`, `نقطة لكل دينار تنفقه، وكل ${REWARDS.redeem} نقطة تمنحك خصم دينار واحد.`],
  noBook: ['No bookings yet', 'لا توجد حجوزات بعد'], book: ['Book a service', 'احجز خدمة'], service: ['Service', 'خدمة'], approve: ['The price waits for your approval', 'السعر بانتظار موافقتك'], soon: ['As soon as possible', 'في أقرب وقت'],
  helpH: ['How can we help?', 'كيف نساعدك؟'], kind: ['What is it about?', 'ما موضوع طلبك؟'], text: ['Tell us what happened', 'اشرح لنا التفاصيل'], send: ['Send', 'إرسال'], sending: ['One moment', 'لحظة من فضلك'], got: ['We received your request. Your reference:', 'استلمنا طلبك. رقم المرجع:'], mine: ['Your requests', 'طلباتك السابقة'], call: ['Call us', 'اتصل بنا'],
  name: ['Full name', 'الاسم الكامل'], email: ['E-mail', 'البريد الإلكتروني'], fixed: ['To change this, call us on 17555095', 'لتغييره اتصل بنا على 17555095'], phone: ['Mobile', 'رقم الهاتف'], save: ['Save', 'حفظ'], saved: ['Saved', 'تم الحفظ'],
  loading: ['Loading', 'جارٍ التحميل'], failed: ['We could not load this part. Check your connection and try again.', 'تعذّر تحميل هذا الجزء. تحقق من اتصالك وحاول مرة أخرى.'], retry: ['Try again', 'حاول مرة أخرى'], close: ['Close', 'إغلاق'],
};
const KINDS = [['CMP', ['A problem with my order', 'مشكلة في طلبي']], ['MNT', ['Maintenance', 'صيانة']], ['MOV', ['Moving my furniture', 'نقل الأثاث']], ['INQ', ['A question', 'استفسار']], ['SUG', ['A suggestion', 'اقتراح']]];
// the words staff use in Bonsai, in the customer's language
const ST = { new: ['New', 'جديد'], open: ['Open', 'مفتوح'], pending: ['Waiting', 'قيد الانتظار'], 'pending triage': ['Received', 'تم الاستلام'], confirmed: ['Confirmed', 'مؤكد'], approved: ['Approved', 'معتمد'], invoiced: ['Invoiced', 'صدرت فاتورته'], materials: ['Materials', 'تجهيز المواد'], production: ['In production', 'قيد التصنيع'], 'in production': ['In production', 'قيد التصنيع'], 'in progress': ['In progress', 'قيد التنفيذ'], quality: ['Quality check', 'فحص الجودة'], ready: ['Ready', 'جاهز'], scheduled: ['Scheduled', 'تم تحديد الموعد'], delivered: ['Delivered', 'تم التسليم'], installed: ['Installed', 'تم التركيب'], completed: ['Completed', 'مكتمل'], resolved: ['Resolved', 'تم الحل'], closed: ['Closed', 'مغلق'], cancelled: ['Cancelled', 'ملغى'], rejected: ['Not accepted', 'مرفوض'], paid: ['Paid', 'مدفوعة'], unpaid: ['To pay', 'غير مدفوعة'], partial: ['Partly paid', 'مدفوعة جزئياً'], 'partially paid': ['Partly paid', 'مدفوعة جزئياً'], overdue: ['Overdue', 'متأخرة'], saved: ['Saved', 'محفوظ'], quoted: ['Quoted', 'تم التسعير'], requested: ['Requested', 'تم الطلب'], sent: ['Sent', 'مرسلة'], draft: ['Draft', 'مسودة'] };
const STEPS = [['Confirmed', 'مؤكد'], ['Materials', 'المواد'], ['Production', 'التصنيع'], ['Quality', 'الجودة'], ['Ready', 'جاهز'], ['Delivered', 'التسليم']];
const END = /deliver|install|complete|cancel|reject|closed/i;
const stepOf = s => { const x = String(s || '').toLowerCase(); return /deliver|install|complete/.test(x) ? 5 : /ready|schedul/.test(x) ? 4 : /quality|qa/.test(x) ? 3 : /produc|progress/.test(x) ? 2 : /material/.test(x) ? 1 : 0; };
const toneOf = s => (/paid$|deliver|install|complete|resolved|approved|ready/i.test(s) && !/unpaid|partly/i.test(s) ? 'ok' : /cancel|reject|overdue|unpaid|disput/i.test(s) ? 'bad' : 'go');
const byDate = l => [...l].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

function HomeHub({ user, setUser, setPage }) {
  const { lang, dir } = useI18n(), L = lang === 'ar' ? 1 : 0, t = k => T[k][L];
  const st = s => { const k = String(s || '').trim().toLowerCase().replace(/_/g, ' '); return ST[k] ? ST[k][L] : L ? '' : String(s || ''); };
  const bd = n => formatBHD(n, lang), day = d => (d ? formatDate(d, lang) : '');
  const [tab, setTab] = useState('home'), [data, setData] = useState({}), [me, setMe] = useState(null), [slug, setSlug] = useState(null);
  const put = (k, v) => setData(p => ({ ...p, [k]: v }));
  const load = useCallback((k, f) => { put(k, undefined); f().then(r => put(k, r)).catch(e => put(k, e && e.code === 'not_signed_in' ? [] : null)); }, []);   // undefined = loading, null = failed
  const list = f => () => f(user).then(r => byDate(Array.isArray(r) ? r : []));
  const jobs = useMemo(() => ({ orders: list(acct.myOrders), invoices: list(acct.myInvoices), designs: list(acct.savedDesigns), bookings: list(acct.bookingsList), requests: list(acct.myComplaints), tickets: list(acct.myTickets), rewards: () => acct.rewards(user) }), [user.id, user.email]); // eslint-disable-line react-hooks/exhaustive-deps -- the same member
  useEffect(() => { Object.entries(jobs).forEach(([k, f]) => load(k, f)); acct.cardOwnerSlug(user.id).then(r => setSlug((r && r.slug) || null)).catch(() => {}); }, [jobs, load, user.id]);
  useEffect(() => {   // the card is always printed from what the server knows now
    let on = true; acct.member().then(m => { if (on) { setMe(m); setUser(acct.persistUser(m)); } }).catch(() => {}); return () => { on = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once per visit
  const card = me || { name: user.name, customer_no: user.customer_no || null, points: Number(user.points) || 0, tier: user.tier || 'Bronze', value: null };
  const next = data.rewards && data.rewards.membership && data.rewards.membership.next;
  const go = k => { setTab(k); window.scrollTo(0, 0); };
  const signOut = () => { acct.signOut(); setUser(null); setPage('home'); };

  /* ── small shared parts ── */
  const Pill = ({ s }) => { const x = st(s); return x ? <span className="ac-pill" data-tone={toneOf(String(s))}>{x}</span> : null; };
  const Empty = ({ h, p, children }) => <div className="ac-empty"><h3>{h}</h3>{p && <p>{p}</p>}{children && <div className="ac-row">{children}</div>}</div>;
  const wait = (k, body) => (data[k] === undefined ? <p className="ac-wait" role="status">{t('loading')}</p> : data[k] === null ? <div className="ac-empty" role="alert"><p>{t('failed')}</p><button type="button" className="btn-line" onClick={() => load(k, jobs[k])}>{t('retry')}</button></div> : body(data[k]));
  const Steps = ({ s }) => { const n = stepOf(s); return <ol className="ac-steps" style={{ '--n': STEPS.length }}>{STEPS.map((x, i) => <li key={x[0]} data-s={i < n ? 'done' : i === n ? 'now' : undefined} aria-current={i === n ? 'step' : undefined}><i /><span>{x[L]}</span></li>)}</ol>; };

  /* ── orders and invoices ── */
  const [open, setOpen] = useState(null), [items, setItems] = useState({});
  const itemsOf = async (d, invoice) => {
    const k = (invoice ? 'i' : 'o') + d.id; if (items[k]) return items[k]; let r = [];
    try { r = invoice ? await api(`invoice_items?invoice_id=eq.${encodeURIComponent(d.id)}&select=*`) : await acct.orderItems(user, d.id); } catch (e) { /* shown as not listed */ }
    if (!Array.isArray(r) || !r.length) { try { const x = d.items || d.line_items, y = typeof x === 'string' ? JSON.parse(x) : x; r = Array.isArray(y) ? y : []; } catch (e) { r = []; } }
    setItems(p => ({ ...p, [k]: r })); return r;
  };
  const print = async (d, invoice) => {
    const w = window.open('', '_blank'); if (!w) { toast(t('popup'), 'error'); return; }   // opened in the tap itself, or the browser blocks it
    const r = await itemsOf(d, invoice); w.document.write(docHtml(d, r, { L, user, invoice, status: st(d.payment_status || d.status), origin: window.location.origin })); w.document.close(); const ready = n => { try { if (n < 12 && [...w.document.images].some(i => !i.complete)) { setTimeout(() => ready(n + 1), 150); return; } w.focus(); w.print(); } catch (e) { /* closed */ } }; setTimeout(() => ready(0), 300);
  };
  const Doc = ({ d, invoice }) => {
    const k = (invoice ? 'i' : 'o') + d.id, on = open === k, its = items[k];
    return (<article className="ac-doc">
      <header><div><h3><bdi dir="ltr">{docNo(d)}</bdi></h3><p>{day(d.created_at)}</p></div><div className="ac-doc__e"><b>{bd(docTotal(d))}</b><Pill s={d.status || 'Pending'} /></div></header>
      {!invoice && !END.test(d.status || '') && <Steps s={d.status} />}
      <div className="ac-row">{!invoice && <button type="button" className="ac-link" aria-expanded={on} onClick={() => { setOpen(on ? null : k); if (!on) itemsOf(d); }}>{t(on ? 'hide' : 'items')}</button>}<button type="button" className="ac-link" onClick={() => print(d, invoice)}>{t('print')}</button></div>
      {on && (its === undefined ? <p className="ac-wait" role="status">{t('loading')}</p> : its.length ? <ul className="ac-items">{its.map((x, i) => { const r = line(x, L); return <li key={i}><span>{r.name}</span><span><bdi dir="ltr">{r.qty} × {bd(r.unit)}</bdi></span><b>{bd(r.total)}</b></li>; })}</ul> : <p className="ac-wait">{t('noItems')}</p>)}
    </article>);
  };

  /* ── designs ── */
  const [shown, setShown] = useState(null), pic = (d, big) => (d.render_url ? <img src={d.render_url} alt="" loading="lazy" /> : <Icon name="wardrobe" size={big ? 64 : 44} />);

  /* ── help ── */
  const [ask, setAsk] = useState({ type: 'CMP', text: '' }), [askErr, setAskErr] = useState(''), [askBusy, setAskBusy] = useState(false), [ref, setRef] = useState(null);
  const send = async e => {
    e.preventDefault(); const v = validateForm(ask, { text: { type: 'text', required: true, max: 2000 } }, lang); setAskErr(v.errors.text || ''); if (!v.ok || askBusy) return;
    setAskBusy(true); try { const r = await acct.sendRequest(user, { type: ask.type, text: v.clean.text }); setRef(r.id || ''); setAsk({ type: ask.type, text: '' }); load('requests', jobs.requests); } catch (x) { setAskErr(errMsg(x).text); } finally { setAskBusy(false); }
  };

  /* ── profile ── */
  const [form, setForm] = useState({ name: user.name || '' }), [errs, setErrs] = useState({}), [saving, setSaving] = useState(false);
  const save = async e => {
    e.preventDefault(); const v = validateForm(form, { name: { type: 'name', required: true } }, lang); setErrs(v.errors); if (!v.ok || saving) return;
    setSaving(true);
    try { const r = await acct.updateProfile(user, { name: v.clean.name }); if (r && r.ok === false) throw new Error(r.error || 'failed'); const m = { ...user, ...me, name: v.clean.name }; setMe(m); setUser(acct.persistUser(m)); toast(t('saved'), 'success'); } catch (x) { handleError(x, { toast, ctx: { action: 'saveProfile' } }); } finally { setSaving(false); }
  };

  const now = (data.orders || []).filter(o => !END.test(o.status || '')), logo = cms('header.logo', '') || '/brand/closets-logo-clear.png', first = String(user.name || '').trim().split(/\s+/)[0];
  const tabs = ['home', 'orders', 'designs', 'rewards', 'bookings', 'help', 'profile'];
  return (
    <div className="ac" dir={dir}>
      <header className="ac-top"><div className="ac-in">
        <button type="button" className="ac-logo" onClick={() => setPage('home')} aria-label={t('site')}><img src={logo} alt="" /></button>
        <div className="ac-row"><button type="button" className="ac-link" onClick={() => setPage('home')}>{t('site')}</button><button type="button" className="ac-link" data-soft="" onClick={signOut}>{t('out')}</button></div>
      </div>
      <nav className="ac-tabs ac-in" aria-label={t('title')}>{tabs.map(k => <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>{t(k)}</button>)}</nav></header>

      <main className="ac-in ac-main">
        {tab === 'home' && <>
          <h1>{t('hello')}{L ? '، ' : ', '}{first}</h1>
          <section className="ac-member" aria-label={t('cardH')}>
            <MemberCard className="ac-card" name={card.name} no={card.customer_no} points={card.points} tier={card.tier} L={L} />
            <div className="ac-member__t">
              {card.value ? <p className="ac-worth">{t('worth')} <b>{bd(card.value)}</b> {t('off')}</p> : null}
              {next ? <div className="ac-next"><div className="ac-bar"><i style={{ width: Math.min(100, Math.max(2, Number(next.pct) || 0)) + '%' }} /></div><p><b>{formatNumber(next.to_next, lang)}</b> {t('toNext')} {tierName(next.name, L)}</p></div> : card.tier === 'Platinum' ? <p>{t('top')}</p> : null}
              <p>{t('cardP')}</p>
              <div className="ac-row">{card.customer_no && <button type="button" className="btn" onClick={() => { try { navigator.clipboard.writeText(card.customer_no).then(() => toast(t('copied'), 'success'), () => {}); } catch (e) { /* not allowed here: the number is on the card */ } }}>{t('copy')}</button>}
                {slug && <a className="btn-line" href={`${HUB_ORIGIN}/card.html?c=${encodeURIComponent(slug)}`} target="_blank" rel="noreferrer">{t('open')}</a>}</div>
            </div>
          </section>
          <h2>{t('nowH')}</h2>
          {wait('orders', () => (now.length ? <>{now.slice(0, 3).map(o => <Doc key={o.id} d={o} />)}<button type="button" className="ac-link" onClick={() => go('orders')}>{t('all')}</button></> : <Empty h={t('noNow')} p={t('noNowP')}><button type="button" className="btn" onClick={() => setPage('bloom-eshop')}>{t('shop')}</button><button type="button" className="btn-line" onClick={() => setPage('bloom-design')}>{t('design')}</button></Empty>))}
        </>}

        {tab === 'orders' && <><h1>{t('orders')}</h1>
          {wait('orders', l => (l.length ? l.map(o => <Doc key={o.id} d={o} />) : <Empty h={t('noOrders')} p={t('noNowP')}><button type="button" className="btn" onClick={() => setPage('bloom-eshop')}>{t('shop')}</button></Empty>))}
          {wait('invoices', l => (l.length ? <><h2>{t('invoices')}</h2>{l.map(d => <Doc key={d.id} d={d} invoice />)}</> : null))}</>}

        {tab === 'designs' && <><h1>{t('designs')}</h1>
          {wait('designs', l => (l.length ? <div className="ac-grid">{l.map(d => <button key={d.id} type="button" className="ac-design" onClick={() => setShown(d)}><span className="ac-design__p">{pic(d)}</span><b>{d.product_name || t('piece')}</b><span>{Number(d.total_price) ? bd(d.total_price) : ''}</span><small>{day(d.created_at)}</small><Pill s={d.status || 'saved'} /></button>)}</div>
            : <Empty h={t('noDesigns')} p={t('noDesignsP')}><button type="button" className="btn" onClick={() => setPage('bloom-design')}>{t('design')}</button></Empty>))}
          {shown && <div className="ac-veil" onMouseDown={e => { if (e.target === e.currentTarget) setShown(null); }}><ModalPanel labelledBy="ac-dt" onClose={() => setShown(null)} className="ac-sheet">
            <div className="ac-design__p">{pic(shown, true)}</div><h2 id="ac-dt">{shown.product_name || t('piece')}</h2><p>{day(shown.created_at)}</p>
            {!L && shown.configuration && typeof shown.configuration === 'object' && <dl>{Object.entries(shown.configuration).filter(([, v]) => v != null && typeof v !== 'object').map(([k, v]) => <div key={k}><dt>{k.replace(/_/g, ' ')}</dt><dd>{String(v)}</dd></div>)}</dl>}
            {Number(shown.total_price) ? <p className="ac-worth">{t('total')} <b>{bd(shown.total_price)}</b></p> : null}
            <div className="ac-row"><button type="button" className="btn" onClick={() => { setShown(null); setPage('bloom-design'); }}>{t('again')}</button><button type="button" className="btn-line" onClick={() => setShown(null)}>{t('close')}</button></div>
          </ModalPanel></div>}</>}

        {tab === 'rewards' && <><h1>{t('rewards')}</h1>
          <p className="ac-big"><b>{formatNumber(card.points, lang)}</b> {t('points')}{card.value ? <span>{t('worth')} {bd(card.value)} {t('off')}</span> : null}</p><p>{t('rule')}</p>
          <h2>{t('levels')}</h2><ul className="ac-levels">{REWARDS.tiers.map(x => <li key={x.id} data-t={x.id} aria-current={x.id === card.tier ? 'true' : undefined}><b>{x.n[L]}</b><span>{x.from ? `${t('from')} ${x.from.toLocaleString('en-US')} ${t('points')}` : ''}</span><span>{x.perk[L]}</span></li>)}</ul>
          {data.rewards && (data.rewards.coupons || []).length > 0 && <><h2>{t('coupons')}</h2><ul className="ac-list">{data.rewards.coupons.map(c => <li key={c.id}><span>{c.title || c.code}<small>{day(c.expires_at)}</small></span><b><bdi dir="ltr">{c.code}</bdi></b></li>)}</ul></>}
          <h2>{t('history')}</h2>{wait('rewards', r => { const h = (r && r.history) || []; return h.length ? <ul className="ac-list">{h.map((x, i) => { const minus = x.type !== 'earned' && !(x.type === 'adjusted' && x.points > 0); return <li key={i}><span>{x.description}<small>{day(x.created_at)}</small></span><b data-tone={minus ? 'bad' : 'ok'}><bdi dir="ltr">{minus ? '−' : '+'}{formatNumber(Math.abs(x.points), lang)}</bdi></b></li>; })}</ul> : <Empty h={t('noHistory')} />; })}</>}

        {tab === 'bookings' && <><h1>{t('bookings')}</h1>
          {wait('bookings', l => (l.length ? <><ul className="ac-list">{l.map(b => <li key={b.id}><span>{b.category_name || t('service')}<small>{[b.provider_name || (b.mode === 'on_demand' ? t('soon') : ''), b.area, b.slot].filter(Boolean).join(' · ')}</small>{b.price_approval_status === 'pending' && <small>{t('approve')}</small>}{b.notes && <small>{b.notes}</small>}</span><Pill s={b.status || 'requested'} /></li>)}</ul><button type="button" className="btn" onClick={() => setPage('services')}>{t('book')}</button></> : <Empty h={t('noBook')}><button type="button" className="btn" onClick={() => setPage('services')}>{t('book')}</button></Empty>))}</>}

        {tab === 'help' && <><h1>{t('helpH')}</h1>
          {ref !== null && <p className="ac-ok" role="status">{t('got')} <bdi dir="ltr">{ref}</bdi></p>}
          <form className="ac-form" noValidate onSubmit={send}>
            <fieldset className="ac-kinds"><legend>{t('kind')}</legend>{KINDS.map(([k, n]) => <button key={k} type="button" aria-pressed={ask.type === k} onClick={() => setAsk(p => ({ ...p, type: k }))}>{n[L]}</button>)}</fieldset>
            <Field id="ac-ask" as="textarea" rows={5} label={t('text')} required error={askErr} maxLength={2000} value={ask.text} onChange={e => { setAsk(p => ({ ...p, text: e.target.value })); setAskErr(''); }} />
            <div className="ac-row"><button type="submit" className="btn" disabled={askBusy} aria-busy={askBusy}>{t(askBusy ? 'sending' : 'send')}</button><a className="btn-line" href="tel:+97317555095">{t('call')} <bdi dir="ltr">17555095</bdi></a></div>
          </form>
          {[...(data.requests || []), ...(data.tickets || []).map(x => ({ ...x, category: x.subject || x.title }))].length > 0 && <><h2>{t('mine')}</h2><ul className="ac-list">{byDate([...(data.requests || []), ...(data.tickets || []).map(x => ({ ...x, category: x.subject || x.title }))]).map(c => <li key={c.id}><span>{String(c.description || c.category || '').slice(0, 90)}<small><bdi dir="ltr">{c.id}</bdi>{c.created_at ? ' · ' + day(c.created_at) : ''}</small></span><Pill s={c.status || 'Open'} /></li>)}</ul></>}</>}

        {tab === 'profile' && <><h1>{t('profile')}</h1>
          <form className="ac-form" noValidate onSubmit={save}>
            <Field id="ac-name" label={t('name')} required error={errs.name} autoComplete="name" maxLength={120} value={form.name} onChange={e => setForm({ name: e.target.value })} />
            {user.phone ? <Field id="ac-phone" label={t('phone')} hint={t('fixed')} value={user.phone} readOnly dir="ltr" /> : null}
            <Field id="ac-email" label={t('email')} hint={t('fixed')} value={user.email || ''} readOnly dir="ltr" />
            <div className="ac-row"><button type="submit" className="btn" disabled={saving} aria-busy={saving}>{t('save')}</button></div>
          </form></>}
      </main>
    </div>
  );
}

export { HomeHub };
