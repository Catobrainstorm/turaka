import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event { prompt: () => Promise<unknown> }
let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (e: InstallEvent | null) => { pending = e; listeners.forEach((f) => f()); };

// Fires once, early, so it has to be caught before any page mounts.
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as InstallEvent); });
window.addEventListener('appinstalled', () => set(null));

export const useCanInstall = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => pending !== null);
export async function promptInstall() { const e = pending; set(null); await e?.prompt(); }
