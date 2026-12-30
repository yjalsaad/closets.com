// Fabric, leather, stone and metal for the 3D view, drawn once in the browser. Every picture repeats without a seam and is 25 cm wide (stone 100 cm).
import { noise, paint2, rgb, tex } from './surfaces';

const S = 256, wrap = f => (x, y) => f(x / S, y / S);
const SHADE = {
  linen: wrap((u, v) => { const a = noise(u * 128, v * 14, 128, 14), b = noise(u * 14, v * 128, 14, 128), k = a * .5 + b * .5; return [.8 + k * .4, k]; }),
  plain: wrap((u, v) => { const w = .5 + .25 * Math.sin(u * Math.PI * 128) * Math.sin(v * Math.PI * 128), f = noise(u * 90, v * 90, 90, 90), k = w * .6 + f * .4; return [.8 + k * .38, k]; }),
  boucle: wrap((u, v) => { const a = noise(u * 34, v * 34, 34, 34), b = noise(u * 70, v * 70, 70, 70), k = Math.abs(a * 2 - 1) * .7 + b * .3; return [1.08 - k * .3, 1 - k]; }),
  velvet: wrap((u, v) => { const a = noise(u * 9, v * 9, 9, 9), f = noise(u * 120, v * 120, 120, 120), k = a * .65 + f * .35; return [.86 + k * .28, f]; }),
  leather: wrap((u, v) => { const a = noise(u * 46, v * 46, 46, 46), b = noise(u * 92, v * 92, 92, 92), c = noise(u * 5, v * 5, 5, 5), k = Math.min(1, Math.abs(a * 2 - 1) * 2.4) * .75 + b * .25; return [.84 + k * .1 + c * .2, k]; }),
  stone: wrap((u, v) => { const w = noise(u * 4, v * 4, 4, 4) * .5 + noise(u * 9, v * 9, 9, 9) * .3 + noise(u * 22, v * 22, 22, 22) * .2, vein = Math.abs(w * 2 - 1), k = Math.min(1, vein * 10); return [.82 + k * .2, .5]; }),
  metal: wrap((u, v) => { const f = noise(u * 6, v * 180, 6, 180); return [.97 + f * .05, f]; }),
};
/** colour map and height map of a material */
export function clothMaps(hex, kind) {
  const c = rgb(hex), fn = SHADE[kind] || SHADE.plain, dark = c[0] + c[1] + c[2] < 260 && kind === 'stone';
  const [a, b] = paint2(S, S, (x, y) => { const [k, h] = fn(x, y), q = dark ? 1 + (1 - k) * 2.2 : k; return [c[0] * q, c[1] * q, c[2] * q, 60 + h * 180]; }); return { map: tex(a, true), bump: tex(b) };
}
/** how each kind takes the light */
export const LIGHT = { linen: [.92, .5], plain: [.92, .5], boucle: [.97, 1.2], velvet: [.78, .25], leather: [.5, .35], stone: [.24, 0], metal: [.34, .05] };
