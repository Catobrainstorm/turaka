import { useLayoutEffect, useSyncExternalStore, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { useApp } from '../store/app';
import { INK, fillCss, inkFor } from '../lib/color';
import { topColor } from '../lib/theme';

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
  const background = useApp((s) => s.preview ?? s.theme.background);
  const reduced = useReducedMotionPref();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--page', fillCss(background));
    const { ink, worst } = inkFor(background);
    root.style.setProperty('--ink', ink);
    root.dataset.tone = ink === INK ? 'light' : 'dark';
    // Quieter text only where there is contrast to spare.
    root.dataset.contrast = worst < 9 ? 'tight' : 'roomy';
    root.style.setProperty('--page-top', topColor(background));
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', topColor(background));
  }, [background]);
  useLayoutEffect(() => { document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'; }, [reduced]);
  return <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>;
}
