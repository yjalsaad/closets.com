// The member's card, the same one everywhere: the sign-up and sign-in window, the moment after, and the account page.
// `name`, `no` (customer number), `points` and `tier` are printed as soon as they are known.
import { REWARDS } from '../content/rewards';
import '../design/auth.css';

const T = { name: ['Your name', 'اسمك'], pts: ['points', 'نقطة'], no: ['Customer number', 'رقم العميل'], member: ['Rewards member', 'عضو المكافآت'] };
export const tierName = (id, L) => ((REWARDS.tiers.find(x => x.id === id) || REWARDS.tiers[0]).n[L]);

export default function MemberCard({ name, no, points, tier, L = 0, className = '', decorative }) {
  const n = String(name || '').trim().slice(0, 28);
  return (
    <div className={'au-card ' + className} data-tier={tier || undefined} data-printed={(n && no) ? '' : undefined} aria-hidden={decorative ? 'true' : undefined} style={{ '--board': 'url(/yas-bloom/collections/collection-2023-2025/kaiser-walnut-102019-tx04-small.webp)' }}>
      <span className="au-card__brand">{L ? 'ذا كلوزتس' : 'The Closets'}</span>
      {points != null && <span className="au-card__pts"><b>{Number(points || 0).toLocaleString('en-US')}</b> {T.pts[L]}</span>}
      <span className="au-card__name" key={n ? 'n' : 'e'} data-empty={!n || undefined}>{n || T.name[L]}</span>
      <span className="au-card__no" key={no || 'x'} data-empty={!no || undefined}><i>{T.no[L]}</i><bdi dir="ltr">{no || '•••• ••••'}</bdi></span>
      <span className="au-card__m">{tier ? tierName(tier, L) : T.member[L]}</span>
    </div>
  );
}
