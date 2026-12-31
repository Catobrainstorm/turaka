import { beforeEach, describe, expect, it } from 'vitest';
import { products } from './catalog';
import type { Draft } from './schema';
import { grad, solid } from './templates';
import { templates } from './templates';
import { alternatives } from '../lib/assistant';
import { resolveLines, simulatePayment, totals } from '../lib/checkout';
import { acceptDesign, createConcept, readDescription } from '../lib/concept';
import { draftFromProduct, draftFromTemplate, sizesFor } from '../lib/drafts';
import { estimate, sameDesign } from '../lib/pricing';
import { REPLY_MS, acceptSuggestion, holdOn, reviewStatus } from '../lib/review';
import { designIssues, draftIssues, withMaterial } from '../lib/rules';
import { mainColors } from '../lib/imageColors';
import { useApp } from '../store/app';

const EXAMPLE = 'I want a floor-length emerald dress with a square neckline, loose sleeves and a subtle gold-to-green gradient.';
const from = (id: string, patch: (d: Draft) => Partial<Draft['design']> = () => ({})): Draft => { const d = draftFromProduct(id)!; return { ...d, design: { ...d.design, ...patch(d) } }; };

describe('pricing', () => {
  it('leaves an untouched product at its own price and delivery', () => {
    for (const p of products) expect(estimate(draftFromProduct(p.id)!)).toMatchObject({ total: p.price, customization: 0, days: p.deliveryDays });
  });
  it('always adds up', () => {
    const d = from('market-day-dress', (x) => ({ options: { ...x.design.options, sleeves: 'loose' }, dims: { length: 138 }, parts: { ...x.design.parts, body: { materialId: 'satin', fill: grad(180, '#112233', '#aabbcc') } } }));
    const e = estimate(d);
    const sum = [...e.base, ...e.changes].reduce((s, r) => s + r.amount, 0);
    expect(sum).toBe(e.total);
    expect(e.original + e.customization).toBe(e.total);
    expect(e.changes.map((c) => c.id)).toEqual(['setup', 'material:body', 'fill:body', 'pattern:body', 'option:sleeves', 'dim:length']);
  });
  it('itemises a blank from labour and materials', () => {
    const e = estimate(draftFromTemplate('trousers')!);
    expect(e.base[0].label).toBe('Making');
    expect(e.base).toHaveLength(3);
    expect(e.changes).toEqual([]);
  });
});

describe('design rules', () => {
  it('never blocks anything the catalog already sells', () => {
    for (const p of products) expect(designIssues(p.design).filter((i) => i.level === 'block'), p.id).toEqual([]);
    for (const t of templates) expect(designIssues(t.starter).filter((i) => i.level !== 'note')).toEqual([]);
  });
  it('blocks unsafe designs, and each fix clears its own problem', () => {
    const cases = [
      from('velvet-hour-heel', (d) => ({ parts: { ...d.design.parts, heel: { materialId: 'stacked-wood', fill: solid('#9b6a3f') } } })),
      from('weavers-stool', () => ({ dims: { width: 32, height: 75 } })),
      from('compass-ring', () => ({ dims: { band: 2 }, engraving: 'Ada' })),
      from('compass-ring', (d) => ({ parts: { ...d.design.parts, metal: { materialId: 'titanium', fill: solid('#7f8dd6') } } })),
      from('raffia-carryall', (d) => ({ parts: { ...d.design.parts, handle: { materialId: 'cotton-cord', fill: solid('#ffffff') } } })),
    ];
    for (const d of cases) {
      const bad = designIssues(d.design).find((i) => i.level === 'block')!;
      expect(bad.fix, bad.id).toBeTruthy();
      expect(designIssues(bad.fix!.design).some((i) => i.id === bad.id)).toBe(false);
      expect(holdOn(d)).toBe('blocked');
    }
  });
  it('drops colouring a new material can’t carry', () => {
    const d = withMaterial({ ...draftFromTemplate('bag')!.design, parts: { ...draftFromTemplate('bag')!.design.parts, body: { materialId: 'canvas', fill: grad(90, '#111111', '#eeeeee'), pattern: 'dot' } } }, 'body', 'suede');
    expect(d.parts.body).toEqual({ materialId: 'suede', fill: solid('#111111') });
  });
  it('only passes a phone the maker confirms', () => {
    const d = draftFromProduct('weft-phone-case')!;
    const level = (size: string, x = d) => draftIssues({ ...x, size }).find((i) => i.id === 'phone')?.level;
    expect(level('apple:iphone-15:pro')).toBeUndefined();
    expect(level('apple:iphone-15:plus')).toBe('block');
    expect(level('google:pixel-8:pro')).toBe('review');
    expect(level('apple:iphone-15:pro', draftFromTemplate('phonecase')!)).toBe('review');
  });
});

describe('Maker & Cost Assistant', () => {
  it('offers alternatives whose stated effect is what accepting them does', () => {
    const d = draftFromProduct('slip-of-moss')!;
    for (const goal of ['cheaper', 'faster'] as const) {
      const changed = { ...d, design: { ...d.design, dims: { length: 120 } } };
      const now = estimate(changed);
      const list = alternatives(changed, goal);
      expect(list.length, goal).toBeGreaterThan(0);
      for (const a of list) {
        const e = estimate({ ...changed, design: a.design });
        expect(e.total - now.total).toBe(a.price);
        expect(e.days[0] - now.days[0]).toBe(a.days);
        expect(designIssues(a.design).filter((i) => i.level === 'block')).toEqual([]);
      }
    }
  });
});

describe('concepts from descriptions', () => {
  it('reads the example from the spec', () => {
    const c = readDescription(EXAMPLE);
    expect(c.source).toBe('simulated');
    expect(c.questions).toEqual([]);
    expect(c.design).toMatchObject({ templateId: 'dress', options: { neckline: 'square', sleeves: 'loose' }, dims: { length: 140 } });
    expect(c.design!.parts.body.fill).toMatchObject({ kind: 'gradient', stops: ['#d9ab3f', '#1f8f5a', '#0b7a55'] });
  });
  it('asks when it can’t tell', () => {
    expect(readDescription('something lovely').questions[0].id).toBe('template');
    expect(readDescription('red shoes').questions[0].choices.map((c) => c.label)).toEqual(['Sneakers', 'Heels']);
    expect(readDescription('a dress').questions.map((q) => q.id)).toEqual(['length', 'colour']);
    expect(readDescription('a dress. midi. black').questions).toEqual([]);
  });
  it('handles parts, metals, negatives and limits', () => {
    expect(readDescription('white sneakers with red laces').design!.parts).toMatchObject({ upper: { fill: solid('#ffffff') }, laces: { fill: solid('#c9232c') } });
    expect(readDescription('silver hoop earrings').design).toMatchObject({ options: { shape: 'hoop' }, parts: { metal: { materialId: 'sterling' } } });
    expect(readDescription('black midi dress with no sleeves').design!.options.sleeves).toBe('none');
    expect(readDescription('black dress 400 cm').design!.dims.length).toBe(150);
    expect(readDescription('a blue bucket hat').design!.templateId).toBe('hat');
    expect(readDescription('black midi dress with pockets').notUsed).toEqual(['pockets']);
  });
  it('always yields something the studio accepts', () => {
    for (const s of [EXAMPLE, 'striped leather bag with gold handles', 'velvet jacket', 'pearl necklace', 'gradient raffia bag, pink to red', 'wool scarf, checked, navy', 'indigo woven stool', 'leather phone case, tan', 'stiletto heels, crimson, ankle strap', 'gold ring with a green stone engraved "Ada"']) {
      const c = readDescription(s);
      expect(acceptDesign(c.design), s).toEqual(c.design);
    }
  });
  it('uses a live service only for valid designs, and falls back otherwise', async () => {
    const reply = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
    const good = readDescription(EXAMPLE).design;
    expect((await createConcept(EXAMPLE, undefined, [], 'x', reply({ design: good }))).source).toBe('live');
    for (const bad of [reply({ design: { templateId: 'spaceship' } }), reply({}, false), (async () => { throw new Error('down'); }) as unknown as typeof fetch]) {
      expect(await createConcept(EXAMPLE, undefined, [], 'x', bad)).toMatchObject({ source: 'simulated', fellBack: true });
    }
  });
});

describe('drafts, review and basket', () => {
  const app = () => useApp.getState();
  beforeEach(() => app().resetAll());
  it('keeps a customised line in step with its draft, priced apart from the original', () => {
    const d = from('raffia-carryall', () => ({ dims: { width: 36 } }));
    app().saveDraft(d); app().addCustom(d.id, 'One size', 2); app().addReady('loop-runner', 'original', '40');
    const lines = resolveLines(app().basket, app().drafts);
    const e = estimate(d);
    expect(totals(lines, 'pickup')).toEqual({ subtotal: 88 * 2 + 112, customization: e.customization * 2, delivery: 0, total: e.total * 2 + 112 });
    app().saveDraft({ ...d, design: d.original });
    expect(resolveLines(app().basket, app().drafts)[0].unitPrice).toBe(88);
    app().deleteDraft(d.id);
    expect(app().basket).toHaveLength(1);
  });
  it('holds checkout until review is done, and reopens it after an edit', () => {
    const c = readDescription(EXAMPLE);
    const d: Draft = { ...draftFromTemplate('dress')!, design: c.design!, size: 'M' };
    app().saveDraft(d); app().addCustom(d.id, 'M');
    const get = () => app().drafts[d.id];
    const pay = () => simulatePayment('approve', resolveLines(app().basket, app().drafts), 'standard').ok;
    expect(reviewStatus(get())).toBe('needed'); expect(pay()).toBe(false);
    app().requestReview(d.id, 'hello'); expect(reviewStatus(get())).toBe('requested'); expect(pay()).toBe(false);
    app().settleReviews(Date.now()); expect(reviewStatus(get())).toBe('requested');
    app().settleReviews(Date.now() + REPLY_MS); expect(reviewStatus(get())).toBe('approved'); expect(pay()).toBe(true);
    app().saveDraft({ ...get(), design: { ...get().design, dims: { length: 145 } } }); expect(reviewStatus(get())).toBe('needed');
  });
  it('lets a maker’s suggestion settle the review', () => {
    const d = { ...draftFromTemplate('stool')!, size: 'One size' };
    d.design = { ...d.design, dims: { width: 125, height: 45 } };
    app().saveDraft(d); app().requestReview(d.id, ''); app().settleReviews(Date.now() + REPLY_MS);
    const back = app().drafts[d.id];
    expect(back.review).toMatchObject({ status: 'changes-suggested', reply: { suggestion: { dims: { width: 110 } } } });
    expect(holdOn(acceptSuggestion(back))).toBeNull();
  });
  it('gives every blank something to size by', () => {
    for (const t of templates) expect(sizesFor(draftFromTemplate(t.id)!).length).toBeGreaterThan(0);
    expect(draftFromTemplate('constructor')).toBeNull();
    expect(sameDesign(templates[0].starter, structuredClone(templates[0].starter))).toBe(true);
  });
});

describe('supply notes', () => {
  it('mentions a scarce material once, however many parts use it', () => {
    const dress = products.find((p) => p.id === 'market-day-dress')!.design;
    const notes = designIssues(dress).filter((i) => i.level === 'note').map((i) => i.text);
    expect(notes.length).toBeGreaterThan(0);
    expect(new Set(notes).size).toBe(notes.length);
  });
});

describe('colours from a picture', () => {
  it('returns the dominant colour first and ignores transparent pixels', () => {
    const px = [...Array(30)].flatMap(() => [18, 119, 127, 255]).concat([...Array(60)].flatMap(() => [255, 0, 0, 0]));
    const [first] = mainColors(new Uint8ClampedArray(px));
    expect(first).toBe('#12777f');
  });
});
