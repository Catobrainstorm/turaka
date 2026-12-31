import { useLayoutEffect, useSyncExternalStore, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { useApp } from '../store/app';
import { fillCss, inkFor } from '../lib/color';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribe = (fn: () => void) => { query.addEventListener('change', fn); return () => query.removeEventListener('change', fn); };

/** The shopper's choice wins; otherwise the device setting does. */
export function useReducedMotionPref(): boolean {
  const pref = useApp((s) => s.motion);
  const system = useSyncExternalStore(subscribe, () => query.matches);
  return pref === 'system' ? system : pref === 'reduced';
}

/** Turns saved preferences into CSS custom properties and motion settings. */
export function ThemeEngine({ children }: { children: ReactNode }) {
  const background = useApp((s) => s.theme.background);
  const reduced = useReducedMotionPref();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--page', fillCss(background));
    root.style.setProperty('--ink', inkFor(background).ink);
  }, [background]);
  useLayoutEffect(() => { document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'; }, [reduced]);
  return <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>;
}
