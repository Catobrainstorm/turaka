import type { Product } from '../domain/schema';
import { templateById } from '../domain/templates';

export type LengthUnit = 'cm' | 'in';

/** Published standard sizes, used only as reference objects. */
export const references = [
  { id: 'a4', name: 'A4 sheet', w: 21, h: 29.7, source: 'ISO 216' },
  { id: 'card', name: 'Payment card', w: 8.56, h: 5.398, source: 'ISO/IEC 7810' },
] as const;
export type Reference = (typeof references)[number];

export function formatLength(cm: number, unit: LengthUnit): string {
  const v = unit === 'cm' ? Math.round(cm * 10) / 10 : Math.round((cm / 2.54) * 10) / 10;
  return `${v} ${unit}`;
}

export interface Measure { id: string; label: string; cm: number }

/** Every length the catalog holds for a product, in centimetres. Nothing is derived or guessed. */
export function measuresOf(p: Product): Measure[] {
  const t = templateById[p.design.templateId];
  const own = t.dims.map((d) => ({ id: d.id, label: d.label, cm: p.design.dims[d.id] / (d.unit === 'mm' ? 10 : 1) }));
  const o = p.outline;
  if (!o) return own;
  const extra: Measure[] = [{ id: 'width', label: 'Width', cm: o.widthCm }, { id: 'height', label: 'Height', cm: o.heightCm }];
  if (o.depthCm) extra.push({ id: 'depth', label: 'Depth', cm: o.depthCm });
  return [...own, ...extra.filter((x) => !own.some((y) => y.id === x.id))];
}

/**
 * What can honestly be shown. A silhouette needs both width and height from the maker;
 * with single lengths we draw a line; with nothing we say so.
 */
export type ScaleMode = 'outline' | 'lines' | 'none';
export function scaleMode(p: Product): ScaleMode {
  if (p.outline) return 'outline';
  return measuresOf(p).length ? 'lines' : 'none';
}

/** Walking space left in front of a piece placed against a wall. Negative means it does not fit. */
export function roomFit(p: Product, room: { widthCm: number; lengthCm: number }) {
  if (!p.outline?.depthCm) return null;
  const { widthCm: w, depthCm: d } = p.outline;
  return { fits: w <= room.widthCm && d <= room.lengthCm, ahead: room.lengthCm - d, beside: room.widthCm - w, share: (w * d) / (room.widthCm * room.lengthCm) };
}
