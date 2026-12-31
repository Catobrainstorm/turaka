import type { Fill } from '../domain/schema';
import { PAPER, fillStops, hexToRgb, inkFor } from './color';

/** Body text needs 4.5 to 1. Below this the customizer warns and offers a fix. */
export const READABLE = 4.5;
export const isReadable = (f: Fill) => inkFor(f).worst >= READABLE;

const HEX = /^#[0-9a-f]{6}$/i;
/** Guards against a saved theme from another version, or one edited by hand. */
export function isFill(x: unknown): x is Fill {
  const f = x as Fill | null;
  if (!f || typeof f !== 'object') return false;
  if (f.kind === 'solid') return HEX.test(f.color);
  return f.kind === 'gradient' && Number.isFinite(f.angle) && Array.isArray(f.stops) && f.stops.length >= 2 && f.stops.length <= 4 && f.stops.every((s) => HEX.test(s));
}

const mix = (a: string, b: string, t: number) => { const [x, y] = [hexToRgb(a), hexToRgb(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const map = (f: Fill, fn: (c: string) => string): Fill => (f.kind === 'solid' ? { kind: 'solid', color: fn(f.color) } : { ...f, stops: f.stops.map(fn) });

/** The smallest shift, lighter or darker, that makes text readable across every colour. Hues are kept. */
export function makeReadable(f: Fill): Fill {
  if (isReadable(f)) return f;
  for (let t = 0.05; t < 1; t += 0.05) {
    const options = [map(f, (c) => mix(c, PAPER, t)), map(f, (c) => mix(c, '#0d0b22', t))].filter(isReadable);
    if (options.length) return options.sort((a, b) => inkFor(b).worst - inkFor(a).worst)[0];
  }
  return map(f, () => PAPER);
}

/** The colour at the top of the screen, for the browser's own toolbar. */
export function topColor(f: Fill): string {
  const s = fillStops(f);
  if (f.kind === 'solid' || s.length === 1) return s[0];
  const up = Math.cos((f.angle * Math.PI) / 180);
  return Math.abs(up) < 0.3 ? mix(s[0], s.at(-1)!, 0.5) : up > 0 ? s.at(-1)! : s[0];
}
