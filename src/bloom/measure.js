// Where the measuring lines of a built piece go: on the piece itself, never in the air beside it. A corner closet has no wood at the front of its width, so its width is read along the back run
// and its depth along the side run. Pure: works on the blocks of a builder (centimetres, floor at y 0, the plan in the middle).
/** the room one block takes: [[x0, x1], [y0, y1], [z0, z1]] */
export function extent(b) {
  if (b.t === 'leg') { const r = Math.max(...b.r); return [0, 1, 2].map(i => { const e = i === 1 ? 0 : r; return [Math.min(b.a[i], b.b[i]) - e, Math.max(b.a[i], b.b[i]) + e]; }); }
  if (b.t === 'turn') { const r = Math.max(...b.p.map(p => p[0])), y = b.p.map(p => p[1]); return [[b.c[0] - r, b.c[0] + r], [b.c[1] + Math.min(...y), b.c[1] + Math.max(...y)], [b.c[2] - r, b.c[2] + r]]; }
  if (!b.s || !b.c) return null; let s = b.s; if (b.ry) { const a = (b.ry * Math.PI) / 180, c = Math.abs(Math.cos(a)), q = Math.abs(Math.sin(a)); s = [s[0] * c + s[2] * q, s[1], s[0] * q + s[2] * c]; }
  const y0 = b.t === 'pane' ? b.c[1] : b.c[1] - s[1] / 2; return [[b.c[0] - s[0] / 2, b.c[0] + s[0] / 2], [y0, y0 + s[1]], [b.c[2] - s[2] / 2, b.c[2] + s[2] / 2]];
}
/** how much of from..to is covered by these pieces, 0..1 */
function cover(list, from, to) { const l = list.map(([a, b]) => [Math.max(a, from), Math.min(b, to)]).filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]); let at = from, sum = 0; l.forEach(([a, b]) => { if (b > at) { sum += b - Math.max(a, at); at = b; } }); return sum / (to - from || 1); }
/** it = [w, h, d], at = [x, z] of its middle -> { w: [from, to], h, d }: the ends of each line, and `hollow` when the front is open (a corner, a room) */
export function lines(blocks, it, at = [0, 0]) {
  const [w, h, d] = it, X = [at[0] - w / 2, at[0] + w / 2], Z = [at[1] - d / 2, at[1] + d / 2], E = blocks.map(extent).filter(Boolean), y = h, near = (v, a, b) => a - 4 <= v && v <= b + 4;
  const plain = { hollow: false, w: [[X[0], y, Z[1]], [X[1], y, Z[1]]], h: [[X[1], 0, Z[1]], [X[1], y, Z[1]]], d: [[X[1], 0, Z[0]], [X[1], 0, Z[1]]] };
  if (d < 100 || E.length < 4 || blocks.some(b => b.bend)) return plain; const along = z => cover(E.filter(e => near(z, ...e[2])).map(e => e[0]), ...X), deep = x => cover(E.filter(e => near(x, ...e[0])).map(e => e[2]), ...Z);
  if (along(Z[1] - 6) >= .7) return plain;
  const step = (from, to, n = 40) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n), zs = step(Z[1], Z[0]).filter(z => along(z) >= .85), side = x => deep(x) >= .85, left = step(X[0], at[0]).filter(side), right = step(X[1], at[0]).filter(side); if (!left.length && !right.length) return plain;
  if (zs.length && zs[0] > Z[1] - 14) return plain; const z = zs.length ? zs[0] : Z[0], x = left.length ? left[left.length - 1] : right[right.length - 1], ends = E.filter(e => e[0][1] > X[1] - 12 && e[1][1] > h * .5).map(e => e[2][1]), zh = ends.length ? Math.max(...ends) : Z[1];
  return { hollow: true, w: [[X[0], y, z], [X[1], y, z]], h: [[X[1], 0, zh], [X[1], y, zh]], d: [[x, y, Z[0]], [x, y, Z[1]]] };
}
