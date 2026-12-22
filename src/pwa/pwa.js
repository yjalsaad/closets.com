// The website as a phone app: service worker, "Add to Home Screen", staying up to date. No React here.
const win = typeof window === 'undefined' ? null : window;
export const isStandalone = () => !!win && ((win.matchMedia && win.matchMedia('(display-mode: standalone)').matches) || win.navigator.standalone === true);
export const isPhone = () => !!win && !!win.matchMedia && win.matchMedia('(max-width: 767px) and (pointer: coarse)').matches;

/** 'prompt' = the browser can install now · 'ios' = by hand from the Share menu · '' = not possible here (or already the app) */
export function installWay(ua = win ? win.navigator.userAgent : '') {
  if (!win || isStandalone()) return '';
  if (deferred) return 'prompt';
  const inApp = /Instagram|FBAN|FBAV|Snapchat|TikTok|musical_ly|Line\/|WhatsApp/i.test(ua);   // these browsers have no Add to Home Screen
  return /iPhone|iPod/.test(ua) && !inApp ? 'ios' : '';
}
let deferred = null; const subs = new Set(); const tell = () => subs.forEach(f => f());
export const onInstallChange = f => { subs.add(f); return () => subs.delete(f); };
export async function install() {
  if (!deferred) return false;
  const p = deferred; deferred = null; p.prompt(); const c = await p.userChoice.catch(() => null); tell(); return !!c && c.outcome === 'accepted';
}

/** the manifest in the page's language: the installed app then opens in that language */
export function setManifestLang(lang) {
  const l = win && win.document.querySelector('link[rel="manifest"]'); if (!l) return;
  const href = lang === 'ar' ? '/manifest-ar.json' : '/manifest.json'; if (l.getAttribute('href') !== href) l.setAttribute('href', href);
}

/* An installed app can stay open for days. Coming back after a while: if a newer release is online, load it, unless something is being filled in. */
const AWAY = 10 * 60 * 1000;
const BUSY = /^\/(ar\/)?(checkout|booking|studio|visualizer|planner|campaign|ikhtarha|portal|contact|careers)(\/|$)|-planner(\/|$)/;
export function safeToReload(doc = win.document, path = win.location.pathname) {
  if (BUSY.test(path) || doc.querySelector('[role="dialog"][aria-modal="true"]:not([inert])')) return false;
  return ![...doc.querySelectorAll('textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="search"])')].some(i => i.value);
}
async function newer() {
  const cur = [...win.document.scripts].map(s => (/\/static\/js\/(main\.[\w-]+\.js)/.exec(s.src) || [])[1]).find(Boolean); if (!cur) return false;
  const r = await fetch('/asset-manifest.json', { cache: 'no-store' }); if (!r.ok) return false;
  const live = (/main\.[\w-]+\.js/.exec(((await r.json()).files || {})['main.js'] || '') || [])[0];
  return !!live && live !== cur;
}

export function startApp() {
  if (!win || process.env.NODE_ENV !== 'production') return;
  win.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; tell(); });
  win.addEventListener('appinstalled', () => { deferred = null; tell(); });
  if (isStandalone()) win.document.documentElement.setAttribute('data-app', '');
  if (!('serviceWorker' in win.navigator) || win.navigator.webdriver) return;   // webdriver: the prerender crawl
  win.addEventListener('load', () => { win.navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  let left = 0;
  win.document.addEventListener('visibilitychange', () => {
    if (win.document.hidden) { left = Date.now(); return; }
    if (left && Date.now() - left > AWAY) newer().then(y => { if (y && safeToReload()) win.location.reload(); }).catch(() => {});
  });
}
