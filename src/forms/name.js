// First and last name on screen, one full name in the records.
const TWO = /^(abdul|abd|abu|abo|bu|umm|om|noor|عبد|أبو|ابو|بو|أم|ام|نور)$/i;
/** 'Maryam Al Khalifa' -> ['Maryam', 'Al Khalifa']; 'Abdul Rahman Ali' -> ['Abdul Rahman', 'Ali'] */
export function splitName(full) {
  const w = String(full || '').trim().split(/\s+/).filter(Boolean), n = w.length > 2 && TWO.test(w[0]) ? 2 : 1;
  return [w.slice(0, n).join(' '), w.slice(n).join(' ')];
}
export const joinName = (a, b) => [a, b].map(x => String(x || '').trim().replace(/\s+/g, ' ')).filter(Boolean).join(' ');
