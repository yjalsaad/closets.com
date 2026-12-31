// Addresses the way Bahrain writes them: building, road, block, area. Kept as one line the team can read; shown in the reader's language.
import { normalizeDigits } from '../forms/validate';
export const PARTS = [['flat', 'Flat', 'شقة'], ['building', 'Building', 'مبنى'], ['road', 'Road', 'طريق'], ['block', 'Block', 'مجمع']];
const RE = { flat: /\b(?:flat|apt\.?|apartment)\s*([\w-]+)|شقة\s*([\d-]+)/i, building: /\b(?:building|bldg\.?|villa|house|home)\s*(\d[\w-]*)|(?:مبنى|منزل|فيلا|بناية)\s*(\d[\d-]*)/i, road: /\b(?:road|rd\.?|street|st\.?)\s*(\d+)|(?:طريق|شارع)\s*(\d+)/i, block: /\bblock\s*(\d+)|مجمع\s*(\d+)/i };
/** 'Building 12, Road 90, Block 1014, blue gate' -> { building:'12', road:'90', block:'1014', more:'blue gate' } */
export function readLine(line) {
  let s = normalizeDigits(line || ''); const o = { flat: '', building: '', road: '', block: '', more: '' };
  for (const [k] of PARTS) { const m = s.match(RE[k]); if (m) { o[k] = m[1] || m[2]; s = s.replace(m[0], ''); } }
  o.more = s.split(/[,،]/).map(x => x.trim()).filter(Boolean).join(', '); return o;
}
export const writeLine = (o, L = 0) => [...PARTS.filter(([k]) => String(o[k] || '').trim()).map(p => `${p[1 + L]} ${normalizeDigits(o[p[0]]).trim()}`), String(o.more || '').trim()].filter(Boolean).join(L ? '، ' : ', ');
export const lineIn = (a, L) => [writeLine(readLine(a.line1), L), a.area, a.city].filter(Boolean).join(L ? '، ' : ', ');

/** the answer of the map service -> our fields. In Bahrain the block is written as the name of a small district. */
export function fromMap(r) {
  const a = (r && r.address) || {}, all = Object.values(a).map(x => normalizeDigits(x)), num = s => (normalizeDigits(s || '').match(/\d+/) || [''])[0];
  const isBlock = x => /^(block|مجمع)\s*\d+$/i.test(normalizeDigits(x).trim()), block = all.find(isBlock), area = [a.suburb, a.village, a.town, a.city_district, a.neighbourhood, a.quarter, a.city].find(x => x && !isBlock(x));
  const road = String(a.road || ''), n = /\b(road|street)\b|طريق|شارع/i.test(road) || /^\d+$/.test(road.trim()) ? num(road) : '';
  return { country: String(a.country_code || '').toUpperCase(), building: num(a.house_number), road: n, block: block ? num(block) : '', area: area || '', more: road && !n ? road : '' };
}
const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
/** where the phone is, asked only on a tap. Rejects with 'denied' | 'nowhere'. The words are a help: without them the point on the map is still kept. */
export async function locate(lang) {
  if (!navigator.geolocation) throw new Error('nowhere');
  const pos = await new Promise((yes, no) => navigator.geolocation.getCurrentPosition(yes, e => no(new Error(e && e.code === 1 ? 'denied' : 'nowhere')), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }));
  const lat = +pos.coords.latitude.toFixed(6), lng = +pos.coords.longitude.toFixed(6), rough = pos.coords.accuracy > 150;
  let words = null; try { const r = await wait(fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}&accept-language=${lang}`), 8000); if (r.ok) words = fromMap(await r.json()); } catch { /* the point is enough */ }
  return { lat, lng, rough, words };
}
