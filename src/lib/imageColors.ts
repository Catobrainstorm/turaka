import { hexToRgb, luminance } from './color';

const hex = (n: number[]) => `#${n.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** Up to three distinct main colours from RGBA pixels, ignoring near-white backgrounds when there is anything else. */
export function mainColors(px: ArrayLike<number>): string[] {
  const bins = new Map<number, { n: number; sum: number[] }>();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const k = ((px[i] >> 5) << 6) | ((px[i + 1] >> 5) << 3) | (px[i + 2] >> 5);
    const b = bins.get(k) ?? { n: 0, sum: [0, 0, 0] };
    b.n++; for (let c = 0; c < 3; c++) b.sum[c] += px[i + c];
    bins.set(k, b);
  }
  const all = [...bins.values()].sort((a, b) => b.n - a.n).map((b) => hex(b.sum.map((s) => s / b.n)));
  const strong = all.filter((c) => luminance(c) < 0.88);
  const out: string[] = [];
  for (const c of strong.length ? strong : all) {
    const [r, g, b] = hexToRgb(c);
    if (out.every((o) => { const [x, y, z] = hexToRgb(o); return Math.hypot(r - x, g - y, b - z) > 70; })) out.push(c);
    if (out.length === 3) break;
  }
  return out;
}

export async function imageColors(file: Blob): Promise<string[]> {
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0, 64, 64); bmp.close();
  return mainColors(g.getImageData(0, 0, 64, 64).data);
}
