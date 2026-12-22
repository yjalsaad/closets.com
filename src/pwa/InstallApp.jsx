// "Get the app": a row in the phone menu, and one quiet card after the visitor has looked at a few pages. Never shown inside the app.
import React, { useEffect, useRef, useState } from 'react';
import { useDialog } from '../a11y/dialog';
import { Icon } from '../design/Icon';
import { install, installWay, isPhone, onInstallChange } from './pwa';

const T = {
  title: ['The Closets on your phone', 'ذا كلوزتس على هاتفك'], sub: ['Opens like an app. Nothing to download.', 'يفتح كتطبيق، دون تنزيل.'],
  get: ['Add the app', 'أضف التطبيق'], later: ['Not now', 'ليس الآن'], row: ['Add the app to your phone', 'أضف التطبيق إلى هاتفك'], close: ['Close', 'إغلاق'],
  s1: ['Tap Share in your browser', 'اضغط على زر المشاركة في المتصفح'], s2: ['Choose Add to Home Screen', 'اختر «إضافة إلى الشاشة الرئيسية»'], s3: ['Tap Add', 'اضغط «إضافة»'],
};
const KEY = 'tc.app.later'; const DAYS = 30;
const snoozed = () => { try { return Date.now() - Number(window.localStorage.getItem(KEY) || 0) < DAYS * 864e5; } catch (e) { return true; } };
const snooze = () => { try { window.localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* ignore */ } };
const answered = () => { try { return !!window.localStorage.getItem('closets_consent_v2'); } catch (e) { return false; } };   // never on top of the privacy question
const QUIET = ['checkout', 'booking', 'portal', 'contact', 'careers'];

function useWay() { const [w, set] = useState(''); useEffect(() => { const f = () => set(installWay()); f(); return onInstallChange(f); }, []); return w; }

function Steps({ L, onClose }) {
  const ref = useRef(null); useDialog(ref, { open: true, onClose });
  return (
    <div className="appstep" onClick={onClose}>
      <div className="appstep__card" ref={ref} role="dialog" aria-modal="true" aria-labelledby="app-steps" tabIndex={-1} onClick={e => e.stopPropagation()}>
        <div className="appcard__row"><img src="/apple-touch-icon.png" alt="" width="56" height="56" /><h2 id="app-steps">{T.title[L]}</h2></div>
        <ol><li>{T.s1[L]}<Icon name="share" size={22} /></li><li>{T.s2[L]}<Icon name="addhome" size={22} /></li><li>{T.s3[L]}</li></ol>
        <button type="button" className="appcard__go" onClick={onClose}>{T.close[L]}</button>
      </div>
    </div>
  );
}

/** the row in the menu */
export function InstallRow({ lang }) {
  const L = lang === 'ar' ? 1 : 0; const way = useWay(); const [steps, setSteps] = useState(false);
  if (!way) return null;
  return (<><button type="button" className="drawer__row" onClick={() => (way === 'ios' ? setSteps(true) : install())}>{T.row[L]}<Icon name="download" /></button>{steps && <Steps L={L} onClose={() => setSteps(false)} />}</>);
}

/** the card: phones only, third page of a visit, at most once a month */
export default function InstallCard({ lang, page }) {
  const L = lang === 'ar' ? 1 : 0; const way = useWay(); const seen = useRef(0);
  const [show, setShow] = useState(false); const [steps, setSteps] = useState(false);
  useEffect(() => { seen.current += 1; if (seen.current < 3 || !way || !isPhone() || snoozed() || !answered()) return undefined; const t = setTimeout(() => setShow(true), 1500); return () => clearTimeout(t); }, [page, way]);
  const close = () => { snooze(); setShow(false); };
  if (steps) return <Steps L={L} onClose={() => { setSteps(false); close(); }} />;
  if (!show || !way || QUIET.includes(page)) return null;
  return (
    <aside className="appcard" aria-label={T.title[L]}>
      <div className="appcard__row"><img src="/apple-touch-icon.png" alt="" width="48" height="48" /><p><b>{T.title[L]}</b><span>{T.sub[L]}</span></p></div>
      <div className="appcard__acts"><button type="button" onClick={close}>{T.later[L]}</button><button type="button" className="appcard__go" onClick={() => { if (way === 'ios') setSteps(true); else install().then(close); }}>{T.get[L]}</button></div>
    </aside>
  );
}
