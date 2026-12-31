// The one sign-in form (site window and design studio): an e-mail, then the 6-digit code sent to it. No passwords.
// Every answer from the server becomes a plain sentence that says what to do next.
import { useEffect, useRef, useState } from 'react';
import * as acct from './api';
import { errMsg } from '../errors';
import Field, { Honeypot } from '../forms/Field';
import { isBot, validateForm, msg as vmsg } from '../forms/validate';
import Phone from '../forms/Phone';
import { joinName, splitName } from '../forms/name';
import FormNotice from '../privacy/FormNotice';
import '../design/auth.css';

const T = {
  login: ['Welcome back', 'أهلاً بعودتك'], loginS: ['We send a 6-digit code to your e-mail. No password needed.', 'نرسل رمزاً من 6 أرقام إلى بريدك الإلكتروني، ولا تحتاج إلى كلمة مرور.'],
  register: ['Create account', 'إنشاء حساب'], registerS: ['Join and earn 100 welcome points', 'انضم واحصل على 100 نقطة ترحيبية'],
  code: ['Check your e-mail', 'تحقق من بريدك الإلكتروني'], codeS: ['We sent a 6-digit code to', 'أرسلنا رمزاً من 6 أرقام إلى'],
  first: ['First name', 'الاسم الأول'], last: ['Last name', 'اسم العائلة'], email: ['E-mail', 'البريد الإلكتروني'], phone: ['Mobile', 'رقم الهاتف'], phoneH: ['Your customer number and points are kept under this number', 'رقمك كعميل ونقاطك محفوظة على هذا الرقم'], otp: ['6-digit code', 'الرمز المكوّن من 6 أرقام'],
  wait: ['One moment', 'لحظة من فضلك'], send: ['Send me the code', 'أرسل لي الرمز'], join: ['Create account', 'إنشاء حساب'], enter: ['Sign in', 'تسجيل الدخول'], again: ['Send a new code', 'إرسال رمز جديد'], in: ['New code in', 'رمز جديد بعد'], sec: ['s', 'ث'], sent: ['A new code is on its way', 'الرمز الجديد في الطريق إليك'],
  toRegister: ['New here? Create an account', 'عميل جديد؟ أنشئ حساباً'], toLogin: ['I have an account', 'لدي حساب'], other: ['Use another e-mail', 'استخدم بريداً آخر'],
  no_account: ['There is no account with this e-mail yet.', 'لا يوجد حساب بهذا البريد الإلكتروني بعد.'], badCode: ['This code is not right or has expired. Check it, or ask for a new one.', 'الرمز غير صحيح أو انتهت صلاحيته. تحقق منه أو اطلب رمزاً جديداً.'],
  rate: ['Too many codes were asked for. Wait a little, then try again.', 'طُلبت رموز كثيرة. انتظر قليلاً ثم حاول مرة أخرى.'], mail: ['The code could not be sent now. Try again shortly, or call us on 17555095.', 'تعذّر إرسال الرمز الآن. حاول بعد قليل، أو اتصل بنا على 17555095.'],
  off: ['This account cannot be opened here. Please call us on 17555095.', 'لا يمكن فتح هذا الحساب هنا. يرجى الاتصال بنا على 17555095.'], staff: ['This e-mail belongs to a staff account. Use Bonsai instead.', 'هذا البريد لحساب موظف. استخدم بونساي.'],
};
/** the server's answer -> the sentence to show; null = the site's general messages */
export function reason(e) {
  const m = (String((e && e.code) || '') + ' ' + String((e && e.message) || '')).toLowerCase();
  if (e && e.__kind === 'network') return null;
  if (/no_account/.test(m)) return 'no_account'; if (/staff_account|vendor_account/.test(m)) return 'staff';
  if (/account_closed|already_linked|ambiguous|disabled|blocked/.test(m)) return 'off'; if (/otp_expired|token has expired|invalid.*(token|otp|code)/.test(m)) return 'badCode';
  if (/\brate|rate_limited|over_.*limit|too many/.test(m)) return 'rate'; if (/^mail\b/.test(m)) return 'mail';
  return null;
}
const digits = s => String(s || '').replace(/[\u0660-\u0669]/g, x => x.charCodeAt(0) - 0x660).replace(/\D/g, '');

export default function SignInForm({ mode, setMode, lang, prefill, onName, onDone, note }) {
  const L = lang === 'ar' ? 1 : 0, t = k => T[k][L];
  const [f, setF] = useState({ first: splitName(prefill && prefill.name)[0], last: splitName(prefill && prefill.name)[1], email: (prefill && prefill.email) || '', phone: (prefill && prefill.phone) || '', otp: '' });
  const [step, setStep] = useState('form'), [busy, setBusy] = useState(false), [errs, setErrs] = useState({}), [bad, setBad] = useState(null), [ok, setOk] = useState(''), [hp, setHp] = useState(''), [left, setLeft] = useState(0);
  const lock = useRef(false), at = step === 'code' ? 'code' : mode, mail = f.email.trim().toLowerCase();
  useEffect(() => { if (!left) return undefined; const id = setTimeout(() => setLeft(n => n - 1), 1000); return () => clearTimeout(id); }, [left]);
  const look = id => setTimeout(() => { const el = document.getElementById('auth-' + id); if (el) el.focus(); }, 0);
  const set = k => e => { const v = e.target.value; setF(p => ({ ...p, [k]: v })); if ((k === 'first' || k === 'last') && onName) onName(k === 'first' ? joinName(v, f.last) : joinName(f.first, v)); if (errs[k]) setErrs(p => ({ ...p, [k]: undefined })); };
  const to = m => { setMode(m); setStep('form'); setErrs({}); setBad(null); setOk(''); };
  const run = async job => {
    if (lock.current) return; setBad(null); setOk('');
    if (!navigator.onLine) { setBad({ text: vmsg('offline', lang) }); return; }
    lock.current = true; setBusy(true); try { await job(); } catch (e) { const k = reason(e); setBad({ k, text: k ? t(k) : errMsg(e).text }); if (k === 'badCode') look('otp'); } finally { lock.current = false; setBusy(false); }
  };
  const code = async () => { await acct.sendCode(mail); setF(p => ({ ...p, otp: '' })); setLeft(60); setStep('code'); look('otp'); };
  const enter = otp => run(async () => { await acct.verifyCode(mail, otp, joinName(f.first, f.last) || undefined); await onDone(mode === 'register'); });
  const submit = e => {
    e.preventDefault(); if (isBot(hp)) return;     // bots fill the hidden field: send nothing
    const need = at === 'code' ? { otp: { type: 'text', required: true, max: 20 } } : { ...(at === 'register' ? { first: { type: 'name', required: true }, last: { type: 'name', required: true } } : {}), email: { type: 'email', required: true }, ...(at === 'register' ? { phone: { type: 'phone', required: true } } : {}) };
    const v = validateForm(f, need, lang); setErrs(v.errors); if (!v.ok) { setBad({ text: vmsg('fix', lang) }); look(v.first); return; }
    if (at === 'code') enter(digits(f.otp)); else run(async () => { if (at === 'register') await acct.join({ name: joinName(v.clean.first, v.clean.last), email: mail, phone: v.clean.phone }); await code(); });
  };
  const typed = e => { const v = e.target.value; setF(p => ({ ...p, otp: v })); if (digits(v).length === 6 && digits(f.otp).length !== 6) enter(digits(v)); };   // the sixth digit is enough
  const link = (k, on, soft) => <button type="button" className="au__link" data-soft={soft || undefined} onClick={on}>{t(k)}</button>;
  return (<>
    <header><h2 id="auth-title">{t(at)}</h2><p>{at === 'code' ? <>{t('codeS')} <bdi dir="ltr">{mail}</bdi></> : note || t(at + 'S')}</p></header>
    <form noValidate className="au__fields" onSubmit={submit}>
      {at === 'register' && <div className="au__two"><Field id="auth-first" label={t('first')} required error={errs.first} autoComplete="given-name" maxLength={60} value={f.first} onChange={set('first')} /><Field id="auth-last" label={t('last')} required error={errs.last} autoComplete="family-name" maxLength={60} value={f.last} onChange={set('last')} /></div>}
      {at !== 'code' && <Field id="auth-email" label={t('email')} required error={errs.email} type="email" inputMode="email" autoComplete="email" maxLength={254} value={f.email} onChange={set('email')} dir="ltr" autoCapitalize="none" autoCorrect="off" />}
      {at === 'register' && <><Phone id="auth-phone" lang={lang} label={t('phone')} hint={t('phoneH')} required error={errs.phone} value={f.phone} onChange={set('phone')} /><Honeypot value={hp} onChange={setHp} /><FormNotice kind="account" lang={lang} /></>}
      {at === 'code' && <Field id="auth-otp" className="au-otp" label={t('otp')} required error={errs.otp} inputMode="numeric" autoComplete="one-time-code" maxLength={12} value={f.otp} onChange={typed} dir="ltr" />}
      <div aria-live="polite" role="status">{bad && <div className="form-banner form-banner--err" role="alert">{bad.text}{bad.k === 'no_account' && link('join', () => to('register'))}</div>}{ok && <p className="au__note">{ok}</p>}</div>
      <button type="submit" className="btn" disabled={busy} aria-busy={busy}>{busy ? t('wait') : t(at === 'code' ? 'enter' : 'send')}</button>
    </form>
    <div className="au__more">
      {at === 'login' && link('toRegister', () => to('register'))}{at === 'register' && link('toLogin', () => to('login'))}
      {at === 'code' && <>{left ? <span className="au__left">{t('in')} <bdi dir="ltr">{left}</bdi> {t('sec')}</span> : link('again', () => run(async () => { await code(); setOk(t('sent')); }))}{link('other', () => to(mode), true)}</>}
    </div>
  </>);
}
