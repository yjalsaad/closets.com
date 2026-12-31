// The member's card is a small closet: two doors in the wood of the member's level. A tap swings them open and the code for the showroom
// stands inside, lit. Every level is a real YAS board (public/account, made by scripts/account/card-faces.py).
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatNumber } from '../i18n/format';
import { tierName } from './MemberCard';
import { qr } from './qr';
import { T } from './texts';

export const FACE = { Bronze: '/account/card-bronze.webp', Silver: '/account/card-silver.webp', Gold: '/account/card-gold.webp', Platinum: '/account/card-platinum.webp' };
export const DARK_INK = { Silver: true };   // the light board carries dark letters
export const logoOf = tier => (DARK_INK[tier] ? '/brand/closets-logo-clear.png' : '/brand/closets-logo-white.png');
export function QrCode({ text, label }) {
  const { n, d } = useMemo(() => qr(text), [text]);
  return <svg className="cc-qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={label} shapeRendering="crispEdges"><path d={d} fill="currentColor" /></svg>;
}
const calm = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };

export default function ClosetCard({ name, no, points, tier = 'Bronze', L = 0 }) {
  const [open, setOpen] = useState(false), [peek, setPeek] = useState(false), ref = useRef(null), t = k => T[k][L], lang = L ? 'ar' : 'en';
  useEffect(() => {   // the doors move a little once, so everybody sees that this card opens
    if (calm()) return undefined; const a = setTimeout(() => setPeek(true), 1100), b = setTimeout(() => setPeek(false), 1900); return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const lean = e => {   // the card turns towards the finger or the mouse, the light on the wood follows
    const n = ref.current; if (!n || open || calm()) return; const r = n.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    n.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); n.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); n.style.setProperty('--lx', ((x + .5) * 100).toFixed(1) + '%');
  };
  const rest = () => { const n = ref.current; if (n) ['--ry', '--rx', '--lx'].forEach(k => n.style.removeProperty(k)); };
  const clean = String(name || '').trim().slice(0, 40), num = <bdi dir="ltr">{no || '•••• ••••'}</bdi>;
  const Door = ({ side, children }) => <span className={'cc-door cc-door--' + side}><i className="cc-wood" /><span className="cc-door__in">{children}</span><i className="cc-pull" /></span>;
  return (
    <button type="button" ref={ref} className="cc" data-tier={tier} data-lang={lang} data-ink={DARK_INK[tier] ? 'dark' : undefined} data-open={open || undefined} data-peek={peek || undefined} style={{ '--face': `url(${FACE[tier] || FACE.Bronze})` }}
      aria-expanded={open} onClick={() => { rest(); setPeek(false); setOpen(o => !o); }} onPointerMove={lean} onPointerLeave={rest} onPointerUp={rest}>
      <span className="sr-only">{t(open ? 'shutDoors' : 'openDoors')}</span>
      <span className="cc-box">
        <span className="cc-inside" aria-hidden={!open}>
          <span className="cc-tile">{no ? <QrCode text={no} label={t('number')} /> : null}</span>
          <span className="cc-in__t"><small>{t('number')}</small><b>{num}</b><span>{t('showH')}</span></span>
        </span>
        {Door({ side: 's', children: <><span className="cc-logo__in"><i className="cc-logo" style={{ '--logo': `url(${logoOf('Bronze')})` }} /></span><span className="cc-who"><b className="cc-cut">{clean}</b><small className="cc-cut">{num}</small></span></> })}
        {Door({ side: 'e', children: <><span className="cc-tier cc-cut">{tierName(tier, L)}</span><span className="cc-pts"><b className="cc-cut">{formatNumber(points || 0, lang)}</b><small className="cc-cut">{t('points')}</small></span></> })}
      </span>
    </button>
  );
}
