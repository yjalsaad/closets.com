/* Sign in / join inside the design studio: the same form as the site's window (src/account/SignInForm.jsx), used as a dialog (from Get quote /
 * Save) and as the body of /studio/account when signed out. */
import React, { useState } from 'react';
import SignInForm from '../account/SignInForm';

export default function AuthForm({ lang = 'en', onDone, reason, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const note = reason === 'quote' ? (lang === 'ar' ? 'سجّل الدخول لحفظ تصميمك وطلب عرض سعر.' : 'Sign in to save your design and request a quote.') : undefined;
  return <div className="wsa au__form"><SignInForm mode={mode} setMode={setMode} lang={lang} note={note} onDone={async () => { if (onDone) onDone(true); }} /></div>;
}
