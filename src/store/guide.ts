import { create } from 'zustand';
import type { GuideReply, TourId } from '../lib/guide';

export const SUPPORT_MS = 3500;
export type Message = { id: number; from: 'you'; text: string } | { id: number; from: 'guide'; reply: GuideReply } | { id: number; from: 'support'; text: string };
type Say = { from: 'you'; text: string } | { from: 'guide'; reply: GuideReply } | { from: 'support'; text: string };
export interface Ticket { ref: string; topic: string; status: 'waiting' | 'answered' }

interface Guide {
  open: boolean;
  messages: Message[];
  tour: { id: TourId; step: number } | null;
  /** The demo support form, then its made-up ticket. */
  form: boolean;
  ticket: Ticket | null;
  setOpen: (open: boolean) => void;
  say: (...m: Say[]) => void;
  startTour: (id: TourId) => void;
  goTo: (step: number) => void;
  endTour: () => void;
  setForm: (form: boolean) => void;
  sendTicket: (topic: string, note: string) => void;
  clear: () => void;
}

let n = 0;
let timer = 0;
const reply = (topic: string) => `Thanks for the details about “${topic}”. In a finished Turaka, a person would pick this up here with your chat attached. This reply was written in advance.`;

/** Kept in memory only, so the conversation ends when the tab closes. */
export const useGuide = create<Guide>()((set, get) => ({
  open: false, messages: [], tour: null, form: false, ticket: null,
  setOpen: (open) => set({ open }),
  say: (...m) => set((s) => ({ messages: [...s.messages, ...m.map((x) => ({ ...x, id: ++n }))].slice(-60) })),
  startTour: (id) => set({ tour: { id, step: 0 }, open: false }),
  goTo: (step) => set((s) => ({ tour: s.tour && { ...s.tour, step } })),
  endTour: () => set({ tour: null }),
  setForm: (form) => set({ form }),
  sendTicket: (topic, note) => {
    const ref = `HELP-DEMO-${Math.floor(1000 + Math.random() * 9000)}`;
    get().say({ from: 'you', text: note ? `${topic}: ${note}` : topic });
    set({ form: false, ticket: { ref, topic, status: 'waiting' } });
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (get().ticket?.ref !== ref) return;
      set({ ticket: { ref, topic, status: 'answered' } });
      get().say({ from: 'support', text: reply(topic) });
    }, SUPPORT_MS) as unknown as number;
  },
  clear: () => { clearTimeout(timer); set({ messages: [], form: false, ticket: null }); },
}));
