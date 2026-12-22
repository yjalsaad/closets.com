// Home "Start where you are": role stage (who are you designing for), use-case cards, live FAQ.
// Facts only from the page's existing offerings; FAQ rows come from website_faqs (managed in Bonsai), hidden when empty.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useI18n } from '../App';
import { sanitizeRows } from '../safety/sanitize';
import '../design/discover.css';

const ROLES = [
  { id: 'home', img: 4, n: ['Homeowner', 'صاحب منزل'], h: ['Start with the room you have.', 'ابدأ من الغرفة التي لديك.'],
    p: ['Upload a photo and see it restyled, then book a free design visit.', 'ارفع صورة لغرفتك وشاهدها بتصميم جديد، ثم احجز زيارة تصميم.'],
    a: [['/ai-designer', 'Redesign my room', 'أعد تصميم غرفتي'], ['/booking', 'Book a visit', 'احجز زيارة']] },
  { id: 'pro', img: 21, n: ['Designer or architect', 'مصمم أو مهندس'], h: ['Your drawings, built to the millimetre.', 'رسوماتك، منفّذة بدقة المليمتر.'],
    p: ['Send plans and finishes; we price, detail and fit made-to-measure joinery.', 'أرسل المخططات والتشطيبات ونقوم بالتسعير والتفصيل والتركيب حسب المقاس.'],
    a: [['/projects', 'See finished projects', 'شاهد المشاريع المنجزة'], ['/contact', 'Talk to the team', 'تحدث مع الفريق']] },
  { id: 'dev', img: 9, n: ['Developer or villa project', 'مطوّر أو مشروع فلل'], h: ['One maker for every room.', 'صانع واحد لكل الغرف.'],
    p: ['Kitchens, wardrobes, doors and media units for many homes, from one workshop.', 'مطابخ وخزائن وأبواب ووحدات تلفاز لعدة منازل من ورشة واحدة.'],
    a: [['/contact', 'Request a project quote', 'اطلب عرضًا لمشروع'], ['/projects', 'See projects', 'المشاريع']] },
  { id: 'biz', img: 2, n: ['Office or business', 'مكتب أو شركة'], h: ['Workspaces that last.', 'مساحات عمل تدوم.'],
    p: ['Desks, storage and reception joinery measured to your floor plan.', 'مكاتب وتخزين واستقبال بحسب مخطط مساحتك.'],
    a: [['/office', 'Office joinery', 'نجارة المكاتب'], ['/booking', 'Book a visit', 'احجز زيارة']] },
];
const CASES = [
  { id: 'bed', to: '/wardrobes', img: 9, n: ['Bedrooms', 'غرف النوم'], s: ['Wardrobes, walk-ins, beds', 'خزائن وغرف ملابس وأسرّة'] },
  { id: 'kit', to: '/kitchen', img: 19, n: ['Kitchens', 'المطابخ'], s: ['Six door styles', 'ستة أنماط أبواب'] },
  { id: 'liv', to: '/tv', img: 2, n: ['Living and TV', 'المعيشة والتلفاز'], s: ['Media units, shelving', 'وحدات تلفاز ورفوف'] },
  { id: 'door', to: '/doors', img: 22, n: ['Doors', 'الأبواب'], s: ['Interior and entrance', 'داخلية ورئيسية'] },
  { id: 'off', to: '/office', img: 25, n: ['Offices', 'المكاتب'], s: ['Desks and storage', 'مكاتب وتخزين'] },
  { id: 'shop', to: '/e-shop', img: 3, n: ['Ready pieces', 'قطع جاهزة'], s: ['Shop the e-shop', 'تسوّق من المتجر'] },
];
const T = {
  eyebrow: ['Start where you are', 'ابدأ من حيث أنت'], title: ['Who are you designing for?', 'لمن تصمّم؟'],
  caseEyebrow: ['Every room', 'كل غرفة'], caseTitle: ['Pick the space.', 'اختر المساحة.'],
  faqEyebrow: ['Questions', 'أسئلة'], faqTitle: ['Asked often.', 'الأكثر سؤالًا.'], faqAll: ['All questions', 'كل الأسئلة'],
};

export function Discover() {
  const { lang } = useI18n(); const L = lang === 'ar' ? 1 : 0;
  const [role, setRole] = useState('home'); const [faq, setFaq] = useState([]); const [open, setOpen] = useState(null);
  useEffect(() => { let on = true; api('website_faqs?active=eq.true&order=sort_order.asc&limit=6').then(d => { if (on && Array.isArray(d)) setFaq(sanitizeRows(d)); }).catch(() => {}); return () => { on = false; }; }, []);
  const r = ROLES.find(x => x.id === role);
  return (
    <>
      <section className="section container dc-stage" aria-labelledby="dc-t">
        <span className="eyebrow">{T.eyebrow[L]}</span><h2 id="dc-t">{T.title[L]}</h2>
        <div className="dc-stage__grid">
          <div className="dc-roles" role="tablist" aria-label={T.title[L]}>
            {ROLES.map(x => (
              <button key={x.id} type="button" role="tab" id={'dc-r-' + x.id} aria-selected={x.id === role} aria-controls="dc-panel" onClick={() => setRole(x.id)}>
                <span>{x.n[L]}</span>
              </button>))}
          </div>
          <div className="dc-panel" id="dc-panel" role="tabpanel" aria-labelledby={'dc-r-' + role}>
            <img key={r.img} src={`/eshop/s${r.img}.webp`} alt="" loading="lazy" />
            <div className="dc-panel__scrim" aria-hidden="true" />
            <div className="dc-panel__copy">
              <h3>{r.h[L]}</h3><p>{r.p[L]}</p>
              <div className="dc-panel__cta">
                <Link className="btn-clay" to={r.a[0][0]}>{r.a[0][L + 1]}</Link>
                <Link className="btn-line" to={r.a[1][0]}>{r.a[1][L + 1]}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section container" aria-labelledby="dc-c">
        <span className="eyebrow">{T.caseEyebrow[L]}</span><h2 id="dc-c">{T.caseTitle[L]}</h2>
        <ul className="dc-cases">
          {CASES.map(c => (
            <li key={c.id}><Link to={c.to}><img src={`/eshop/s${c.img}.webp`} alt="" loading="lazy" /><span className="dc-cases__t"><b>{c.n[L]}</b><i>{c.s[L]}</i></span></Link></li>))}
        </ul>
      </section>

      {faq.length > 0 && (
        <section className="section container dc-faq" aria-labelledby="dc-f">
          <div><span className="eyebrow">{T.faqEyebrow[L]}</span><h2 id="dc-f">{T.faqTitle[L]}</h2><Link className="btn-line" to="/faq">{T.faqAll[L]}</Link></div>
          <div className="dc-faq__list">
            {faq.map(q => (
              <div key={q.id} className="dc-faq__item">
                <button type="button" aria-expanded={open === q.id} aria-controls={'dc-a-' + q.id} onClick={() => setOpen(open === q.id ? null : q.id)}><span>{q.question}</span><i aria-hidden="true" /></button>
                {open === q.id && <p id={'dc-a-' + q.id}>{q.answer}</p>}
              </div>))}
          </div>
        </section>)}
    </>
  );
}
