// Me: name and contact, saved addresses, language, sign out.
import { useState } from 'react';
import { handleError } from '../errors';
import Field from '../forms/Field';
import { validateForm } from '../forms/validate';
import * as acct from './api';
import { Sheet, Wait, why } from './ui';

function Address({ x, a, onClose }) {
  const { t } = x, [v, set] = useState({ id: a.id, label: a.label || t('aHome'), line1: a.line1 || '', area: a.area || '', is_default: a.is_default }), [s, setS] = useState({}), put = (k, y) => { set(p => ({ ...p, [k]: y })); setS({}); };
  const run = async (f, e) => { if (e) e.preventDefault(); if (s.busy) return; if (e && !v.line1.trim()) { setS({ err: t('vWhereP') }); return; } setS({ busy: true }); try { await f(); x.reload('addresses'); onClose(); } catch (er) { setS({ err: why(x, er) }); } };
  return (<Sheet x={x} title={t(a.id ? 'addr' : 'addAddr')} onClose={onClose}><form className="ac-form" noValidate onSubmit={e => run(() => acct.saveAddress(v), e)}>
    <Field id="ac-al" label={t('aLabel')} maxLength={60} value={v.label} onChange={e => put('label', e.target.value)} />
    <Field id="ac-a1" label={t('aLine')} required error={s.err} maxLength={300} autoComplete="street-address" value={v.line1} onChange={e => put('line1', e.target.value)} />
    <Field id="ac-aa" label={t('aArea')} maxLength={120} value={v.area} onChange={e => put('area', e.target.value)} />
    <div className="ac-row"><button type="submit" className="btn" disabled={!!s.busy}>{t('save')}</button>
      {a.id && (s.sure ? <><span>{t('delQ')}</span><button type="button" className="ac-link" data-danger="" onClick={() => run(() => acct.deleteAddress(a.id))}>{t('del')}</button><button type="button" className="ac-link" data-soft="" onClick={() => setS({})}>{t('cancel')}</button></> : <button type="button" className="ac-link" data-soft="" onClick={() => setS({ sure: true })}>{t('del')}</button>)}</div>
  </form></Sheet>);
}

export default function Me({ x }) {
  const { t, user, lang, toast } = x, [form, setForm] = useState({ name: user.name || '' }), [errs, setErrs] = useState({}), [busy, setBusy] = useState(false), [edit, setEdit] = useState(null);
  const save = async e => {
    e.preventDefault(); const v = validateForm(form, { name: { type: 'name', required: true } }, lang); setErrs(v.errors); if (!v.ok || busy) return; setBusy(true);
    try { const r = await acct.updateProfile(user, { name: v.clean.name }); if (r && r.ok === false) throw new Error(r.error || 'failed'); x.rename(v.clean.name); toast(t('saved'), 'success'); } catch (er) { handleError(er, { toast, ctx: { action: 'saveProfile' } }); } finally { setBusy(false); }
  };
  return (<>
    <h1>{t('me')}</h1>
    <form className="ac-form" noValidate onSubmit={save}>
      <Field id="ac-name" label={t('name')} required error={errs.name} autoComplete="name" maxLength={120} value={form.name} onChange={e => setForm({ name: e.target.value })} />
      {user.phone ? <Field id="ac-phone" label={t('phone')} hint={t('fixed')} value={user.phone} readOnly dir="ltr" /> : null}
      <Field id="ac-email" label={t('email')} hint={t('fixed')} value={user.email || ''} readOnly dir="ltr" />
      <div className="ac-row"><button type="submit" className="btn" disabled={busy || form.name.trim() === (user.name || '')} aria-busy={busy}>{t('save')}</button></div>
    </form>
    <h2>{t('addr')}</h2>
    <Wait x={x} k="addresses">{l => <>{l.length ? <ul className="ac-list">{l.map(a => <li key={a.id}><span>{a.label || t('aHome')}<small>{[a.line1, a.area, a.city].filter(Boolean).join(', ')}</small></span><button type="button" className="ac-link" onClick={() => setEdit(a)}>{t('look')}</button></li>)}</ul> : <p>{t('noAddr')}</p>}<button type="button" className="btn-line ac-add" onClick={() => setEdit({ is_default: !l.length })}>{t('addAddr')}</button></>}</Wait>
    <h2>{t('language')}</h2><div className="ac-row"><button type="button" className="btn-line" lang={x.L ? 'en' : 'ar'} onClick={() => x.setLang(x.L ? 'en' : 'ar')}>{t('other')}</button></div>
    <div className="ac-row ac-end"><button type="button" className="ac-link" data-soft="" onClick={x.signOut}>{t('out')}</button></div>
    {edit && <Address x={x} a={edit} onClose={() => setEdit(null)} />}
  </>);
}
