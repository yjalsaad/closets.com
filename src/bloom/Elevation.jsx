// A flat drawing of a design from its own boards: the picture of saved and bag designs, and the stand-in while a photo loads.
import React from 'react';
import { boards, finish } from './model';

export default function Elevation({ d, className = '', label }) {
  const f = finish(d.q), pad = 6, tone = { body: 92, back: 74, door: 100, drawer: 100, handle: 0, rail: 0, leg: 0 };
  const rank = { back: 0, rail: 1, leg: 1, body: 2, drawer: 3, door: 3, handle: 4 };
  return (
    <svg className={className} viewBox={`${-pad} ${-pad} ${d.w + pad * 2} ${d.h + pad * 2}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} preserveAspectRatio="xMidYMax meet">
      <rect x="0" y="0" width={d.w} height={d.h} fill={`color-mix(in srgb, ${f.hex} 62%, #1c1a17)`} opacity={d.b ? 1 : .18} />
      {boards(d).sort((a, b) => rank[a.role] - rank[b.role]).map((b, i) => (
        <rect key={i} x={b.x} y={d.h - b.y - b.h} width={b.w} height={b.h} fill={tone[b.role] ? `color-mix(in srgb, ${f.hex} ${tone[b.role]}%, #1c1a17)` : '#2a2a2c'}
          stroke={b.role === 'door' || b.role === 'drawer' ? `color-mix(in srgb, ${f.hex} 70%, #1c1a17)` : 'none'} strokeWidth=".5" />))}
    </svg>
  );
}
