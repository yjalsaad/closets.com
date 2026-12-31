// "Show us your idea": a photo, a picture of a sketch, or a drawing made with the finger. Each one goes to Bonsai small and without its place and date (it is drawn again before it is sent);
// the bag keeps only its number. A thumbnail stays in this browser so that the person sees what was added.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ModalPanel } from '../a11y/dialog';
import { Icon } from '../design/Icon';
import { sendPicture } from './store';
import { MAX_PICS } from './lines';
import { G } from './text';

const KEY = 'tc.bloom.pics.v1', thumbs = () => { try { return JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, mem = {};
const keep = (id, url) => { mem[id] = url; try { const l = Object.entries({ ...thumbs(), [id]: url }).slice(-12); window.localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(l))); } catch (e) { /* no room: it is shown until the page is closed */ } };
export const thumbOf = id => mem[id] || thumbs()[id] || '';
const sized = (src, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.fillStyle = 'white'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); return c; };
const bitmap = file => (window.createImageBitmap ? window.createImageBitmap(file) : Promise.reject(new Error('old'))).catch(() => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('picture')); }; i.src = u; }));
/** a canvas or a picture -> its number in Bonsai */
async function send(src, w, h, kind) {
  let c = sized(src, w, h, 1500), q = .82, d = c.toDataURL('image/jpeg', q); while (d.length > 620000 && q > .45) { q -= .12; d = c.toDataURL('image/jpeg', q); } if (d.length > 900000) { c = sized(src, w, h, 1000); d = c.toDataURL('image/jpeg', .6); }
  const id = await sendPicture(d.split(',')[1], kind); keep(id, sized(src, w, h, 220).toDataURL('image/jpeg', .7)); return id;
}

export default function Attach({ value = [], onChange, L }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [pad, setPad] = useState(false), file = useRef(null), live = useRef(value), full = value.length >= MAX_PICS; live.current = value;
  const add = async list => { if (busy) return; setBusy(true); setErr(''); try { for (const [src, w, h, kind] of list) { const id = await send(src, w, h, kind); live.current = [...live.current, id].slice(0, MAX_PICS); onChange(live.current); } } catch (e) { setErr((/rate_limited/.test(e && e.message) ? G.picMany : e && e.message === 'picture' ? G.picBad : G.picFail)[L]); } finally { setBusy(false); } };
  const pick = async e => { const l = [...(e.target.files || [])].slice(0, MAX_PICS - value.length); e.target.value = ''; if (!l.length) return; setErr(''); try { const b = await Promise.all(l.map(bitmap)); await add(b.map(i => [i, i.width, i.height, 'photo'])); } catch (x) { setErr(G.picBad[L]); } };
  return (<div className="bl-att">
    <input ref={file} type="file" accept="image/*" multiple hidden onChange={pick} data-testid="bl-file" />
    <div className="bl-att__b"><button type="button" disabled={full || busy} onClick={() => file.current.click()}><Icon name="image" size={26} />{G.photo[L]}</button><button type="button" disabled={full || busy} onClick={() => setPad(true)}><Icon name="ruler" size={26} />{G.draw[L]}</button></div>
    {value.length ? <ul className="bl-att__l">{value.map((id, i) => <li key={id}>{thumbOf(id) ? <img src={thumbOf(id)} alt={`${G.pic[L]} ${i + 1}`} /> : <Icon name="image" size={26} />}<button type="button" aria-label={`${G.picOff[L]} ${i + 1}`} onClick={() => onChange(value.filter(x => x !== id))}><Icon name="close" size={16} /></button></li>)}</ul> : null}
    <p className="bl-hint" role="status">{busy ? G.picBusy[L] : full ? G.picFull[L] : value.length ? G.picOk[L] : G.picP[L]}</p>{err ? <p className="bl-err" role="alert">{err}</p> : null}
    {pad ? <Pad L={L} onClose={() => setPad(false)} onDone={c => { setPad(false); add([[c, c.width, c.height, 'sketch']]); }} /> : null}
  </div>);
}

/* squared paper and a pen. A line is kept as its points, so one step back is one line back */
function Pad({ L, onClose, onDone }) {
  const el = useRef(null), lines = useRef([]), now = useRef(null), [n, setN] = useState(0);
  const paint = () => {
    const c = el.current; if (!c) return; const g = c.getContext('2d'), css = getComputedStyle(c), k = c.width / Math.max(1, c.clientWidth); g.fillStyle = css.backgroundColor; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = css.borderTopColor; g.lineWidth = 1; const s = 28 * k; g.beginPath(); for (let x = s; x < c.width; x += s) { g.moveTo(x, 0); g.lineTo(x, c.height); } for (let y = s; y < c.height; y += s) { g.moveTo(0, y); g.lineTo(c.width, y); } g.stroke();
    g.strokeStyle = css.color; g.fillStyle = css.color; g.lineWidth = 3 * k; g.lineCap = g.lineJoin = 'round';
    lines.current.forEach(l => { g.beginPath(); if (l.length === 1) { g.arc(l[0][0], l[0][1], 2 * k, 0, 7); g.fill(); return; } g.moveTo(...l[0]); for (let i = 1; i < l.length - 1; i++) g.quadraticCurveTo(l[i][0], l[i][1], (l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2); g.lineTo(...l[l.length - 1]); g.stroke(); });
  };
  /* the paper keeps its size once something is on it: turning the phone does not stretch the drawing */
  useEffect(() => { const c = el.current, fit = () => { if (lines.current.length) return; const k = Math.min(3, window.devicePixelRatio || 1); c.width = Math.round(c.clientWidth * k); c.height = Math.round(c.clientHeight * k); paint(); }; fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, []);
  const at = e => { const c = el.current, r = c.getBoundingClientRect(); return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height]; };
  const down = e => { if (e.button) return; e.preventDefault(); try { el.current.setPointerCapture(e.pointerId); } catch (x) { /* a pen that is gone */ } now.current = [at(e)]; lines.current.push(now.current); paint(); };
  const go = e => { if (!now.current) return; (e.nativeEvent.getCoalescedEvents ? e.nativeEvent.getCoalescedEvents() : []).concat(e.nativeEvent).forEach(x => now.current.push(at(x))); paint(); };
  const up = () => { if (!now.current) return; now.current = null; setN(lines.current.length); }, back = all => { lines.current = all ? [] : lines.current.slice(0, -1); setN(lines.current.length); paint(); };
  return createPortal(<div className="bl bl-pad" dir={L ? 'rtl' : 'ltr'}><ModalPanel labelledBy="bl-pad" onClose={onClose} className="bl-pad__in"><header><h2 id="bl-pad" className="bl-h3">{G.padH[L]}</h2><button type="button" className="bl-round" aria-label={G.shut[L]} onClick={onClose}><Icon name="close" size={22} /></button></header>
    <p className="bl-hint">{G.padP[L]}</p><canvas ref={el} role="img" aria-label={G.padH[L]} onPointerDown={down} onPointerMove={go} onPointerUp={up} onPointerCancel={up} />
    <footer><button type="button" className="bl-btn bl-btn--line" disabled={!n} onClick={() => back(false)}>{G.undo[L]}</button><button type="button" className="bl-btn bl-btn--line" disabled={!n} onClick={() => back(true)}>{G.wipe[L]}</button><button type="button" className="bl-btn bl-btn--main" disabled={!n} onClick={() => onDone(el.current)}>{G.padOk[L]}</button></footer></ModalPanel></div>, document.body);
}
