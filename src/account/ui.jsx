// The small shared parts of the account page. `x` is what the page hands to every tab (language, the member, the lists and how to reload one).
import { useState } from 'react';
import { ModalPanel } from '../a11y/dialog';
import { Icon } from '../design/Icon';
import * as acct from './api';
import { statusWord, STEPS, toneOf } from './texts';

export const Pill = ({ x, s, w }) => { const v = w || statusWord(s, x.L); return v ? <span className="ac-pill" data-tone={toneOf(s)}>{v}</span> : null; };
export const Empty = ({ h, p, children }) => <div className="ac-empty"><h3>{h}</h3>{p && <p>{p}</p>}{children && <div className="ac-row">{children}</div>}</div>;
/** a list that is loading, failed (with a way to try again) or here */
export const Wait = ({ x, k, children }) => (x.data[k] === undefined ? <p className="ac-wait" role="status">{x.t('loading')}</p>
  : x.data[k] === null ? <div className="ac-empty" role="alert"><p>{x.t('failed')}</p><button type="button" className="btn-line" onClick={() => x.reload(k)}>{x.t('retry')}</button></div> : children(x.data[k]));
export const Steps = ({ x, n, done }) => <ol className="ac-steps" style={{ '--n': STEPS.length }}>{STEPS.map((w, i) => <li key={w[0]} data-s={i < n || done ? 'done' : i === n ? 'now' : undefined} aria-current={i === n && !done ? 'step' : undefined}><i /><span>{w[x.L]}</span></li>)}</ol>;
export const Sheet = ({ x, title, onClose, children, wide }) => (
  <div className="ac-veil" dir={x.dir} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><ModalPanel labelledBy="ac-sh" onClose={onClose} className={'ac-sheet' + (wide ? ' ac-sheet--wide' : '')}>
    <header className="ac-sheet__h"><h2 id="ac-sh">{title}</h2><button type="button" className="ac-x" onClick={onClose} aria-label={x.t('close')}><Icon name="close" /></button></header>{children}
  </ModalPanel></div>);
/** one row of a list that opens something */
export const Row = ({ icon, h, p, e, onClick, ...r }) => <li><button type="button" className="ac-go" onClick={onClick} {...r}>{icon && <Icon name={icon} />}<span><b>{h}</b>{p && <small>{p}</small>}</span>{e}<Icon name="chevron" className="ac-chev" /></button></li>;
/** a list that starts short */
export function Short({ x, list, n = 5, children }) {
  const [all, setAll] = useState(false); return <>{children(all ? list : list.slice(0, n))}{list.length > n && <button type="button" className="ac-link" onClick={() => setAll(a => !a)}>{x.t(all ? 'less' : 'more')}</button>}</>;
}
export const why = (x, e) => (e && (e.__kind === 'rate' || /rate_limited/.test(e.message)) ? x.t('tooMany') : e && e.message === 'input' ? x.t('short') : x.t('notSent'));
/** a button that sends one sentence to the team and answers with the reference: a payment link, a renewed quotation */
export function Ask({ x, label, ok, text, type = 'INQ', className = 'btn' }) {
  const [s, set] = useState(null);
  if (s && s.ref) return <p className="ac-ok" role="status">{ok} <bdi dir="ltr">{s.ref}</bdi></p>;
  const go = async () => { set({ busy: true }); try { const r = await acct.sendRequest(x.user, { type, text }); set({ ref: r.id || '✓' }); x.reload('requests'); } catch (e) { set({ err: why(x, e) }); } };
  return <><button type="button" className={className} disabled={!!(s && s.busy)} onClick={go}>{s && s.busy ? x.t('sending') : label}</button>{s && s.err && <p className="field-error" role="alert">{s.err}</p>}</>;
}
