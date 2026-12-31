// Test helper: serves build/ as the website does and answers the Bonsai calls with stand-ins. Nothing leaves the machine.
const http = require('http'), fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '../../build');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg' };
exports.serve = () => new Promise(ok => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, u); if (fs.existsSync(path.join(f, 'index.html'))) f = path.join(f, 'index.html'); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { if (path.extname(u)) { r.writeHead(404); return r.end(); } f = path.join(ROOT, 'index.html'); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => ok({ url: `http://localhost:${s.address().port}`, close: () => s.close() })); });
exports.mock = async (page, log = [], over = {}) => {
  await page.route(/^https:/, async route => {
    const q = route.request(), u = q.url(), json = b => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    let b = {}; try { b = q.postDataJSON() || {}; } catch (e) { /* no body */ }
    if (/api-new/.test(u)) log.push([u.split('/rest/v1/')[1] || u, b]);
    if (/fn_config_price/.test(u)) { if (over.price === 'down') return route.fulfill({ status: 500, body: '{}' }); const a = b.p_selection.sections.reduce((s, x) => s + (x.width_mm * x.height_mm) / 1e6 * 95 + x.drawers * 14 + x.doors * 22, 60); return json({ costing: { total: Math.round(a * 1000) / 1000 } }); }
    if (/config_quote_submit/.test(u)) return over.quote === 'down' ? route.fulfill({ status: 500, body: '{}' }) : json(b.p_selection.sections.length ? { ok: true, quote_no: 'QUO-TEST-1', total: 512.3 } : { ok: false, error: 'Could not price this configuration' });
    if (/public_lead_submit/.test(u)) return over.lead === 'down' ? route.fulfill({ status: 500, body: '{}' }) : json('LEAD-TEST-1');
    if (/bloom_picture_add/.test(u)) return over.pic === 'down' ? route.fulfill({ status: 500, body: '{}' }) : json({ ok: true, id: `00000000-0000-4000-8000-0000000000${10 + log.filter(x => /bloom_picture_add/.test(x[0])).length}` });
    if (/db_read/.test(u)) return json(over.types || [{ id: 'closet', active: true }, { id: 'storage', active: true }, { id: 'tv_unit', active: true }]);
    if (/website_products_public/.test(u)) return json([['Round Dining Table', 'Dining Room', 'round-dining-table', 145], ['Dining Armchair', 'Dining Room', 'dining-armchair', 190], ['Walnut Nightstand', 'Adult Bedroom', 'walnut-nightstand', 235], ['Low-Profile Bed', 'Adult Bedroom', 'low-profile-bed', 280], ['Glass-Door Wardrobe', 'Adult Bedroom', 'glass-door-wardrobe', 0], ['Desk with Wall Shelf', "Children's Room", 'desk-with-shelf', 210]].map(([name, category, f, price], i) => ({ id: 'r' + (i + 1), name, category, price, stock: 3, active: true, image_url: `/eshop/products/${f}.webp` })));
    if (/api-new/.test(u)) return json([]); return route.abort();
  });
};
