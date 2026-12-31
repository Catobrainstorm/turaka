import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/onest';
import './styles.css';
import { router } from './router';
import './lib/install';
import { ThemeEngine } from './shell/ThemeEngine';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* The app works without offline support. */ }); });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeEngine><RouterProvider router={router} /></ThemeEngine>
  </StrictMode>,
);
