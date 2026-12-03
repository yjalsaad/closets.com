/* [IKHTARHA 2026-11-08] اختارها — printable reward certificate + quotation invite section (A4, Arabic RTL first).
 * Pure functions → HTML strings, so the same page prints from OneQuote (appended after the untouched quotation pages),
 * from the campaign studio, and (a copy) from the website. QR codes are inline SVG (no canvas, prints sharp).
 * Copy of closets-hub/src/campaigns/ikhtarha/certificate.js — keep the two in step. */
import qrcode from 'qrcode-generator';

export const LOGO = (typeof window !== 'undefined' ? window.location.origin : 'https://closets-website.vercel.app') + '/brand/closets-logo-clear.png';
const C = { orange: '#23807C', burgundy: '#4A2C82', cream: '#FFFFFF', grey: '#F1ECF8', ink: '#3A1F6B', muted: '#6A4FA3', gold: '#9FDDD8' };   // [2026-11-09] Ekhtar-ha brand kit (purple · turquoise)
const ORIGIN = LOGO.replace(/\/brand\/.*$/, '');
/** campaign asset URL: absolute https, or a /brand/… path served by this app */
export const assetUrl = (u) => (!u ? '' : /^https:\/\//.test(u) ? u : ORIGIN + (u.startsWith('/') ? u : '/' + u));
const HEX = /^#[0-9A-Fa-f]{6}$/;

/** [2026-11-09 brand kit] campaigns saved before the Ekhtar-ha kit still carry the old default pack (burgundy #5B1520 / orange #FF7A00 / beige):
 *  treat that pack as "not customised" and use the kit colours instead. Any other (custom) colour is kept. */
export const KIT = { primary: '#4A2C82', accent: '#23807C', sand: '#F1ECF8', taupe: '#9FDDD8', charcoal: '#3A1F6B' };
const LEGACY = { primary: '#5B1520', accent: '#FF7A00', sand: '#EFE8E0', taupe: '#B9ADA1', charcoal: '#2D2D2D' };
export function kitColours(b) {
  const o = { ...(b || {}) };
  Object.keys(KIT).forEach((k) => { if (!o[k] || String(o[k]).toUpperCase() === LEGACY[k]) o[k] = KIT[k]; });
  return o;
}
/** inline CSS variables from a campaign brand (only well-formed hex values are used) */
export const brandVars = (b) => { b = kitColours(b); const v = []; if (HEX.test(b.primary || '')) v.push('--ikh-b:' + b.primary); if (HEX.test(b.accent || '')) v.push('--ikh-o:' + b.accent); if (HEX.test(b.sand || '')) v.push('--ikh-s:' + b.sand); return v.join(';'); };
export const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function qrSvg(text, cell = 4) {
  const q = qrcode(0, 'M'); q.addData(String(text)); q.make();
  return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
}
const money = (n) => 'BD ' + Number(n || 0).toFixed(3);
const day = (d, ar) => (d ? new Date(d + (String(d).length === 10 ? 'T00:00:00' : '')).toLocaleDateString(ar ? 'ar-BH' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' }) : '—');

/** headline value of a reward: "10%", "BD 50.000", or the gift name */
export function rewardValueText(r, ar) {
  if (!r) return '';
  if (r.type === 'percent') return `${Number(r.value)}%`;
  if (r.type === 'fixed') return money(r.value);
  return ar ? (r.name_ar || r.name_en) : (r.name_en || r.name_ar);
}
export function rewardSentence(r, ar) {
  if (!r) return '';
  if (r.type === 'percent') return ar ? `لقد حصلت على خصم ${Number(r.value)}٪` : `You won ${Number(r.value)}% off`;
  if (r.type === 'fixed') return ar ? `لقد حصلت على خصم ${money(r.value)}` : `You won ${money(r.value)} off`;
  return ar ? `لقد حصلت على: ${r.name_ar || r.name_en}` : `You won: ${r.name_en || r.name_ar}`;
}

const FONTS = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@700;800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap">`;
const CSS = `.ikh-page,.ikh-invite{--ikh-b:#4A2C82;--ikh-o:#23807C;--ikh-s:#F1ECF8}
.ikh-page{width:210mm;min-height:297mm;box-sizing:border-box;padding:16mm 16mm 14mm;margin:0 auto;background:var(--ikh-s);color:${C.ink};
  font-family:"IBM Plex Sans Arabic",-apple-system,BlinkMacSystemFont,"SF Arabic","Segoe UI",Tahoma,Arial,sans-serif;position:relative;page-break-before:always;break-before:page;
  -webkit-print-color-adjust:exact;print-color-adjust:exact;overflow:hidden}
.ikh-page *{box-sizing:border-box}
.ikh-frame{position:absolute;inset:8mm;border:1.2px solid color-mix(in srgb,var(--ikh-b) 14%,transparent);border-radius:6mm;pointer-events:none}
.ikh-frame:after{content:"";position:absolute;inset:3mm;border:.6px solid ${C.gold}66;border-radius:4mm}
.ikh-top{display:flex;justify-content:space-between;align-items:center;position:relative}
.ikh-logo{height:24mm;width:auto}
.ikh-tag{font-size:9pt;letter-spacing:.2em;color:${C.muted};text-transform:uppercase}
.ikh-hero{margin:18mm 0 8mm;text-align:center;position:relative}
.ikh-clogo{height:30mm;width:auto;display:block;margin:0 auto 4mm}
.ikh-eyebrow{font-size:11pt;color:var(--ikh-o);font-weight:700;letter-spacing:.08em}
.ikh-title{font-family:"Alexandria","IBM Plex Sans Arabic",sans-serif;font-size:40pt;font-weight:900;color:var(--ikh-b);margin:2mm 0 1mm;line-height:1.1}
.ikh-sub{font-size:13pt;color:${C.ink}}
.ikh-prize{margin:7mm auto 5mm;max-width:150mm;background:#fff;border-radius:6mm;padding:8mm 10mm;text-align:center;box-shadow:0 0 0 .6px color-mix(in srgb,var(--ikh-b) 14%,transparent);position:relative}
.ikh-prize:before{content:"";position:absolute;inset-inline:0;top:0;height:2.2mm;border-radius:6mm 6mm 0 0;background:var(--ikh-o)}
.ikh-value{font-family:"Alexandria","IBM Plex Sans Arabic",sans-serif;font-size:46pt;font-weight:900;color:var(--ikh-o);line-height:1;margin:2mm 0}
.ikh-name{font-size:15pt;font-weight:700;color:var(--ikh-b)}
.ikh-desc{font-size:10.5pt;color:${C.muted};margin-top:2mm}
.ikh-grid{display:grid;grid-template-columns:1fr 1fr;gap:3mm 8mm;max-width:150mm;margin:0 auto;font-size:10.5pt}
.ikh-grid div{display:flex;justify-content:space-between;align-items:baseline;border-bottom:.5px solid color-mix(in srgb,var(--ikh-b) 14%,transparent);padding:2mm 0;gap:3mm}
.ikh-grid span{white-space:nowrap}
.ikh-grid b{color:var(--ikh-b)}
.ikh-foot{display:grid;grid-template-columns:34mm 1fr;gap:6mm;align-items:center;max-width:150mm;margin:8mm auto 0}
.ikh-qr svg{width:34mm;height:34mm;display:block;background:#fff;border-radius:2mm}
.ikh-terms{font-size:9pt;color:${C.muted};line-height:1.6}
/* [IKH-TC 2026-12-03] "terms and conditions apply" on the certificate; the policy page in Arabic and English side by side */
.ikh-tc{margin-top:3mm;font-size:9.5pt;font-weight:700;color:var(--ikh-b);display:flex;justify-content:center;gap:3mm;flex-wrap:wrap}
.ikh-tc span{white-space:nowrap}
.ikh-pol{position:relative;margin-top:5mm;font-size:8.3pt;line-height:1.42}
.ikh-pol-h{display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin:0 0 3mm}
.ikh-pol-h h2{margin:0;font-size:15pt;color:var(--ikh-b)}.ikh-pol-h p{margin:1mm 0 0;font-size:8.6pt;color:${C.muted}}
.ikh-pol-row{display:grid;grid-template-columns:1fr 1fr;gap:7mm;padding:1.6mm 0;border-top:.5px solid color-mix(in srgb,var(--ikh-b) 14%,transparent)}
.ikh-pol-row.is-new{background:color-mix(in srgb,var(--ikh-o) 9%,transparent);border-radius:2mm;padding-inline:2mm}
.ikh-pol .en{direction:ltr;text-align:left;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
.ikh-pol .ar{direction:rtl;text-align:right}
.ikh-pol b{color:var(--ikh-b)}
.ikh-ref{font-family:"SF Mono",Menlo,Consolas,monospace;letter-spacing:.04em;direction:ltr;unicode-bidi:embed;white-space:nowrap;font-size:.92em}
.ikh-band{position:absolute;inset-inline:0;bottom:0;height:9mm;background:var(--ikh-b);color:#fff;display:flex;align-items:center;justify-content:center;font-size:9pt;letter-spacing:.14em}
.ikh-invite{border:1px solid color-mix(in srgb,var(--ikh-b) 20%,transparent);border-radius:5mm;padding:7mm 8mm;background:var(--ikh-s);display:grid;grid-template-columns:1fr 34mm;gap:6mm;align-items:center;
  font-family:"IBM Plex Sans Arabic",-apple-system,BlinkMacSystemFont,"SF Arabic","Segoe UI",Tahoma,Arial,sans-serif;color:${C.ink};page-break-inside:avoid;break-inside:avoid;margin-top:8mm;
  -webkit-print-color-adjust:exact;print-color-adjust:exact}
.ikh-invite h3{margin:0 0 1mm;font-size:16pt;color:var(--ikh-b)}
.ikh-invite .k{display:inline-block;margin-top:2mm;padding:1.5mm 3mm;border-radius:2mm;background:#fff;border:1px dashed var(--ikh-o);font-weight:800;color:var(--ikh-o);font-size:12pt}
.ikh-invite .qr svg{width:34mm;height:34mm;display:block;background:#fff}
@media print{.ikh-page{margin:0;box-shadow:none}}
@page{size:A4;margin:0}
`;
export const CERT_CSS = CSS;

/** [IKH-TC 2026-12-03] */
export const TC_APPLY = ['Terms and conditions apply', 'تطبق الشروط والأحكام'];
export const VOUCHER_MONTHS = 6;
export const VOUCHER_NOTE = ['This quotation already has a special discount, and discounts are not combined. Your prize is kept for you as a voucher on your next order, valid for six months.',
  'هذا العرض حاصل مسبقاً على خصم خاص، والخصومات لا تُجمع. لذلك تُحفظ جائزتك كقسيمة على طلبك القادم، صالحة لمدة ستة أشهر.'];
/** date + n months (ISO yyyy-mm-dd), from a timestamp or a date */
export function addMonths(d, n) {
  const t = d ? new Date(d) : new Date();
  if (Number.isNaN(t.getTime())) return null;
  const y = t.getUTCFullYear(), m = t.getUTCMonth() + n, dd = t.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(dd, last))).toISOString().slice(0, 10);
}

/** the reward certificate page (one A4 page, its own page break) */
export function certificatePage(r, { ar = true, totalDiscount = null, manualDiscount = false, verifyBase = (typeof window !== 'undefined' ? window.location.origin : 'https://closets-website.vercel.app') + '/campaign/ikhtarha/verify' } = {}) {
  const L = (en, a) => (ar ? a : en);
  const verify = `${verifyBase}?t=${encodeURIComponent(r.verify_token || '')}`;
  const desc = ar ? (r.description_ar || r.description_en) : (r.description_en || r.description_ar);
  const discount = Number(r.discount_amount) > 0 ? money(r.discount_amount) : null;
  const b = r.brand || {}; const clogo = assetUrl(b.logo);
  // [IKH-TC 2026-12-03] a quotation that already carries a manual (special) discount: the prize is not combined with it — it becomes a
  // voucher for the customer's next order, valid six months from the day it was won (policy item "Quotations with a special discount")
  const voucher = !!(manualDiscount || r.manual_discount) && (r.type === 'percent' || r.type === 'fixed');
  const vUntil = voucher ? addMonths(r.revealed_at, VOUCHER_MONTHS) : null;
  return `<section class="ikh-page" dir="${ar ? 'rtl' : 'ltr'}" lang="${ar ? 'ar' : 'en'}" style="${esc(brandVars(b))}">
  <div class="ikh-frame"></div>
  <div class="ikh-top"><img class="ikh-logo" src="${LOGO}" alt="The Closets International"><span class="ikh-tag">${L('Reward certificate', 'شهادة جائزة')}</span></div>
  <div class="ikh-hero">
    ${clogo ? `<img class="ikh-clogo" src="${esc(clogo)}" alt="${L('Ikhtarha', 'اختارها')}">` : `<div class="ikh-eyebrow">${L('IKHTARHA · CHOOSE YOUR BOX', 'اختارها · اختر صندوقك')}</div>`}
    <div class="ikh-title">${L('Congratulations!', 'مبروك!')}</div>
    <div class="ikh-sub">${esc(L('You chose — and your reward is here.', 'اختارها وجائزتك وصلت!'))}</div>
  </div>
  <div class="ikh-prize">
    ${r.image_url && /^https:\/\//.test(r.image_url) ? `<img src="${esc(r.image_url)}" alt="" style="display:block;width:38mm;height:38mm;object-fit:contain;margin:0 auto 3mm;background:#fff;border-radius:3mm">` : ''}
    <div class="ikh-name">${esc(rewardSentence(r, ar))}</div>
    <div class="ikh-value">${esc(rewardValueText(r, ar))}</div>
    <div class="ikh-name">${esc(ar ? r.name_ar : r.name_en)}</div>
    ${desc ? `<div class="ikh-desc">${esc(desc)}</div>` : ''}
    <div class="ikh-desc">${esc(voucher ? L('A voucher for your next order with The Closets International.', 'قسيمة لطلبك القادم من الخزائن العالمية.') : L('On your order with The Closets International.', 'على طلبك من الخزائن العالمية.'))}</div>
    <div class="ikh-tc"><span>${TC_APPLY[1]}</span><span>·</span><span>${TC_APPLY[0]}</span></div>
  </div>
  <div class="ikh-grid">
    <div><span>${L('Customer', 'العميل')}</span><b>${esc(r.customer_name)}</b></div>
    <div><span>${L('Quotation', 'الكوتيشن')}</span><b class="ikh-ref">${esc(r.quote_no)}</b></div>
    <div><span>${L('Reward reference', 'مرجع الجائزة')}</span><b class="ikh-ref">${esc(r.ref)}</b></div>
    <div><span>${L('Valid until', 'صالحة حتى')}</span><b>${esc(day(voucher ? vUntil : r.expires_at, ar))}</b></div>
    ${discount ? `<div><span>${L('Discount value', 'قيمة الخصم')}</span><b>${esc(discount)}</b></div>` : ''}
    ${voucher ? `<div><span>${L('Applies to', 'تُطبّق على')}</span><b>${L('Your next order', 'طلبك القادم')}</b></div>` : ''}
    ${!voucher && discount && Number(r.quote_total) > 0 ? `<div><span>${L('Quotation total', 'إجمالي الكوتيشن')}</span><b>${esc(money(r.quote_total))}</b></div><div><span>${L('Total after reward', 'الإجمالي بعد الجائزة')}</span><b>${esc(money(Math.max(Number(r.quote_total) - Number(totalDiscount != null ? totalDiscount : r.discount_amount || 0), 0)))}</b></div>` : ''}
    <div><span>${L('Issued', 'تاريخ الإصدار')}</span><b>${esc(day(r.revealed_at, ar))}</b></div>
  </div>
  <div class="ikh-foot">
    <div class="ikh-qr">${qrSvg(verify, 3)}</div>
    <div class="ikh-terms">${voucher ? `<b>${L('Next-order voucher', 'قسيمة للطلب القادم')}</b><br>${esc(L(VOUCHER_NOTE[0], VOUCHER_NOTE[1]))}<br>` : `<b>${L('How to use it', 'طريقة الاستخدام')}</b><br>${esc(L('Show this certificate (printed or on your phone) when you confirm your order. Our team scans the code to verify it.', 'اعرض هذه الشهادة (مطبوعة أو على جوالك) عند تأكيد طلبك، وسيقوم فريقنا بمسح الرمز للتحقق منها.'))}<br>`}
      ${esc(ar ? (r.terms_ar || '') : (r.terms_en || ''))}<br><i>${L('Terms and conditions apply — see the Reward & Gift Card Policy attached.', 'تطبق الشروط والأحكام — راجع سياسة الجوائز وبطاقات الهدايا المرفقة.')}</i></div>
  </div>
  <div class="ikh-band">THE CLOSETS INTERNATIONAL · الخزائن العالمية</div>
</section>`;
}

/** the "you have a surprise" block added at the end of the quotation */
// [IKHTARHA 2026-11-08g] several draws → one certificate page per prize; "total after" counts every prize's discount
export function certificatePages(rewards, opts = {}) {
  const list = (rewards || []).filter(Boolean);
  const totalDiscount = list.reduce((n, x) => n + (Number(x.discount_amount) || 0), 0);
  return list.map((x) => certificatePage(x, { ...opts, totalDiscount })).join('') + (list.length ? policyPage({ ar: opts.ar !== false, brand: list[0].brand }) : '');
}

export function inviteBlock({ code, link, ends, ar = true, brand }) {
  const L = (en, a) => (ar ? a : en); const clogo = assetUrl((brand || {}).logo);
  return `<div class="ikh-invite" dir="${ar ? 'rtl' : 'ltr'}" style="${esc(brandVars(brand))}">
  <div>${clogo ? `<img src="${esc(clogo)}" alt="" style="height:16mm;width:auto;display:block;margin-bottom:2mm">` : ''}
    <h3>${esc(L('A surprise from The Closets International!', 'عندك مفاجأة من الخزائن العالمية!'))}</h3>
    <div>${esc(L('Scan the code or open the link, choose your box and discover your reward.', 'امسح الكود أو افتح الرابط، واختار صندوقك لتكتشف جائزتك.'))}</div>
    <div class="k ikh-ref">${esc(code)}</div>
    <div style="font-size:9pt;margin-top:2mm;direction:ltr;text-align:${ar ? 'right' : 'left'}">${esc(link)}</div>
    <div style="font-size:9pt;color:${C.muted};margin-top:1mm">${esc(L('Campaign: Ikhtarha — one box per quotation', 'الحملة: اختارها — صندوق واحد لكل كوتيشن'))}${ends ? ' · ' + esc(L('until ', 'حتى ')) + esc(day(ends, ar)) : ''}</div>
  </div>
  <div class="qr">${qrSvg(link, 3)}</div>
</div>`;
}

/** full stand-alone document (studio / website print) */
export function certificateDocument(rewards, { ar = true, title, totalDiscount = null } = {}) {
  const list = Array.isArray(rewards) ? rewards : [rewards];
  return `<!doctype html><html dir="${ar ? 'rtl' : 'ltr'}" lang="${ar ? 'ar' : 'en'}"><head><meta charset="utf-8"><title>${esc(title || 'Ikhtarha')}</title>
${FONTS}<style>html,body{margin:0;background:#F1ECF8}${CSS}.ikh-page:first-of-type{page-break-before:auto;break-before:auto}</style></head>
<body>${list.map((r) => certificatePage(r, { ar, totalDiscount })).join('')}${list.length ? policyPage({ ar, brand: list[0].brand }) : ''}<script>window.onload=function(){var im=[].slice.call(document.images);Promise.all(im.map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;})})).then(function(){setTimeout(function(){window.print()},300)})}<\/script></body></html>`;
}

/** append extra sections to a complete quotation HTML document (the quotation pages stay untouched) */
export function appendToQuoteHtml(html, extraHtml) {
  const extra = `<style>${CSS}</style>${extraHtml}`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, extra + '</body>') : html + extra;
}

/** "invite card" print for Quote+ quotations (customer_quotes) that have no OneQuote PDF to extend */
export function inviteDocument({ code, link, ends, customer, quoteNo, ar = true, brand }) {
  return `<!doctype html><html dir="${ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>Ikhtarha ${esc(code)}</title>${FONTS}<style>
  body{margin:0;font-family:"IBM Plex Sans Arabic",-apple-system,BlinkMacSystemFont,"SF Arabic","Segoe UI",Tahoma,sans-serif;color:#3A1F6B}${CSS}
  .wrap{width:148mm;margin:12mm auto}.hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:4mm}.hd img{height:16mm}
  @page{size:A5 landscape;margin:0}</style></head><body><div class="wrap">
  <div class="hd"><img src="${LOGO}" alt="The Closets International"><div style="text-align:${ar ? 'left' : 'right'};font-size:10pt">${esc(customer || '')}<br><span class="ikh-ref">${esc(quoteNo || '')}</span></div></div>
  ${inviteBlock({ code, link, ends, ar, brand })}</div><script>window.onload=function(){var im=[].slice.call(document.images);Promise.all(im.map(function(i){return i.complete?0:new Promise(function(r){i.onload=i.onerror=r;})})).then(function(){setTimeout(function(){window.print()},300)})}<\/script></body></html>`;
}

/* [IKHTARHA 2026-11-08h] Reward & gift card policy — printed as its own A4 page after the certificate(s) (once per print). */
export const POLICY = {
  title: ['Reward & Gift Card Policy', 'سياسة الجوائز وبطاقات الهدايا'],
  intro: ['These terms apply to every reward and gift card won in a campaign of The Closets International (the "Company"). By using the reward the customer accepts them.',
    'تنطبق هذه الشروط على كل جائزة أو بطاقة هدية يتم الفوز بها في حملات الخزائن العالمية ("الشركة"). استخدام الجائزة يعني قبول العميل لهذه الشروط.'],
  items: [
    ['Eligibility', 'الأهلية', 'The reward is linked to one quotation number and the customer named on it. It is personal and cannot be transferred, sold or given to another person or quotation.', 'الجائزة مرتبطة برقم كوتيشن واحد وباسم العميل المذكور فيه، وهي شخصية ولا يجوز نقلها أو بيعها أو منحها لشخص آخر أو لكوتيشن آخر.'],
    ['Validity', 'الصلاحية', 'The reward must be used before the "valid until" date on the card. An expired reward cannot be used or extended, except with written approval from management.', 'يجب استخدام الجائزة قبل تاريخ "صالحة حتى" المذكور على البطاقة. لا يمكن استخدام الجائزة المنتهية أو تمديدها إلا بموافقة كتابية من الإدارة.'],
    ['How it is used', 'طريقة الاستخدام', 'The reward is used once, when the order is confirmed on the same quotation (signed agreement and first payment). Show the card printed or on your phone; our team verifies it by its QR code.', 'تُستخدم الجائزة مرة واحدة فقط عند تأكيد الطلب على نفس الكوتيشن (توقيع الاتفاقية والدفعة الأولى). اعرض البطاقة مطبوعة أو على جوالك، وسيتحقق فريقنا منها عبر رمز QR.'],
    ['Discounts', 'الخصومات', 'Percentage and fixed discounts are calculated by the system on the quotation total shown on the card. If the order value changes, the discount is recalculated on the final value and may not exceed the amount on the card.', 'تُحسب خصومات النسبة والمبلغ الثابت من خلال النظام على إجمالي الكوتيشن الموضح في البطاقة. إذا تغيّرت قيمة الطلب يُعاد احتساب الخصم على القيمة النهائية ولا يتجاوز المبلغ المذكور في البطاقة.'],
    ['Quotations with a special discount', 'العروض الحاصلة على خصم خاص', 'If the quotation already has a manual (special) discount, the prize is not combined with it. The prize is kept as a voucher of the same value for the customer\'s next order, valid for six months from the date it was won.', 'إذا كان عرض السعر حاصلاً مسبقاً على خصم يدوي (خاص)، فلا تُجمع الجائزة معه، وتُحفظ الجائزة كقسيمة بنفس القيمة على طلب العميل القادم، صالحة لمدة ستة أشهر من تاريخ الفوز بها.', true],
    ['Gifts and products', 'الهدايا والمنتجات', 'Gift and product prizes (for example appliances) are delivered or installed with the order. If a model is not available, the Company may replace it with an equivalent model of the same or higher value. Manufacturer warranty applies.', 'تُسلَّم الهدايا والمنتجات (مثل الأجهزة) أو تُركَّب مع الطلب. في حال عدم توفر الموديل يحق للشركة استبداله بموديل مماثل بنفس القيمة أو أعلى، وتسري عليه ضمانة الشركة المصنّعة.'],
    ['No cash value', 'لا قيمة نقدية', 'Rewards cannot be exchanged for cash, credit or refunds, and no change is given. They cannot be combined with other offers unless the Company approves it in writing.', 'لا يمكن استبدال الجوائز بمبلغ نقدي أو رصيد أو استرداد، ولا يُعاد فرق. ولا يجوز جمعها مع عروض أخرى إلا بموافقة كتابية من الشركة.'],
    ['Several draws', 'السحوبات المتعددة', 'When a quotation qualifies for more than one draw, each prize has its own reference and card, and each follows this policy separately.', 'عندما يستحق الكوتيشن أكثر من سحب، يكون لكل جائزة مرجع وبطاقة خاصة بها، وتخضع كل جائزة لهذه السياسة بشكل مستقل.'],
    ['Cancellation', 'الإلغاء', 'If the order is cancelled or refunded, the reward is cancelled. Rewards from altered, copied or misused cards, or from false information, are void.', 'في حال إلغاء الطلب أو استرداد قيمته تُلغى الجائزة. وتُعتبر الجوائز الناتجة عن بطاقات معدّلة أو منسوخة أو مُساء استخدامها، أو عن بيانات غير صحيحة، لاغية.'],
    ['Your data', 'بياناتك', 'The name, quotation number and phone number are used only to run the campaign and verify the reward.', 'يُستخدم الاسم ورقم الكوتيشن ورقم الهاتف لإدارة الحملة والتحقق من الجائزة فقط.'],
    ['Changes and disputes', 'التعديلات والنزاعات', 'The Company may change these terms or end a campaign at any time; rewards already won stay valid until their date. In any dispute the decision of the Company\'s management is final, under the laws of the Kingdom of Bahrain.', 'يحق للشركة تعديل هذه الشروط أو إنهاء الحملة في أي وقت، وتبقى الجوائز التي تم الفوز بها صالحة حتى تاريخها. وفي حال أي خلاف يكون قرار إدارة الشركة نهائيًا وفقًا لقوانين مملكة البحرين.'],
  ],
};

/** the policy page (A4) — one per print, after the certificate page(s). [IKH-TC 2026-12-03] Arabic and English side by side on every print. */
export function policyPage({ ar = true, brand } = {}) {
  const clogo = assetUrl((brand || {}).logo);
  return `<section class="ikh-page ikh-policy" dir="${ar ? 'rtl' : 'ltr'}" lang="${ar ? 'ar' : 'en'}" style="${esc(brandVars(brand))}">
  <div class="ikh-frame"></div>
  <div class="ikh-top"><img class="ikh-logo" src="${LOGO}" alt="The Closets International">${clogo ? `<img src="${esc(clogo)}" alt="" style="height:16mm;width:auto">` : `<span class="ikh-tag">${esc(TC_APPLY[0])} · ${esc(TC_APPLY[1])}</span>`}</div>
  <div class="ikh-pol" dir="ltr">
    <div class="ikh-pol-h"><div class="en" lang="en"><h2>${esc(POLICY.title[0])}</h2><p>${esc(POLICY.intro[0])}</p></div><div class="ar" lang="ar"><h2>${esc(POLICY.title[1])}</h2><p>${esc(POLICY.intro[1])}</p></div></div>
    ${POLICY.items.map((x, i) => `<div class="ikh-pol-row${x[4] ? ' is-new' : ''}"><div class="en" lang="en"><b>${i + 1}. ${esc(x[0])}.</b> ${esc(x[2])}</div><div class="ar" lang="ar"><b>${(i + 1).toLocaleString('ar-EG')}. ${esc(x[1])}.</b> ${esc(x[3])}</div></div>`).join('')}
  </div>
  <div class="ikh-band">THE CLOSETS INTERNATIONAL · الخزائن العالمية</div>
</section>`;
}
