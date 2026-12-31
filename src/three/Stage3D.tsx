import { Component, Suspense, lazy, type ComponentProps, type ReactNode } from 'react';
import { BasketIcon } from '../art/BasketIcon';

const Viewer = lazy(() => import('./Viewer'));

let supported: boolean | undefined;
/** Some browsers and locked-down devices have no WebGL. They get the drawing instead. */
export function hasWebGL(): boolean {
  if (supported === undefined) {
    try { const gl = document.createElement('canvas').getContext('webgl2'); supported = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { supported = false; }
  }
  return supported;
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** `onFail` lets the caller stop calling the preview 3D when the drawing takes over. */
export function Stage3D({ fallback, onFail, ...props }: ComponentProps<typeof Viewer> & { fallback: ReactNode; onFail: () => void }) {
  if (!hasWebGL()) return fallback;
  return <Guard fallback={fallback} onFail={onFail}><Suspense fallback={<div className="loading in-stage" role="status"><BasketIcon count={4} size={56} /><p>Loading the 3D model…</p></div>}><Viewer {...props} /></Suspense></Guard>;
}
