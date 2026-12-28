// Makes the shop's pictures with the shop's own 3D designer: node scripts/bloom/pictures.cjs (after a build) -> public/bloom/*.webp
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve, mock } = require('./server.cjs');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../../src/bloom/model.js'), 'utf8'), M = await import('data:text/javascript,' + encodeURIComponent(src)), s = await serve(), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), out = path.join(__dirname, '../../public/bloom');
  const p = await b.newPage({ viewport: { width: 1140, height: 792 } }); await mock(p); const only = process.argv[2];
  const jobs = M.PRESETS.map(x => [x.id, x.design]).concat(['b3', 'w1'].flatMap(id => M.FINISHES.map(f => [`${id}-${f.id}`, M.change(M.preset(id).design, { q: f.id })]))).filter(j => !only || j[0] === only);
  for (const [name, d] of jobs) {
    await p.goto(`${s.url}/bloom-eshop/design?d=${M.encode(d)}`); await p.waitForSelector('.bl-view__stage canvas'); await p.addStyleTag({ content: '.consent{display:none!important}' });
    if (d.k !== 'wardrobe') await p.locator('.bl-tool').nth(2).waitFor(); await p.locator('.bl-tool[aria-label*="person"]').click(); await p.waitForTimeout(700);
    if (d.k === 'wardrobe' && d.n) { await p.locator('.bl-tool[aria-label*="doors"]').click(); await p.waitForTimeout(1600); }
    const url = await p.evaluate(async () => { const c = document.querySelector('.bl-view__stage canvas'), o = document.createElement('canvas'); o.width = o.height = 720; const g = o.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 720); r.addColorStop(0, '#eceae3'); r.addColorStop(.62, '#eceae3'); r.addColorStop(1, '#dedbd0'); g.fillStyle = r; g.fillRect(0, 0, 720, 720); const n = Math.min(c.width, c.height); g.drawImage(c, (c.width - n) / 2, (c.height - n) / 2, n, n, 0, 0, 720, 720); return o.toDataURL('image/webp', .84); });
    fs.writeFileSync(path.join(out, name + '.webp'), Buffer.from(url.split(',')[1], 'base64')); process.stdout.write(name + ' ');
  }
  await b.close(); s.close(); console.log('done');
})().catch(e => { console.error(e); process.exit(1); });
