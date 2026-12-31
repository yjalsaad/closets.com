// The designer on a phone: the piece on top, one question under it, one big button at the bottom. Nothing lies over the piece and nothing is cut.
//   steps = [{ k, n: short name, q: the question, p: one line of help, first: what everybody chooses, more: what few people change }]
import React, { useEffect, useRef, useState } from 'react';
import { Icon } from '../design/Icon';
import { B, G } from './text';

/** true on a phone; the designer pages are never made ready in advance, so the first look is already right */
export function usePhone() {
  const q = '(max-width: 760px)', ask = () => { try { return window.matchMedia(q).matches; } catch (e) { return false; } }, [on, set] = useState(ask);
  useEffect(() => { let m; try { m = window.matchMedia(q); } catch (e) { return undefined; } if (!m || !m.addEventListener) return undefined; const f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return on;
}
/** few choices first; the rest waits behind one line */
export function More({ L, list }) { return list && list.length ? <details className="bl-g__more"><summary>{G.more[L]}<Icon name="chevron-down" size={18} /></summary>{list}</details> : null; }

const F = 'M6 4h28v24H6z', DO = F + 'M20 4v24M17 14v4M23 14v4', SL = F + 'M18 4v24M22 4v24M14 16H9M11 14l-2 2 2 2M26 16h5M29 14l2 2-2 2', SH1 = 'M9 11l4-4M27 11l4-4', SH2 = 'M8 25l7-9M25 25l7-9', RUN = 'M5 7h30v8H5z', LL = 'M5 6h30v7H12v13H5z', UU = 'M5 5h30v22h-7V12H12v15H5z';
/* a small drawing for a choice that is easier to see than to read, by its English name */
export const DRAWN = { 'One wall': RUN, Straight: RUN, 'Back wall': RUN, Corner: LL, 'Corner left': LL, 'Corner right': 'M5 6h30v20h-7V13H5z', 'Two walls': 'M5 5h7v22H5zM28 5h7v22h-7z', 'Three walls': UU, 'Three sides': UU,
  Open: F + 'M6 12h28M6 20h28', Doors: DO, 'Sliding doors': SL, 'Glass doors': DO + SH1, 'Sliding glass': SL + SH1, 'Mirror doors': DO + SH1 + SH2, 'Sliding mirror': SL + SH1 + SH2, Drawers: F + 'M6 12h28M6 20h28M17 8h6M17 16h6M17 24h6', Tilting: F + 'M6 16h28M17 8h6M12 28l3-6h10l3 6', 'Drawer above, doors below': F + 'M6 12h28M20 12v16M17 8h6M17 18v4M23 18v4', 'Floating shelves': 'M6 10h28M6 22h28M11 10V5M15 10V6M26 22v-5', None: 'M13 9l14 14M27 9L13 23', 'Same as above': 'M12 13h16M12 19h16', 'Same as the sides': 'M12 13h16M12 19h16', Hanging: F + 'M6 9h28M12 9v10M16 9v13M20 9v10M24 9v13M28 9v10', Shelves: F + 'M6 12h28M6 20h28', 'Hanging and drawers': F + 'M6 9h28M12 9v7M17 9v7M22 9v7M27 9v7M6 19h28M6 23.5h28M18 21h4M18 26h4', 'Hanging long': F + 'M6 9h28M12 9v15M18 9v15M24 9v15M29 9v15', Plain: F, Glass: F + SH1, Mirror: F + SH1 + SH2,
  Sink: 'M4 13h32M8 13v9h18v-9M17 13V6h6v3', Hob: 'M4 21h32M9 17h8M23 17h8M10 26h2M16 26h2M22 26h2M28 26h2', 'Hob with oven': F + 'M6 10h28M10 14h20v10H10zM11 7h2M17 7h2M23 7h2', Dishwasher: F + 'M6 10h28M16 7h8M12 19c3-3 5 3 8 0s5 3 8 0', 'Empty space': 'M6 9V4h5M29 4h5v5M34 23v5h-5M11 28H6v-5', Nothing: 'M6 9V4h5M29 4h5v5M34 23v5h-5M11 28H6v-5', Pantry: 'M12 2h16v28H12zM20 2v28M17.5 14v4M22.5 14v4', 'Oven tower': 'M12 2h16v28H12zM12 9h16M12 22h16M15 12.5h10M15 16h10v3H15z', Fridge: 'M12 2h16v28H12zM12 11h16M15 5v3M15 14v6', Hood: 'M17 3h6v8h-6zM17 11l-9 8v3h24v-3l-9-8' };
export const drawn = list => list.length > 1 && list.every(([, n]) => DRAWN[n[0]]);
export const Tiles = ({ label, list, value, onChange, L }) => <div className="bl-f" role="group" aria-label={label}><p className="bl-f__l">{label}</p><div className="bl-g__tiles">{list.map(([v, n]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}><svg viewBox="0 0 40 32" aria-hidden="true"><path d={DRAWN[n[0]]} /></svg>{n[L]}</button>)}</div></div>;

export default function Guide({ L, title, onBack, view, over, share, steps, start = 0, onStep, price, onDone, done, saved, onSave, top, big, panel }) {
  const [at, setAt] = useState(Math.min(start, steps.length - 1)), body = useRef(null), now = steps[Math.min(at, steps.length - 1)], last = at >= steps.length - 1, next = steps[at + 1];
  const go = i => { setAt(i); if (body.current) body.current.scrollTop = 0; };
  useEffect(() => { if (onStep) onStep(now.k); }, [now.k]);   // eslint-disable-line react-hooks/exhaustive-deps -- only when the question changes
  useEffect(() => { document.documentElement.classList.add('bl-lock'); return () => document.documentElement.classList.remove('bl-lock'); }, []);
  return (<div className="bl-g" data-big={big || undefined} data-panel={panel ? '' : undefined}>
    <header className="bl-g__top"><button type="button" className="bl-round" aria-label={B.back[L]} onClick={onBack}><Icon name="arrow" size={22} className="bl-flip" /></button><h1>{title}</h1>
      <button type="button" className="bl-round" aria-label={B.tShare[L]} onClick={share}><Icon name="share" size={20} /></button><button type="button" className="bl-round" aria-pressed={saved} aria-label={(saved ? B.unsave : B.save)[L]} onClick={onSave}><Icon name="heart" size={22} /></button></header>
    <section className="bl-g__view" aria-label="3D">{view}{top}<div className="bl-g__over">{over}</div></section>
    <section className="bl-g__side" aria-live="off">{panel}
      <ol className="bl-g__steps">{steps.map((s, i) => <li key={s.k}><button type="button" aria-current={i === at ? 'step' : undefined} data-done={i < at || undefined} onClick={() => go(i)}>{s.n[L]}</button></li>)}</ol>
      <div className="bl-g__body" ref={body} key={now.k}><h2>{now.q[L]}</h2>{now.p ? <p className="bl-hint">{now.p[L]}</p> : null}{now.first}<More L={L} list={now.more} /></div>
    </section>
    <footer className="bl-g__foot">{price ? <p>{price}</p> : null}
      {at ? <button type="button" className="bl-btn bl-btn--line" onClick={() => go(at - 1)}>{B.back[L]}</button> : null}
      <button type="button" className="bl-btn bl-btn--main" data-last={last || undefined} onClick={last ? onDone : () => go(at + 1)}>{last ? done : <>{G.next[L]}<span>{next.n[L]}</span></>}</button></footer>
  </div>);
}
