// Stand-in pictures (2026-12-22, owner: "add any photo for now, later I will update from the hub").
// The hub always wins: as soon as a row has its own photo, nothing here is used. An empty photo or a stock one (Unsplash, Pexels)
// gets one of OUR pictures that shows the same kind of piece, and the row is marked `sample`, so the page can say so.
export const isStock = u => !String(u || '').trim() || /unsplash\.com|pexels\.com/i.test(u);
const piece = n => '/pieces/' + n + '.webp', home = n => '/home/' + n + '.webp', prof = n => '/yas-bloom/profile/closets-' + n + '.webp';

// first match on "name category" wins
const PIECES = [
  [/vanity/i, piece('vanity')], [/modular storage|storage solution/i, piece('storage')],
  [/office|desk/i, piece('office-corner')],
  [/pantry/i, piece('kitchen-wall')], [/shaker|country/i, piece('kitchen-shaker')], [/kitchen.*l-?shape|l-?shape.*kitchen/i, piece('kitchen-l')], [/kitchen/i, piece('kitchen-island')],
  [/lumina|dressing/i, home('dress')], [/walk-?in/i, piece('walkin-u')],
  [/sliding door|door.*sliding.*\bdoors\b/i, piece('door-sliding')], [/manhattan/i, piece('wardrobe-straight')], [/sliding/i, piece('wardrobe-sliding')], [/kids|executive hinged/i, piece('wardrobe-corner')], [/wardrobe|closet/i, piece('wardrobe-hinged')],
  [/console|floating tv/i, piece('tv-floating')], [/media wall/i, piece('tv-full')], [/\btv\b|media/i, piece('tv-minimal')],
  [/interior wooden/i, piece('door-single')], [/door/i, piece('door-pivot')],
];
export function withPicture(p) {
  if (!p || !String(p.category || '').trim() || !isStock(p.image_url)) return p;
  const text = `${p.name || ''} ${p.category}`; const hit = PIECES.find(([re]) => re.test(text));
  return hit ? { ...p, image_url: hit[1], sample: true } : p;
}

// photos of the real projects, from the company profile
const REAL = [[/grand tower/i, prof('grand-tower')], [/hidd heights/i, prof('hidd-heights')], [/dar al ?salam/i, prof('dar-al-salam')], [/durrat/i, prof('durrat-marina')], [/al ?sidra/i, prof('alsidra')]];
const SAMPLES = [
  [/kitchen/i, [home('kitchen'), home('island'), piece('kitchen-l'), piece('kitchen-wall')]], [/door/i, [home('doors'), piece('door-single')]], [/walk-?in/i, [home('walkin'), home('dress')]],
  [/office/i, [home('office'), piece('office-corner')]], [/wardrobe/i, [piece('wardrobe-sliding'), home('glass')]], [/tv/i, [home('tv'), piece('tv-full')]],
];
const FITOUT = [home('glass'), home('tv'), home('island'), home('walkin'), piece('office-corner'), home('doors'), piece('kitchen-island'), home('dress'), piece('tv-floating'), home('office')];
/** rows of the Projects page, each with a picture; `sample` = our design picture, not a photo of that project. No before/after without real photos. */
export function withProjectPictures(rows) {
  const used = {};
  const next = (key, list) => { const n = used[key] || 0; used[key] = n + 1; return list[n % list.length]; };
  return (rows || []).map(p => {
    if (!isStock(p.after_url) && !isStock(p.before_url)) return p;
    if (!isStock(p.cover_url)) return { ...p, before_url: '', after_url: '' };
    if (!isStock(p.after_url)) return { ...p, cover_url: p.after_url, before_url: '', after_url: '' };
    const real = REAL.find(([re]) => re.test(p.name || p.title || ''));
    if (real) return { ...p, cover_url: real[1], before_url: '', after_url: '' };
    const kind = SAMPLES.find(([re]) => re.test(p.category || ''));
    return { ...p, cover_url: kind ? next(String(kind[0]), kind[1]) : next('fit', FITOUT), before_url: '', after_url: '', sample: true };
  });
}
export const sampleLabel = ar => (ar ? 'صورة توضيحية' : 'Sample picture');
