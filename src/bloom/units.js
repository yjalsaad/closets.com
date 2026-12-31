// The unit a visitor reads: cm, mm, m or inches. A design is always kept in cm (that is what the workshop gets); only what is shown on the screen changes. Remembered in this browser.
import { useEffect, useState } from 'react';

export const UNITS = { cm: ['cm', 'سم'], mm: ['mm', 'مم'], m: ['m', 'م'], in: ['in', 'بوصة'] }, ORDER = Object.keys(UNITS);
const KEY = 'tc.bloom.unit', all = new Set(); let now = (() => { try { const v = window.localStorage.getItem(KEY); return ORDER.includes(v) ? v : 'cm'; } catch (e) { return 'cm'; } })();
export const unit = () => now;
export function setUnit(u) { if (!ORDER.includes(u) || u === now) return; now = u; try { window.localStorage.setItem(KEY, u); } catch (e) { /* no storage */ } all.forEach(f => f(u)); }
export const nextUnit = () => setUnit(ORDER[(ORDER.indexOf(now) + 1) % ORDER.length]);
export function useUnit() { const [u, set] = useState(now); useEffect(() => { all.add(set); set(now); return () => { all.delete(set); }; }, []); return u; }
/** centimetres -> the number in a unit, as text. `fine` keeps the tenth of a centimetre (a hinge, a runner) */
export function num(cm, u = now, fine) {
  if (u === 'mm') return String(Math.round(cm * 10)); if (u === 'm') return (Math.round(cm * 10) / 1000).toFixed(cm % 1 && fine ? 3 : 2); if (u === 'in') return String(Math.round((cm / 2.54) * (cm < 30 ? 10 : 2)) / (cm < 30 ? 10 : 2)); return String(fine ? Math.round(cm * 10) / 10 : Math.round(cm));
}
export const say = (cm, L, u = now, fine) => `${num(cm, u, fine)} ${UNITS[u][L]}`;
/** what somebody typed in a unit -> whole centimetres, or NaN */
export function back(text, u = now) { const n = parseFloat(String(text).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/g, '.')); return Math.round(u === 'mm' ? n / 10 : u === 'm' ? n * 100 : u === 'in' ? n * 2.54 : n); }
/** a line of the summary that holds a size in cm, in the unit of the visitor */
export const inUnit = (text, L, u = now) => (u === 'cm' ? text : String(text).replace(/(\d+(?:\.\d+)?) ?(cm|سم)(?![A-Za-z\u0621-\u064a])/g, (_, n) => say(+n, L, u, true)));
