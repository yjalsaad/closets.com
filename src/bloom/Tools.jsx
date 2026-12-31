// The tools of the 3D view, one set for a computer, a tablet and a phone: step back and forward, look from another side, nearer and farther, open, sizes and their unit, the whole screen, a picture.
// A tap on a part of the drawing opens its own small panel (PartPanel), and only that part changes.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../design/Icon';
import { UNITS, nextUnit, say, useUnit } from './units';
import { TL } from './text';
import { drawn, DRAWN } from './Guide';

/** steps back and forward over a value the page owns. Quick changes in a row (a slider) are one step */
export function useHistory(value, set) {
  const past = useRef([]), next = useRef([]), now = useRef(value), at = useRef(0), [, draw] = useState(0); now.current = value;
  const put = useCallback((v, whole) => { const a = JSON.stringify(now.current); if (JSON.stringify(v) === a) return; const t = Date.now(); if (whole || t - at.current > 600 || !past.current.length) { past.current.push(now.current); if (past.current.length > 60) past.current.shift(); } at.current = t; next.current = []; now.current = v; set(v); draw(n => n + 1); }, [set]);
  const step = (from, to) => { if (!from.current.length) return; const v = from.current.pop(); to.current.push(now.current); now.current = v; at.current = 0; set(v); draw(n => n + 1); };
  return { put, undo: () => step(past, next), redo: () => step(next, past), canUndo: past.current.length > 0, canRedo: next.current.length > 0 };
}
const typing = e => { const t = e.target; return !!t && ((/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'range') || t.isContentEditable); };
/** a computer keyboard: Ctrl Z, Ctrl Y, + and -, the arrows on the picture, Escape */
export function useKeys({ h, api3d, onEscape }) {
  const f = useRef(null); f.current = e => { const a = api3d.current, cmd = e.ctrlKey || e.metaKey; if (e.key === 'Escape') { onEscape(e); return; } if (typing(e)) return;
    if (cmd && /^[zyZY]$/.test(e.key)) { e.preventDefault(); if (/y/i.test(e.key) || e.shiftKey) h.redo(); else h.undo(); return; } if (cmd || e.altKey || !a) return; if (e.key === '+' || e.key === '=') { a.zoomBy(1.18); return; } if (e.key === '-') { a.zoomBy(.85); return; } if (e.key.startsWith('Arrow') && e.target.closest && e.target.closest('.bl-view__stage')) { e.preventDefault(); const d = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (d) a.turn(...d); } };
  useEffect(() => { const k = e => f.current(e); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
}
export function T({ i, n, on, off, onClick, children, ...r }) { return <button type="button" className="bl-tool" aria-label={n} title={n} aria-pressed={on} disabled={off} onClick={onClick} {...r}>{i ? <Icon name={i} size={20} /> : children}</button>; }

const VIEWS = [['corner', 'cube'], ['front', 'view-front'], ['left', 'view-left'], ['right', 'view-right'], ['top', 'view-top']];
/** where to look from: one button, five places */
export function Views({ L, api3d }) {
  const [open, set] = useState(false), box = useRef(null);
  useEffect(() => { if (!open) return undefined; const off = e => { if (box.current && !box.current.contains(e.target)) set(false); }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); set(false); const b = box.current && box.current.querySelector('button'); if (b) b.focus(); } }; document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc, true); return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc, true); }; }, [open]);
  return (<span className="bl-views" ref={box}><T i="cube" n={TL.views[L]} aria-expanded={open} onClick={() => set(o => !o)} />
    {open ? <span className="bl-views__l" role="group" aria-label={TL.views[L]}>{VIEWS.map(([k, i]) => <button key={k} type="button" onClick={() => { if (api3d.current) api3d.current.look(k); set(false); }}><Icon name={i} size={20} />{TL[k][L]}</button>)}</span> : null}</span>);
}
export function Unit({ L }) { const u = useUnit(); return <button type="button" className="bl-tool bl-tool--unit" aria-label={`${TL.unit[L]}: ${UNITS[u][L]}`} title={TL.unit[L]} onClick={nextUnit}>{UNITS[u][L]}</button>; }

/** the bar under the picture on a computer or a tablet */
export function Bar({ L, h, api3d, big, setBig, dims, onDims, door, onDoor, things, onThings, human, onHuman, onShare, onPic }) {
  const near = k => () => api3d.current && api3d.current.zoomBy(k);
  return (<div className="bl-tools" role="toolbar" aria-label={TL.tools[L]}>
    <T i="undo" n={TL.undo[L]} off={!h.canUndo} onClick={h.undo} /><T i="redo" n={TL.redo[L]} off={!h.canRedo} onClick={h.redo} /><i className="bl-tools__s" />
    <Views L={L} api3d={api3d} /><T i="zoom-out" n={TL.out[L]} onClick={near(.85)} /><T i="zoom-in" n={TL.in[L]} onClick={near(1.18)} /><T i={big ? 'shrink' : 'expand'} n={TL[big ? 'small' : 'big'][L]} on={big} onClick={() => setBig(!big)} /><i className="bl-tools__s" />
    {onDoor ? <T i="door" n={TL.door[L]} on={door} onClick={onDoor} /> : null}{onDims ? <T i="ruler" n={TL.dims[L]} on={dims} onClick={onDims} /> : null}{onDims && dims ? <Unit L={L} /> : null}{onThings ? <T i="layers" n={TL.things[L]} on={things} onClick={onThings} /> : null}<T i="user" n={TL.human[L]} on={human} onClick={onHuman} /><i className="bl-tools__s" />
    <T i="share" n={TL.share[L]} onClick={onShare} /><T i="download" n={TL.pic[L]} onClick={onPic} />
  </div>);
}
/** the same on a phone: the steps and the views on top of the picture, open and sizes at its foot */
export function TopTools({ L, h, api3d, big, setBig, onPic }) {
  return (<div className="bl-top" role="toolbar" aria-label={TL.tools[L]}><span><T i="undo" n={TL.undo[L]} off={!h.canUndo} onClick={h.undo} /><T i="redo" n={TL.redo[L]} off={!h.canRedo} onClick={h.redo} /></span>
    <span>{big ? <T i="download" n={TL.pic[L]} onClick={onPic} /> : null}<Views L={L} api3d={api3d} /><T i={big ? 'shrink' : 'expand'} n={TL[big ? 'small' : 'big'][L]} on={big} onClick={() => setBig(!big)} /></span></div>);
}
/** one part of the design: what it is, what it can be, and where it stands. `p` = { now, n, row, more, fewer, v } and, in a kitchen, { name, at, of, all }, do(what, v) */
export function PartPanel({ L, i, p, act, onClose, wide }) {
  const col = p.at === undefined ? i % p.row : p.at, tiles = drawn(p.v), one = p.at === undefined ? i + 1 : p.at + 1, of = p.of || p.n, name = (p.name || TL.part)[L];
  const many = p.v.length > 9, list = tiles ? <div className="bl-g__tiles bl-part__t" data-many={many || undefined}>{p.v.map(([v, n]) => <button key={v} type="button" aria-pressed={v === p.now} onClick={() => act('set', v)}><svg viewBox="0 0 40 32" aria-hidden="true"><path d={DRAWN[n[0]]} /></svg>{n[L]}</button>)}</div> : <div className="bl-pills">{p.v.map(([v, n]) => <button key={v} type="button" className="bl-pill" aria-pressed={v === p.now} onClick={() => act('set', v)}>{n[L]}</button>)}</div>;
  const row = of > 1 ? <div className="bl-part__b" dir="ltr"><T i="move-left" n={TL.moveL[L]} off={col === 0} onClick={() => act('left')} /><T i="move-right" n={TL.moveR[L]} off={col === p.row - 1} onClick={() => act('right')} />{p.more || p.fewer ? <><T i="plus" n={TL.add[L]} off={!p.more} onClick={() => act('add')} /><T i="trash" n={TL.remove[L]} off={!p.fewer} onClick={() => act('remove')} /></> : null}
      {p.all === false ? null : <button type="button" className="bl-pill bl-part__all" onClick={() => act('all', p.now)}>{TL.all[L]}</button>}</div> : null;
  return (<section className="bl-part" aria-label={TL.part[L]}><header><h2>{name}{of > 1 ? <> <bdi>{one}</bdi> {TL.of[L]} <bdi>{of}</bdi></> : null}</h2><T i="close" n={TL.done[L]} onClick={onClose} /></header>
    {many ? <>{row}{list}</> : <>{list}{row}</>}{wide ? null : <button type="button" className="bl-btn bl-btn--main" onClick={onClose}>{TL.done[L]}</button>}</section>);
}
/** one line on the picture until the first part is tapped */
export const TapHint = ({ L }) => <p className="bl-taphint">{TL.tap[L]}</p>;
/** what the 3D view writes on its lines */
export const sayIn = (L, u) => (n, fine) => say(n, L, u, fine);
