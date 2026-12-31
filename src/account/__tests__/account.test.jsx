import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import AuthWindow from '../AuthWindow';
import { reason } from '../SignInForm';
import MemberCard from '../MemberCard';
import { docHtml } from '../printDoc';
import * as acct from '../api';

const jwt = c => 'h.' + btoa(JSON.stringify(c)) + '.s';
if (!window.crypto || !window.crypto.getRandomValues) Object.defineProperty(window, 'crypto', { value: require('crypto').webcrypto, configurable: true });
let answers, calls;
beforeEach(() => {
  calls = []; localStorage.clear(); acct.setLegacyEnabled(false);
  answers = { customer_otp_signup: { ok: true }, otp: {}, verify: { access_token: jwt({}), refresh_token: 'r', expires_in: 3600, user: { id: 'u', email: 'a@b.com' } }, cp_claim_account: { ok: true, customer_id: 'w1' }, 'token?grant_type=refresh_token': { access_token: jwt({ role: 'customer_user', customer_id: 'w1' }), refresh_token: 'r2', expires_in: 3600, user: { id: 'u', email: 'a@b.com' } },
    cp_profile_get: { id: 'w1', name: 'Maryam Ali', email: 'a@b.com', phone: '36123456', points: 100, tier: 'Bronze', membership_no: 'CUS-007200' }, cp_loyalty_balance: { ok: true, customer_no: 'CUS-001763', points: 9000, tier: 'Gold', value_bd: 90 }, account_register: { id: 'w1' }, logout: {} };
  global.fetch = jest.fn(async (url, init) => { const fn = String(url).split(/\/rpc\/|\/auth\/v1\/|\/functions\/v1\//)[1]; calls.push([fn, JSON.parse(init.body || 'null')]); const a = answers[fn], bad = a && a.__status; return { ok: !bad, status: bad || 200, json: async () => a }; });
});
afterEach(() => act(async () => { await acct.signOut(); }));
const open = (mode, lang = 'en') => { const on = { setUser: jest.fn(), onClose: jest.fn(), onAccount: jest.fn() }; const Host = () => { const [m, setM] = useState(mode); return <AuthWindow mode={m} setMode={setM} lang={lang} cms={(k, d) => d} {...on} />; }; return { on, ...render(<Host />) }; };
const type = async (id, v) => { await act(async () => { fireEvent.change(document.getElementById('auth-' + id), { target: { value: v } }); }); };
const go = async () => { await act(async () => { fireEvent.submit(document.querySelector('.au form')); }); };
const card = c => c.querySelector('.au-card').textContent;

test('every refusal has its own sentence', () => {
  expect(reason({ code: 'no_account' })).toBe('no_account'); expect(reason({ code: 'otp_expired', message: 'Token has expired or is invalid' })).toBe('badCode'); expect(reason({ code: 'staff_account' })).toBe('staff'); expect(reason({ code: 'already_linked' })).toBe('off');
  expect(reason({ code: 'rate' })).toBe('rate'); expect(reason({ code: 'mail', message: 'Error sending magic link email' })).toBe('mail'); expect(reason({ __kind: 'network', message: 'Failed to fetch' })).toBe(null); expect(reason({ message: 'boom', status: 500 })).toBe(null);
});
test('sign in: e-mail, code, and the card is printed with name, number, points and level', async () => {
  const { on, container } = open('login'); await type('email', 'A@b.com '.trim()); await go(); expect(calls.map(c => c[0])).toEqual(['customer_otp_signup', 'otp']); expect(calls[1][1]).toMatchObject({ email: 'a@b.com', create_user: false });
  await type('otp', '١٢٣٤٥٦'); await waitFor(() => expect(card(container)).toMatch(/9,000.*Maryam Ali.*CUS-001763.*Gold/)); expect(calls.find(c => c[0] === 'verify')[1]).toEqual({ type: 'email', email: 'a@b.com', token: '123456' });
  expect(on.setUser.mock.calls[0][0]).toMatchObject({ id: 'w1', customer_no: 'CUS-001763', points: 9000 }); expect(acct.loadUser()).toMatchObject({ customer_no: 'CUS-001763' }); fireEvent.click(screen.getByText('Continue')); expect(on.onClose).toHaveBeenCalled();
});
test('a wrong code says so and nobody is signed in', async () => {
  answers.verify = { __status: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' }; const { on } = open('login'); await type('email', 'a@b.com'); await go(); await type('otp', '111111');
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/not right or has expired/)); expect(on.setUser).not.toHaveBeenCalled(); expect(acct.loadUser()).toBe(null);
});
test('an e-mail nobody has leads to joining, with the e-mail kept', async () => {
  answers.otp = { __status: 422, error_code: 'otp_disabled', msg: 'Signups not allowed for otp' }; open('login'); await type('email', 'new@b.com'); await go(); expect(screen.getByRole('alert').textContent).toMatch(/no account/); fireEvent.click(screen.getAllByText('Create account')[0]); expect(document.getElementById('auth-email').value).toBe('new@b.com');
});
test('joining needs a mobile; the password is random and never shown; an old account just gets its code', async () => {
  const { container } = open('register', 'ar'); await type('first', 'مريم'); await type('last', 'علي'); expect(card(container)).toMatch(/مريم علي/); await type('email', 'a@b.com'); await go(); expect(calls).toHaveLength(0); await type('phone', '36123456');
  answers.account_register = { __status: 400, message: 'An account with this email already exists' }; await go(); expect(calls.map(c => c[0])).toEqual(['account_register', 'customer_otp_signup', 'otp']); expect(calls[0][1].p_password).toMatch(/^Aa1!.{48}$/); expect(document.getElementById('auth-otp')).toBeTruthy(); expect(container.textContent.replace('a@b.com', '')).not.toMatch(/[A-Za-z]{3}/);
});
test('a staff e-mail is told where to go', async () => { answers.cp_claim_account = { ok: false, error: 'staff_account' }; open('login'); await type('email', 'a@b.com'); await go(); await type('otp', '123456'); await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/staff account/)); expect(acct.hasSession()).toBe(false); });
test('there is always a number: the website one until the showroom knows the member', async () => {
  const { on } = open('login'); answers.cp_loyalty_balance = { ok: true, customer_no: null, points: 0, tier: 'Bronze' }; await type('email', 'a@b.com'); await go(); await type('otp', '123456'); await waitFor(() => expect(on.setUser).toHaveBeenCalled()); expect(on.setUser.mock.calls[0][0]).toMatchObject({ customer_no: 'CUS-007200', points: 100 });
});
test('a profile kept from the password days opens nothing', () => { localStorage.setItem('closets_user', JSON.stringify({ id: 'x', email: 'a@b.com' })); expect(acct.loadUser()).toBe(null); });
test('a request goes through the public door with the member behind it', async () => {
  answers.submit_public_request = { ok: true, id: 'CMP-1' }; expect(await acct.sendRequest({ name: 'A B', email: 'a@b.com', phone: '36123456' }, { type: 'CMP', text: 'x' })).toEqual({ ok: true, id: 'CMP-1' }); expect(calls[0][1]).toMatchObject({ p_channel: 'portal', p_type: 'CMP', p_email: 'a@b.com' });
  answers.submit_public_request = { ok: false, error: 'rate_limited' }; await expect(acct.sendRequest({ name: 'A B', email: 'a@b.com' }, { type: 'CMP', text: 'x' })).rejects.toMatchObject({ __kind: 'rate' });
});
test('card and printed page: one language, nothing unsafe', () => {
  const { container } = render(<MemberCard name="مريم" no="CUS-000001" points={5} tier="Gold" L={1} />); expect(container.textContent.replace('CUS-000001', '')).not.toMatch(/[A-Za-z]/);
  const h = docHtml({ id: 'SO-1', total: 10, customer_name: '<b>x' }, [{ name: 'Desk', quantity: 2, unit_price: 5 }], { L: 1, user: {} }); expect(h).toMatch(/ملخص الطلب/); expect(h).not.toMatch(/<b>x/); expect(h).toMatch(/dir="rtl"/);
});
