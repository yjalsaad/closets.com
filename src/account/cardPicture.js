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
  const [face, logo] = await Promise.all([load(FACE[tier] || FACE.Bronze), load(logoOf(tier))]); if (document.fonts && document.fonts.ready) await document.fonts.ready;
  g.fillStyle = v('--c-canvas'); g.fillRect(0, 0, W, H); g.direction = L ? 'rtl' : 'ltr'; g.save(); g.beginPath(); if (g.roundRect) g.roundRect(60, 60, 960, 606, 44); else g.rect(60, 60, 960, 606); g.clip(); g.drawImage(face, 60, 60, 960, 606); g.restore();
  const ink = DARK_INK[tier] ? v('--c-text') : v('--c-on-dark'), lw = 190; g.drawImage(logo, L ? W - 112 - lw : 112, 104, lw, lw * logo.height / logo.width);
  g.fillStyle = ink; g.textAlign = z; font(600, 38); g.fillText(tierName(tier, L), X(968), 150); font(700, 84); g.fillText(formatNumber(points || 0, L ? 'ar' : 'en'), X(968), 570); font(500, 32); g.fillText(T.points[L], X(968), 616);
  g.textAlign = a; fit(name, 520, 50, 700); g.fillText(name, X(112), 560); font(500, 36); g.direction = 'ltr'; g.fillText(no, X(112), 612);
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
