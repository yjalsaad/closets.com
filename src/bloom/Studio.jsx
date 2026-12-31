// "Start designing" for a catalogue product: the same 3D room and controls as the made-to-size pieces, built from the visitor's choices by its builder in ./build.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '../App';
import { Icon } from '../design/Icon';
import { formatBHD } from '../i18n/format';
import Attach from './Attach';
import { Pic } from './Catalogue';
import { Choices, Draw, Pills, Size, Step, Swatch, Switch, View, Walls } from './Designer';
import Guide, { Tiles, drawn, usePhone } from './Guide';
import { buildOf, builtOf, startOf } from './build';
import * as special from './build/special';
import { MAX_NOTE, ask, askText, eachOf } from './lines';
import { shopReady } from './live';
import { material, materialsOf } from './model';
import { groupsOf, partName, said } from './parts';
import { useBag } from './store';
import { Bar, PartPanel, TapHint, TopTools, Unit, useHistory, useKeys } from './Tools';
import { inUnit, useUnit } from './units';
import { B, G, K } from './text';

/** the design in the address: no quantity and no note, a link is shared */
export const studioCode = a => JSON.stringify({ ...(a.b ? { b: a.b } : {}), ...(Object.keys(a.o).length ? { o: a.o } : {}), ...(Object.keys(a.s).length ? { s: a.s } : {}), ...(a.m ? { m: a.m } : {}) });
export const studioRead = (p, code) => { let x = {}; try { x = JSON.parse(code || '{}') || {}; } catch (e) { /* not ours */ } const bd = buildOf(p); return ask({ id: p.id, b: x.b || (bd ? startOf(bd) : undefined), o: x.o, s: x.s, m: x.m, q: 1 }); };

export default function Studio({ p, a, set: keep, L, lang, saved, onSave, onAdd, onUpdate, onBack, kinds }) {
  const bd = useMemo(() => buildOf(p), [p]), { make } = bd, b = useMemo(() => builtOf(bd, a.b), [bd, a.b]), size = make.size(b), room = make.outer ? make.outer(b) : size, parts = make.parts(b, bd.id), ctl = make.controls(b), wear = Object.fromEntries(Object.entries(a.m || {}).map(([k, v]) => [k, material(v)])), [seen, setSeen] = useState(null);
  const [on, setOn] = useState({ human: !p.parts, dims: true, things: true, open: false }), api3d = useRef(null), last = useRef(0), u = useUnit();
  const h = useHistory(a, keep), set = h.put, [sel, setSel] = useState(null), [big, setBig] = useState(false), [tapped, setTapped] = useState(false);
  const d = { url: 'build:' + bd.id, blocks: make.blocks(b), view: make.view(b), parts: make.fixed ? [...parts, ...make.fixed(b)] : parts, w: room[0], h: room[1], d: room[2], it: size, at: make.at && make.at(b), rule: make.rule ? make.rule(b) : undefined, m: wear, cells: make.cells ? make.cells(b) : undefined };
  const put = x => set(ask({ ...a, b: make.code(b), ...x })), dress = (k, id) => { const m = { ...a.m }; if (id) m[k] = id; else delete m[k]; put({ m, o: said(p, a.o, m) }); }, turn = (k, v) => put({ b: make.code(make.change(b, k, v)) });
  const now = sel !== null && make.part ? make.part(b, sel) : null, canTap = !!(d.cells && d.cells.length), shut = () => setSel(null), pick = canTap ? i => { setSel(i); setTapped(true); const t = make.tap && make.code(make.tap(b)); if (t && t !== make.code(b)) put({ b: t }); if (b.kind === 's' && !b.see && b.up !== 'glass') put({ b: make.code(make.change(b, 'see', 1)) }); } : undefined;
  const act = (what, v) => { const [n, j] = make.edit(b, sel, what, v); setSel(j); h.put(ask({ ...a, b: make.code(n) }), true); };
  useKeys({ h, api3d, onEscape: () => { if (sel !== null) shut(); else setBig(false); } });
  const door = Object.values(ctl).flat().find(c => c.t === 'switch' && /open|inside/i.test(c.n[0]) && ['see', 'op'].includes(c.k));
  const control = c => (c.t === 'walls' ? <Walls key={c.k} c={c} L={L} onDraw={v => turn('wall', v)} onCols={v => turn('cols', v)} /> : c.t === 'map' ? <Draw key={c.k} c={c} L={L} onChange={v => turn(c.k, v)} /> : c.t === 'pills' ? <Pills key={c.k} label={c.n[L]} items={c.v.map(([v, n]) => [v, n[L]])} value={b[c.k]} onChange={v => turn(c.k, v)} /> : c.t === 'step' ? <Step key={c.k} label={c.n[L]} value={b[c.k]} range={c.r} onChange={v => turn(c.k, v)} L={L} /> : c.t === 'switch' ? <Switch key={c.k} label={c.n[L]} on={c.k === 'free' ? !!b.map : !!b[c.k]} onChange={v => turn(c.k, v ? 1 : 0)} /> : <Size key={c.k} id={'bl-' + c.k} label={c.n[L]} value={b[c.k]} min={c.r[0]} max={c.r[1]} onChange={v => turn(c.k, v)} L={L} />);
  const code = JSON.stringify([bd.id, make.code(b), a.m]), text = askText(a), lines = useMemo(() => [{ ask: JSON.parse(text.slice(4)), key: text }], [text]), known = useBag(lines, 350), local = eachOf(a) * a.q;
  const price = !p.price ? null : local || !shopReady() ? local || null : known === undefined ? undefined : known && !known.open && Number(known.total) > 0 ? Number(known.total) : null; useEffect(() => { if (price) last.current = price; }, [price]);
  const flip = k => setOn(o => ({ ...o, [k]: !o[k] })), label = `${p.n[L]}, ${size.map(n => inUnit(`${n} cm`, L, u)).join(' × ')}`, spec = make.spec(b, L).map(([n, v]) => [n, inUnit(v, L, u)]);
  const share = async () => { const u = `${window.location.origin}${window.location.pathname}?p=${p.id}&c=${encodeURIComponent(studioCode(a))}`; try { await navigator.clipboard.writeText(u); toast(B.copied[L], 'success'); } catch (e) { window.prompt(B.tShare[L], u); } };
  const picture = () => { if (!api3d.current) return; const x = document.createElement('a'); x.href = api3d.current.picture(); x.download = `bloom-${p.id}.png`; x.click(); };
  const go = id => { const e = document.getElementById('bl-' + id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const steps = [['shape', K.shape], ctl.size.length ? ['size', B.step.size] : null, parts.length ? ['colour', K.mat] : null, ['detail', B.step.detail], ['sum', B.step.sum]].filter(Boolean);
  const idea = make === special, pics = <Attach value={a.f} onChange={f => put({ f })} L={L} />;
  const phone = usePhone(), [part, setPart] = useState('');
  if (phone) {
    const w = parts.find(q => q.part === part) || parts[0], ask1 = c => (c.t === 'pills' && drawn(c.v) ? <Tiles key={c.k} label={c.n[L]} list={c.v} value={b[c.k]} L={L} onChange={v => turn(c.k, v)} /> : control(c)), first = (l, n) => [l.slice(0, n).map(ask1), l.slice(n).map(ask1)], [sA, sB] = first(ctl.shape, make === special || ctl.shape.some(c => c.t === 'walls') ? 3 : 2), [dA, dB] = first(ctl.detail.filter(c => !door || c.k !== door.k), 3), mine = w && a.m && a.m[w.part], x = mine && material(mine), hint = make.NOTE ? <p key="note" className="bl-hint">{make.NOTE[L]}</p> : null;
    const amount = <Step key="q" label={(p.unit ? K.metres : K.qty)[L]} value={a.q} range={[1, 9999]} onChange={q => put({ q })} L={L} />;
    const list = [kinds ? { k: 'kinds', first: kinds } : null, idea ? { k: 'idea', first: pics } : null, ctl.shape.length ? { k: 'shape', first: <>{sA}{hint}</>, more: sB } : null, ctl.size.length ? { k: 'size', first: ctl.size.map(control) } : null,
      w ? { k: 'colour', first: <>{parts.length > 1 ? <Pills label={G.part[L]} items={parts.map(q => [q.part, partName(q.part)[L]])} value={w.part} onChange={setPart} /> : null}<div className="bl-f" role="group" aria-label={partName(w.part)[L]}><p className="bl-f__l">{partName(w.part)[L]}<b>{(x ? x.n : K.asPic)[L]}</b></p><Choices key={w.part} list={materialsOf(groupsOf(w.part))} value={mine} L={L} onPick={id => dress(w.part, id)} base={<Swatch x={{ n: K.asPic, hex: w.hex }} L={L} on={!x} onClick={() => dress(w.part)} />} /></div></> } : null,
      dA.length ? { k: 'detail', first: dA, more: dB } : null,
      { k: 'sum', p: price === null ? G.p.sum : G.p.sumP, first: <>{amount}<dl className="bl-dl">{spec.slice(0, 5).map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}{parts.map(q => <div key={q.part}><dt>{partName(q.part)[L]}</dt><dd>{(a.m && a.m[q.part] ? material(a.m[q.part]).n : K.asPic)[L]}</dd></div>)}</dl>
        <div className="bl-field"><label htmlFor="bl-note">{K.note[L]}</label><textarea id="bl-note" key={'n' + a.n} rows="2" maxLength={MAX_NOTE} placeholder={K.noteP[L]} defaultValue={a.n} onBlur={e => put({ n: e.target.value })} /></div>{idea ? null : <div className="bl-f"><p className="bl-f__l">{G.idea[L]}</p>{pics}</div>}</>, more: [...spec.slice(5).map(([n, v]) => <p key={n} className="bl-g__line"><span>{n}</span><b>{v}</b></p>), <button key="reset" type="button" className="bl-btn bl-btn--line" onClick={() => set(studioRead(p))}>{K.reset[L]}</button>] }].filter(Boolean).map(s => ({ ...s, n: G.n[s.k], q: G.q[s.k], p: s.p || G.p[s.k] }));
    const free = (() => { try { return !!window.history.state.usr.free; } catch (e) { return false; } })();
    return <Guide L={L} title={p.n[L]} onBack={onBack} share={share} saved={saved} onSave={onSave} steps={list} start={kinds && !free ? 1 : 0} onStep={k => setOn(o => ({ ...o, dims: k === 'size', human: k === 'size' && !p.parts }))} onDone={onUpdate || onAdd} done={onUpdate ? B.update[L] : price === null ? G.ask[L] : B.add[L]}
      price={price || (price === undefined && last.current) ? formatBHD(price || last.current, lang) : null} over={<>{door ? <button type="button" className="bl-g__pill" aria-pressed={!!b[door.k]} onClick={() => turn(door.k, b[door.k] ? 0 : 1)}><Icon name="door" size={18} />{(b[door.k] ? G.shut : G.open)[L]}</button> : null}{d.rule === '' ? null : <button type="button" className="bl-g__pill" aria-pressed={on.dims} onClick={() => setOn(o => ({ ...o, dims: !o.dims, human: !o.dims && !p.parts }))}><Icon name="ruler" size={18} />{G.sizes[L]}</button>}{on.dims && d.rule !== '' ? <Unit L={L} /> : null}</>}
      big={big} top={<><TopTools L={L} h={h} api3d={api3d} big={big} setBig={setBig} onPic={picture} />{canTap && !tapped ? <TapHint L={L} /> : null}</>} panel={now ? <PartPanel L={L} i={sel} p={now} act={act} onClose={shut} /> : null}
      view={<><View d={d} on={on} L={L} api3d={api3d} code={code} label={label} onCell={pick} sel={now ? sel : null} flat={<Pic p={p} eager alt={p.n[L]} />} onReady={() => setSeen({ ok: true })} />{!seen ? <p className="bl-view__wait" role="status">{K.loading[L]}</p> : null}</>} />;
  }
  return (
    <div className="bl-designer" data-big={big || undefined}>
      <section className="bl-view" aria-label="3D">
        <button type="button" className="bl-backbtn" onClick={onBack}><Icon name="arrow" size={18} className="bl-flip" />{B.back[L]}</button>
        <View d={d} on={on} L={L} api3d={api3d} code={code} label={label} onCell={pick} sel={now ? sel : null} flat={<Pic p={p} eager alt={p.n[L]} />} onReady={() => setSeen({ ok: true })} />
        {!seen ? <p className="bl-view__wait" role="status">{K.loading[L]}</p> : null}
        {canTap && !tapped ? <TapHint L={L} /> : null}
        {now ? <PartPanel L={L} i={sel} p={now} act={act} onClose={shut} wide /> : null}
        <Bar L={L} h={h} api3d={api3d} big={big} setBig={setBig} dims={on.dims} onDims={d.rule === '' ? null : () => flip('dims')} door={door ? !!b[door.k] : false} onDoor={door ? () => turn(door.k, b[door.k] ? 0 : 1) : null} human={on.human} onHuman={() => flip('human')} onShare={share} onPic={picture} />
      </section>
      <section className="bl-side">
        <nav className="bl-steps" aria-label={B.step.sum[L]}>{steps.map(([k, n]) => <button key={k} type="button" onClick={() => go(k)}>{n[L]}</button>)}</nav>
        <div className="bl-side__body">
          <h1 className="bl-h3">{p.n[L]}</h1>
          {kinds}
          {idea ? <fieldset id="bl-idea"><legend>{G.idea[L]}</legend>{pics}</fieldset> : null}
          <fieldset id="bl-shape"><legend>{K.shape[L]}</legend>{ctl.shape.map(control)}{make.NOTE ? <p className="bl-hint">{make.NOTE[L]}</p> : null}</fieldset>
          {ctl.size.length ? <fieldset id="bl-size"><legend>{B.step.size[L]}</legend>{ctl.size.map(control)}</fieldset> : null}
          {parts.length ? <fieldset id="bl-colour"><legend>{K.mat[L]}</legend>
            {parts.map(q => { const c = a.m && a.m[q.part], x = c && material(c); return (<div key={q.part} className="bl-f" role="group" aria-label={partName(q.part)[L]}><p className="bl-f__l">{partName(q.part)[L]}<b>{(x ? x.n : K.asPic)[L]}</b></p>
              <Choices list={materialsOf(groupsOf(q.part))} value={c} L={L} onPick={id => dress(q.part, id)} base={<Swatch x={{ n: K.asPic, hex: q.hex }} L={L} on={!x} onClick={() => dress(q.part)} />} /></div>); })}
          </fieldset> : null}
          <fieldset id="bl-detail"><legend>{B.step.detail[L]}</legend>
            {ctl.detail.map(control)}
            <Step label={(p.unit ? K.metres : K.qty)[L]} value={a.q} range={[1, 9999]} onChange={q => put({ q })} L={L} />
            <div className="bl-field"><label htmlFor="bl-note">{K.note[L]}</label><textarea id="bl-note" key={'n' + a.n} rows="3" maxLength={MAX_NOTE} placeholder={K.noteP[L]} defaultValue={a.n} onBlur={e => put({ n: e.target.value })} /></div>{idea ? null : <div className="bl-f"><p className="bl-f__l">{G.idea[L]}</p>{pics}</div>}
          </fieldset>
          <fieldset id="bl-sum"><legend>{B.step.sum[L]}</legend>
            <dl className="bl-dl">{spec.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}{parts.map(q => <div key={q.part}><dt>{partName(q.part)[L]}</dt><dd>{(a.m && a.m[q.part] ? material(a.m[q.part]).n : K.asPic)[L]}</dd></div>)}<div><dt>{(p.unit ? K.metres : K.qty)[L]}</dt><dd>{a.q}</dd></div></dl>
            <button type="button" className="bl-btn bl-btn--line" onClick={() => set(studioRead(p))}>{K.reset[L]}</button>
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
