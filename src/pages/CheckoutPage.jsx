// Route chunk "CheckoutPage" — split out of App.js for route-level code splitting (perf).
// Loaded on demand by: CheckoutPage.
// Shared app helpers (api, useI18n, AppCtx, …) are imported from ../App (live bindings; this chunk only loads after App has evaluated).
import { useState, useEffect } from 'react';
import { useSubmit } from '../forms/useSubmit';
import { computeTotal, buildOrderItems as buildItems, placeOrder, checkoutMsg, failureMessage } from '../checkout/checkout';
import * as acct from '../account/api';
import { quoteCoupon, couponMessage, normCode } from '../checkout/coupon';
import { isBot, validateForm, msg as vmsg } from '../forms/validate';
import Field, { Honeypot, FormStatus } from '../forms/Field';
import FormNotice from '../privacy/FormNotice';
import { formatBHD } from '../i18n/format';
import { groupCart } from '../shop/CartDrawer';
import { cutOf, nameOf, roomOf } from '../shop/shopData';
import { CMS_LANG, api, fmt, useI18n, useMobile, useReveal } from '../App';

/* ── CHECKOUT ── */
function CheckoutPage({ cart, setCart, user, setPage }) {
  const [step, setStep] = useState(1);
  useReveal();
  const { t, lang } = useI18n();
  // Card is the default — it is the only method that gets the money in today.
  const [form, setForm] = useState({ name:user?.name||'', email:user?.email||'', phone:user?.phone||'', address:'', city:'Manama', payment:'Card', notes:'' });
  const [settings, setSettings] = useState({});
  const [months, setMonths] = useState(0); // 0 = pay in full
  const sub = useSubmit({ timeoutMs: 45000 });     // single in-flight guard (ref), offline pre-check, slow-network hint, timeout
  const placing = sub.busy;
  const [errs, setErrs] = useState({});
  const [placeErr, setPlaceErr] = useState('');
  const [hp, setHp] = useState('');
  const [result, setResult] = useState(null);          // the SERVER-confirmed outcome (order ref + total when the RPC returns one)
  useEffect(() => { api('rpc/marketplace_settings_get', { method:'POST', body:{} }).then(d => setSettings(d && typeof d==='object' ? d : {})).catch(()=>{}); }, []);
  const total = computeTotal(cart);                // DISPLAY ONLY: an estimate. The server recomputes and confirms the amount.
  const mobile = useMobile();
  const plans = Array.isArray(settings.installment_plans) ? settings.installment_plans : [];
  const instEnabled = settings.product_installments_enabled && total >= (Number(settings.installment_min_amount)||0) && plans.length > 0;
  // ── Loyalty redemption ──────────────────────────────────────────────────
  const [bal, setBal] = useState(null);
  const [useRedeem, setUseRedeem] = useState(false);
  // Loyalty is looked up for the SIGNED-IN customer only (session token, or the stored profile's own phone) — never for a phone
  // typed into the form, which would let anyone read someone else's balance. Guests simply see no points option.
  useEffect(() => {
    if (!user) { setBal(null); return; }
    let alive = true;
    acct.loyaltyBalance(user).then(d => { if (alive && d && d.ok) setBal(d); }).catch(() => {});
    return () => { alive = false; };
  }, [user]);
  const rppb = (bal && Number(bal.redeem_points_per_bd)) || 100;
  const maxDiscount = (acct.CAN_REDEEM && bal && bal.enabled && bal.points > 0) ? Math.min(Number(bal.value_bd) || 0, total) : 0;
  const discount = useRedeem ? maxDiscount : 0;
  const pointsUsed = discount > 0 ? Math.round(discount * rppb) : 0;
  const payableBeforeCoupon = Math.max(0, +(total - discount).toFixed(3));
  // [CPN-REDEEM 2026-12-17] coupon code: previewed by the server (store_coupon_quote); the order is priced by store_checkout_coupon
  const [couponIn, setCouponIn] = useState('');
  const [coupon, setCoupon] = useState(null);          // { code, discount } once the server accepted it for THIS cart
  const [couponErr, setCouponErr] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const cartSig = cart.map(i => i.id + ':' + i.price).join('|');
  useEffect(() => { setCoupon(null); }, [cartSig]);   // the cart changed: the accepted preview no longer holds
  const couponDiscount = coupon ? Math.min(coupon.discount, payableBeforeCoupon) : 0;
  const payable = Math.max(0, +(payableBeforeCoupon - couponDiscount).toFixed(3));
  // [QA 2026-12-19] instalments split what the customer actually pays (after points and coupon), not the pre-discount subtotal
  const monthly = months > 0 ? (payable / months) : 0;
  const applyCoupon = async () => {
    setCouponErr(''); setCouponBusy(true);
    const q = await quoteCoupon((fn, body) => api('rpc/' + fn, { method:'POST', body }), couponIn, buildItems(cart), { customer_email: form.email || null, customer_phone: form.phone || null, customer_id: (user && user.id) || null });
    setCouponBusy(false);
    if (q.ok) { setCoupon({ code: normCode(couponIn), discount: q.discount }); } else { setCoupon(null); setCouponErr(couponMessage(q, lang)); }
  };
  const removeCoupon = () => { setCoupon(null); setCouponIn(''); setCouponErr(''); };
  const place = async () => {
    setPlaceErr('');
    if (isBot(hp)) return;                          // honeypot filled: do nothing
    if (!cart.length) return;                       // [QA 2026-12-19] never submit an order with no items
    const res = await sub.run((signal) => placeOrder({
      deps: { rpc: (fn, body, o) => api('rpc/' + fn, { method:'POST', body, signal: (o && o.signal) || signal }), redeem: acct.redeemPoints, award: acct.awardPoints },
      cart, form, user, months, monthly, payable, pointsUsed, loyalty: bal, lang, signal, couponCode: coupon ? coupon.code : '', payableBeforeCoupon,
    }));
    if (res.skipped) return;                        // a request is already in flight: ignore the repeat click
    if (!res.ok) {                                  // failure is SURFACED; the cart is kept; pressing the button again retries only the failed step
      setPlaceErr(res.offline ? checkoutMsg('offline', lang) : failureMessage(res.error, lang));
      return;
    }
    const done = res.value;
    setCart([]);                                    // cleared ONLY after the server confirmed the order
    setResult(done);
    if (done.redirectUrl) { window.location.href = done.redirectUrl; return; }   // card: straight to the secure payment page
    setStep(3);
  };
  const goStep2 = () => {
    const v = validateForm(form, { name:{type:'name',required:true}, email:{type:'email',required:true}, phone:{type:'phone'}, address:{type:'text',max:300}, city:{type:'name',required:true,max:80} }, lang);
    setErrs(v.errors);
    if (!v.ok) { setPlaceErr(vmsg('fix', lang)); setTimeout(() => { const el = document.getElementById('co-' + v.first); if (el) el.focus(); }, 0); return; }
    setPlaceErr(''); setForm(f => ({ ...f, ...v.clean })); setStep(2);
  };
  return (
    <div style={{ minHeight:'100dvh', paddingTop:'var(--nav-h)' /* [QA 2026-12-19] was 0 on phones: the fixed nav covered the page title */, paddingBottom: mobile ? 80 : 0, background:'var(--c-shop)' }}>
      <div className="co" style={{ maxWidth:1080, margin:'0 auto', padding: mobile ? '24px 16px' : '40px 40px 80px' }}>
        <h1 style={{ fontSize: mobile ? 26 : 32, fontWeight:700, letterSpacing:'-.03em', color:'var(--shop-ink)', marginBottom:24 }}>{t('checkout')}</h1>
        {step!==3 && cart.length===0 ? (
          // [QA 2026-12-19] an empty cart cannot be ordered: without this the form submitted an order with no items
          <div data-testid="checkout-empty" style={{ textAlign:'center', padding:'var(--space-8) 0' }}>
            <p style={{ fontSize:15, color:'var(--shop-muted)', marginBottom:'var(--space-5)' }}>{t('sw3CartEmpty')}</p>
            <button type="button" className="btn-line" onClick={()=>setPage('e-shop')}>{t('browseCollection')}</button>
          </div>
        ) : step===3 ? (
          <div style={{ textAlign:'center', padding:'60px 0' }}>
            <div style={{ width:72, height:72, borderRadius:'50%', background:'var(--c-wall-sage)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 24px', fontSize:32 }}>✓</div>
            <h2 id="co-done" tabIndex={-1} style={{ fontSize:26, fontWeight:700, color:'var(--shop-ink)', marginBottom:10 }}>{t('orderPlaced')}</h2>
            {result && result.orderId && <p style={{ fontSize:14, marginBottom:8 }}>{checkoutMsg('orderRef', lang)}: <bdi dir="ltr">{String(result.orderId).slice(0, 40)}</bdi></p>}
            {result && result.total != null && <p style={{ fontSize:14, fontWeight:600, marginBottom:8 }}>{checkoutMsg('confirmedTotal', lang)}: {fmt(result.total)}</p>}
            <p style={{ color:'var(--shop-muted)', fontSize:15, marginBottom:32 }}>{t('swContactConfirm24')}</p>
            <button type="button" className="btn" onClick={()=>setPage('home')} style={{ borderRadius:'var(--radius-lg)' }}>{t('backHome')}</button>
          </div>
        ) : (
          <div style={{ display: mobile ? 'flex' : 'grid', flexDirection: mobile ? 'column' : undefined, gridTemplateColumns: mobile ? undefined : 'minmax(0,1fr) 400px', gap:mobile?16:48, alignItems:'start' }}>
            {/* Order summary — show first on mobile */}
            <div style={{ background:'var(--c-wall-plain)', borderRadius:'var(--radius-xl)', padding:mobile?20:28, order: mobile ? -1 : 1 }}>
              <div style={{ fontSize:'var(--fs-md)', fontWeight:600, color:'var(--shop-ink)', marginBottom:14 }}>{t('summary')}</div>
              <ul className="cart__lines co-lines">{groupCart(cart).map(({ key, item, qty }) => { const cut = cutOf(item); const room = roomOf(item); return (
                <li key={key}>
                  <span className="cart__img" style={{ '--wall': `var(--c-wall-${(room && room.wall) || 'plain'})` }}>{(cut || item.image_url) && <img src={cut || item.image_url} alt="" data-cut={cut ? '' : undefined} />}</span>
                  <div className="cart__what"><b>{nameOf(item, lang === 'ar' ? 1 : 0)}</b><span>× {qty}</span></div>
                  <span className="cart__price">{fmt((Number(item.price) || 0) * qty)}</span>
                </li>); })}</ul>
              {bal && bal.enabled && bal.points > 0 && maxDiscount > 0 && (
                <label style={{ display:'flex', alignItems:'center', gap:8, margin:'6px 0 10px', cursor:'pointer', fontSize:13, color:'var(--shop-ink)' }}>
                  <input type="checkbox" checked={useRedeem} onChange={e=>setUseRedeem(e.target.checked)} />
                  <span>{lang==='ar' ? ('استخدم '+bal.points+' نقطة (خصم '+fmt(maxDiscount)+')') : ('Use '+bal.points+' points (−'+fmt(maxDiscount)+')')}</span>
                </label>
              )}
              {discount > 0 && (
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, color:'var(--clay-deep)', fontSize:14, fontWeight:600 }}>
                  <span>{lang==='ar' ? 'خصم النقاط' : 'Points discount'}</span><span>−{fmt(discount)}</span>
                </div>
              )}
              <div style={{ margin:'6px 0 10px' }}>
                {coupon ? (
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:14, fontWeight:600, color:'var(--clay-deep)' }}>
                    <span>{lang==='ar' ? 'رمز الخصم' : 'Coupon'} <bdi dir="ltr">{coupon.code}</bdi> <button type="button" onClick={removeCoupon} style={{ background:'none', border:0, color:'var(--shop-muted)', cursor:'pointer', fontSize:12, textDecoration:'underline' }}>{lang==='ar' ? 'إزالة' : 'Remove'}</button></span>
                    <span>−{fmt(couponDiscount)}</span>
                  </div>
                ) : (
                  <div style={{ display:'flex', gap:8 }}>
                    <input aria-label={lang==='ar' ? 'رمز الخصم' : 'Coupon code'} dir="ltr" value={couponIn} onChange={e=>{ setCouponIn(e.target.value); setCouponErr(''); }} placeholder={lang==='ar' ? 'رمز الخصم' : 'Coupon code'} style={{ flex:1, minWidth:0, padding:'8px 10px', border:'1px solid var(--shop-line)', borderRadius:'var(--radius-md)', fontSize:14 }} />
                    <button type="button" className="btn" disabled={couponBusy || !couponIn.trim()} onClick={applyCoupon} style={{ borderRadius:'var(--radius-lg)' }}>{couponBusy ? '…' : (lang==='ar' ? 'تطبيق' : 'Apply')}</button>
                  </div>
                )}
                {couponErr && <div role="alert" style={{ color:'var(--danger)', fontSize:12, marginTop:6 }}>{couponErr}</div>}
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', paddingTop:4 }}>
                <span style={{ fontSize:16, fontWeight:700 }}>{checkoutMsg('estimatedTotal', lang)}</span>
                <span style={{ fontSize:20, fontWeight:700, color:'var(--clay)' }}>{fmt(payable)}</span>
              </div>
              <div className="form-note" style={{ marginTop:6 }}>{checkoutMsg('estimateNote', lang)}</div>
              {user && <div style={{ fontSize:12, color:'var(--shop-muted)', marginTop:8 }}>+{Math.floor(payable*10)} {t('swCoLoyaltyPts')}</div>}
            </div>
            <div>
              {step===1&&<>
                <div style={{ fontSize:'var(--fs-md)', fontWeight:600, color:'var(--shop-ink)', marginBottom:20 }}>{t('swCoStep1')}</div>
                <div style={{ display:'grid', gridTemplateColumns: mobile ? '1fr' : '1fr 1fr', gap:12, marginBottom:12 }}>
                  {[[t('swCoFullName'),'name','text','name'],[t('swCoEmail'),'email','email','email'],[t('swCoPhone'),'phone','tel','tel'],[t('swCoCity'),'city','text','address-level2']].map(([label,key,type,ac])=>(
                    <Field key={key} id={'co-'+key} hideLabel={false} labelStyle={{ fontSize:13, fontWeight:500, color:'var(--shop-muted)', display:'block', marginBottom:6 }} label={label} required={key==='name'||key==='email'} error={errs[key]} className="inp" type={type} inputMode={type==='tel'?'tel':type==='email'?'email':undefined} autoComplete={ac} maxLength={key==='email'?254:key==='phone'?20:key==='city'?80:120} value={form[key]} onChange={e=>setForm(p=>({...p,[key]:e.target.value}))} />
                  ))}
                  <Field id="co-address" wrapStyle={{ gridColumn: mobile ? '1' : 'span 2' }} hideLabel={false} labelStyle={{ fontSize:13, fontWeight:500, color:'var(--shop-muted)', display:'block', marginBottom:6 }} label={t('swCoAddress')} error={errs.address} className="inp" autoComplete="street-address" maxLength={300} value={form.address} onChange={e=>setForm(p=>({...p,address:e.target.value}))} />
                </div>
                <Honeypot value={hp} onChange={setHp} />
                <FormNotice kind="order" lang={lang} style={{ marginBottom:12 }} />
                <div aria-live="polite" role="status">{placeErr && <div className="form-banner form-banner--err" role="alert" style={{ marginBottom:12 }}>{placeErr}</div>}</div>
                <button type="button" className="btn" onClick={goStep2} style={{ borderRadius:'var(--radius-md)' }}>{t('swCoContinue')}</button>
              </>}
              {step===2&&<>
                <div style={{ fontSize:'var(--fs-md)', fontWeight:600, color:'var(--shop-ink)', marginBottom:20 }}>{t('swCoStep2')}</div>
                <div style={{ display:'flex', gap:8, marginBottom:16 }}>
                  {[['Card',t('swCoCard')],['Bank Transfer',t('swCoBankTransfer')],['Cash',t('swCoCash')],['Cheque',t('swCoCheque')]].map(([p,plabel])=>(
                    <button type="button" key={p} onClick={()=>{ setForm(f=>({...f,payment:p})); setMonths(0); }} style={{ flex:1, padding:'12px 8px', borderRadius:'var(--radius-md)', border:`1.5px solid ${form.payment===p&&months===0?'var(--clay)':'var(--shop-line)'}`, background:form.payment===p&&months===0?'rgba(168,75,41,.08)':'var(--c-shop)', color:form.payment===p&&months===0?'var(--clay)':'var(--shop-ink-2)', fontSize:13, cursor:'pointer', fontWeight:form.payment===p&&months===0?500:400, transition:'all .15s' }}>{plabel}</button>
                  ))}
                </div>
                {form.payment==='Card' && months===0 && (
                  <div style={{ marginBottom:16, background:'rgba(168,75,41,.06)', border:'1px solid rgba(168,75,41,.22)', borderRadius:'var(--radius-md)', padding:'11px 13px', fontSize:12.5, color:'var(--shop-ink-2)', lineHeight:1.6 }}>
                    {t('swCoCardNote')}
                  </div>
                )}
                {instEnabled && (
                  <div style={{ marginBottom:16 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:'var(--shop-ink)', marginBottom:8 }}>{t('swCheckoutSplit')}</div>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                      {plans.map(m=>(
                        <button type="button" key={m} onClick={()=>setMonths(months===m?0:m)} style={{ padding:'10px 14px', borderRadius:'var(--radius-md)', border:`1.5px solid ${months===m?'var(--clay)':'var(--shop-line)'}`, background:months===m?'rgba(168,75,41,.08)':'var(--c-shop)', cursor:'pointer', textAlign:'left' }}>
                          <div style={{ fontSize:14, fontWeight:700, color:months===m?'var(--clay)':'var(--shop-ink)' }}>{m} {t('swCoMonths')}</div>
                          <div style={{ fontSize:12, color:'var(--shop-muted)' }}>{formatBHD(payable/m, CMS_LANG)}{CMS_LANG==='ar' ? '/شهر' : '/mo'}</div>
                        </button>
                      ))}
                    </div>
                    {months>0 && <div style={{ marginTop:10, fontSize:13, color:'var(--ok)', fontWeight:600 }}>✓ {months} {t('swCoInstConfirmPre')} {monthly.toFixed(2)} {t('swCoInstConfirmPost')}</div>}
                  </div>
                )}
                <textarea className="inp" rows={3} maxLength={1000} placeholder={t('swCoNotes')} aria-label={t('swCoNotesAria')} value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} style={{ resize:'vertical', marginBottom:16 }} />
                <FormStatus offline={sub.offline} slow={sub.slow} error={placeErr} lang={lang} t={(k)=>vmsg(k, lang)} />
                <div style={{ display:'flex', gap:10, marginTop:placeErr?12:0 }}>
                  <button type="button" className="btn-secondary" onClick={()=>setStep(1)} disabled={placing} style={{ borderRadius:'var(--radius-md)' }}>{t('swCoBack')}</button>
                  <button type="button" className="btn" onClick={place} disabled={placing} aria-busy={placing} style={{ flex:1, borderRadius:'var(--radius-md)', opacity: placing ? 0.6 : 1, cursor: placing ? 'not-allowed' : 'pointer' }}>{placing ? t('swCoPlacing') : t('swCoPlaceOrder')}</button>
                </div>
              </>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export { CheckoutPage };
