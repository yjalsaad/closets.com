// The designer of one Bloom piece: 3D view on one side, choices on the other, price and actions always in reach.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '../App';
import { Icon } from '../design/Icon';
import { formatBHD } from '../i18n/format';
import Elevation from './Elevation';
import Guide, { usePhone } from './Guide';
import { B, G } from './text';
import { CELLS, GROUPS, INSIDES, PIECES, STYLES, cells, change, colRange, cycle, encode, finish, rowRange, shown, sizeText, titleOf } from './model';
import { usePrice } from './store';
import { Bar, PartPanel, TapHint, TopTools, Unit, sayIn, useHistory, useKeys } from './Tools';
import { UNITS, back, inUnit, num, say, useUnit } from './units';

/** the 3D room. `code` changes when the picture has to change; `flat` stands in when a browser cannot draw it */
export function View({ d, on, onCell, onModel, onReady, L, api3d, code, label, flat, sel = null }) {
  const u = useUnit();
  const host = useRef(null), sc = useRef(null), cb = useRef(null), last = useRef(null), [bad, setBad] = useState(false); cb.current = { onCell, onModel, onReady }; last.current = [d, { ...on, unit: B.cm[L], say: sayIn(L, u), sel }];
  useEffect(() => { let alive = true;
    import(/* webpackChunkName: "bloom-3d" */ './scene').then(m => { if (!alive || !host.current) return; sc.current = m.createScene(host.current, { onCell: i => cb.current.onCell && cb.current.onCell(i), onModel: m => cb.current.onModel && cb.current.onModel(m) }); api3d.current = sc.current; sc.current.set(...last.current); if (cb.current.onReady) cb.current.onReady(); }).catch(() => { if (!alive) return; setBad(true); if (cb.current.onReady) cb.current.onReady(); });
    return () => { alive = false; if (sc.current) sc.current.destroy(); sc.current = null; api3d.current = null; }; }, [api3d]);
  useEffect(() => { if (sc.current) sc.current.set(...last.current); }, [code, on, L, u, sel]);
  return (<div className="bl-view__stage" ref={host} role="img" aria-label={label} tabIndex={0}>
    {bad && <div className="bl-view__flat">{flat}<p>{B.no3d[L]}</p></div>}</div>);
}

export function Size({ id, label, value, min, max, onChange, L }) {
  const u = useUnit(), shown = num(value, u), [t, setT] = useState(shown); useEffect(() => { setT(shown); }, [shown]);
  const done = () => { if (t === shown) return; const n = back(t, u), v = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : value; setT(num(v, u)); if (v !== value) onChange(v); };
  return (<div className="bl-size"><label htmlFor={id + '-n'}>{label}</label>
    <input type="range" min={min} max={max} value={value} aria-label={label} aria-valuetext={say(value, L, u)} onChange={e => onChange(+e.target.value)} style={{ '--at': `${((value - min) / (max - min)) * 100}%` }} />
    <span className="bl-size__n"><button type="button" className="bl-size__b" aria-label={`${B.less[L]}: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - (max - min > 60 ? 5 : 1)))}><Icon name="minus" size={18} /></button><input id={id + '-n'} inputMode={u === 'm' || u === 'in' ? 'decimal' : 'numeric'} data-u={u} value={t} onChange={e => setT(e.target.value.replace(/[^0-9٠-٩.,٫]/g, '').slice(0, 6))} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); done(); } }} /><i>{UNITS[u][L]}</i><button type="button" className="bl-size__b" aria-label={`${B.more[L]}: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + (max - min > 60 ? 5 : 1)))}><Icon name="plus" size={18} /></button></span></div>);
}
/** a colour, or a photo of the real material */
export const Swatch = ({ x, L, on, onClick }) => <button type="button" className="bl-swatch" aria-pressed={on} aria-label={x.n[L]} title={x.n[L]} style={{ '--sw': x.img ? `center / cover url("${x.img}") ${x.hex}` : x.hex }} onClick={onClick} />;
export function Pills({ label, items, value, onChange }) {
  return (<div className="bl-f" role="group" aria-label={label}><p className="bl-f__l">{label}</p><div className="bl-pills">{items.map(([v, n]) => <button key={v} type="button" className="bl-pill" aria-pressed={v === value} onClick={() => onChange(v)}>{n}</button>)}</div></div>);
}
export function Step({ label, value, range, onChange, L }) {
  return (<div className="bl-f bl-f--row"><p className="bl-f__l">{label}</p><div className="bl-step" role="group" aria-label={label}>
    <button type="button" aria-label={`${B.less[L]}: ${label}`} disabled={value <= range[0]} onClick={() => onChange(value - 1)}><Icon name="minus" size={18} /></button><output>{value}</output>
    <button type="button" aria-label={`${B.more[L]}: ${label}`} disabled={value >= range[1]} onClick={() => onChange(value + 1)}><Icon name="plus" size={18} /></button></div></div>);
}
/** a front drawn by hand: choose what to draw, then tap the compartments. `at` has one letter for each, the upper row first */
export function Draw({ c, L, onChange }) {
  const [pen, setPen] = useState(''), names = Object.fromEntries(c.v), list = [...c.at], put = i => { const k = c.v.map(x => x[0]), next = pen || k[(k.indexOf(list[i]) + 1) % k.length]; onChange(list.map((x, j) => (j === i ? next : x)).join('')); };
  return (<div className="bl-f" role="group" aria-label={c.n[L]}><p className="bl-f__l">{c.n[L]}</p><p className="bl-hint">{B.drawP[L]}</p>
    <div className="bl-pills bl-pens">{c.v.map(([v, n]) => <button key={v} type="button" className="bl-pill" aria-pressed={pen === v} onClick={() => setPen(pen === v ? '' : v)}>{n[L]}</button>)}</div>
    <div className="bl-map bl-map--draw" dir="ltr" style={{ aspectRatio: `${c.wide} / ${c.high}`, gridTemplateColumns: `repeat(${c.cols}, 1fr)` }}>{list.map((v, i) => <button key={i} type="button" data-t={v} aria-label={`${i + 1}: ${names[v][L]}`} onClick={() => put(i)}><span>{names[v][L]}</span></button>)}</div>
    <div className="bl-pills bl-pills--all"><button type="button" className="bl-pill" disabled={!pen} onClick={() => onChange(pen.repeat(list.length))}>{B.drawAll[L]}</button></div></div>);
}
/** [BLOOM-KITCHEN-DRAW] a kitchen drawn wall by wall: tap a place on a wall, then only the choices of that place are shown under it */
export function Walls({ c, L, onDraw, onCols }) {
  const [at, setAt] = useState(null), rows = { low: c.pens.slice(0, 2).flatMap(g => g[1]), up: c.pens[2][1] }, name = (row, k) => rows[row].find(x => x[0] === row + k)[1][L], tall = k => c.tall.includes(k);
  const send = (w, row, f) => { const t = { low: w.low, up: w.up }; t[row] = [...w[row]].map(f).join(''); onDraw(`${w.id}:${t.low}_${t.up}`); };
  return (<div className="bl-f bl-walls" role="group" aria-label={c.n[L]}><p className="bl-f__l">{c.n[L]}</p><p className="bl-hint">{B.wallsP[L]}</p>
    {c.walls.map(w => { const mine = at && at.id === w.id && at.i < w.low.length ? at : null, row = mine && (tall(w.low[mine.i]) ? 'low' : mine.row), now = mine && w[row][mine.i], groups = !mine ? [] : row === 'low' ? c.pens.slice(0, 2) : [c.pens[2]];
      const cell = (r, k, i) => { const is = !!mine && mine.i === i && row === r; return <button key={r + i} type="button" data-t={k} data-r={r} aria-pressed={is} style={{ gridColumn: i + 1, gridRow: r === 'up' ? 1 : tall(k) ? '1 / 3' : 2 }} aria-label={`${w.n[L]}, ${i + 1}, ${c.pens[r === 'up' ? 2 : tall(k) ? 1 : 0][0][L]}: ${name(r, k)}`} onClick={e => { const el = e.currentTarget.closest('.bl-wall__s'); setAt(is ? null : { id: w.id, row: r, i }); if (!is && window.innerWidth < 900 && el.scrollIntoView) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); }}><span>{name(r, k)}</span></button>; };
      return (<div key={w.id} className="bl-wall"><Step label={w.n[L]} value={w.low.length} range={w.r} onChange={n => onCols(`${w.id}:${n}`)} L={L} />
        <div className="bl-wall__s" dir="ltr"><div className="bl-map bl-map--draw bl-map--wall" style={{ gridTemplateColumns: `repeat(${w.low.length}, minmax(56px, 1fr))` }}>{[...w.up].map((k, i) => (tall(w.low[i]) ? null : cell('up', k, i)))}{[...w.low].map((k, i) => cell('low', k, i))}</div></div>
        {mine ? <div className="bl-wall__c" role="group" aria-label={`${w.n[L]}, ${mine.i + 1}`}>{groups.map(([n, list]) => <div key={n[0]} className="bl-pens"><p className="bl-hint">{n[L]}</p><div className="bl-pills">{list.map(([v, x]) => { const k = v.slice(row.length); return <button key={v} type="button" className="bl-pill" aria-pressed={k === now} onClick={() => send(w, row, (q, i) => (i === mine.i ? k : q))}>{x[L]}</button>; })}</div></div>)}
          {'dwxsoghln'.includes(now) ? <button type="button" className="bl-btn bl-btn--line" onClick={() => send(w, row, q => ('dwxsoghln'.includes(q) ? now : q))}>{B.wallsAll[L]}</button> : null}</div> : null}</div>); })}</div>);
}
/** the materials of one part. A long list is sorted by kind: one kind at a time */
export function Choices({ list, value, base, L, onPick }) {
  const gs = Object.keys(GROUPS).filter(g => list.some(x => x.group === g)), mine = list.find(x => x.id === value), [g, setG] = useState(mine ? mine.group : gs[0]), many = list.length > 14 && gs.length > 1, now = gs.includes(g) ? g : gs[0];
  return (<>{many ? <div className="bl-pills bl-kindof">{gs.map(x => <button key={x} type="button" className="bl-pill" aria-pressed={x === now} onClick={() => setG(x)}>{GROUPS[x][L]}</button>)}</div> : null}
    <div className="bl-swatches">{base}{list.filter(x => !many || x.group === now).map(x => <Swatch key={x.id} x={x} L={L} on={x.id === value} onClick={() => onPick(x.id)} />)}</div></>);
}
export const Switch = ({ label, on, onChange }) => <div className="bl-f bl-f--row"><p className="bl-f__l">{label}</p><button type="button" role="switch" aria-checked={on} aria-label={label} className="bl-switch" onClick={() => onChange(!on)}><i /></button></div>;

/** a tap on the made-to-size pieces: the letters of the compartments */
const partOf = (d, i, names) => (i >= 0 && i < d.f.length ? { now: d.f[i], n: d.f.length, row: d.c, v: Object.keys(names).map(k => [k, names[k]]) } : null);
export default function Designer({ d, set: put, L, lang, saved, onSave, onAdd, onUpdate, onBack, kinds }) {
  const [on, setOn] = useState({ human: true, dims: true, things: true, open: false }), api3d = useRef(null), panel = useRef(null), P = PIECES[d.k], wardrobe = d.k === 'wardrobe', u = useUnit();
  const h = useHistory(d, put), set = h.put, [sel, setSel] = useState(null), [big, setBig] = useState(false), [tapped, setTapped] = useState(false);
  const { price, last } = usePrice(d, 350), patch = p => set(change(d, p)), f = finish(d.q), names = wardrobe ? INSIDES : CELLS, cs = useMemo(() => cells(d), [d]);
  const flip = k => setOn(o => ({ ...o, [k]: !o[k] }));
  const share = async () => { const u = `${window.location.origin}${window.location.pathname}?d=${encode(d)}`; try { await navigator.clipboard.writeText(u); toast(B.copied[L], 'success'); } catch (e) { window.prompt(B.tShare[L], u); } };
  const picture = () => { if (!api3d.current) return; const a = document.createElement('a'); a.href = api3d.current.picture(); a.download = `bloom-${d.k}-${d.w}x${d.h}x${d.d}.png`; a.click(); };
  const go = id => { const e = document.getElementById('bl-' + id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const now = sel === null ? null : partOf(d, sel, names), shut = () => setSel(null), pick = i => { setSel(i); setTapped(true); if (wardrobe && d.n) setOn(o => ({ ...o, open: true })); };
  const act = (what, v) => { const f2 = d.f.split(''), j = sel + (what === 'left' ? -1 : 1); if (what === 'set') f2[sel] = v; else if (what === 'all') f2.fill(v); else { [f2[sel], f2[j]] = [f2[j], f2[sel]]; setSel(j); } h.put(change(d, { f: f2.join('') }), true); };
  useKeys({ h, api3d, onEscape: () => { if (sel !== null) shut(); else setBig(false); } });
  const hasDoors = wardrobe ? !!d.n : /[dw]/.test(d.f);
  const part = { size: <>
            <Size id="bl-w" label={B.w[L]} value={d.w} min={P.w[0]} max={P.w[1]} onChange={w => patch({ w })} L={L} />
            <Size id="bl-h" label={B.h[L]} value={d.h} min={P.h[0]} max={P.h[1]} onChange={h => patch({ h })} L={L} />
            {d.h >= 200 && <p className="bl-hint">{B.ceil[L]} {say(d.h + 5, L, u)}</p>}
            {P.d.length > 1 && <Pills label={B.d[L]} items={P.d.map(x => [x, say(x, L, u)])} value={d.d} onChange={x => patch({ d: x })} />}</>,
    layout: <>
            {!wardrobe && d.c > 1 && <Pills label={B.style[L]} items={Object.keys(STYLES).map(k => [k, STYLES[k][L]])} value={d.s} onChange={s => patch({ s })} />}
            <Step label={B.cols[L]} value={d.c} range={colRange(d)} onChange={c => patch({ c })} L={L} />
            {!wardrobe && <Step label={B.rows[L]} value={d.r} range={rowRange(d)} onChange={r => patch({ r })} L={L} />}
            <div className="bl-f"><p className="bl-f__l">{B.fill[L]}</p><p className="bl-hint">{B.fillP[L]}</p>
              <div className="bl-map" dir="ltr" style={{ aspectRatio: `${d.w} / ${wardrobe ? d.w * .42 : d.h}` }}>{cs.map(c => <button key={c.i} type="button" data-v={c.v} aria-label={`${c.i + 1}: ${names[c.v][L]}`} title={names[c.v][L]} onClick={() => set(cycle(d, c.i))}
                style={wardrobe ? { left: `${(c.x / d.w) * 100}%`, width: `${(c.w / d.w) * 100}%`, bottom: 0, height: '100%' } : { left: `${(c.x / d.w) * 100}%`, width: `${(c.w / d.w) * 100}%`, bottom: `${(c.y / d.h) * 100}%`, height: `${(c.h / d.h) * 100}%` }}><span>{wardrobe ? names[c.v][L] : ''}</span></button>)}</div>
              <div className="bl-pills bl-pills--all"><span>{B.every[L]}</span>{Object.keys(names).map(v => <button key={v} type="button" className="bl-pill" onClick={() => patch({ f: v.repeat(d.f.length) })}>{names[v][L]}</button>)}</div></div>
            {wardrobe && <Switch label={B.doors[L]} on={!!d.n} onChange={v => patch({ n: v ? 1 : 0 })} />}</>,
    colour: <>
            {Object.keys(GROUPS).filter(g => shown().some(x => x.group === g)).map(g => <div key={g} className="bl-f" role="group" aria-label={GROUPS[g][L]}><p className="bl-f__l">{GROUPS[g][L]}{f.group === g ? <b>{f.n[L]}</b> : null}</p>
              <div className="bl-swatches">{shown().filter(x => x.group === g).map(x => <Swatch key={x.id} x={x} L={L} on={x.id === d.q} onClick={() => patch({ q: x.id })} />)}</div></div>)}</>,
    detail: <>
            <Switch label={B.backP[L]} on={!!d.b} onChange={v => patch({ b: v ? 1 : 0 })} />
            <Pills label={B.handles[L]} items={[['bar', B.bar[L]], ['push', B.push[L]]]} value={d.g} onChange={g => patch({ g })} />
            {!wardrobe && <Pills label={B.base[L]} items={[['flat', B.flat[L]], ['legs', B.legs[L]]]} value={d.l} onChange={l => patch({ l })} />}</>,
    sum: <>
            <dl className="bl-dl"><div><dt>{B.step.size[L]}</dt><dd><bdi dir="ltr">{sizeText(d).split(/ ?[×x] ?/).map(n => num(+n, u)).join(' × ')}</bdi> {UNITS[u][L]}</dd></div><div><dt>{B.step.colour[L]}</dt><dd>{f.n[L]}, {GROUPS[f.group][L]}</dd></div>
              <div><dt>{B.step.layout[L]}</dt><dd>{d.c}{wardrobe ? '' : <> × {d.r}, {STYLES[d.s][L]}</>}</dd></div><div><dt>{B.handles[L]}</dt><dd>{B[d.g][L]}</dd></div></dl><p className="bl-hint">{B.incl[L]}</p></> }, phone = usePhone();
  if (phone) {
    const list = [kinds ? { k: 'kinds', first: kinds } : null, { k: 'size', first: part.size }, { k: 'layout', first: part.layout }, { k: 'colour', first: part.colour }, { k: 'detail', first: part.detail }, { k: 'sum', p: price === null ? G.p.sum : G.p.sumP, first: part.sum }].filter(Boolean).map(x => ({ ...x, n: G.n[x.k], q: G.q[x.k], p: x.p || G.p[x.k] }));
    return <Guide L={L} title={P.n[L]} onBack={onBack} share={share} saved={saved} onSave={onSave} steps={list} start={kinds ? 1 : 0} onStep={k => setOn(o => ({ ...o, dims: k === 'size', human: k === 'size' }))} onDone={onUpdate || onAdd} done={(onUpdate ? B.update : B.add)[L]} price={price === null ? null : price === undefined && !last ? '…' : formatBHD(price === undefined ? last : price, lang)}
      over={<>{hasDoors ? <button type="button" className="bl-g__pill" aria-pressed={on.open} onClick={() => flip('open')}><Icon name="door" size={18} />{(on.open ? G.shut : G.open)[L]}</button> : null}<button type="button" className="bl-g__pill" aria-pressed={on.dims} onClick={() => setOn(o => ({ ...o, dims: !o.dims, human: !o.dims }))}><Icon name="ruler" size={18} />{G.sizes[L]}</button>{on.dims ? <Unit L={L} /> : null}</>}
      big={big} top={<><TopTools L={L} h={h} api3d={api3d} big={big} setBig={setBig} onPic={picture} />{!tapped ? <TapHint L={L} /> : null}</>} panel={now ? <PartPanel L={L} i={sel} p={now} act={act} onClose={shut} /> : null}
      view={<View d={d} on={on} onCell={pick} sel={now ? sel : null} L={L} api3d={api3d} code={encode(d)} label={`${titleOf(d, L)}, ${inUnit(`${sizeText(d)} cm`, L, u)}`} flat={<Elevation d={d} />} />} />;
  }
  return (
    <div className="bl-designer" data-big={big || undefined}>
      <section className="bl-view" aria-label="3D">
        <button type="button" className="bl-backbtn" onClick={onBack}><Icon name="arrow" size={18} className="bl-flip" />{B.back[L]}</button>
        <View d={d} on={on} onCell={pick} sel={now ? sel : null} L={L} api3d={api3d} code={encode(d)} label={`${titleOf(d, L)}, ${inUnit(`${sizeText(d)} cm`, L, u)}`} flat={<Elevation d={d} />} />
        {!tapped ? <TapHint L={L} /> : null}
        {now ? <PartPanel L={L} i={sel} p={now} act={act} onClose={shut} wide /> : null}
        <Bar L={L} h={h} api3d={api3d} big={big} setBig={setBig} dims={on.dims} onDims={() => flip('dims')} door={on.open} onDoor={hasDoors ? () => flip('open') : null} things={on.things} onThings={() => flip('things')} human={on.human} onHuman={() => flip('human')} onShare={share} onPic={picture} />
      </section>
      <section className="bl-side">
        <nav className="bl-steps" aria-label={B.step.sum[L]}>{['size', 'layout', 'colour', 'detail', 'sum'].map(k => <button key={k} type="button" onClick={() => go(k)}>{B.step[k][L]}</button>)}</nav>
        <div className="bl-side__body" ref={panel}>
          <h1 className="bl-h3">{P.n[L]}</h1>
          {kinds}
          <fieldset id="bl-size"><legend>{B.step.size[L]}</legend>{part.size}
          </fieldset>
          <fieldset id="bl-layout"><legend>{B.step.layout[L]}</legend>{part.layout}
          </fieldset>
          <fieldset id="bl-colour"><legend>{B.step.colour[L]}</legend>{part.colour}
          </fieldset>
          <fieldset id="bl-detail"><legend>{B.step.detail[L]}</legend>{part.detail}
          </fieldset>
          <fieldset id="bl-sum"><legend>{B.step.sum[L]}</legend>{part.sum}
          </fieldset>
        </div>
        <div className="bl-buy">
          <p className="bl-buy__t"><span>{B.total[L]}</span><b aria-live="polite" data-wait={price === undefined || undefined}>{price === null ? B.noPrice[L] : price === undefined && !last ? '…' : formatBHD(price === undefined ? last : price, lang)}</b></p>
          <p className="bl-hint">{B.incl[L]}</p>
          <div className="bl-buy__b"><button type="button" className="bl-btn bl-btn--main" onClick={onUpdate || onAdd}><Icon name="bag" size={18} />{(onUpdate ? B.update : B.add)[L]}</button>
            <button type="button" className="bl-btn bl-btn--line" aria-pressed={saved} aria-label={(saved ? B.unsave : B.save)[L]} onClick={onSave}><Icon name="heart" size={18} /><span>{(saved ? B.saved : B.save)[L].split(' ')[0]}</span></button></div>
        </div>
      </section>
    </div>);
}
