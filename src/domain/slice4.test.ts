import { afterEach, describe, expect, it, vi } from 'vitest';
import { productById, products } from './catalog';
import { emptyTaste } from './schema';
import { demoAccount } from './taste';
import { grad, solid, templateById } from './templates';
import { inkFor } from '../lib/color';
import { compareFit, demoMannequin } from '../lib/fit';
import { HANDOFF, TOURS, answer, catalogWords, contextOf, maxPrice, suggestions, type GuideContext } from '../lib/guide';
import { READABLE, isFill, isReadable, makeReadable, topColor } from '../lib/theme';
import { draftFromProduct } from '../lib/drafts';
import { SUPPORT_MS, useGuide } from '../store/guide';
import { defaultTheme, useApp } from '../store/app';

const app = { taste: emptyTaste, mannequin: demoMannequin, basket: [], drafts: {}, orders: [] };
const at = (path = '/', search = '', more: Partial<typeof app> = {}): GuideContext => contextOf(path, search, { ...app, ...more });
const links = (q: string, c = at()) => (answer(q, c).actions ?? []).map((a) => ('to' in a ? a.to : 'tour' in a ? `tour:${a.tour}` : 'support' in a ? 'support' : a.ask));

describe('Turaka Guide', () => {
  it('finds products inside a budget and never outside it', () => {
    const r = answer('something for a party under $100', at());
    expect(r.products!.length).toBeGreaterThan(0);
    for (const { product } of r.products!) { expect(product.price).toBeLessThanOrEqual(100); expect(product.interests).toContain('parties'); }
  });
  it('uses saved taste for reasons and gives none without it', () => {
    expect(answer('Recommend something for me', at('/', '', { taste: demoAccount.taste })).products!.every((p) => p.reason)).toBe(true);
    const cold = answer('Recommend something for me', at());
    expect(cold.products!.every((p) => p.reason === null)).toBe(true);
    expect(cold.text).toContain('quiz');
  });
  it('says so when nothing matches a budget', () => { const r = answer('a dress under $5', at()); expect(r.products).toBeUndefined(); expect(r.text).toContain('found nothing'); });
  it('reads prices, plurals and everyday words', () => {
    expect(maxPrice('up to 80')).toBe(80); expect(maxPrice('a red dress')).toBeNull();
    expect(catalogWords('show me dresses')).toEqual(['dress']); expect(catalogWords('shoes')).toEqual(['footwear']); expect(catalogWords('zebra helicopter')).toEqual([]);
  });
  it.each([
    ['How does Create work?', 'tour:create'], ['I want to design a ring', 'tour:create'], ['How do I try it on?', 'tour:fitting'], ['Change the app’s colours', '/profile#appearance'],
    ['Where is my order?', '/profile'], ['Where are my saved items?', '/discover?saved=1'], ['Talk to a person', 'support'], ['Where is my data stored?', '/profile#reset'], ['turn off animations', '/profile#motion'], ['What will it cost?', 'tour:create'],
  ])('%s', (q, link) => expect(links(q)).toContain(link));
  it('answers for the product on screen', () => {
    expect(answer('Which size should I try?', at('/product/market-day-dress')).text).toContain('M is the closest');
    expect(answer('Which size should I try?', at('/product/compass-ring')).text).toContain('only for clothing');
    expect(answer('Show me something similar', at('/product/weft-phone-case')).products![0].product.id).toBe('dial-phone-case');
  });
  it('explains checkout from the real basket', () => {
    expect(answer('Help me check out', at('/basket')).text).toContain('empty');
    const line = { id: 'x', kind: 'ready' as const, productId: 'static-tee', variantId: 'original', size: 'M', qty: 2 };
    expect(answer('Help me check out', at('/basket', '', { basket: [line] as never })).text).toContain('$82');
    const d = draftFromProduct('market-day-dress', undefined, 'M')!;
    const long = { ...d, design: { ...d.design, dims: { length: 145 }, parts: { ...d.design.parts, body: { materialId: 'satin', fill: grad(180, '#112233', '#ffeecc') } } } };
    const held = answer('Help me check out', at('/basket', '', { drafts: { [d.id]: long } as never, basket: [{ id: 'c', kind: 'custom', draftId: d.id, size: 'M', qty: 1 }] as never }));
    expect(held.text).toContain('waiting on one item');
  });
  it('admits when it does not understand', () => expect(answer('qwerty zxcv', at()).text).toContain('didn’t understand'));
  it('never offers a page or product that does not exist, and answers every question it suggests', () => {
    const paths = ['/', '/discover', '/create', '/basket', '/checkout', '/profile', '/taste', ...products.map((p) => `/product/${p.id}`)];
    const asked = [...new Set(paths.flatMap((p) => suggestions(at(p)).map((q) => [p, q] as const)))].concat([['/create', 'x']]).slice(0, -1);
    asked.push(...suggestions(at('/create', '?template=dress')).map((q) => ['/create', q] as [string, string]));
    for (const [p, q] of asked) {
      const r = answer(q, at(p));
      expect(r.text, `${p}: ${q}`).not.toContain('didn’t understand');
      for (const a of r.actions ?? []) if ('to' in a) expect(['/', '/discover', '/create', '/basket', '/checkout', '/profile', '/taste']).toContain(a.to.split(/[?#]/)[0]);
    }
  });
  it('labels the handover as simulated', () => { expect(HANDOFF.text).toContain('simulated'); expect(Object.values(TOURS).every((t) => t.steps.length > 2)).toBe(true); });
});

describe('demo support', () => {
  afterEach(() => { vi.useRealTimers(); useGuide.getState().clear(); });
  it('moves from waiting to a prewritten reply', () => {
    vi.useFakeTimers();
    useGuide.getState().sendTicket('Checkout', 'help');
    expect(useGuide.getState().ticket).toMatchObject({ status: 'waiting', ref: expect.stringMatching(/^HELP-DEMO-\d{4}$/) });
    vi.advanceTimersByTime(SUPPORT_MS + 10);
    expect(useGuide.getState().ticket!.status).toBe('answered');
    expect(useGuide.getState().messages.at(-1)).toMatchObject({ from: 'support', text: expect.stringContaining('written in advance') });
  });
  it('sends no late reply after the chat is cleared', () => {
    vi.useFakeTimers();
    useGuide.getState().sendTicket('Checkout', ''); useGuide.getState().clear(); vi.advanceTimersByTime(SUPPORT_MS * 2);
    expect(useGuide.getState().messages).toEqual([]);
  });
});

describe('theme', () => {
  it('spots unreadable mixes and fixes them', () => {
    for (const f of [grad(90, '#000000', '#ffffff'), solid('#808080'), grad(45, '#d0175b', '#ffb92e', '#0b7a55')]) {
      expect(isReadable(f)).toBe(false);
      const fixed = makeReadable(f);
      expect(inkFor(fixed).worst).toBeGreaterThanOrEqual(READABLE);
      if (f.kind === 'gradient') expect(fixed).toMatchObject({ kind: 'gradient', angle: f.angle });
    }
    expect(makeReadable(defaultTheme.background)).toBe(defaultTheme.background);
  });
  it('rejects damaged saved themes', () => {
    expect([null, {}, { kind: 'solid', color: 'red' }, { kind: 'gradient', stops: ['#ffffff'], angle: 1 }, { kind: 'gradient', stops: ['#ffffff', '#000000'] }].some(isFill)).toBe(false);
    expect(isFill(grad(30, '#ffffff', '#000000'))).toBe(true);
  });
  it('knows which colour is at the top', () => { expect(topColor(grad(180, '#111111', '#eeeeee'))).toBe('#111111'); expect(topColor(grad(0, '#111111', '#eeeeee'))).toBe('#eeeeee'); });
  it('previews without saving, then saves and resets', () => {
    const s = () => useApp.getState();
    s().previewTheme(solid('#112233')); expect(s().theme).toEqual(defaultTheme);
    s().saveTheme(solid('#112233')); expect(s().theme.background).toEqual(solid('#112233')); expect(s().preview).toBeNull();
    s().saveTheme(defaultTheme.background); expect(s().theme).toEqual(defaultTheme);
  });
});

describe('fitting comparison', () => {
  it('describes how the hem moved', () => {
    const d = productById.get('market-day-dress')!.design;
    expect(compareFit(d, d, demoMannequin)[0]).toContain('Both hems');
    expect(compareFit(d, { ...d, dims: { length: d.dims.length + 26 } }, demoMannequin)[0]).toContain('26 cm lower');
  });
  it('covers every try-on template', () => { for (const t of Object.values(templateById).filter((x) => x.tryOn)) expect(compareFit(t.starter, t.starter, demoMannequin)[0]).not.toContain('NaN'); });
});
