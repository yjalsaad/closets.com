// Me: name and contact, saved addresses, language, sign out.
import { useState } from 'react';
import { handleError } from '../errors';
import Field from '../forms/Field';
import { joinName, splitName } from '../forms/name';
import Phone from '../forms/Phone';
import { validateForm } from '../forms/validate';
import * as acct from './api';
import Place from './Place';
import { lineIn, readLine, writeLine } from './address';
import { Sheet, Wait, why } from './ui';

function Address({ x, a, onClose }) {
  const { t } = x, [v, set] = useState({ ...readLine(a.line1), label: a.label || t('aHome'), area: a.area || '', lat: a.lat ?? null, lng: a.lng ?? null }), [s, setS] = useState({}), put = p => { set(o => ({ ...o, ...p })); setS({}); };
  const run = async (f, e) => { if (e) e.preventDefault(); if (s.busy) return; if (e && !String(v.building).trim() && !v.more.trim()) { setS({ err: t('aNeed') }); const el = document.getElementById('ac-building'); if (el) el.focus(); return; } setS({ busy: true }); try { await f(); x.reload('addresses'); onClose(); } catch (er) { setS({ all: why(x, er) }); } };
  return (<Sheet x={x} title={t(a.id ? 'addr' : 'addAddr')} onClose={onClose}><form className="ac-form" noValidate onSubmit={e => run(() => acct.saveAddress({ ...a, label: v.label, line1: writeLine(v), area: v.area, lat: v.lat, lng: v.lng }), e)}>
    <Place x={x} v={v} put={put} err={s.err} />
    <Field id="ac-al" label={t('aLabel')} maxLength={60} value={v.label} onChange={e => put({ label: e.target.value })} />
    {s.all && <p className="field-error" role="alert">{s.all}</p>}
    <div className="ac-row"><button type="submit" className="btn" disabled={!!s.busy}>{t('save')}</button>
      {a.id && (s.sure ? <><span>{t('delQ')}</span><button type="button" className="ac-link" data-danger="" onClick={() => run(() => acct.deleteAddress(a.id))}>{t('del')}</button><button type="button" className="ac-link" data-soft="" onClick={() => setS({})}>{t('cancel')}</button></> : <button type="button" className="ac-link" data-soft="" onClick={() => setS({ sure: true })}>{t('del')}</button>)}</div>
  </form></Sheet>);
}

export default function Me({ x }) {
  const { t, user, lang, toast } = x, [form, setForm] = useState(() => { const [first, last] = splitName(user.name); return { first, last }; }), full = joinName(form.first, form.last), put = k => e => { const v = e.target.value; setForm(p => ({ ...p, [k]: v })); setErrs({}); }, [errs, setErrs] = useState({}), [busy, setBusy] = useState(false), [edit, setEdit] = useState(null);
  const save = async e => {
    e.preventDefault(); const v = validateForm(form, { first: { type: 'name', required: true }, last: { type: 'name' } }, lang); setErrs(v.errors); if (!v.ok || busy) return; setBusy(true);
    try { const r = await acct.updateProfile(user, { name: full }); if (r && r.ok === false) throw new Error(r.error || 'failed'); x.rename(full); toast(t('saved'), 'success'); } catch (er) { handleError(er, { toast, ctx: { action: 'saveProfile' } }); } finally { setBusy(false); }
  };
  return (<>
    <h1>{t('me')}</h1>
    <form className="ac-form" noValidate onSubmit={save}>
      <div className="ac-two"><Field id="ac-first" label={t('first')} required error={errs.first} autoComplete="given-name" maxLength={60} value={form.first} onChange={put('first')} /><Field id="ac-last" label={t('last')} error={errs.last} autoComplete="family-name" maxLength={60} value={form.last} onChange={put('last')} /></div>
      {user.phone ? <Phone id="ac-phone" lang={lang} label={t('phone')} hint={t('fixed')} value={user.phone} readOnly /> : null}
      <Field id="ac-email" label={t('email')} hint={t('fixed')} value={user.email || ''} readOnly dir="ltr" />
      <div className="ac-row"><button type="submit" className="btn" disabled={busy || full === joinName(user.name)} aria-busy={busy}>{t('save')}</button></div>
    </form>
    <h2>{t('addr')}</h2>
    <Wait x={x} k="addresses">{l => <>{l.length ? <ul className="ac-list">{l.map(a => <li key={a.id}><span>{a.label || t('aHome')}<small>{lineIn(a, x.L)}</small></span><button type="button" className="ac-link" onClick={() => setEdit(a)}>{t('look')}</button></li>)}</ul> : <p>{t('noAddr')}</p>}<button type="button" className="btn-line ac-add" onClick={() => setEdit({ is_default: !l.length })}>{t('addAddr')}</button></>}</Wait>
    <h2>{t('language')}</h2><div className="ac-row"><button type="button" className="btn-line" lang={x.L ? 'en' : 'ar'} onClick={() => x.setLang(x.L ? 'en' : 'ar')}>{t('other')}</button></div>
    <div className="ac-row ac-end"><button type="button" className="ac-link" data-soft="" onClick={x.signOut}>{t('out')}</button></div>
    {edit && <Address x={x} a={edit} onClose={() => setEdit(null)} />}
  </>);
}
