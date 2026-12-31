import type { Fill } from '../domain/schema';

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) as [number, number, number];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export const fillStops = (f: Fill) => (f.kind === 'solid' ? [f.color] : f.stops);

export const fillCss = (f: Fill) =>
  f.kind === 'solid' ? f.color : `linear-gradient(${f.angle}deg, ${f.stops.join(', ')})`;

export const INK = '#1b1747';
export const PAPER = '#ffffff';

/** The text colour whose worst contrast across every stop is the best available. */
export function inkFor(f: Fill): { ink: string; worst: number } {
  const worst = (c: string) => Math.min(...fillStops(f).map((s) => contrast(c, s)));
  const [d, l] = [worst(INK), worst(PAPER)];
  return d >= l ? { ink: INK, worst: d } : { ink: PAPER, worst: l };
}
