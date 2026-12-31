// Country codes for a mobile number. Pure: the flag comes from the two letters, the names from the browser's own list.
const RAW = 'BH973 SA966 AE971 KW965 QA974 OM968 '
  + 'IN91 PK92 BD880 PH63 LK94 NP977 EG20 JO962 LB961 IQ964 SY963 YE967 PS970 IR98 TR90 GB44 US1 CA1 AU61 NZ64 IE353 '
  + 'AF93 AL355 DZ213 AD376 AO244 AR54 AM374 AW297 AT43 AZ994 BY375 BE32 BZ501 BJ229 BT975 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 KH855 CM237 CV238 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CR506 CI225 HR385 CU53 CY357 CZ420 DK45 DJ253 EC593 SV503 GQ240 ER291 EE372 SZ268 ET251 FJ679 FI358 FR33 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GT502 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 ID62 IL972 IT39 JP81 KZ7 KE254 KR82 KG996 LA856 LV371 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MR222 MU230 MX52 MD373 MC377 MN976 ME382 MA212 MZ258 MM95 NA264 NL31 NI505 NE227 NG234 MK389 NO47 PA507 PG675 PY595 PE51 PL48 PT351 PR1 RO40 RU7 RW250 SM378 SN221 RS381 SC248 SL232 SG65 SK421 SI386 SO252 ZA27 SS211 ES34 SD249 SR597 SE46 CH41 TW886 TJ992 TZ255 TH66 TL670 TG228 TN216 TM993 UG256 UA380 UY598 UZ998 VE58 VN84 ZM260 ZW263';
export const COUNTRIES = RAW.split(' ').map(x => ({ iso: x.slice(0, 2), code: x.slice(2) }));
const FIRST = { 1: 'US', 7: 'RU' };                                     // a code that several countries share
export const codeOf = iso => (COUNTRIES.find(c => c.iso === iso) || COUNTRIES[0]).code;
export const flag = iso => String.fromCodePoint(...[...iso].map(c => 127397 + c.charCodeAt(0)));
export const nameOf = (iso, lang) => { try { return new Intl.DisplayNames([lang], { type: 'region' }).of(iso) || iso; } catch { return iso; } };

const ZONES = { Bahrain: 'BH', Riyadh: 'SA', Dubai: 'AE', Kuwait: 'KW', Qatar: 'QA', Muscat: 'OM', Calcutta: 'IN', Kolkata: 'IN', Karachi: 'PK', Dhaka: 'BD', Manila: 'PH', Colombo: 'LK', Cairo: 'EG', Amman: 'JO', Beirut: 'LB', Baghdad: 'IQ', London: 'GB' };
/** the country the phone is in, from its own clock setting; nothing is asked and nothing is sent. Bahrain when unknown. */
export function here() {
  try { return ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()] || 'BH'; } catch { return 'BH'; }
}
/** '+966512345678' -> { iso, rest }; null when the number has no country code that we know. `near` settles a shared code. */
export function readPlus(s, near) {
  if (!/^\+/.test(s)) return null; const d = s.slice(1);
  for (let n = Math.min(3, d.length); n; n--) {
    const code = d.slice(0, n), all = COUNTRIES.filter(c => c.code === code);
    if (all.length) return { iso: (all.find(c => c.iso === near) || all.find(c => c.iso === FIRST[code]) || all[0]).iso, rest: d.slice(n) };
  }
  return null;
}
/** what we keep: eight digits for Bahrain, as the showroom writes them, and +code for everybody else */
export function join(iso, rest) {
  let d = String(rest || '').replace(/\D/g, ''); if (!d) return ''; if (iso === 'BH') return d;
  if (d[0] === '0' && iso !== 'IT') d = d.slice(1);
  return '+' + codeOf(iso) + d;
}
