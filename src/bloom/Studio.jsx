// "Start designing" for a catalogue product: the same 3D room and controls as the made-to-size pieces, with its own model, sizes, materials and choices.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '../App';
import { Icon } from '../design/Icon';
import { formatBHD } from '../i18n/format';
import { OPTIONS, optionText } from './catalogue';
import { Pic } from './Catalogue';
import { Pills, Size, Step, Swatch, View } from './Designer';
import { MAX_NOTE, ask, askText, eachOf } from './lines';
import { shopReady } from './live';
import { material, materialsOf } from './model';
import { asked, groupsOf, modelOf, partName, rangeOf, said, sideOf, sizeOf, slides, wear } from './parts';
import { useBag } from './store';
import { B, K } from './text';

/** the design in the address: no quantity and no note, a link is shared */
export const studioCode = a => JSON.stringify({ ...(Object.keys(a.o).length ? { o: a.o } : {}), ...(Object.keys(a.s).length ? { s: a.s } : {}), ...(a.m ? { m: a.m } : {}) });
export const studioRead = (p, code) => { let x = {}; try { x = JSON.parse(code || '{}') || {}; } catch (e) { /* not ours */ } return ask({ id: p.id, o: x.o, s: x.s, m: x.m, q: 1 }); };

export default function Studio({ p, a, set, L, lang, saved, onSave, onAdd, onUpdate, onBack }) {
  const md = useMemo(() => modelOf(p), [p]), [seen, setSeen] = useState(null), { size, parts, full } = md, axes = slides(p), now = sizeOf(p, a.s, size), range = rangeOf(size), wide = Math.max(...size) >= 60 && !p.parts;
  const [on, setOn] = useState({ human: wide, dims: !md.set && !p.parts, things: true, open: false }), api3d = useRef(null), last = useRef(0);
  const d = { url: md.url, base: full, w: (full[0] * now[0]) / size[0], h: (full[1] * now[1]) / size[1], d: (full[2] * now[2]) / size[2], it: now, m: wear(md, a.m) };
  const put = x => set(ask({ ...a, ...x })), measure = (k, v) => { const s = { ...a.s }; if (v === size[sideOf(k)]) delete s[k]; else s[k] = v; put({ s }); }, dress = (k, id) => { const m = { ...a.m }; if (id) m[k] = id; else delete m[k]; put({ m, o: said(p, a.o, m) }); };
  const code = JSON.stringify([d.url, now, a.m]), text = askText(a), lines = useMemo(() => [{ ask: JSON.parse(text.slice(4)), key: text }], [text]), known = useBag(lines, 350), local = eachOf(a) * a.q;
  const price = !p.price ? null : local || !shopReady() ? local || null : known === undefined ? undefined : known && !known.open && Number(known.total) > 0 ? Number(known.total) : null; useEffect(() => { if (price) last.current = price; }, [price]);
  const flip = k => setOn(o => ({ ...o, [k]: !o[k] })), label = `${p.n[L]}, ${now.join(' × ')} ${B.cm[L]}`;
  const share = async () => { const u = `${window.location.origin}${window.location.pathname}?p=${p.id}&c=${encodeURIComponent(studioCode(a))}`; try { await navigator.clipboard.writeText(u); toast(B.copied[L], 'success'); } catch (e) { window.prompt(B.tShare[L], u); } };
  const picture = () => { if (!api3d.current) return; const x = document.createElement('a'); x.href = api3d.current.picture(); x.download = `bloom-${p.id}.png`; x.click(); };
  const go = id => { const e = document.getElementById('bl-' + id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const tool = (k, icon, n) => <button type="button" className="bl-tool" aria-pressed={on[k]} aria-label={n} title={n} onClick={() => flip(k)}><Icon name={icon} size={20} /></button>;
  const typed = p.size.filter(k => !axes.includes(k)), steps = [axes.length || typed.length ? ['size', B.step.size] : null, ['colour', K.mat], ['detail', B.step.detail], ['sum', B.step.sum]].filter(Boolean);
  return (
    <div className="bl-designer">
      <section className="bl-view" aria-label="3D">
        <button type="button" className="bl-backbtn" onClick={onBack}><Icon name="arrow" size={18} className="bl-flip" />{B.back[L]}</button>
        <View d={d} on={on} L={L} api3d={api3d} code={code} label={label} flat={<Pic p={p} eager alt={p.n[L]} />} onModel={m => { if (m) setSeen(m); }} />
        {!seen ? <p className="bl-view__wait" role="status">{K.loading[L]}</p> : seen.bad ? <div className="bl-view__flat bl-view__flat--over"><Pic p={p} eager alt={p.n[L]} /><p>{B.no3d[L]}</p></div> : null}
        <div className="bl-tools" role="toolbar" aria-label="3D">
          <button type="button" className="bl-tool" aria-label={B.tOut[L]} title={B.tOut[L]} onClick={() => api3d.current && api3d.current.zoomBy(.85)}><Icon name="minus" size={20} /></button>
          <button type="button" className="bl-tool" aria-label={B.tIn[L]} title={B.tIn[L]} onClick={() => api3d.current && api3d.current.zoomBy(1.18)}><Icon name="plus" size={20} /></button>
          {md.set || p.parts ? null : tool('dims', 'ruler', B.tDims[L])}{md.things ? tool('things', 'layers', B.tThings[L]) : null}{md.opens ? tool('open', 'door', B.tOpen[L]) : null}{wide ? tool('human', 'user', B.tHuman[L]) : null}
          <button type="button" className="bl-tool" aria-label={B.tShare[L]} title={B.tShare[L]} onClick={share}><Icon name="share" size={20} /></button>
          <button type="button" className="bl-tool bl-tool--pic" aria-label={B.tPic[L]} title={B.tPic[L]} onClick={picture}><Icon name="download" size={20} /></button>
        </div>
      </section>
      <section className="bl-side">
        <nav className="bl-steps" aria-label={B.step.sum[L]}>{steps.map(([k, n]) => <button key={k} type="button" onClick={() => go(k)}>{n[L]}</button>)}</nav>
        <div className="bl-side__body">
          <h1 className="bl-h3">{p.n[L]}</h1>
          {axes.length || typed.length ? <fieldset id="bl-size"><legend>{B.step.size[L]}</legend>
            {axes.map(k => <Size key={k} id={'bl-' + k} label={K.dim[k][L]} value={now[sideOf(k)]} min={range[sideOf(k)][0]} max={range[sideOf(k)][1]} onChange={v => measure(k, v)} L={L} />)}
            {typed.map(k => <div key={k + (a.s[k] || '')} className="bl-f bl-f--row"><label className="bl-f__l" htmlFor={'bl-t-' + k}>{K.dim[k][L]}</label><span className="bl-num"><input id={'bl-t-' + k} inputMode="decimal" autoComplete="off" dir="ltr" defaultValue={a.s[k] || ''} onBlur={e => put({ s: { ...a.s, [k]: e.target.value } })} /><i>{B.cm[L]}</i></span></div>)}
            {p.price && p.anysize && axes.length ? <p className="bl-hint">{K.anySize[L]}</p> : null}</fieldset> : null}
          <fieldset id="bl-colour"><legend>{K.mat[L]}</legend>
            {parts.map(q => { const c = a.m && a.m[q.part], x = c && material(c); return (<div key={q.part} className="bl-f" role="group" aria-label={partName(q.part)[L]}><p className="bl-f__l">{partName(q.part)[L]}<b>{(x ? x.n : K.asPic)[L]}</b></p>
              <div className="bl-swatches"><Swatch x={{ n: K.asPic, hex: q.hex }} L={L} on={!x} onClick={() => dress(q.part)} />{materialsOf(groupsOf(q.part)).map(f => <Swatch key={f.id} x={f} L={L} on={f.id === c} onClick={() => dress(q.part, f.id)} />)}</div></div>); })}
          </fieldset>
          <fieldset id="bl-detail"><legend>{B.step.detail[L]}</legend>
            {asked(p).map(g => <Pills key={g} label={OPTIONS[g].n[L]} items={Object.keys(OPTIONS[g].v).map(v => [v, OPTIONS[g].v[v][L]])} value={a.o[g]} onChange={v => put({ o: { ...a.o, [g]: a.o[g] === v ? '' : v } })} />)}
            <Step label={(p.unit ? K.metres : K.qty)[L]} value={a.q} range={[1, 9999]} onChange={q => put({ q })} L={L} />
            <div className="bl-field"><label htmlFor="bl-note">{K.note[L]}</label><textarea id="bl-note" key={'n' + a.n} rows="3" maxLength={MAX_NOTE} placeholder={K.noteP[L]} defaultValue={a.n} onBlur={e => put({ n: e.target.value })} /></div>
          </fieldset>
          <fieldset id="bl-sum"><legend>{B.step.sum[L]}</legend>
            <dl className="bl-dl">{axes.length ? <div><dt>{B.step.size[L]}</dt><dd>{axes.map(k => `${K.dim[k][L]} ${now[sideOf(k)]}`).join(L ? '، ' : ', ')} {B.cm[L]}</dd></div> : null}
              {parts.map(q => <div key={q.part}><dt>{partName(q.part)[L]}</dt><dd>{(a.m && a.m[q.part] ? material(a.m[q.part]).n : K.asPic)[L]}</dd></div>)}{Object.keys(a.o).map(g => <div key={g}><dt>{OPTIONS[g].n[L]}</dt><dd>{optionText(g, a.o[g], L)}</dd></div>)}<div><dt>{(p.unit ? K.metres : K.qty)[L]}</dt><dd>{a.q}</dd></div></dl>
            <button type="button" className="bl-btn bl-btn--line" onClick={() => set(ask({ id: p.id }))}>{K.reset[L]}</button>
          </fieldset>
        </div>
        <div className="bl-buy">
          <p className="bl-buy__t"><span>{B.total[L]}</span><b aria-live="polite" data-wait={price === undefined || undefined} data-later={price === null || undefined}>{price === null ? K.later[L] : price === undefined && !last.current ? '…' : formatBHD(price === undefined ? last.current : price, lang)}</b></p>
          <p className="bl-hint">{(price === null ? K.laterP : K.vat)[L]}</p>
          <div className="bl-buy__b"><button type="button" className="bl-btn bl-btn--main" onClick={onUpdate || onAdd}><Icon name="bag" size={18} />{(onUpdate ? B.update : B.add)[L]}</button>
            <button type="button" className="bl-btn bl-btn--line" aria-pressed={saved} aria-label={(saved ? B.unsave : B.save)[L]} onClick={onSave}><Icon name="heart" size={18} /><span>{(saved ? B.saved : B.save)[L].split(' ')[0]}</span></button></div>
        </div>
      </section>
    </div>);
}
