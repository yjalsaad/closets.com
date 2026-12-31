// "Show us your idea": a photo, a picture of a sketch, or a drawing made with the finger. Each one goes to Bonsai small and without its place and date (it is drawn again before it is sent);
// the bag keeps only its number. A thumbnail stays in this browser so that the person sees what was added.
import React, { useRef, useState } from 'react';
import { Icon } from '../design/Icon';
import { sendPicture } from './store';
import { MAX_PICS } from './lines';
import Pad from './Pad';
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
