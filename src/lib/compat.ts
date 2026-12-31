import type { Product } from '../domain/schema';

export type CompatStatus = 'confirmed' | 'incompatible' | 'unconfirmed';
export interface CompatResult { status: CompatStatus; reason: string }

/** Reads the maker's lists and nothing else. Similar models and sizes are never treated as evidence. */
export function checkCompatibility(p: Product, deviceId: string): CompatResult {
  const no = p.compatibility?.incompatible.find((x) => x.deviceId === deviceId);
  if (no) return { status: 'incompatible', reason: no.reason };
  if (p.compatibility?.confirmed.includes(deviceId)) return { status: 'confirmed', reason: 'The maker lists this exact model as a fit.' };
  return { status: 'unconfirmed', reason: 'The maker has not listed this model either way, so we can’t say it fits.' };
}

/** Other products whose maker confirms this exact device. */
export const confirmedAlternatives = (all: Product[], p: Product, deviceId: string) =>
  all.filter((x) => x.id !== p.id && x.design.templateId === p.design.templateId && checkCompatibility(x, deviceId).status === 'confirmed');
