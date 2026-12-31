import type { Design, Mannequin } from '../domain/schema';

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
/** Turaka's demo size chart: the body each size is cut for, in cm. */
export const sizeChart: Record<string, { bust: number; waist: number; hips: number }> = {
  XS: { bust: 80, waist: 62, hips: 86 }, S: { bust: 86, waist: 68, hips: 92 }, M: { bust: 92, waist: 74, hips: 98 },
  L: { bust: 100, waist: 82, hips: 106 }, XL: { bust: 110, waist: 92, hips: 116 }, '2XL': { bust: 120, waist: 102, hips: 126 }, '3XL': { bust: 130, waist: 112, hips: 136 },
};
export const TONES = ['#f6dcc6', '#e9bd96', '#cf9a6b', '#b07a4c', '#8d5a36', '#6b4126', '#4a2c1b', '#33201a'];
export const LIMITS = { heightCm: [130, 210], bust: [60, 170], waist: [45, 160], hips: [60, 180], inseam: [50, 100] } as const;

/** Fictional defaults, so nobody has to enter anything about themselves. */
export const demoMannequin: Mannequin = { tone: TONES[4], heightCm: 168, size: 'M', bust: null, waist: null, hips: null, inseam: null };

export interface Body { height: number; bust: number; waist: number; hips: number; inseam: number; shoulderHeight: number }

export function bodyOf(m: Mannequin): Body {
  const c = sizeChart[m.size] ?? sizeChart.M;
  return {
    height: m.heightCm, bust: m.bust ?? c.bust, waist: m.waist ?? c.waist, hips: m.hips ?? c.hips,
    inseam: m.inseam ?? Math.round(m.heightCm * 0.45), shoulderHeight: m.heightCm * 0.82,
  };
}

type Girth = 'bust' | 'waist' | 'hips';
const RELEVANT: Partial<Record<Design['templateId'], Girth[]>> = { dress: ['bust', 'waist', 'hips'], top: ['bust'], jacket: ['bust'], trousers: ['waist', 'hips'] };

/** How far the size's intended body is from this one. Positive means roomier. */
export function girthGaps(d: Design, size: string, b: Body): { girth: Girth; gap: number }[] {
  return (RELEVANT[d.templateId] ?? []).map((girth) => ({ girth, gap: sizeChart[size][girth] - b[girth] }));
}

/** The smallest size cut for at least this body, or the largest size when none is. */
export const closestSize = (d: Design, b: Body) => SIZES.find((s) => girthGaps(d, s, b).every((g) => g.gap >= -2)) ?? SIZES.at(-1)!;

/** Where a hem lands, from its height above the floor as a share of body height. */
export function hemLands(fromFloorCm: number, height: number): string {
  const t = fromFloorCm / height;
  if (fromFloorCm < -1) return 'on the floor, with extra length';
  if (t < 0.025) return 'about floor length';
  if (t < 0.09) return 'around the ankle';
  if (t < 0.24) return 'around mid-calf';
  if (t < 0.32) return 'around the knee';
  if (t < 0.45) return 'around mid-thigh';
  if (t < 0.55) return 'around the hip';
  return 'above the hip';
}

export const hemFromFloor = (d: Design, b: Body) => (d.templateId === 'trousers' ? b.inseam - d.dims.inseam : b.shoulderHeight - d.dims.length);

/** Neutral, practical notes. They describe the garment and the size chart, never the person. */
export function fitNotes(d: Design, size: string, m: Mannequin): string[] {
  const b = bodyOf(m);
  const out = [`The hem lands ${hemLands(hemFromFloor(d, b), b.height)}.`];
  const gaps = girthGaps(d, size, b);
  const tight = gaps.filter((g) => g.gap < -2).sort((x, y) => x.gap - y.gap)[0];
  const loose = gaps.filter((g) => g.gap > 6).sort((x, y) => y.gap - x.gap)[0];
  const best = closestSize(d, b);
  const hint = best !== size ? ` ${best} is the closest size on the chart.` : '';
  if (tight) out.push(`${size} is cut for a ${tight.girth} about ${-tight.gap} cm smaller than this mannequin’s.${hint}`);
  else if (loose) out.push(`${size} leaves about ${loose.gap} cm more room at the ${loose.girth} than the chart intends.${hint}`);
  else out.push(`${size} is cut for measurements close to this mannequin’s.`);
  if (d.templateId === 'trousers' && d.options.leg !== 'wide') out.push('A wider leg is one of the options in Create.');
  if (d.templateId === 'dress' && d.options.sleeves === 'none') out.push('Sleeves can be added in Create.');
  return out;
}

/** What changing the design did to the fit, on the same mannequin in the same size. */
export function compareFit(original: Design, mine: Design, m: Mannequin): string[] {
  const b = bodyOf(m);
  const [was, now] = [hemFromFloor(original, b), hemFromFloor(mine, b)];
  const by = Math.round(Math.abs(was - now));
  const out = [by === 0 ? `Both hems land ${hemLands(now, b.height)}.` : `Your hem is ${by} cm ${now < was ? 'lower' : 'higher'}: ${hemLands(now, b.height)}${hemLands(was, b.height) === hemLands(now, b.height) ? ', like the original' : `, where the original lands ${hemLands(was, b.height)}`}.`];
  return out;
}
