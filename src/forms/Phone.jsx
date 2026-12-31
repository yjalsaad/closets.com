// A mobile number with the flag and code of its country in front. The country is chosen by itself: from the phone's clock, or from the number as soon as
// it starts with + or 00 (also when the browser fills it in). A tap on the flag opens the phone's own list. Used like <Field>: value, onChange(e), error, hint.
import { useState } from 'react';
import { normalizePhone } from './validate';
import { codeOf, COUNTRIES, flag, here, join, nameOf, readPlus } from './countries';

const G = COUNTRIES.slice(0, 6);
export default function Phone({ id, label, value = '', onChange, lang = 'en', error, hint, required, readOnly, style, className, ...rest }) {
  const v = normalizePhone(value), [pick, setPick] = useState(null), got = readPlus(v, pick), iso = got ? got.iso : v && !pick ? 'BH' : pick || here();
  const shown = got ? got.rest : v.replace(/^\+/, ''), emit = x => onChange && onChange({ target: { value: x, name: rest.name } }), L = lang === 'ar' ? 1 : 0;
  const typed = e => { const s = normalizePhone(e.target.value), p = readPlus(s, iso);
    if (/^\+/.test(s)) { if (p && p.rest) { setPick(p.iso); emit(join(p.iso, p.rest)); } else emit(s); return; }
    if (/^973\d{8}$/.test(s)) { setPick('BH'); emit(s.slice(3)); return; }
    setPick(iso); const d = s.replace(/\D/g, ''); if (s && !d) { emit(s); return; }   // letters: keep them, the form says what is wrong
    emit(d === '0' && iso !== 'BH' ? '+' + codeOf(iso) + d : join(iso, d)); };
  const country = e => { const to = e.target.value; setPick(to); emit(join(to, shown)); };
  const by = [error ? id + '-err' : null, hint ? id + '-hint' : null].filter(Boolean).join(' ') || undefined, half = got && !got.rest, opts = l => l.map(c => <option key={c.iso} value={c.iso}>{`${flag(c.iso)} ${nameOf(c.iso, lang)} +${c.code}`}</option>);
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{String(label).replace(/\s*\*\s*$/, '')}{required ? <span aria-hidden="true" className="req"> *</span> : null}</label>
      <div className="phone" dir="ltr" data-fixed={readOnly || undefined}>
        <span className="phone__c"><b aria-hidden="true">{flag(iso)}</b><span>+{codeOf(iso)}</span>
          {!readOnly && <label htmlFor={id + '-c'} className="sr-only">{L ? 'الدولة' : 'Country'}</label>}{!readOnly && <select id={id + '-c'} value={iso} onChange={country}><optgroup label={L ? 'الخليج' : 'Gulf'}>{opts(G)}</optgroup><optgroup label={L ? 'دول أخرى' : 'Other countries'}>{opts(COUNTRIES.slice(6).map(c => [nameOf(c.iso, lang), c]).sort((a, b) => a[0].localeCompare(b[0], lang)).map(x => x[1]))}</optgroup></select>}</span>
        <input {...rest} id={id} className={'inp' + (className && className !== 'inp' ? ' ' + className : '')} style={style} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} readOnly={readOnly} dir="ltr" value={half ? v : /^\+/.test(v) && !got ? v : shown} onChange={typed}
          placeholder={undefined} aria-invalid={error ? 'true' : undefined} aria-describedby={by} aria-required={required ? 'true' : undefined} />
      </div>
      {hint ? <div id={id + '-hint'} className="field-hint">{hint}</div> : null}
      {error ? <div id={id + '-err'} className="field-error" role="alert">{error}</div> : null}
    </div>
  );
}
