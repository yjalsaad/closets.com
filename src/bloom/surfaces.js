// Drawn once in the browser, no download: grain, paint, plaster, floor boards, the light of a window and the haze in it. Each surface has a colour map and a height map; the height map is also its roughness map.
import * as THREE from 'three';

const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
/* value noise that repeats every px, py cells, so a texture has no seam */
export function noise(x, y, px, py) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = (a, n) => ((a % n) + n) % n, a = m(x0, px), b = m(x0 + 1, px), c = m(y0, py), e = m(y0 + 1, py), p = hash(a, c), q = hash(b, c), r = hash(a, e), s = hash(b, e); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; }
export function paint2(w, h, fn) { const one = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, A = one(), B = one(), a = A.getContext('2d'), b = B.getContext('2d'); if (!a || !b) return [A, B]; const ia = a.createImageData(w, h), ib = b.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 4) { const [r, g, bl, k] = fn(x, y); ia.data[i] = r; ia.data[i + 1] = g; ia.data[i + 2] = bl; ia.data[i + 3] = 255; ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = k; ib.data[i + 3] = 255; } a.putImageData(ia, 0, 0); b.putImageData(ib, 0, 0); return [A, B]; }
export function tex(c, colour, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(c); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

const grain = (x, y) => { const wide = noise(x * 5, y * 2, 5, 2) * .7 + noise(x * 11, y * 4, 11, 4) * .3, ring = Math.abs(((wide * 4.4) % 1) * 2 - 1), fine = noise(x * 150, y * 7, 150, 7), pore = noise(x * 240, y * 26, 240, 26); return [ring * .5 + fine * .36 + pore * .14, fine * .7 + pore * .3]; };
/** 60 x 240 cm of wood in this colour, the grain running up */
export function woodMaps(hex) { const c = rgb(hex), [a, b] = paint2(512, 1024, (x, y) => { const [g, f] = grain(x / 512, y / 1024), k = .84 + g * .32; return [c[0] * k, c[1] * k * (.985 + g * .02), c[2] * k * (.96 + g * .05), 150 + (1 - f) * 90]; }); return { map: tex(a, true), bump: tex(b) }; }
export function floorMaps() {
  const n = 6, c = rgb('#b89d7f'), [a, b] = paint2(768, 1024, (x, y) => { const u = (x / 768) * n, i = Math.floor(u), f = u - i, off = hash(i, 3), row = Math.floor((y / 1024 + off) * 2) % 2, [g, h] = grain((f * .3 + hash(i, row) * .7) % 1, (y / 1024 + off) % 1), t = .95 + hash(i + 9, row) * .09, gap = Math.min(f, 1 - f) < .012 || Math.abs((((y / 1024 + off) * 2) % 1) - .5) > .4985 ? .62 : 1, k = (.93 + g * .13) * t * gap; return [c[0] * k, c[1] * k, c[2] * k, gap < 1 ? 40 : 130 + (1 - h) * 90]; });
  return { map: tex(a, true, 3000 / 114, 1500 / 200), bump: tex(b, false, 3000 / 114, 1500 / 200) };
}
export function paintMaps() {
  const one = (fx, lo, hi, rx, ry) => tex(paint2(256, 256, (x, y) => { const v = noise((x / 256) * fx, (y / 256) * fx, fx, fx) * .65 + noise((x / 256) * fx * 2, (y / 256) * fx * 2, fx * 2, fx * 2) * .35; return [0, 0, 0, lo + v * (hi - lo)]; })[1], false, rx, ry);
  return { paint: one(64, 90, 165, 2, 8), board: one(120, 70, 185, 3, 12), plaster: one(12, 60, 200, 1, 1), rough: one(7, 190, 255, 1, 3) };
}
/** the sun through a window with bars, as it lands on the wall */
export function windowLight() { const c = document.createElement('canvas'); c.width = 512; c.height = 420; const g = c.getContext('2d'); if (!g) return new THREE.CanvasTexture(c); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 420); g.filter = 'blur(5px)'; g.transform(1, .34, -.3, 1, 90, -30); g.fillStyle = '#ffdfae'; for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) g.fillRect(40 + i * 108, 70 + j * 82, 98, 72); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function shaft() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); if (!g) return new THREE.CanvasTexture(c); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(9px)'; for (let i = 0; i < 3; i += 1) { const l = g.createLinearGradient(0, 0, 240, 150); l.addColorStop(0, 'rgba(255,226,178,.9)'); l.addColorStop(1, 'rgba(255,226,178,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 16 + i * 44); g.lineTo(0, 46 + i * 44); g.lineTo(250, 178 + i * 40); g.lineTo(250, 140 + i * 40); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
/* the soft dark place under two shoes */
export function footShadow() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); if (g) [[128, 64, 120, .3], [88, 66, 48, .42], [168, 66, 48, .42]].forEach(([x, y, q, a]) => { g.save(); g.translate(x, y); g.scale(1, .5); const f = g.createRadialGradient(0, 0, 0, 0, 0, q); f.addColorStop(0, `rgba(34,24,14,${a})`); f.addColorStop(1, 'rgba(34,24,14,0)'); g.fillStyle = f; g.fillRect(-q, -q, q * 2, q * 2); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
