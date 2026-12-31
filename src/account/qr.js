import qrcode from 'qrcode-generator';
/** the dark squares of a QR code as one svg path, and the number of squares on a side */
export function qr(text) {
  const q = qrcode(0, 'M'); q.addData(String(text)); q.make(); const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) { let w = 1; while (c + w < n && q.isDark(r, c + w)) w++; d += `M${c} ${r}h${w}v1h-${w}z`; c += w; }
  return { n, d };
}
