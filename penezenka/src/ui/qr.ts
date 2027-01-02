import encodeQR from 'qr';
/** QR jako inline SVG (bez canvasu, funguje i ve starším WebView). */
export function qrSvg(text: string): string {
  return encodeQR(text, 'svg', { ecc: 'medium', border: 2, scale: 1 });
}
