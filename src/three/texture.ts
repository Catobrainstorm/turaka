import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import type { PartDesign } from '../domain/schema';
import { fillStops, luminance } from '../lib/color';

/** Paints a part's fill and pattern onto a canvas that wraps once around the part. */
export function paintTexture({ fill, pattern = 'plain' }: PartDesign, [rx, ry]: [number, number]): CanvasTexture | null {
  if (fill.kind === 'solid' && pattern === 'plain') return null;
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const stops = fillStops(fill);
  if (fill.kind === 'gradient') {
    const a = ((fill.angle - 90) * Math.PI) / 180; const k = (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) / 2;
    const [dx, dy] = [Math.cos(a) * S * k, Math.sin(a) * S * k];
    const paint = g.createLinearGradient(S / 2 - dx, S / 2 - dy, S / 2 + dx, S / 2 + dy);
    stops.forEach((s, i) => paint.addColorStop(i / (stops.length - 1), s)); g.fillStyle = paint;
  } else g.fillStyle = fill.color;
  g.fillRect(0, 0, S, S);
  const [nx, ny] = [Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry))]; const [w, h] = [S / nx, S / ny];
  const light = stops.reduce((s, x) => s + luminance(x), 0) / stops.length > 0.45;
  const ink = light ? 'rgba(29,122,85,.8)' : 'rgba(255,255,255,.6)';
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    g.save(); g.translate(i * w, j * h); g.scale(w / 40, h / 40);
    if (pattern === 'stripe') { g.fillStyle = ink; g.fillRect(0, 0, 6, 40.5); g.fillRect(20, 0, 6, 40.5); }
    if (pattern === 'check') { g.fillStyle = 'rgba(59,29,8,.34)'; g.fillRect(0, 0, 16, 40); g.fillRect(0, 0, 40, 16); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(26, 0, 2.4, 40); g.fillRect(0, 26, 40, 2.4); }
    if (pattern === 'dot') { g.fillStyle = ink; for (const [x, y] of [[10, 10], [30, 30]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }
    if (pattern === 'adire') { g.strokeStyle = g.fillStyle = 'rgba(223,232,255,.85)'; g.beginPath(); g.arc(20, 20, 3.4, 0, 7); g.fill(); g.lineWidth = 2; g.setLineDash([2.6, 1.8]); g.beginPath(); g.arc(20, 20, 8.5, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(20, 20, 14.5, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(5, 5); g.moveTo(40, 0); g.lineTo(35, 5); g.moveTo(0, 40); g.lineTo(5, 35); g.moveTo(40, 40); g.lineTo(35, 35); g.stroke(); }
    if (pattern === 'weave') { const r = (x: number, y: number, ww: number, hh: number, f: string) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, ww, hh, 4); g.fill(); }; r(0, 2, 20, 16, 'rgba(255,255,255,.3)'); r(20, 22, 20, 16, 'rgba(255,255,255,.3)'); r(22, 0, 16, 20, 'rgba(59,29,8,.26)'); r(2, 20, 16, 20, 'rgba(59,29,8,.26)'); }
    g.restore();
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8;
  return t;
}
