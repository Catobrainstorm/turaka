import type { BasketLine, Draft, Order, OrderLine } from '../domain/schema';
import { estimate, stageOf } from './pricing';
import { holdOn, reviewStatus, type Hold } from './review';
import { productById, sizeLabel, variantDesign } from '../domain/catalog';


export const MAX_QTY = 10;

export interface ReadyLine extends OrderLine { id: string; productId: string; max: number; days: [number, number]; draft?: Draft; hold?: Hold | null }

/** Turns stored ids into something to show and price. Lines that no longer resolve are skipped. */
export function resolveLines(lines: BasketLine[], drafts: Record<string, Draft> = {}): ReadyLine[] {
  return lines.flatMap((l): ReadyLine[] => {
    if (l.kind === 'custom') {
      const draft = drafts[l.draftId];
      if (!draft) return [];
      const e = estimate(draft);
      return [{
        id: l.id, productId: draft.baseProductId ?? '', name: draft.name, detail: `${e.changes.length || !draft.baseProductId ? 'Made to order' : 'As sold'}, ${sizeLabel(l.size)}`, qty: l.qty,
        unitPrice: e.total, customPart: e.customization, changes: e.changes.map((c) => c.label), design: draft.design, stage: stageOf(draft),
        max: MAX_QTY, days: e.days, draft: { ...draft, size: l.size }, hold: holdOn({ ...draft, size: l.size }),
      }];
    }
    const p = productById.get(l.productId);
    if (!p) return [];
    const v = p.variants.find((x) => x.id === l.variantId) ?? p.variants[0];
    return [{ id: l.id, productId: p.id, name: p.name, detail: `${v.name}, ${sizeLabel(l.size)}`, qty: l.qty, unitPrice: p.price, design: variantDesign(p, v.id), stage: p.stage, max: Math.min(MAX_QTY, p.stock), days: p.deliveryDays }];
  });
}

/** Buy Now travels in the URL so it never disturbs the basket. Bad values give no line. */
export function parseBuyNow(p: URLSearchParams): BasketLine[] {
  const product = productById.get(p.get('buy') ?? '');
  const variantId = p.get('variant') ?? 'original';
  const size = p.get('size') ?? '';
  const qty = Number(p.get('qty') ?? 1);
  if (!product || !product.sizes.includes(size) || !product.variants.some((v) => v.id === variantId)) return [];
  if (!Number.isInteger(qty) || qty < 1 || qty > Math.min(MAX_QTY, product.stock)) return [];
  return [{ id: 'buy-now', kind: 'ready', productId: product.id, variantId, size, qty }];
}

export const deliveryOptions = [
  { id: 'standard', name: 'Standard', fee: 6, faster: 0, note: 'To your door' },
  { id: 'express', name: 'Express', fee: 18, faster: 2, note: 'To your door, two days sooner' },
  { id: 'pickup', name: 'Pickup point', fee: 0, faster: 0, note: 'Collect from a demo locker' },
] as const;
export type DeliveryId = (typeof deliveryOptions)[number]['id'];

export function totals(lines: OrderLine[], deliveryId: DeliveryId) {
  const customization = lines.reduce((s, l) => s + (l.customPart ?? 0) * l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0) - customization;
  const delivery = lines.length ? deliveryOptions.find((d) => d.id === deliveryId)!.fee : 0;
  return { subtotal, customization, delivery, total: subtotal + customization + delivery };
}

/** Everything ships together, so the slowest line sets the window. */
export function deliveryWindow(lines: ReadyLine[], deliveryId: DeliveryId): [number, number] {
  const faster = deliveryOptions.find((d) => d.id === deliveryId)!.faster;
  const max = (i: 0 | 1) => Math.max(1, ...lines.map((l) => l.days[i] - faster));
  return [max(0), max(1)];
}

export const paymentMethods = [
  { id: 'approve', name: 'Demo wallet', note: 'Always approves', error: null },
  { id: 'decline', name: 'Demo wallet with no funds', note: 'Always declines', error: 'The demo wallet declined this payment. Nothing was charged.' },
  { id: 'offline', name: 'Demo connection drop', note: 'Fails partway', error: 'The demo connection dropped before payment finished. Nothing was charged.' },
] as const;
export type MethodId = (typeof paymentMethods)[number]['id'];

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const demoRef = (random = Math.random) => `TRK-DEMO-${Array.from({ length: 6 }, () => ALPHABET[Math.floor(random() * ALPHABET.length)]).join('')}`;

/** A pretend payment. It contacts nothing; the chosen method decides the result. */
export function simulatePayment(method: MethodId, lines: ReadyLine[], deliveryId: DeliveryId, now = Date.now()): { ok: true; order: Order } | { ok: false; error: string } {
  if (lines.some((l) => l.hold)) return { ok: false, error: 'A customized item still needs attention before checkout.' };
  const m = paymentMethods.find((x) => x.id === method)!;
  if (m.error) return { ok: false, error: m.error };
  return {
    ok: true,
    order: {
      ref: demoRef(), placedAt: now, ...totals(lines, deliveryId), days: deliveryWindow(lines, deliveryId), method: m.name,
      deliveryLabel: deliveryOptions.find((d) => d.id === deliveryId)!.name,
      lines: lines.map(({ name, detail, qty, unitPrice, customPart, changes, design, stage, draft }) => ({ name, detail: draft && reviewStatus(draft) === 'approved' ? `${detail}, maker approved (demo)` : detail, qty, unitPrice, customPart, changes, design, stage })),
    },
  };
}
