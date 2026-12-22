import { watchReveal } from '../reveal';
import { forShow } from '../../shop/shopData';
const at = (el, top, height) => { el.getBoundingClientRect = () => ({ top, height, bottom: top + height }); return el; };
const add = (top, h) => { const e = document.createElement('section'); e.className = 'reveal'; at(e, top, h); document.body.appendChild(e); return e; };
const tick = () => new Promise(r => setTimeout(r, 60));
beforeEach(() => { document.body.innerHTML = ''; Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 30000 }); });
test('a section that arrives after the page opened is shown', async () => {
  const stop = watchReveal(); const late = add(200, 300); await tick(); expect(late.classList.contains('in')).toBe(true); stop();
});
test('a very tall list is shown as soon as its top is on screen, and one below the fold waits', async () => {
  const tall = add(600, 18690), below = add(5000, 300); const stop = watchReveal();
  expect(tall.classList.contains('in')).toBe(true); expect(below.classList.contains('in')).toBe(false);
  at(below, 500, 300); window.dispatchEvent(new Event('scroll')); await tick(); expect(below.classList.contains('in')).toBe(true); stop();
});
test('factory parts (no category) are not shown to customers', () => {
  expect([{ category: 'Doors' }, { category: '' }, { category: null }, {}].filter(forShow)).toHaveLength(1);
});
