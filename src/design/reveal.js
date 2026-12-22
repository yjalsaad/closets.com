// Fade-in on scroll for `.reveal` sections. Sections often arrive after the page opens (route chunks, products, hub content),
// so this keeps looking instead of scanning once: anything added later is picked up too. Whatever has any part on screen, or has
// been scrolled past, is shown. Size does not matter: asking for a share of a very tall list to be visible hid it for good (2026-12-22).
export function watchReveal(cls = 'in', sel = '.reveal') {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  const todo = sel.split(',').map(s => s.trim() + ':not(.' + cls + ')').join(',');
  const reduce = !!(window.matchMedia && (window.matchMedia('(prefers-reduced-motion: reduce)') || {}).matches);
  let raf = 0;
  const look = () => {
    raf = 0; const h = window.innerHeight;
    document.querySelectorAll(todo).forEach(el => { if (reduce || el.getBoundingClientRect().top < h * .94) el.classList.add(cls); });
    if (window.scrollY + h >= document.documentElement.scrollHeight - 4) document.querySelectorAll(todo).forEach(el => el.classList.add(cls));
  };
  const ask = () => { if (!raf) raf = window.requestAnimationFrame(look); };
  look();
  const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(ask);
  if (mo) mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
  return () => { if (mo) mo.disconnect(); if (raf) window.cancelAnimationFrame(raf); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); };
}
