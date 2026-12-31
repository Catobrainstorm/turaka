import { beforeEach, describe, expect, it } from 'vitest';
import { previewLabel, productById, products, sizeLabel } from './catalog';
import { devices, deviceName } from './devices';
import { averageStars, reviewsFor } from './reviews';
import { templateById, templates } from './templates';
import { outlineBox } from '../art/geometry';
import { checkCompatibility, confirmedAlternatives } from '../lib/compat';
import { demoRef, deliveryWindow, parseBuyNow, resolveLines, simulatePayment, totals } from '../lib/checkout';
import { bodyOf, closestSize, demoMannequin, fitNotes, hemLands } from '../lib/fit';
import { formatLength, measuresOf, roomFit, scaleMode } from '../lib/scale';
import { useApp } from '../store/app';

const get = (id: string) => productById.get(id)!;

describe('truthful previews', () => {
  it('never calls a product 3D while its template is 2D', () => {
    for (const p of products) if (templateById[p.design.templateId].preview === '2d') expect(previewLabel(p)).toBe('2D illustration');
  });
});

describe('See in Scale uses catalog dimensions only', () => {
  it('returns exactly the lengths stored on the product', () => {
    for (const p of products) {
      const stored = [
        ...templateById[p.design.templateId].dims.map((d) => p.design.dims[d.id] / (d.unit === 'mm' ? 10 : 1)),
        ...(p.outline ? Object.values(p.outline) : []),
      ];
      for (const m of measuresOf(p)) expect(stored).toContain(m.cm);
    }
  });
  it('draws a silhouette only with a listed width and height', () => {
    for (const p of products) expect(scaleMode(p) === 'outline').toBe(!!p.outline);
    expect(scaleMode(get('orbit-bucket'))).toBe('lines');
    expect(measuresOf(get('orbit-bucket')).map((m) => m.id)).toEqual(['width']);
    expect(scaleMode(get('weft-phone-case'))).toBe('none');
  });
  it('keeps listed outlines consistent with the design and in proportion to the artwork', () => {
    for (const p of products.filter((x) => x.outline)) {
      const box = outlineBox(p.design)!;
      expect(p.design.dims.width).toBe(p.outline!.widthCm);
      expect(Math.abs(box.h / box.w / (p.outline!.heightCm / p.outline!.widthCm) - 1)).toBeLessThan(0.03);
    }
  });
  it('converts units', () => {
    expect(formatLength(40, 'cm')).toBe('40 cm');
    expect(formatLength(40, 'in')).toBe('15.7 in');
    expect(formatLength(0.6, 'cm')).toBe('0.6 cm');
  });
  it('works out room space, and declines without a depth', () => {
    expect(roomFit(get('long-weekend-bench'), { widthCm: 100, lengthCm: 300 })!.fits).toBe(false);
    expect(roomFit(get('weavers-stool'), { widthCm: 300, lengthCm: 200 })).toMatchObject({ fits: true, ahead: 164, beside: 258 });
    expect(roomFit(get('orbit-bucket'), { widthCm: 300, lengthCm: 300 })).toBeNull();
  });
});

describe('compatibility', () => {
  const weft = get('weft-phone-case');
  it('confirms, rejects and admits not knowing', () => {
    expect(checkCompatibility(weft, 'apple:iphone-15:pro').status).toBe('confirmed');
    expect(checkCompatibility(weft, 'apple:iphone-15:pro-max').status).toBe('incompatible');
    expect(checkCompatibility(weft, 'samsung:galaxy-s25:base').status).toBe('unconfirmed');
  });
  it('does not extend a fit to a sibling model', () => {
    expect(checkCompatibility(weft, 'apple:iphone-16:pro').status).toBe('unconfirmed');
  });
  it('lists only real devices, never in both lists, and sells only confirmed ones', () => {
    for (const p of products.filter((x) => x.compatibility)) {
      const { confirmed, incompatible } = p.compatibility!;
      for (const id of [...confirmed, ...incompatible.map((x) => x.deviceId)]) expect(deviceName(id)).toBeTruthy();
      expect(incompatible.some((x) => confirmed.includes(x.deviceId))).toBe(false);
      expect(p.sizes).toEqual(confirmed);
    }
  });
  it('suggests only confirmed alternatives', () => {
    expect(confirmedAlternatives(products, weft, 'samsung:galaxy-s24:ultra').map((p) => p.id)).toEqual(['dial-phone-case']);
    expect(confirmedAlternatives(products, weft, 'google:pixel-8:pro')).toEqual([]);
    expect(devices.length).toBeGreaterThan(1);
  });
});

describe('fitting room', () => {
  it('uses demo defaults, and measurements only when given', () => {
    expect(bodyOf(demoMannequin)).toMatchObject({ bust: 92, waist: 74, hips: 98 });
    expect(bodyOf({ ...demoMannequin, waist: 90 })).toMatchObject({ bust: 92, waist: 90 });
  });
  it('describes hems from the body’s own proportions', () => {
    const gown = get('sundown-gown').design;
    expect(fitNotes(gown, 'M', demoMannequin)[0]).toContain('on the floor');
    expect(fitNotes(get('market-day-dress').design, 'M', demoMannequin)[0]).toContain('mid-calf');
    expect(hemLands(8, 168)).toBe('around the ankle');
  });
  it('names a closer size when the chosen one is small', () => {
    const m = { ...demoMannequin, size: 'XL' };
    expect(closestSize(get('static-tee').design, bodyOf(m))).toBe('XL');
    expect(fitNotes(get('static-tee').design, 'S', m).join(' ')).toContain('XL is the closest size');
  });
});

describe('checkout', () => {
  beforeEach(() => useApp.getState().resetAll());
  const add = () => { useApp.getState().addReady('raffia-carryall', 'original', 'One size', 2); useApp.getState().addReady('loop-runner', 'mint', '40'); return resolveLines(useApp.getState().basket); };
  it('totals lines and delivery', () => {
    expect(totals(add(), 'express')).toEqual({ subtotal: 288, customization: 0, delivery: 18, total: 306 });
    expect(totals([], 'express').total).toBe(0);
    expect(deliveryWindow(resolveLines(useApp.getState().basket), 'express')).toEqual([1, 4]);
  });
  it('approves into an order snapshot and empties the basket', () => {
    const r = simulatePayment('approve', add(), 'standard');
    if (!r.ok) throw new Error('expected approval');
    useApp.getState().placeOrder(r.order, true);
    expect(r.order.ref).toMatch(/^TRK-DEMO-[2-9A-Z]{6}$/);
    expect(useApp.getState()).toMatchObject({ basket: [], orders: [{ total: 294 }] });
  });
  it('fails without creating an order', () => {
    const lines = add();
    for (const m of ['decline', 'offline'] as const) expect(simulatePayment(m, lines, 'standard').ok).toBe(false);
    expect(useApp.getState().basket).toHaveLength(2);
    expect(demoRef(() => 0)).toBe('TRK-DEMO-222222');
  });
  it('validates Buy Now links', () => {
    const q = (s: string) => parseBuyNow(new URLSearchParams(s));
    expect(q('buy=loop-runner&size=40&qty=2')).toHaveLength(1);
    for (const bad of ['buy=nope&size=40', 'buy=loop-runner', 'buy=loop-runner&size=40&qty=-1', 'buy=loop-runner&size=40&qty=99', 'buy=loop-runner&size=40&variant=x']) expect(q(bad)).toEqual([]);
  });
});

it('computes ratings from the sample reviews and invents none', () => {
  expect(averageStars(reviewsFor('raffia-carryall'))).toBeCloseTo(4.67, 1);
  expect(averageStars(reviewsFor('compass-ring'))).toBeNull();
  expect(sizeLabel('apple:iphone-15:pro')).toBe('iPhone 15 Pro');
  expect(templates.every((t) => t.starter.templateId === t.id)).toBe(true);
});
