// The rewards side of the sign-up window: a membership card cut from walnut that takes the visitor's name as they type.
// Picture and words can be changed from the hub (website content keys signup.banner.*). Numbers: src/content/rewards.js.
import { useEffect, useState } from 'react';
import { REWARDS } from '../content/rewards';
import { headline, plain } from '../design/words';
import '../design/auth.css';

const T = {
  join: ['Every order earns you something back', 'كل طلب يعود عليك بنقاط'], back: ['Your points are waiting', 'نقاطك في انتظارك'],
  joinSub: ['Free to join, with 100 points to start you off.', 'الانضمام مجاني، ومعه 100 نقطة لتبدأ بها.'], backSub: ['Sign in to see your points, orders and saved pieces.', 'سجّل الدخول لترى نقاطك وطلباتك وقطعك المحفوظة.'],
  name: ['Your name', 'اسمك'], member: ['Rewards member', 'عضو المكافآت'], pts: ['points', 'نقطة'],
  a: ['welcome points', 'نقطة ترحيبية'], b: ['point for every BD 1 you spend', 'نقطة لكل دينار تنفقه'], c: ['off for every 100 points', 'خصم لكل 100 نقطة'], levels: ['Levels', 'المستويات'],
};
const calm = () => typeof window === 'undefined' || !window.matchMedia || (window.matchMedia('(prefers-reduced-motion: reduce)') || {}).matches;

export default function AuthBanner({ mode, name, lang, cms = (k, d) => d }) {
  const L = lang === 'ar' ? 1 : 0; const join = mode !== 'login'; const key = join ? 'signup.banner' : 'signin.banner';
  const [pts, setPts] = useState(REWARDS.welcome);
  useEffect(() => {   // the welcome points count up once
    if (calm() || !join || typeof requestAnimationFrame !== 'function') { setPts(REWARDS.welcome); return undefined; }
    let raf = 0; const t0 = performance.now() + 500; setPts(0);
    const f = now => { const k = Math.min(1, Math.max(0, (now - t0) / 900)); setPts(Math.round(REWARDS.welcome * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [join]);
  const nf = n => n.toLocaleString('en-US');
  return (
    <div className="au-ban" data-mode={join ? 'join' : 'back'}>
      <img className="au-ban__pic" src={cms('signup.banner.image', '/home/walkin.webp')} alt="" />
      <div className="au-ban__words"><p className="au-ban__h">{headline(cms(key + '.title', T[join ? 'join' : 'back'][L]))}</p><p className="au-ban__s">{plain(cms(key + '.sub', T[join ? 'joinSub' : 'backSub'][L]))}</p></div>
      <div className="au-card" aria-hidden="true" style={{ '--board': 'url(/yas-bloom/collections/collection-2023-2025/kaiser-walnut-102019-tx04-small.webp)' }}>
        <span className="au-card__brand">{L ? 'ذا كلوزتس' : 'The Closets'}</span>
        {join && <span className="au-card__pts"><b>{pts}</b> {T.pts[L]}</span>}
        <span className="au-card__name" data-empty={(join && !String(name || '').trim()) || undefined}>{join ? String(name || '').trim().slice(0, 26) || T.name[L] : ''}</span><span className="au-card__m">{T.member[L]}</span>
      </div>
      <ul className="au-facts">
        {join && <li><b>{REWARDS.welcome}</b>{T.a[L]}</li>}<li><b>{REWARDS.perBd}</b>{T.b[L]}</li><li><b>{L ? 'دينار واحد' : 'BD 1'}</b>{T.c[L]}</li>
      </ul>
      <ol className="au-tiers" aria-label={T.levels[L]}>
        {REWARDS.tiers.map(x => <li key={x.id} data-t={x.id}><b>{x.n[L]}</b><i>{x.from ? nf(x.from) + '+ ' + T.pts[L] : ''}</i><span>{x.perk[L]}</span></li>)}
      </ol>
    </div>
  );
}
