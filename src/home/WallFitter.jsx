// The home hero: a real wall with a wardrobe on it. Pull the handle and the wardrobe refits itself, in millimetres.
// The bays are photographs straightened out of our walk-in picture (public/home/bay-*.webp); the doors are real board finishes.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LangLink as Link } from '../seo/lang';
import { Icon } from '../design/Icon';

const B = '/yas-bloom/collections/collection-2023-2025/';
export const FINISHES = [
  { id: 'walnut', name: 'Kaiser Walnut', img: B + 'kaiser-walnut-102019-tx04-thumb.webp', wall: 'sage' },
  { id: 'oak', name: 'Celestine Oak', img: B + 'celestine-oak-32374-tx04-thumb.webp', wall: 'clay' },
  { id: 'dark', name: 'Agostino Oak', img: B + 'agostino-oak-13833-tx04-thumb.webp', wall: 'straw' },
  { id: 'cream', name: 'Cream', img: B + 'cream-ss6017-tx01-thumb.webp', wall: 'mist' },
  { id: 'lino', name: 'Lino', img: B + 'lino-71184-tx02-thumb.webp', wall: 'sage' },
  { id: 'marble', name: 'History Parlor', img: B + 'history-parlor-18100-tx03-thumb.webp', wall: 'plain' },
];
/* modules: the width each one likes to be, in mm, when 2,400 mm tall */
const W = { door: 480, hang: 900, bags: 620, shirts: 820 };
const ORDER = ['door', 'hang', 'bags', 'door', 'shirts', 'door', 'hang', 'door', 'bags', 'shirts', 'door'];
export const MIN = 1200, H = 2400, STEP = 50;

/** which modules fill a wall of `mm`: as many as fit, all stretched by the same few percent so the run is exact */
export function fit(mm) {
  let sum = 0, best = null;
  ORDER.forEach((m, i) => { sum += W[m]; const s = mm / sum, d = Math.abs(Math.log(s)); if (!best || d < best.d) best = { n: i + 1, sum, d }; });
  let x = 0;
  return ORDER.slice(0, best.n).map(m => { const w = W[m] / best.sum * 100, r = { m, x, w }; x += w; return r; });
}

const T = {
  drag: ['Pull to your wall width', 'اسحب إلى عرض جدارك'], wall: ['Wall width', 'عرض الجدار'], finish: ['Finish', 'التشطيب'],
  design: ['Design yours in 3D', 'صمّم خزانتك ثلاثية الأبعاد'], open: ['Open the door', 'افتح الباب'], mm: ['mm', 'مم'],
};
const nf = n => new Intl.NumberFormat('en-GB').format(n);
const calm = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };

export default function WallFitter({ lang, title, lede, cta, banner }) {
  const L = lang === 'ar' ? 1 : 0;
  const [mm, setMm] = useState(3600); const [max, setMax] = useState(4800);
  const [fin, setFin] = useState(FINISHES[0]); const [ajar, setAjar] = useState(-1);
  const [intro, setIntro] = useState(false); const [drag, setDrag] = useState(false);
  const stage = useRef(null); const start = useRef(null); const touched = useRef(false);
  const mods = useMemo(() => fit(mm), [mm]);
  const clamp = useCallback(v => Math.min(max, Math.max(MIN, Math.round(v / STEP) * STEP)), [max]);

  // how wide a wall fits on this screen, at the scale the wardrobe is drawn
  useEffect(() => {
    const el = stage.current; if (!el) return undefined;
    const read = () => { const h = parseFloat(getComputedStyle(el).height) || 420; const m = Math.floor(el.clientWidth / h * H / 100) * 100; const top = Math.min(6400, Math.max(MIN + 400, m)); setMax(top); setMm(v => Math.min(v, top)); };
    read(); if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, []);

  // arrival: built from the left, doors swing away from the open bays, then the wall grows once to show what the handle does
  useEffect(() => {
    if (calm()) return undefined;
    setIntro(true); let raf = 0;
    const t = setTimeout(() => {
      const el = stage.current; if (!el || touched.current) return;
      const h = parseFloat(getComputedStyle(el).height) || 420; const room = Math.min(6400, Math.floor(el.clientWidth / h * H / 100) * 100);
      const from = Math.min(3600, room), to = Math.round(Math.min(room * .86, 5200) / STEP) * STEP, t0 = performance.now();
      const run = now => { if (touched.current) return; const p = Math.min(1, (now - t0) / 1700), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; setMm(Math.round((from + (to - from) * e) / 10) * 10); if (p < 1) raf = requestAnimationFrame(run); };
      raf = requestAnimationFrame(run);
    }, 2100);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, []);

  const down = e => { touched.current = true; e.currentTarget.setPointerCapture(e.pointerId); start.current = { x: e.clientX, mm }; setDrag(true); };
  const move = e => { if (!start.current) return; const h = stage.current.clientHeight; setMm(clamp(start.current.mm + (e.clientX - start.current.x) * (L ? -1 : 1) / h * H)); };
  const up = () => { start.current = null; setDrag(false); };
  const keys = e => {
    const fwd = L ? 'ArrowLeft' : 'ArrowRight', back = L ? 'ArrowRight' : 'ArrowLeft';
    const v = { [fwd]: mm + 100, ArrowUp: mm + 100, [back]: mm - 100, ArrowDown: mm - 100, PageUp: mm + 500, PageDown: mm - 500, Home: MIN, End: max }[e.key];
    if (v == null) return; e.preventDefault(); touched.current = true; setMm(clamp(v));
  };

  return (
    <section className="wf" data-intro={intro || undefined} data-drag={drag || undefined} style={{ '--wall': `var(--c-wall-${fin.wall})`, '--board': `url(${fin.img})` }} aria-labelledby="wf-h">
      {banner}
      <div className="container wf__copy">
        <h1 id="wf-h">{title}</h1>
        <div className="wf__side"><p>{lede}</p><div className="wf__cta"><Link to="/booking" className="btn-clay">{cta}</Link><Link to="/wardrobe-planner" className="btn-line">{T.design[L]}</Link></div></div>
      </div>
      <div className="container wf__room">
        <div className="wf__stage" ref={stage}>
          <div className="wf__run" style={{ '--mm': mm }}>
            <div className="wf__dim" aria-hidden="true"><i /><b><bdi dir="ltr">{nf(mm)}</bdi> {T.mm[L]}</b><i /></div>
            <div className="wf__box">
              {mods.map(({ m, x, w }, i) => (
                <div key={i} className={'wf__mod wf__mod--' + m} style={{ insetInlineStart: x + '%', width: w + '%', '--i': i }}>
                  {m === 'door' ? (<>
                    <span className="wf__in" style={{ backgroundImage: `url(/home/bay-${i % 2 ? 'shirts' : 'bags'}.webp)` }} />
                    <button type="button" className="wf__leaf" data-open={ajar === i || undefined} tabIndex={-1} aria-hidden="true" onClick={() => setAjar(a => (a === i ? -1 : i))}><u /></button>
                  </>) : (<><span className="wf__in" style={{ backgroundImage: `url(/home/bay-${m}.webp)` }} /><span className="wf__leaf wf__leaf--away" aria-hidden="true"><u /></span></>)}
                </div>))}
            </div>
            <div className="wf__grip" role="slider" tabIndex={0} aria-label={T.wall[L]} aria-valuemin={MIN} aria-valuemax={max} aria-valuenow={mm} aria-valuetext={nf(mm) + ' ' + T.mm[L]}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
              <span className="wf__knob"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" /></svg></span><em>{T.drag[L]}</em>
            </div>
          </div>
        </div>
      </div>
      <div className="container wf__bar">
        <div className="wf__fin" role="radiogroup" aria-label={T.finish[L]}>
          {FINISHES.map(f => <button key={f.id} type="button" role="radio" aria-checked={f === fin} aria-label={f.name} onClick={() => { touched.current = true; setFin(f); }} style={{ backgroundImage: `url(${f.img})` }} />)}
        </div>
        <span className="wf__name" lang="en" dir="ltr">{fin.name}</span>
        <a className="wf__down" href="#rooms" aria-label={L ? 'الغرف' : 'Rooms'}><Icon name="chevron-down" size={22} /></a>
      </div>
    </section>
  );
}
