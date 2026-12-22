// Data and copy for the e-shop (/e-shop). No React. Products themselves come live from Bonsai (website_products_public).
import { FACTS } from '../content/facts';

/* Rooms. `cat` must equal the Bonsai store category name (store_categories.name). `wall` is the paint of that room's wall
   (tokens --c-wall-*). Scene photos live in public/eshop. Order = the order you walk past them. */
export const ROOMS = [
  { id: 'dining',   cat: 'Dining Room',          wall: 'clay',  n: ['Dining room', 'غرفة الطعام'],                 t: ['Tables for six and chairs you stay in.', 'طاولات لستة وكراسي تريد البقاء عليها.'], sc: [25, 6] },
  { id: 'adult',    cat: 'Adult Bedroom',        wall: 'sage',  n: ['Bedroom', 'غرفة النوم'],                     t: ['Tall headboards, built-in light, wardrobes to the ceiling.', 'ظهور مرتفعة وإضاءة مدمجة وخزائن حتى السقف.'], sc: [9, 5, 0] },
  { id: 'storage',  cat: 'Beds with Storage',    wall: 'mist',  n: ['Beds with storage', 'أسرّة بصندوق تخزين'],   t: ['Lift the base and the bed becomes a cupboard.', 'ارفع القاعدة فيصبح السرير خزانة.'], sc: [8] },
  { id: 'kids',     cat: "Children's Room",      wall: 'straw', n: ["Children's room", 'غرفة الأطفال'],            t: ['Beds, desks and wardrobes sized for growing up.', 'أسرّة ومكاتب وخزائن تناسب النمو.'], sc: [4] },
  { id: 'lounge',   cat: 'Living Room & Lounge', wall: 'clay',  n: ['Living room & lounge', 'غرفة المعيشة والصالون'], t: ['Leather, boucle and brass for long evenings.', 'جلد وبوكليه ونحاس لأمسيات طويلة.'], sc: [2, 3] },
  { id: 'living',   cat: 'Living',               wall: 'sage',  n: ['Living', 'غرفة الجلوس'],                      t: ['Sectionals, curved sofas and centre tables.', 'ركنات وكنبات منحنية وطاولات وسطية.'], sc: [21, 22, 19, 20] },
  { id: 'coffee',   cat: 'Coffee Tables',        wall: 'straw', n: ['Coffee tables', 'طاولات القهوة'],           t: ['Low tables in walnut, glass and black steel.', 'طاولات منخفضة من الجوز والزجاج والفولاذ الأسود.'], sc: [1, 22] },
  { id: 'buffet',   cat: 'Buffets',              wall: 'mist',  n: ['Buffets', 'البوفيهات'],                       t: ['Low sideboards for plates, glass and linen.', 'خزائن منخفضة للأطباق والزجاج والمفارش.'], sc: [7, 6] },
  { id: 'mattress', cat: 'Mattresses',           wall: 'mist',  n: ['Mattresses', 'المراتب'],                      t: ['Firm, medium and soft, in every bed size.', 'صلبة ومتوسطة وناعمة بكل مقاسات الأسرّة.'], sc: [9] },
  { id: 'poufs',    cat: 'Poufs',                wall: 'clay',  n: ['Poufs', 'البوفات'],                           t: ['Round, stacked and swivel seats.', 'مقاعد مستديرة ومكدّسة ودوّارة.'], sc: [5, 0] },
  { id: 'plants',   cat: 'Plants',               wall: 'sage',  n: ['Plants', 'النباتات'],                         t: ['Palms, olive trees and figs for the corners.', 'نخيل وأشجار زيتون وتين للزوايا.'], sc: [19, 7] },
  { id: 'last',     cat: 'Last Pieces',          wall: 'straw', n: ['Last pieces', 'القطع الأخيرة'],             t: ['Single pieces that will not be made again.', 'قطع مفردة لن تُصنع مرة أخرى.'], sc: [3, 9] },
];
export const photo = n => `/eshop/s${n}.webp`;
const key = s => String(s || '').trim().toLowerCase();
export const roomOf = p => ROOMS.find(r => key(r.cat) === key(p && p.category)) || null;

/* What a piece is, read from its name. `h` = how tall it stands on the wall (share of the tallest piece). First match wins. */
export const KINDS = [
  { id: 'bedside',  re: /nightstand|bedside|commode/i,          n: ['Bedside', 'كومودينات'],       h: .36 },
  { id: 'wardrobe', re: /wardrobe|closet|cupboard/i,            n: ['Wardrobes', 'خزائن'],         h: 1 },
  { id: 'desk',     re: /desk/i,                                n: ['Desks', 'مكاتب'],             h: .92 },
  { id: 'bed',      re: /\bbed\b|headboard/i,                   n: ['Beds', 'أسرّة'],               h: .6 },
  { id: 'chair',    re: /chair|stool|pouf|bench/i,              n: ['Chairs', 'كراسي'],            h: .56 },
  { id: 'sofa',     re: /sofa|couch|sectional|lounge/i,         n: ['Sofas', 'كنبات'],             h: .5 },
  { id: 'table',    re: /table|buffet|sideboard|console/i,      n: ['Tables', 'طاولات'],           h: .5 },
];
const OTHER = { id: 'other', n: ['More', 'المزيد'], h: .6 };
/* The hub's catalogue also holds hundreds of factory parts (base units, panels). They have no category; a piece for customers has one. */
export const forShow = p => !!(p && String(p.category || '').trim());
export const kindOf = p => KINDS.find(k => k.re.test(String((p && p.name) || ''))) || OTHER;
export const kindById = id => KINDS.find(k => k.id === id) || (id === 'other' ? OTHER : null);

/* Arabic for the pieces we imported, keyed by the exact English name. A renamed or new piece falls back to what staff typed. */
const AR = {
  'Stone Storage Bed': ['سرير تخزين بلون الحجر', 'سرير مفرد من المخمل بلون الحجر، بقاعدة شرائح وصندوق تخزين يُرفع من الأسفل.'],
  'Fluted Headboard Bed': ['سرير بظهر مضلّع', 'سرير منجّد بظهر مرتفع مضلّع.'],
  'Glass-Door Wardrobe': ['خزانة بأبواب زجاجية', 'خزانة بأبواب زجاجية وإطار نحيف.'],
  'Walnut Nightstand': ['كومودينة جوز', 'طاولة سرير من الجوز والكريمي بسطح زجاجي.'],
  'Low-Profile Bed': ['سرير منخفض', 'سرير منخفض منجّد بظهر ناعم مبطّن.'],
  'Three-Door Wardrobe': ['خزانة بثلاثة أبواب', 'خزانة بثلاثة أبواب بكامل الارتفاع.'],
  'Desk with Wall Shelf': ['مكتب مع رف جداري', 'مكتب دراسة مع رف جداري مطابق لغرفة الأطفال.'],
  'Two-Drawer Bedside Chest': ['كومودينة بدرجين', 'كومودينة بدرجين عميقين.'],
  'Channel-Back Bed': ['سرير بظهر مقسّم طوليًا', 'سرير بظهر منجّد بخطوط طولية، معروض مع مفرش أخضر.'],
  'Round Dining Table': ['طاولة طعام دائرية', 'طاولة طعام دائرية على قاعدة مضلّعة.'],
  'Dining Armchair': ['كرسي طعام بذراعين', 'كرسي طعام منجّد بذراعين وظهر منحنٍ.'],
  'Rectangular Dining Table': ['طاولة طعام مستطيلة', 'طاولة طعام مستطيلة لستة أشخاص.'],
};
export const nameOf = (p, L) => (L && (p.name_ar || (AR[p.name] && AR[p.name][0]))) || p.name;
export const descOf = (p, L) => (L && (p.description_ar || (AR[p.name] && AR[p.name][1]))) || p.description || '';

/* Transparent cut-outs made from the product photos (scripts/eshop/cutouts.py). Any other photo is blended onto the wall instead. */
const CUTS = ['channel-back-bed', 'desk-with-shelf', 'dining-armchair', 'fluted-headboard-bed', 'glass-door-wardrobe', 'low-profile-bed',
  'rectangular-dining-table', 'round-dining-table', 'storage-bed-stone', 'three-door-wardrobe', 'two-drawer-chest', 'walnut-nightstand'];
export function cutOf(p) {
  const m = /\/eshop\/products\/([a-z0-9-]+)\.webp(?:\?.*)?$/.exec(String((p && p.image_url) || ''));
  return m && CUTS.includes(m[1]) ? `/eshop/cut/${m[1]}.webp` : null;
}
export const imgsOf = p => {
  const g = Array.isArray(p.gallery) ? p.gallery.map(x => (typeof x === 'string' ? x : x && x.url)).filter(Boolean) : [];
  return [p.image_url, ...g].filter(Boolean).filter((u, i, a) => a.indexOf(u) === i);
};
export const priced = p => Number(p && p.price) > 0;
export const soldOut = p => priced(p) && p.stock === 0;
export const canBuy = p => priced(p) && !soldOut(p);

/* The one styled scene whose pieces are in the shop. Points are fractions of the picture (s25). */
export const LOOK = { sc: 25, room: 'dining', points: [{ name: 'Round Dining Table', x: .5, y: .5 }, { name: 'Dining Armchair', x: .74, y: .66 }] };

export function whatsappFor(list, L, origin = 'https://the-closets.com') {
  const lines = list.map(p => `• ${nameOf(p, L)}${p.sku ? ' (' + p.sku + ')' : ''}\n${origin}${L ? '/ar' : ''}/e-shop?p=${encodeURIComponent(p.id)}`).join('\n');
  const text = L ? `السلام عليكم، أرغب بمعرفة السعر ومدة التوصيل:\n${lines}` : `Hello, I would like the price and delivery time for:\n${lines}`;
  return `${FACTS.whatsappHref}?text=${encodeURIComponent(text)}`;
}

export const S = {
  h1: ['Choose it here. Sit on it in our showroom.', 'اخترها هنا. وجرّبها في معرضنا.'],
  lede: ['Beds, tables and wardrobes, standing where you can see them. Walk along the wall and stop at the one you like.', 'أسرّة وطاولات وخزائن معروضة أمامك. تمشَّ على طول الجدار وتوقف عند ما يعجبك.'],
  walk: ['Walk the wall', 'تمشَّ على الجدار'], seeAll: ['See all pieces', 'كل القطع'],
  all: ['All pieces', 'كل القطع'], everything: ['Everything', 'الكل'], shop: ['E-shop', 'المتجر'],
  search: ['Search the shop', 'ابحث في المتجر'], clear: ['Clear', 'مسح'], sort: ['Sort', 'الترتيب'],
  sFeat: ['Featured', 'المميّزة'], sName: ['Name', 'الاسم'], sLow: ['Price, low to high', 'السعر من الأقل'], sHigh: ['Price, high to low', 'السعر من الأعلى'],
  one: ['piece', 'قطعة'], many: ['pieces', 'قطع'], none: ['Nothing matches that yet.', 'لا توجد نتائج مطابقة.'], reset: ['Show all pieces', 'اعرض كل القطع'],
  poa: ['Price on request', 'السعر عند الطلب'], add: ['Add to cart', 'أضف إلى السلة'], added: ['Added to cart', 'تمت الإضافة إلى السلة'],
  ask: ['Ask the price on WhatsApp', 'اسأل عن السعر بواتساب'], askShort: ['Ask price', 'اسأل عن السعر'], out: ['Out of stock', 'غير متوفر'],
  save: ['Save', 'حفظ'], unsave: ['Remove from saved', 'إزالة من المحفوظات'], saved: ['Saved', 'المحفوظات'], savedToast: ['Saved to your list', 'حُفظت في قائمتك'],
  savedEmpty: ['Tap the heart on any piece to keep it here, then ask for all the prices in one message.', 'اضغط على القلب في أي قطعة لتحفظها هنا، ثم اسأل عن كل الأسعار برسالة واحدة.'],
  askAll: ['Ask for all the prices', 'اسأل عن كل الأسعار'], close: ['Close', 'إغلاق'], remove: ['Remove', 'إزالة'],
  lookH: ['The round table dinner', 'عشاء الطاولة المستديرة'], lookP: ['Both pieces in this picture are in the shop.', 'القطعتان في هذه الصورة متوفرتان في المتجر.'], lookAll: ['Save the set', 'احفظ الطقم'],
  roomsH: ['Shop by room', 'تسوّق حسب الغرفة'], soonH: ['See these in the showroom', 'شاهد هذه في المعرض'], soonP: ['Their pieces are being added to the shop. Ask us what is on display today.', 'قطعها قيد الإضافة إلى المتجر. اسألنا عمّا هو معروض اليوم.'],
  howH: ['How it works', 'كيف تتم العملية'],
  how: [[['Save what you like', 'احفظ ما يعجبك'], ['Tap the heart on each piece.', 'اضغط على القلب في كل قطعة.']],
    [['Ask in one message', 'اسأل برسالة واحدة'], ['We answer on WhatsApp with the price and the delivery time.', 'نرد عليك بواتساب بالسعر ومدة التوصيل.']],
    [['Try it, then decide', 'جرّبها ثم قرّر'], ['See the piece in a showroom before you order.', 'شاهد القطعة في المعرض قبل أن تطلب.']]],
  showrooms: ['Visit a showroom', 'زر المعرض'], empty: ['New pieces for this room are being added. Visit a showroom to see them in person.', 'تُضاف قطع جديدة لهذه الغرفة. زر أحد معارضنا لرؤيتها.'],
  gone: ['This piece is no longer in the shop.', 'هذه القطعة لم تعد في المتجر.'], noall: ['Pieces appear here as soon as they are added in our store.', 'تظهر القطع هنا فور إضافتها إلى متجرنا.'],
  materials: ['Materials', 'الخامات'], lead: ['Lead time', 'مدة التجهيز'], code: ['Code', 'الرمز'], room: ['Room', 'الغرفة'], delivery: ['Delivery', 'التوصيل'], deliveryV: ['Free across Bahrain', 'مجاني في جميع أنحاء البحرين'],
  goes: ['Goes with', 'يناسبها'], seen: ['You looked at', 'شاهدتها مؤخرًا'], prev: ['Previous', 'السابق'], next: ['Next', 'التالي'], photoW: ['Photo', 'صورة'], zoom: ['See the full photo', 'شاهد الصورة كاملة'],
  share: ['Copy link', 'نسخ الرابط'], copied: ['Link copied', 'تم نسخ الرابط'], qty: ['Quantity', 'الكمية'], less: ['One less', 'أقل'], more: ['One more', 'أكثر'], filter: ['Type of piece', 'نوع القطعة'], loading: ['Loading the shop', 'جارٍ تحميل المتجر'],
};
