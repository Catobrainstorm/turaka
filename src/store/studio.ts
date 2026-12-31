import { create } from 'zustand';
import type { Design, Draft } from '../domain/schema';
import { useApp } from './app';

const LIMIT = 60;
const MERGE_MS = 700;

interface Studio {
  /** What is open. Once touched it is also saved in the app store, which then holds the live copy. */
  draft: Draft | null;
  missing: boolean;
  past: Design[];
  future: Design[];
  last: { key: string; at: number };
  load: (d: Draft | null) => void;
  /** Edits sharing a key in quick succession (dragging a slider) undo as one step. */
  edit: (design: Design, key?: string) => void;
  /** Changes that aren't part of the design's history: name, size, review. */
  patch: (p: Partial<Draft>) => void;
  undo: () => void;
  redo: () => void;
}

const live = (d: Draft) => useApp.getState().drafts[d.id] ?? d;

export const useStudio = create<Studio>()((set, get) => {
  const save = (p: Partial<Draft>) => {
    const d = get().draft;
    if (!d) return;
    const next = { ...live(d), ...p, updatedAt: Date.now() };
    set({ draft: next });
    useApp.getState().saveDraft(next);
  };
  return {
    draft: null, missing: false, past: [], future: [], last: { key: '', at: 0 },
    load: (draft) => set({ draft, missing: !draft, past: [], future: [], last: { key: '', at: 0 } }),
    edit: (design, key = '') => {
      const { draft, past, last } = get();
      if (!draft) return;
      const before = live(draft).design;
      if (JSON.stringify(before) === JSON.stringify(design)) return;
      const merge = key !== '' && key === last.key && Date.now() - last.at < MERGE_MS;
      set({ past: merge ? past : [...past, before].slice(-LIMIT), future: [], last: { key, at: Date.now() } });
      save({ design });
    },
    patch: save,
    undo: () => {
      const { draft, past, future } = get();
      if (!draft || !past.length) return;
      set({ past: past.slice(0, -1), future: [live(draft).design, ...future], last: { key: '', at: 0 } });
      save({ design: past.at(-1)! });
    },
    redo: () => {
      const { draft, past, future } = get();
      if (!draft || !future.length) return;
      set({ past: [...past, live(draft).design], future: future.slice(1), last: { key: '', at: 0 } });
      save({ design: future[0] });
    },
  };
});

/** The open draft, always the saved copy when there is one. */
export function useOpenDraft(): Draft | null {
  const open = useStudio((s) => s.draft);
  const saved = useApp((s) => (open ? s.drafts[open.id] : undefined));
  return saved ?? open;
}
