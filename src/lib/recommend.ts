import type { Product, Taste } from '../domain/schema';
import { aesthetics, categories, fits, inBand, interests, palettes, patterns } from '../domain/taste';

export interface Pick { product: Product; score: number; reason: string | null }

const nameOf = <T extends { id: string; name: string }>(list: T[], id: string) =>
  list.find((x) => x.id === id)!.name.toLowerCase();

/** Weighted overlap. The strongest single match becomes the reason shown to the shopper. */
export function scoreProduct(p: Product, t: Taste): Omit<Pick, 'product'> {
  const hits: { w: number; reason: string }[] = [];
  const add = <T extends string>(mine: T[], theirs: T[], weight: number, reason: (id: T) => string) => {
    const match = mine.filter((x) => theirs.includes(x));
    match.forEach((id, i) => hits.push({ w: i === 0 ? weight : weight * 0.4, reason: reason(id) }));
  };
  const used = [...new Set(Object.values(p.design.parts).map((x) => x.pattern ?? 'plain'))];

  add(t.aesthetics, p.aesthetics, 5, (id) => `Fits your ${nameOf(aesthetics, id)} style`);
  add(t.palettes, p.palettes, 4, (id) => `In your ${nameOf(palettes, id)} palette`);
  add(t.interests, p.interests, 3, (id) => `Good for ${nameOf(interests, id)}`);
  add(t.categories, [p.category], 3, (id) => `You asked for ${nameOf(categories, id)}`);
  add(t.fits, p.fits, 2.5, (id) => `Your fit: ${nameOf(fits, id)}`);
  add(t.patterns, used, 2, (id) => (id === 'plain' ? 'Plain, the way you like it' : `You picked ${nameOf(patterns, id)}`));
  add(t.prices, t.prices.filter((b) => inBand(p.price, b)), 2, () => 'In your price range');

  hits.sort((a, b) => b.w - a.w);
  return { score: hits.reduce((s, h) => s + h.w, 0), reason: hits[0]?.reason ?? null };
}

export const hasTaste = (t: Taste) => Object.values(t).some((v) => v.length > 0);

/** Best matches first. With no taste saved, newest first and no invented reasons. */
export function recommend(products: Product[], taste: Taste): Pick[] {
  return products
    .map((product) => ({ product, ...scoreProduct(product, taste) }))
    .sort((a, b) => b.score - a.score || b.product.addedOn.localeCompare(a.product.addedOn));
}

/** Collections ordered by how well their contents match, each with its own members ranked. */
export function rankCollections(products: Product[], taste: Taste): { name: string; picks: Pick[] }[] {
  const groups = new Map<string, Pick[]>();
  for (const pick of recommend(products, taste)) {
    groups.set(pick.product.collection, [...(groups.get(pick.product.collection) ?? []), pick]);
  }
  const mean = (g: Pick[]) => g.reduce((s, x) => s + x.score, 0) / g.length;
  return [...groups].map(([name, picks]) => ({ name, picks })).sort((a, b) => mean(b.picks) - mean(a.picks));
}
