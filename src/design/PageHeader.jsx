import React from 'react';
import { LangLink as Link } from '../seo/lang';
import { Icon } from './Icon';
import { headline, plain } from './words';
import { FACTS } from '../content/facts';

// The one page-header pattern: breadcrumb, eyebrow, serif title, lede. Offset below the fixed nav comes from --page-top (tokens).
export function Breadcrumb({ items, lang }) {
  const home = lang === 'ar' ? 'الرئيسية' : 'Home';
  return (
    <nav className="breadcrumb" aria-label={lang === 'ar' ? 'مسار التنقل' : 'Breadcrumb'}>
      <Link to="/">{home}</Link>
      {items.map((it, i) => (
        <React.Fragment key={i}>
          <Icon name="chevron" className="sep icon-flip" size={12} />
          {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

// Each page's wall colour and the piece that stands on its floor. Chosen by address, so the pages do not have to know.
const SCENE = {
  gallery: ['mist', 'fluted-headboard-bed'], showrooms: ['clay', 'glass-door-wardrobe'], booking: ['sage', 'round-dining-table'], services: ['straw', 'two-drawer-chest'],
  offers: ['clay', 'dining-armchair'], projects: ['plain', 'glass-door-wardrobe'], faq: ['mist', 'dining-armchair'], blog: ['straw', 'desk-with-shelf'], careers: ['sage', 'desk-with-shelf'],
  campaign: ['clay', 'walnut-nightstand'], maintenance: ['straw', 'two-drawer-chest'], warranty: ['sage', 'three-door-wardrobe'], 'how-it-works': ['mist', 'rectangular-dining-table'], contact: ['clay', 'dining-armchair'],
};
const sceneNow = () => { const p = typeof window === 'undefined' ? '' : window.location.pathname; return SCENE[p.replace(/^\/ar(?=\/)/, '').split('/')[1]] || null; };

export default function PageHeader({ eyebrow, title, sub, crumbs, lang = 'en', children }) {
  const scene = sceneNow();
  return (
    <header className="page-header" style={scene ? { '--wall': `var(--c-wall-${scene[0]})` } : undefined}>
      {scene && <img className="page-header__piece" src={`/eshop/cut/${scene[1]}.webp`} alt="" />}
      <div className="container">
        <div className="inner">
          <Breadcrumb lang={lang} items={crumbs || [{ label: typeof title === 'string' ? headline(title) : '' }]} />
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{headline(title)}</h1>
          {sub && <p className="lede">{plain(sub)}</p>}
          {children}
        </div>
      </div>
    </header>
  );
}

// Intentional empty state: one quiet icon, one sentence, one or two real actions. Never "coming soon".
export function EmptyState({ icon = 'layers', title, body, lang = 'en', primary = true, children }) {
  return (
    <div className="empty-state">
      <Icon name={icon} />
      <h2>{title}</h2>
      {body && <p>{body}</p>}
      {children}
      {primary && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/booking" className="btn-clay">{lang === 'ar' ? 'احجز استشارة تصميم' : 'Book a design consultation'}</Link>
          <a href={FACTS.whatsappHref} className="btn-line">{lang === 'ar' ? 'راسلنا على واتساب' : 'Message us on WhatsApp'}</a>
        </div>
      )}
    </div>
  );
}
