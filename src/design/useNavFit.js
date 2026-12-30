// [NAV-FIT 2026-12-30] The desktop menu measures itself: what does not fit moves into "More", and when even the main items do not fit the header shows the menu button.
// It counts real widths, so browser zoom, large text, a new logo, Arabic or one more item never cut a word.
import { useEffect, useLayoutEffect, useState } from 'react';

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;
/** what stays: items leave in the order of `drop` until the rest has room; fewer than `min` left = the menu button takes over. widths: in the order on screen, the last one is "More", which always stays */
export function fit(widths, room, gap, min, drop) {
  const n = widths.length - 1, out = []; let sum = widths.reduce((a, b) => a + b, 0) + gap * n;
  while (out.length < n && sum > room) { const i = drop[out.length]; out.push(i); sum -= widths[i] + gap; }
  return { out: out.sort((a, b) => a - b), compact: n - out.length < min };
}
/** ref of the bar -> { out: the items that moved into More, compact } */
export function useNavFit(bar, drop, min, key) {
  const [s, set] = useState({ out: [], compact: false });
  // `drop` is a constant list of the caller
  useIso(() => {
    const el = bar.current; if (!el || typeof ResizeObserver === 'undefined') return undefined; let raf = 0;
    const measure = () => {
      const desk = el.querySelector('.nav-desk'); if (!desk) return; el.setAttribute('data-measure', ''); // everything shown in one line, nothing painted in between
      const st = getComputedStyle(el), ds = getComputedStyle(desk); if (ds.display === 'none') { el.removeAttribute('data-measure'); return; }
      const px = v => parseFloat(v) || 0, items = [...desk.children].map(x => x.getBoundingClientRect().width), others = [...el.children].filter(x => x !== desk).map(x => x.getBoundingClientRect().width);
      const room = el.clientWidth - px(st.paddingLeft) - px(st.paddingRight) - others.reduce((a, b) => a + b, 0) - px(st.columnGap) * others.length - px(ds.paddingLeft) - px(ds.paddingRight) - px(ds.borderLeftWidth) - px(ds.borderRightWidth) - 1;
      el.removeAttribute('data-measure'); const n = fit(items, room, px(ds.columnGap), min, drop); set(o => (String(o.out) === String(n.out) && o.compact === n.compact ? o : n));
    };
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); }; measure(); const ro = new ResizeObserver(later); ro.observe(el); el.querySelectorAll('.brand, .nav-actions, .nav-desk > *').forEach(x => ro.observe(x));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later).catch(() => {}); return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [bar, min, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return s;
}
