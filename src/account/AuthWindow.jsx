// The sign-in / join window: the rewards banner beside the form, and at the end the member's card printed with the name and customer number.
import { useEffect, useRef, useState } from 'react';
import * as acct from './api';
import AuthBanner from './AuthBanner';
import SignInForm from './SignInForm';
import { ModalPanel } from '../a11y/dialog';
import { Icon } from '../design/Icon';

const T = {
  hello: ['Welcome', 'أهلاً'], doneNew: ['Your card is ready', 'بطاقتك جاهزة'], doneBack: ['You are signed in', 'تم تسجيل دخولك'], no: ['Customer number', 'رقم العميل'],
  tell: ['Give this number in the showroom to collect and use your points', 'اذكر هذا الرقم في المعرض لجمع نقاطك واستخدامها'], account: ['Open my account', 'افتح حسابي'], go: ['Continue', 'متابعة'], close: ['Close', 'إغلاق'],
};
export default function AuthWindow({ mode, setMode, setUser, onClose, onAccount, prefill, lang, cms }) {
  const L = lang === 'ar' ? 1 : 0, t = k => T[k][L], box = useRef(null), [name, setName] = useState((prefill && prefill.name) || ''), [me, setMe] = useState(null);
  const done = async fresh => { const m = await acct.member(); setUser(acct.persistUser(m)); setMe({ ...m, fresh }); };
  useEffect(() => { if (box.current) box.current.scrollTop = 0; if (me) { const h = document.getElementById('auth-title'); if (h) h.focus({ preventScroll: true }); } }, [mode, me]);
  useEffect(() => {   // how much of the window the on-screen keyboard covers; it changes with the keyboard only, so nothing moves under a tap
    const v = window.visualViewport, el = box.current; if (!v || !el) return undefined;
    const f = () => { const kb = Math.max(0, Math.round(window.innerHeight - v.height)); if (kb > 120 && v.scale < 1.05) { el.dataset.kb = ''; el.style.setProperty('--kb', kb + 'px'); } else delete el.dataset.kb; };
    f(); v.addEventListener('resize', f); return () => v.removeEventListener('resize', f);
  }, []);
  return (
    <div className="au-wrap" ref={box} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <ModalPanel labelledBy="auth-title" onClose={onClose} className="au" data-mode={me ? 'done' : mode}>
        <AuthBanner mode={me ? 'login' : mode} name={mode === 'register' ? name : ''} member={me && { ...me, no: me.customer_no }} lang={lang} cms={cms} />
        <div className="au__form">
          {me ? (<div className="au-done">
            <h2 id="auth-title" tabIndex={-1}>{t('hello')}{L ? '، ' : ', '}{String(me.name || '').trim().split(/\s+/)[0]}</h2>
            <p>{t(me.fresh ? 'doneNew' : 'doneBack')}</p>
            {me.customer_no && <><dl><dt>{t('no')}</dt><dd><bdi dir="ltr">{me.customer_no}</bdi></dd></dl><p>{t('tell')}</p></>}
            <button type="button" className="btn" onClick={onClose}>{t('go')}</button>
            <button type="button" className="btn-line" onClick={() => { onClose(); onAccount(); }}>{t('account')}</button>
          </div>) : <SignInForm mode={mode} setMode={setMode} lang={lang} prefill={prefill} onName={setName} onDone={done} />}
        </div>
        <button type="button" aria-label={t('close')} className="au__x" onClick={onClose}><Icon name="close" size={18} /></button>
      </ModalPanel>
    </div>
  );
}
