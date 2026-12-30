// The printed order summary or invoice of the account page: one language, the company's details, plain figures.
import { formatBHD, formatDate } from '../i18n/format';

const T = {
  order: ['Order summary', 'ملخص الطلب'], invoice: ['Invoice', 'فاتورة'], from: ['From', 'من'], to: ['For', 'إلى'], no: ['Number', 'الرقم'], date: ['Date', 'التاريخ'], status: ['Status', 'الحالة'],
  items: ['Item', 'البيان'], qty: ['Qty', 'الكمية'], unit: ['Unit price', 'سعر الوحدة'], line: ['Total', 'الإجمالي'], sub: ['Subtotal', 'المجموع الفرعي'], disc: ['Discount', 'الخصم'], ship: ['Delivery', 'التوصيل'], tax: ['VAT', 'ضريبة القيمة المضافة'], total: ['Total', 'الإجمالي'],
  co: ['The Closets International W.L.L.', 'الخزائن العالمية'], ad: ['Building 2249, Road 90, Block 1014, Hamala, Kingdom of Bahrain', 'مبنى 2249، طريق 90، مجمع 1014، الهملة، مملكة البحرين'], cr: ['CR 64299 · VAT 220000826600002', 'س.ت 64299 · الرقم الضريبي 220000826600002'],
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (...v) => { const x = v.find(y => y != null && y !== ''); return x == null ? null : Number(x) || 0; };
export const docNo = d => d.order_number || d.order_num || d.invoice_number || d.id || '';
export const docTotal = d => num(d.total, d.total_amount, d.amount) || 0;
export function line(it, L) {
  const qty = num(it.quantity, it.qty) || 1, unit = num(it.unit_price, it.price) || 0;
  return { name: it.description || it.name || it.product_name || it.product || T.items[L], qty, unit, total: num(it.line_total, it.total) ?? qty * unit };
}
export function docHtml(d, items, { L = 0, user = {}, invoice, status, origin = '' }) {
  const t = k => T[k][L], bd = n => esc(formatBHD(n, L ? 'ar' : 'en')), rows = (items || []).map(x => line(x, L));
  const sums = [['sub', num(d.subtotal)], ['disc', num(d.discount, d.discount_amount)], ['ship', num(d.shipping, d.shipping_amount)], ['tax', num(d.tax, d.tax_amount, d.vat_amount)]].filter(([k, v]) => v != null && (v || k === 'sub'));
  return `<!doctype html><html lang="${L ? 'ar' : 'en'}" dir="${L ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(docNo(d))}</title><style>
*{box-sizing:border-box}body{margin:0;color:#1f1913;font:14px/1.6 ${L ? '"IBM Plex Sans Arabic",Tahoma' : '-apple-system,"Segoe UI",Roboto'},Arial,sans-serif}.p{max-width:760px;margin:0 auto;padding:40px 28px}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:24px}header img{height:44px}h1{margin:0;font-size:28px;line-height:1.2;text-align:end}.no{color:#675c4d;text-align:end}
.two{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin:36px 0 24px}small{display:block;color:#675c4d;font-size:12px}b{font-weight:600}
table{width:100%;border-collapse:collapse}th{font-weight:400;color:#675c4d;font-size:12px}th,td{padding:10px 0;text-align:start;border-bottom:1px solid #ddd3c4;vertical-align:top}.n{text-align:end;white-space:nowrap;padding-inline-start:16px;font-variant-numeric:tabular-nums}
.s{margin:18px 0 0;margin-inline-start:auto;width:280px}.s div{display:flex;justify-content:space-between;padding:4px 0}.s div:last-child{border-top:2px solid #1f1913;margin-top:6px;padding-top:10px;font-size:18px;font-weight:600}footer{margin-top:48px;color:#675c4d;font-size:12px}@media print{.p{padding:0}}</style></head><body><div class="p">
<header><img src="${esc(origin)}/brand/closets-logo-clear.png" alt="" onerror="this.remove()"><div><h1>${t(invoice ? 'invoice' : 'order')}</h1><div class="no"><bdi dir="ltr">${esc(docNo(d))}</bdi></div></div></header>
<div class="two"><div><small>${t('to')}</small><b>${esc(d.customer_name || user.name)}</b><br><bdi dir="ltr">${esc(d.customer_email || user.email)}</bdi></div><div><small>${t('date')}</small>${d.created_at ? esc(formatDate(d.created_at, L ? 'ar' : 'en')) : ''}${status ? `<small style="margin-top:8px">${t('status')}</small>${esc(status)}` : ''}</div></div>
${rows.length ? `<table><thead><tr><th>${t('items')}</th><th class="n">${t('qty')}</th><th class="n">${t('unit')}</th><th class="n">${t('line')}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${r.qty}</td><td class="n">${bd(r.unit)}</td><td class="n">${bd(r.total)}</td></tr>`).join('')}</tbody></table>` : (d.description ? `<p>${esc(d.description)}</p>` : '')}
<div class="s">${sums.map(([k, v]) => `<div><span>${t(k)}</span><span>${bd(v)}</span></div>`).join('')}<div><span>${t('total')}</span><span>${bd(docTotal(d))}</span></div></div>
<footer>${t('co')}<br>${t('ad')}<br>${t('cr')}<br><bdi dir="ltr">+973 17555095</bdi> · info@the-closets.com · the-closets.com</footer></div></body></html>`;
}
