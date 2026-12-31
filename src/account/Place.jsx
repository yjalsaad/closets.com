// One address: "Use my location" fills what it can, the person corrects it. Used for a saved address and for a visit.
import { useState } from 'react';
import { Icon } from '../design/Icon';
import Field from '../forms/Field';
import { locate } from './address';

/** v = { flat, building, road, block, area, more, lat, lng }; put(patch) */
export default function Place({ x, v, put, err, id = 'ac' }) {
  const { t, L } = x, [s, set] = useState({}), pin = v.lat != null && v.lng != null;
  const find = async () => { if (s.busy) return; set({ busy: true });
    try { const r = await locate(L ? 'ar' : 'en'), w = r.words || {}, take = {}; ['building', 'road', 'block', 'area', 'more'].forEach(k => { if (w[k]) take[k] = w[k]; }); put({ ...take, lat: r.rough ? null : r.lat, lng: r.rough ? null : r.lng }); set({ ok: r.rough ? 'locRough' : take.area || take.road || take.block ? 'locOk' : 'locPin', map: !!r.words }); }
    catch (e) { set({ bad: e.message === 'denied' ? 'locNo' : 'locFail' }); } };
  const f = (k, label, p) => <Field id={`${id}-${k}`} label={t(label)} maxLength={12} inputMode="numeric" value={v[k] || ''} onChange={e => put({ [k]: e.target.value })} {...p} />;
  return (<div className="ac-place">
    <button type="button" className="btn-line ac-loc" disabled={!!s.busy} aria-busy={!!s.busy} onClick={find}><Icon name="pin" />{t(s.busy ? 'locBusy' : pin ? 'locAgain' : 'loc')}</button>
    <div role="status" aria-live="polite">{s.ok ? <p className="ac-calm"><Icon name="check" />{t(s.ok)}</p> : s.bad ? <p className="field-error">{t(s.bad)}</p> : !pin && <p className="field-hint">{t('locP')}</p>}</div>
    {pin && <p className="ac-pin"><span>{t('pinned')}</span><a className="ac-link" href={`https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}`} target="_blank" rel="noreferrer noopener">{t('onMap')}</a><button type="button" className="ac-link" data-soft="" onClick={() => { put({ lat: null, lng: null }); set({}); }}>{t('del')}</button></p>}
    <div className="ac-two">{f('building', 'aBldg', { required: true, error: err })}{f('flat', 'aFlat', { inputMode: 'text' })}{f('road', 'aRoad')}{f('block', 'aBlock')}</div>
    <Field id={`${id}-area`} label={t('aArea')} maxLength={120} autoComplete="address-level2" value={v.area || ''} onChange={e => put({ area: e.target.value })} />
    <Field id={`${id}-more`} label={t('aMore')} maxLength={160} value={v.more || ''} onChange={e => put({ more: e.target.value })} />
    {s.map && <p className="field-hint">{t('mapBy')} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener">OpenStreetMap</a></p>}
  </div>);
}
