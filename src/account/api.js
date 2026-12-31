// account/api.js — the ONLY place the public website calls account / loyalty / order RPCs.
// A member signs in with a code by e-mail (src/studio/customerAuth.js); every call then goes to a cp_* function that takes the identity from
// the session token. The older functions that trusted an e-mail / phone / id sent by the browser are closed on the server since the security
// lockdown; their parameters stay here only behind REACT_APP_ACCOUNT_LEGACY=1 (local tests of old servers).
import { SUPA_URL, SUPA_KEY } from '../studio/hub/supaConfig';
import * as auth from '../studio/customerAuth';

const USER_KEY = 'closets_user';
let legacyEnabled = process.env.REACT_APP_ACCOUNT_LEGACY === '1';
export const setLegacyEnabled = (v) => { legacyEnabled = !!v; };
export const isLegacyEnabled = () => legacyEnabled;

// ── low-level: anon REST call (kept identical to App.js `api` so behaviour does not change) ──
async function anon(fn, body, { prefer, signal } = {}) {
  let r;
  try {
    r = await fetch(SUPA_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST', signal,
      headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' },
      body: JSON.stringify(body || {}),
    });
  } catch (e) { e.__kind = 'network'; throw e; }
  let j = null; try { j = await r.json(); } catch (e) { /* empty */ }
  if (!r.ok) {
    const err = new Error((j && (j.message || j.hint || j.details)) || ('request failed (' + r.status + ')'));
    err.status = r.status; err.code = j && j.code; throw err;
  }
  return j;
}

export function hasSession() {
  try { return !!auth.getSession() && auth.isLinked(); } catch (e) { return false; }
}
const authish = (e) => !!e && (e.code === 'not_signed_in' || e.code === 'not_linked' || e.status === 401 || e.status === 403 || e.status === 404 || e.code === 'PGRST202' || /not_signed_in|not_linked|jwt/i.test(String(e.message || '')));

/** { mode, id, name, email, phone } — identity from the session token when there is one, else from the stored profile */
export function identity(user) {
  if (hasSession()) {
    const s = auth.getSession(); const c = auth.claims(s);
    return { mode: 'session', id: c.customer_id || null, name: (s.user && s.user.name) || (user && user.name) || '', email: (s.user && s.user.email) || null, phone: null };
  }
  if (user && (user.id || user.email)) return { mode: 'legacy', id: user.id != null ? String(user.id) : null, name: user.name || '', email: user.email || null, phone: user.phone || null };
  return { mode: 'none', id: null, name: '', email: null, phone: null };
}

// cp  : [fn, body]  token-bound twin     legacy: [fn, body] | null  (null = not available without a session)
async function dual({ cp, legacy, adapt = (x) => x, user, signal }) {
  if (hasSession() && cp) {
    try { return adapt(await auth.rpc(cp[0], cp[1] || {})); }
    catch (e) { if (!(legacyEnabled && legacy && authish(e))) throw e; }
  }
  if (!legacy || !legacyEnabled) { const e = new Error('not_signed_in'); e.code = 'not_signed_in'; throw e; }
  const id = identity(user);
  if (id.mode === 'none') { const e = new Error('not_signed_in'); e.code = 'not_signed_in'; throw e; }
  return anon(legacy[0], typeof legacy[1] === 'function' ? legacy[1](id) : legacy[1], { signal });
}
const asArray = (r) => (Array.isArray(r) ? r : r && Array.isArray(r.rows) ? r.rows : []);

// ── reads ───────────────────────────────────────────────────────────────
export const myOrders = (user) => dual({ user, cp: ['cp_orders_list', {}], adapt: asArray, legacy: ['my_orders', (i) => ({ p_email: i.email, p_customer_id: i.id })] });
export const myInvoices = (user) => dual({ user, cp: ['cp_invoices_list', {}], adapt: asArray, legacy: ['my_invoices', (i) => ({ p_email: i.email })] });
export const rewards = (user) => dual({ user, cp: ['cp_rewards_get', {}], legacy: ['customer_rewards_get', (i) => ({ p_customer_id: String(i.id) })] });
export const loyaltyBalance = async (user) => {
  // legacy identity for loyalty is the profile's OWN phone; without one there is nothing to look up
  if (!hasSession() && !(user && user.phone)) throw Object.assign(new Error('not_signed_in'), { code: 'not_signed_in' });
  return dual({ user, cp: ['cp_loyalty_balance', {}], legacy: ['loyalty_balance', (i) => ({ p_phone: i.phone })] });
};
export const bookingsList = (user) => dual({ user, cp: ['cp_bookings_list', {}], adapt: asArray, legacy: ['customer_bookings_list', (i) => ({ p_customer_id: String(i.id) })] });
export const savedDesigns = (user) => dual({ user, cp: ['cp_saved_designs', {}], adapt: asArray, legacy: ['my_saved_designs', (i) => ({ p_customer_id: String(i.id) })] });
// [ANON-RPC 2026-12-01] HomeHub "Requests" / "Support" tabs and order line items: scoped RPCs instead of reading complaints / it_tickets /
// sales_order_items with the public key. Session -> cp_* twin (identity from the token); legacy login -> the (id + e-mail) PAIR must match.
export const myComplaints = (user) => dual({ user, cp: ['cp_complaints_list', {}], adapt: asArray, legacy: ['acct_complaints_list', (i) => ({ p_customer_id: i.id, p_email: i.email })] });
export const myTickets = (user) => dual({ user, cp: ['cp_tickets_list', {}], adapt: asArray, legacy: ['acct_tickets_list', (i) => ({ p_customer_id: i.id, p_email: i.email })] });
export const orderItems = (user, orderId) => dual({ user, cp: ['cp_order_items', { p_order_id: orderId }], adapt: asArray, legacy: ['acct_order_items', (i) => ({ p_order_id: orderId, p_customer_id: i.id, p_email: i.email })] });
// the wallet, home care and the papers: token-bound only, there was never a public version of these
const own = (fn, body, adapt = asArray) => dual({ cp: [fn, body || {}], adapt, legacy: null });
export const wallet = () => own('cp_wallet', {}, r => (r && Array.isArray(r.orders) ? r.orders : []));
export const quotes = () => own('cp_quotes_list'), vouchers = () => own('cp_vouchers'), warranties = () => own('cp_warranties'), addresses = () => own('cp_addresses_list'), visits = () => own('cp_appointments_list');
export const papers = () => own('cp_customer_documents', {}, r => (r && Array.isArray(r.docs) ? r.docs : []));
/** price requests of the Bloom eshop, questions sent on the website, receipts: { requests, questions, receipts } */
export const activity = () => own('cp_activity', {}, r => (r && r.ok ? r : {}));
/** a request a member just sent belongs to the account from now on; the request itself is already safe, so nothing here may fail out loud */
export const keepRequest = (no, phone) => (hasSession() ? own('cp_request_mine', { p_no: no, p_phone: phone }, r => r).catch(() => null) : Promise.resolve(null));
export const paper = id => own('cp_customer_document_get', { p_id: id }, r => r);
const done = r => { if (r && r.ok) return r; const e = new Error((r && r.error) || 'failed'); if (/rate_limited/.test(e.message)) e.__kind = 'rate'; throw e; };
export const claimWarranty = (no, text, phone) => own('cp_warranty_claim', { p_warranty_num: no, p_issue: text, p_contact_phone: phone || null }, done);
export const bookVisit = ({ type, date, slot, address, lat, lng, notes }) => own('cp_book_visit', { p_type: type, p_preferred: { date: date || null, slot, type }, p_address: address || null, p_lat: lat ?? null, p_lng: lng ?? null, p_notes: notes || null }, done);
export const saveAddress = a => own('cp_address_save', { p_id: a.id || null, p_label: a.label, p_line1: a.line1, p_area: a.area, p_city: a.city || null, p_phone: a.phone || null, p_lat: a.lat ?? null, p_lng: a.lng ?? null, p_default: !!a.is_default }, done);
export const deleteAddress = id => own('cp_address_delete', { p_id: id }, done);
const toCount = (r) => (typeof r === 'number' ? r : Number(r && (r.count ?? r.referrals ?? r.referral_count)) || 0);
export const referralCount = (user) => dual({ user, cp: ['cp_referral_get', {}], adapt: toCount, legacy: ['my_referral_count', (i) => ({ p_customer_id: String(i.id) })] });

// ── writes ──────────────────────────────────────────────────────────────
export const updateProfile = (user, { name, phone }) => dual({
  user, cp: ['cp_update_profile', { p_display_name: name }],
  legacy: ['customer_update_profile', (i) => ({ p_id: String(i.id), p_display_name: name, p_phone: phone, p_email: null, p_company: null, p_avatar: null, p_notif: null })],
});
export const setCardPhoto = (user, photoUrl) => dual({
  user, cp: ['cp_card_set_photo', { p_photo_url: photoUrl }],
  legacy: ['customer_card_set_photo', (i) => ({ p_customer_id: i.id, p_photo_url: photoUrl })],
});
/** a request from the account page (complaint, maintenance, moving, question, suggestion): the same door as the public form, so it reaches
 *  the team's list with a reference. `type` is one of CMP MNT MOV INQ SUG. */
export const sendRequest = async (user, { type, text }) => {
  const r = await anon('submit_public_request', { p_channel: 'portal', p_type: type, p_customer: user.name, p_phone: user.phone || null, p_email: user.email, p_description: text });
  if (!r || !r.ok) { const e = new Error((r && r.error) || 'failed'); if (/rate_limited/.test(e.message)) e.__kind = 'rate'; throw e; }
  return r;
};
/** the signed-in member: name, e-mail, mobile and what is printed on the card (customer number, points, level). The number is the one the
 *  showroom knows; a member it does not know yet has the number of the website account, so there is always one. */
export const member = async () => {
  const [p, b] = await Promise.all([auth.rpc('cp_profile_get', {}), auth.rpc('cp_loyalty_balance', {}).catch(() => null)]);
  const known = b && b.ok && b.customer_no;
  return { id: p.id, name: p.name || '', email: p.email || '', phone: p.phone || '', customer_no: (known ? b.customer_no : p.membership_no) || null, points: Number(known ? b.points : p.points) || 0, tier: (known && b.tier) || p.tier || 'Bronze', value: known ? Number(b.value_bd) || 0 : null };
};
/** a new member. There are no passwords to remember: the account gets a random one nobody knows and the way in is the code by e-mail.
 *  An e-mail that already has an account is simply sent its code. */
export const join = async ({ name, email, phone }) => {
  const r = new Uint8Array(24); window.crypto.getRandomValues(r);
  try { await anon('account_register', { p_email: email, p_password: 'Aa1!' + Array.from(r, x => x.toString(16).padStart(2, '0')).join(''), p_name: name, p_phone: phone }); }
  catch (e) { if (!/already exists/i.test(String(e.message || ''))) throw e; }
};
export const sendCode = auth.sendCode, verifyCode = auth.verifyCode, onSession = auth.onSession;
export const signOut = async () => { clearUser(); await auth.signOut(); };
/** points awarded after a confirmed order. Legacy only: there is no token-bound twin, so with a session this is skipped
 *  (the server awards points itself once it computes the order, see BACKEND-PROPOSALS). */
export const awardPoints = (user, points, reason) => dual({
  user, cp: null, legacy: ['customer_points_award', (i) => ({ p_customer_id: String(i.id), p_points: points, p_reason: reason })],
});
/** using points in the online checkout needs a server step that does not exist yet: until then points are used in the showroom */
export const CAN_REDEEM = false;
export const redeemPoints = (customerNo, points, reason, ref) => (legacyEnabled
  ? anon('loyalty_redeem', { p_customer_no: customerNo, p_points: points, p_reason: reason, p_ref: ref })
  : Promise.reject(Object.assign(new Error('not_signed_in'), { code: 'not_signed_in' })));

// ── public / pre-session (no identity involved) ──────────────────────────
export const referralLeaderboard = () => anon('referral_leaderboard', {});
export const cardOwnerSlug = (ownerId) => anon('card_owner_slug', { p_owner_type: 'customer', p_owner_id: ownerId });
// ── the stored profile (localStorage `closets_user`) ─────────────────────
// Only what the UI shows and the legacy RPCs need. Everything else the RPC returned (internal ids, flags, tokens)
// is dropped instead of being persisted.
const KEEP = ['id', 'name', 'email', 'phone', 'tier', 'points', 'referral_code', 'customer_no'];
export function minimalUser(u) {
  if (!u || typeof u !== 'object') return null;
  const out = {}; KEEP.forEach((k) => { if (u[k] !== undefined && u[k] !== null && typeof u[k] !== 'object') out[k] = u[k]; });
  return out.id != null || out.email ? out : null;
}
export function loadUser() {
  if (!legacyEnabled && !hasSession()) return null;   // a profile kept from before the code sign-in opens nothing any more
  try { const raw = localStorage.getItem(USER_KEY); return raw ? minimalUser(JSON.parse(raw)) : null; } catch (e) { return null; }
}
export function persistUser(u) {
  const m = minimalUser(u);
  try { if (m) localStorage.setItem(USER_KEY, JSON.stringify(m)); else localStorage.removeItem(USER_KEY); } catch (e) { /* private window */ }
  return m;
}
export function clearUser() { try { localStorage.removeItem(USER_KEY); } catch (e) { /* ignore */ } }
