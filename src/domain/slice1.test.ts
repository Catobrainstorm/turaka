import { beforeEach, describe, expect, it } from 'vitest';
import { products, variantDesign } from './catalog';
import { materialById } from './materials';
import { designProblems, templates } from './templates';
import { MODELLED, buildModel } from '../three/build';
import { emptyTaste } from './schema';
import { categories, demoAccount } from './taste';
import { rankCollections, recommend } from '../lib/recommend';
import { filtersFromParams, paramsFromFilters, searchProducts } from '../lib/search';
import { inkFor } from '../lib/color';
import { basketCount, useApp } from '../store/app';

const base = filtersFromParams(new URLSearchParams());

describe('catalog integrity', () => {
  it.each(products.map((p) => [p.id, p] as const))('%s is a valid design in every variant', (_id, p) => {
    for (const v of p.variants) expect(designProblems(variantDesign(p, v.id), materialById)).toEqual([]);
    expect(p.features.length).toBeGreaterThanOrEqual(4);
  });
  it('has valid starters, unique ids and every category stocked', () => {
    for (const t of templates) expect(designProblems(t.starter, materialById)).toEqual([]);
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    for (const c of categories) expect(products.some((p) => p.category === c.id)).toBe(true);
  });
  it('only claims 3D for templates that have a model', () => {
    expect(templates.filter((t) => t.preview === '3d').map((t) => t.id).sort()).toEqual([...MODELLED].sort());
  });
  it('gives every 3D template real geometry for each part, in every shape it offers', () => {
    for (const t of templates) {
      const shapes = [t.starter, ...t.options.flatMap((o) => o.choices.map((c) => ({ ...t.starter, options: { ...t.starter.options, [o.id]: c.id } }))), ...t.dims.flatMap((d) => [d.min, d.max].map((v) => ({ ...t.starter, dims: { ...t.starter.dims, [d.id]: v } })))];
      for (const s of shapes) {
        const model = buildModel(s);
        if (t.preview === '2d') { expect(model).toBeNull(); continue; }
        // Sleeveless garments have no sleeve to draw. Every other part must be there.
        const expected = t.parts.map((p) => p.id).filter((p) => !(p === 'sleeves' && s.options.sleeves === 'none'));
        expect(model!.meshes.map((m) => m.part).sort(), JSON.stringify(s.options)).toEqual(expected.sort());
        for (const m of model!.meshes) { const a = m.geometry.getAttribute('position').array; expect(a.length).toBeGreaterThan(50); expect(a.every(Number.isFinite), `${t.id} ${m.part}`).toBe(true); expect(m.geometry.getAttribute('uv')).toBeTruthy(); }
      }
    }
  });
  it('changes the model when a dimension changes', () => {
    const height = (length: number) => { const g = buildModel({ ...templates[0].starter, dims: { length } })!.meshes[0].geometry; g.computeBoundingBox(); return -g.boundingBox!.min.y; };
    expect(height(100)).toBeCloseTo(100, 0);
    expect(height(140)).toBeCloseTo(140, 0);
  });
});

describe('recommendations', () => {
  it('puts matching products first and explains them', () => {
    const top = recommend(products, { ...emptyTaste, palettes: ['indigo'], aesthetics: ['heritage'] })[0];
    expect(top.product.palettes).toContain('indigo');
    expect(top.product.aesthetics).toContain('heritage');
    expect(top.reason).toBe('Fits your heritage style');
  });
  it('invents no reasons without a taste, and falls back to newest', () => {
    const r = recommend(products, emptyTaste);
    expect(r.every((x) => x.reason === null)).toBe(true);
    expect(r[0].product.addedOn).toBe(products.map((p) => p.addedOn).sort().at(-1));
  });
  it('covers every product exactly once across collections', () => {
    expect(rankCollections(products, demoAccount.taste).flatMap((c) => c.picks)).toHaveLength(products.length);
  });
});

describe('search', () => {
  const ids = (q: string) => searchProducts(products, { ...base, q }, emptyTaste, []).map((x) => x.product.id);
  it('matches word starts only', () => {
    expect(ids('ring')).toEqual(['compass-ring']);
    expect(ids('raffia tote')).toEqual(['raffia-carryall']);
    expect(ids('zzz')).toEqual([]);
  });
  it('combines filters and sorts', () => {
    const r = searchProducts(products, { ...base, category: 'clothing', prices: ['under50', '50to100'], sort: 'low' }, emptyTaste, []);
    expect(r.length).toBeGreaterThan(1);
    expect(r.every((x) => x.product.category === 'clothing' && x.product.price < 100)).toBe(true);
    expect(r.map((x) => x.product.price)).toEqual(r.map((x) => x.product.price).sort((a, b) => a - b));
  });
  it('round-trips through the URL and survives junk', () => {
    const f = { ...base, q: 'silk', palettes: ['palm' as const], saved: true, sort: 'new' as const };
    expect(filtersFromParams(paramsFromFilters(f))).toEqual(f);
    expect(filtersFromParams(new URLSearchParams('price=nope&sort=bad'))).toEqual(base);
  });
});

describe('store', () => {
  beforeEach(() => useApp.getState().resetAll());
  it('merges identical lines, separates sizes and respects stock', () => {
    const { addReady } = useApp.getState();
    addReady('sundown-gown', 'original', 'M');
    addReady('sundown-gown', 'original', 'M', 9);
    addReady('sundown-gown', 'original', 'L');
    expect(useApp.getState().basket.map((l) => l.qty)).toEqual([4, 1]);
    expect(basketCount(useApp.getState())).toBe(5);
  });
  it('keeps a demo session when taste is edited', () => {
    useApp.getState().startDemo();
    useApp.getState().saveTaste(emptyTaste);
    expect(useApp.getState().session.kind).toBe('demo');
  });
});

it('picks readable ink for light and dark backgrounds', () => {
  expect(inkFor({ kind: 'solid', color: '#efeaf6' }).ink).toBe('#1b1747');
  expect(inkFor({ kind: 'gradient', stops: ['#111133', '#3a1050'], angle: 90 }).ink).toBe('#ffffff');
});
