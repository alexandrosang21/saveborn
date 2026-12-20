// Draws a link as a QR code into <svg><path/></svg>
import { encode } from 'uqr';
export function drawCode(svg, link) {
  const { data, size } = encode(link, { ecc: 'L', border: 4 });
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`); svg.querySelector('path').setAttribute('d', data.map((r, y) => r.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : '').join('')).join(''));
}
