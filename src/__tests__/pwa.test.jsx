import fs from 'fs'; import path from 'path';
import { installWay, safeToReload, setManifestLang } from '../pwa/pwa';
const pub = f => path.join(process.cwd(), 'public', f);
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605 Version/19.0 Mobile Safari/604';

test('install: by hand on iPhone, not inside Instagram, nothing on a computer', () => {
  expect(installWay(IOS)).toBe('ios'); expect(installWay(IOS + ' Instagram 300')).toBe(''); expect(installWay('Mozilla/5.0 (Macintosh)')).toBe('');
});
test('never reloads while something is being filled in', () => {
  document.body.innerHTML = '<input id="a" type="text">';
  expect(safeToReload(document, '/e-shop')).toBe(true); expect(safeToReload(document, '/checkout')).toBe(false); expect(safeToReload(document, '/ar/booking')).toBe(false); expect(safeToReload(document, '/kitchen-planner')).toBe(false);
  document.getElementById('a').value = 'x'; expect(safeToReload(document, '/e-shop')).toBe(false);
});
test('manifests: every icon and screenshot exists, and Arabic opens in Arabic', () => {
  for (const f of ['manifest.json', 'manifest-ar.json']) { const m = JSON.parse(fs.readFileSync(pub(f), 'utf8')); [...m.icons, ...m.screenshots].forEach(i => expect(fs.existsSync(pub(i.src))).toBe(true)); expect(m.display).toBe('standalone'); expect(m.icons.some(i => i.purpose === 'maskable')).toBe(true); }
  expect(JSON.parse(fs.readFileSync(pub('manifest-ar.json'), 'utf8')).start_url).toMatch(/^\/ar\//);
  document.head.innerHTML = '<link rel="manifest" href="/manifest.json">'; setManifestLang('ar'); expect(document.querySelector('link').getAttribute('href')).toBe('/manifest-ar.json');
});
