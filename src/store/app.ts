import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BasketLine, Draft, Fill, Mannequin, Order, Taste, Theme } from '../domain/schema';
import { emptyTaste } from '../domain/schema';
import { demoAccount } from '../domain/taste';
import { productById } from '../domain/catalog';
import { demoMannequin } from '../lib/fit';
import { REPLY_MS, reviewKey, settle } from '../lib/review';
import type { LengthUnit } from '../lib/scale';
import { solid } from '../domain/templates';
import { isFill } from '../lib/theme';
import { MAX_QTY } from '../lib/checkout';

export type MotionPref = 'system' | 'reduced' | 'full';
export type Session = { kind: 'new' } | { kind: 'guest' } | { kind: 'demo'; name: string };

export const defaultTheme: Theme = { background: solid('#efeaf6') };
export { MAX_QTY } from '../lib/checkout';

interface Data {
  session: Session;
  taste: Taste;
  theme: Theme;
  motion: MotionPref;
  wishlist: string[];
  basket: BasketLine[];
  drafts: Record<string, Draft>;
  mannequin: Mannequin;
  unit: LengthUnit;
  orders: Order[];
}

interface Actions {
  /** A theme being tried out. Shown but never stored. */
  preview: Fill | null;
  previewTheme: (f: Fill | null) => void;
  saveTheme: (f: Fill) => void;
  saveTaste: (t: Taste) => void;
  startDemo: () => void;
  setMotion: (m: MotionPref) => void;
  toggleWish: (id: string) => void;
  addReady: (productId: string, variantId: string, size: string, qty?: number) => void;
  saveDraft: (d: Draft) => void;
  deleteDraft: (id: string) => void;
  addCustom: (draftId: string, size: string, qty?: number) => void;
  requestReview: (draftId: string, note: string) => void;
  settleReviews: (now?: number) => void;
  setQty: (lineId: string, qty: number) => void;
  removeLine: (lineId: string) => void;
  setMannequin: (patch: Partial<Mannequin>) => void;
  deleteMannequin: () => void;
  setUnit: (u: LengthUnit) => void;
  placeOrder: (o: Order, emptyBasket: boolean) => void;
  resetAll: () => void;
}

const initial: Data = {
  session: { kind: 'new' }, taste: emptyTaste, theme: defaultTheme, motion: 'system', wishlist: [], basket: [], drafts: {},
  mannequin: demoMannequin, unit: 'cm', orders: [],
};

const clampQty = (n: number, stock: number) => Math.max(1, Math.min(n, MAX_QTY, stock));

export const useApp = create<Data & Actions>()(
  persist(
    (set) => ({
      ...initial,
      preview: null,
      previewTheme: (preview) => set({ preview }),
      saveTheme: (background) => set({ theme: { background }, preview: null }),
      saveTaste: (taste) => set((s) => ({ taste, session: s.session.kind === 'new' ? { kind: 'guest' } : s.session })),
      startDemo: () => set({ session: { kind: 'demo', name: demoAccount.name }, taste: demoAccount.taste, wishlist: demoAccount.wishlist }),
      setMotion: (motion) => set({ motion }),
      toggleWish: (id) => set((s) => ({ wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id] })),
      addReady: (productId, variantId, size, qty = 1) => set((s) => {
        const stock = productById.get(productId)?.stock ?? 0;
        if (stock < 1) return s;
        const id = `${productId}:${variantId}:${size}`;
        const found = s.basket.find((l) => l.id === id);
        return {
          basket: found
            ? s.basket.map((l) => (l.id === id ? { ...l, qty: clampQty(l.qty + qty, stock) } : l))
            : [...s.basket, { id, kind: 'ready', productId, variantId, size, qty: clampQty(qty, stock) }],
        };
      }),
      saveDraft: (d) => set((s) => ({ drafts: { ...s.drafts, [d.id]: d } })),
      deleteDraft: (id) => set((s) => {
        const { [id]: _gone, ...drafts } = s.drafts;
        return { drafts, basket: s.basket.filter((l) => l.kind === 'ready' || l.draftId !== id) };
      }),
      addCustom: (draftId, size, qty = 1) => set((s) => {
        const id = `custom:${draftId}:${size}`;
        const found = s.basket.find((l) => l.id === id);
        return {
          basket: found
            ? s.basket.map((l) => (l.id === id ? { ...l, qty: clampQty(l.qty + qty, MAX_QTY) } : l))
            : [...s.basket, { id, kind: 'custom', draftId, size, qty: clampQty(qty, MAX_QTY) }],
        };
      }),
      requestReview: (draftId, note) => set((s) => {
        const d = s.drafts[draftId];
        return d ? { drafts: { ...s.drafts, [draftId]: { ...d, review: { status: 'requested', of: reviewKey(d), requestedAt: Date.now(), note } } } } : s;
      }),
      settleReviews: (now = Date.now()) => set((s) => {
        const due = Object.values(s.drafts).filter((d) => d.review?.status === 'requested' && now - d.review.requestedAt >= REPLY_MS);
        return due.length ? { drafts: { ...s.drafts, ...Object.fromEntries(due.map((d) => [d.id, settle(d)])) } } : s;
      }),
      setQty: (lineId, qty) => set((s) => ({
        basket: s.basket.map((l) => (l.id === lineId
          ? { ...l, qty: clampQty(qty, l.kind === 'ready' ? productById.get(l.productId)?.stock ?? MAX_QTY : MAX_QTY) } : l)),
      })),
      removeLine: (lineId) => set((s) => ({ basket: s.basket.filter((l) => l.id !== lineId) })),
      setMannequin: (patch) => set((s) => ({ mannequin: { ...s.mannequin, ...patch } })),
      deleteMannequin: () => set({ mannequin: demoMannequin }),
      setUnit: (unit) => set({ unit }),
      placeOrder: (o, emptyBasket) => set((s) => ({ orders: [o, ...s.orders], basket: emptyBasket ? [] : s.basket })),
      resetAll: () => set({ ...initial, preview: null }),
    }),
    {
      name: 'turaka-demo',
      version: 1,
      partialize: ({ session, taste, theme, motion, wishlist, basket, drafts, mannequin, unit, orders }): Data => ({ session, taste, theme, motion, wishlist, basket, drafts, mannequin, unit, orders }),
      // Stored lines can outlive the catalog entry they point at. Drop them on load.
      merge: (saved, current) => {
        const s = { ...current, ...(saved as Partial<Data>) };
        return { ...s, theme: isFill(s.theme?.background) ? s.theme : defaultTheme, basket: s.basket.filter((l) => (l.kind === 'ready' ? productById.has(l.productId) : !!s.drafts[l.draftId])), wishlist: s.wishlist.filter((id) => productById.has(id)) };
      },
    },
  ),
);

export const basketCount = (s: Data) => s.basket.reduce((n, l) => n + l.qty, 0);
