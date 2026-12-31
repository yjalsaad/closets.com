// The card as a picture for the phone's photos: the face of the level with the name, the code for the showroom under it.
import { formatNumber } from '../i18n/format';
import { DARK_INK, FACE, logoOf } from './ClosetCard';
import { tierName } from './MemberCard';
import { qr } from './qr';
import { T } from './texts';
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function cardPicture({ name, no, points, tier, L }) {
  const W = 1080, H = 1660, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), v = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const font = (w, s) => { g.font = `${w} ${s}px ${v(L ? '--font-ar' : '--font-sans')}`; }, a = L ? 'right' : 'left', z = L ? 'left' : 'right', X = p => (L ? W - p : p), fit = (s, w, size, wt) => { let n = size; font(wt, n); while (g.measureText(s).width > w && n > 24) { n -= 2; font(wt, n); } };
  const [face, logo] = await Promise.all([load(FACE[tier] || FACE.Bronze), load(logoOf('Bronze'))]); if (document.fonts && document.fonts.ready) await document.fonts.ready;
  g.fillStyle = v('--c-canvas'); g.fillRect(0, 0, W, H); g.direction = L ? 'rtl' : 'ltr'; g.save(); g.beginPath(); if (g.roundRect) g.roundRect(60, 60, 960, 606, 44); else g.rect(60, 60, 960, 606); g.clip(); g.drawImage(face, 60, 60, 960, 606); g.restore();
  /* the same cut letters as on the page: everything is drawn once as a shape, then the shape gets its shaded upper edge, its light lower edge and its filling */
  const S = document.createElement('canvas'); S.width = W; S.height = H; const q = S.getContext('2d'), lw = 205; q.drawImage(logo, L ? W - 112 - lw : 112, 100, lw, lw * logo.height / logo.width); q.direction = g.direction;
  const words = (s, x, y, al, w, size, dir) => { font(w, size); q.font = g.font; q.textAlign = al; if (dir) q.direction = dir; q.fillText(s, x, y); q.direction = L ? 'rtl' : 'ltr'; };
  words(tierName(tier, L), X(968), 152, z, 700, 44); words(formatNumber(points || 0, L ? 'ar' : 'en'), X(968), 566, z, 700, 88); words(T.points[L], X(968), 616, z, 700, 36); fit(name, 520, 54, 700); { const f = g.font; q.font = f; q.textAlign = a; q.fillText(name, X(112), 556); } words(no, X(112), 612, a, 700, 38, 'ltr');
  const burnt = tier === 'Gold' || DARK_INK[tier], tint = (c1, c2, y0, y1) => { const t = document.createElement('canvas'); t.width = W; t.height = H; const k = t.getContext('2d'), r = k.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, c1); r.addColorStop(1, c2); k.drawImage(S, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = r; k.fillRect(0, 0, W, H); return t; }, dark = v('--c-dark'), pale = v('--c-shop'), gold = v('--c-gold');
  g.globalAlpha = burnt ? .6 : .95; g.drawImage(tint(dark, dark, 0, H), 0, -2); g.globalAlpha = burnt ? .72 : .5; g.drawImage(tint(burnt ? pale : gold, burnt ? pale : gold, 0, H), 0, 2.4); g.globalAlpha = 1;
  if (burnt) g.drawImage(tint(dark, dark, 0, H), 0, 0); else { const fill = tint(gold, gold, 0, H), k = fill.getContext('2d'); k.globalCompositeOperation = 'source-atop'; [[100, 215], [112, 160], [496, 570], [588, 620]].forEach(([y0, y1]) => { const r = k.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, v('--c-metal-text')); r.addColorStop(.62, 'transparent'); k.fillStyle = r; k.fillRect(0, y0, W, y1 - y0); }); g.drawImage(fill, 0, 0); }
  const { n, d } = qr(no), s = 560, k = s / n; g.fillStyle = v('--c-shop') || 'white'; g.fillRect((W - s) / 2 - 40, 750, s + 80, s + 80); g.fillStyle = v('--c-text'); g.save(); g.translate((W - s) / 2, 790); g.scale(k, k); g.fill(new Path2D(d)); g.restore();
  g.textAlign = 'center'; font(700, 64); g.fillText(no, W / 2, 1490); g.direction = L ? 'rtl' : 'ltr'; g.fillStyle = v('--c-text-2'); font(400, 38); g.fillText(T.showH[L], W / 2, 1560);
  return new Promise((ok, no2) => c.toBlob(b => (b ? ok(b) : no2(new Error('no picture'))), 'image/png'));
}
/** the phone's own share sheet (Save Image) where there is one, a download everywhere else */
export async function keepCard(p) {
  const b = await cardPicture(p), f = new File([b], 'the-closets-member-card.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [f] }) && navigator.maxTouchPoints > 0) { try { await navigator.share({ files: [f], title: T.keepName[p.L] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
