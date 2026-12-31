import type { AestheticId, CategoryId, PaletteId, PriceBandId, Product, Taste } from '../domain/schema';
import { materialById } from '../domain/materials';
import { templateById } from '../domain/templates';
import { aesthetics, inBand, interests, palettes } from '../domain/taste';
import { recommend, type Pick } from './recommend';

export interface Filters {
  q: string;
  category: CategoryId | null;
  palettes: PaletteId[];
  aesthetics: AestheticId[];
  prices: PriceBandId[];
  tryOn: boolean;
  saved: boolean;
  sort: 'foryou' | 'new' | 'low' | 'high';
}

const SORTS: Filters['sort'][] = ['foryou', 'new', 'low', 'high'];

export function filtersFromParams(p: URLSearchParams): Filters {
  const many = <T extends string>(key: string) => (p.get(key)?.split(',').filter(Boolean) ?? []) as T[];
  const sort = p.get('sort') as Filters['sort'];
  return {
    q: p.get('q') ?? '', category: (p.get('category') as CategoryId) || null,
    palettes: many('colour'), aesthetics: many('style'),
    // Unknown price ids would have no band to test against, so a hand-edited URL is filtered here.
    prices: many<PriceBandId>('price').filter((x) => ['under50', '50to100', '100to200', 'over200'].includes(x)),
    tryOn: p.get('tryon') === '1', saved: p.get('saved') === '1', sort: SORTS.includes(sort) ? sort : 'foryou',
  };
}

export function paramsFromFilters(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.category) p.set('category', f.category);
  if (f.palettes.length) p.set('colour', f.palettes.join(','));
  if (f.aesthetics.length) p.set('style', f.aesthetics.join(','));
  if (f.prices.length) p.set('price', f.prices.join(','));
  if (f.tryOn) p.set('tryon', '1');
  if (f.saved) p.set('saved', '1');
  if (f.sort !== 'foryou') p.set('sort', f.sort);
  return p;
}

const haystack = new Map<string, string>();
function textOf(p: Product): string {
  let s = haystack.get(p.id);
  if (!s) {
    const t = templateById[p.design.templateId];
    s = [
      p.name, p.tagline, p.maker.name, p.maker.place, p.category, p.collection, t.name, ...t.keywords,
      ...Object.values(p.design.parts).map((x) => `${materialById.get(x.materialId)?.name} ${x.pattern ?? ''}`),
      ...p.palettes.map((id) => palettes.find((x) => x.id === id)!.name),
      ...p.aesthetics.map((id) => aesthetics.find((x) => x.id === id)!.name),
      ...p.interests.map((id) => `${id} ${interests.find((x) => x.id === id)!.name}`),
    ].join(' ').toLowerCase();
    haystack.set(p.id, s);
  }
  return s;
}

/** Every word must start a word somewhere in the product, so "ring" does not match "earring". */
function matches(p: Product, q: string): boolean {
  const words = textOf(p).split(/[^a-z0-9]+/);
  return q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).every((w) => words.some((x) => x.startsWith(w)));
}

export function searchProducts(all: Product[], f: Filters, taste: Taste, wishlist: string[]): Pick[] {
  const any = <T,>(want: T[], have: T[]) => want.length === 0 || want.some((x) => have.includes(x));
  const hits = all.filter((p) =>
    (!f.category || p.category === f.category) && any(f.palettes, p.palettes) && any(f.aesthetics, p.aesthetics) &&
    (f.prices.length === 0 || f.prices.some((b) => inBand(p.price, b))) &&
    (!f.tryOn || templateById[p.design.templateId].tryOn) && (!f.saved || wishlist.includes(p.id)) && matches(p, f.q));
  const picks = recommend(hits, taste);
  if (f.sort === 'new') picks.sort((a, b) => b.product.addedOn.localeCompare(a.product.addedOn));
  if (f.sort === 'low') picks.sort((a, b) => a.product.price - b.product.price);
  if (f.sort === 'high') picks.sort((a, b) => b.product.price - a.product.price);
  return picks;
}
