import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Writes /sw.js with this build's own file list, so the app opens offline. */
function serviceWorker(): Plugin {
  return {
    name: 'turaka-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      // The large 3D viewer is cached after its first use; until then offline shows the drawing.
      // Other alphabets' fonts are cached only if they are ever used.
      const built = Object.keys(bundle).filter((f) => !/Viewer-/.test(f)).filter((f) => /\.(js|css)$/.test(f) || /-latin-(?!ext).*\.woff2$/.test(f)).map((f) => `/${f}`);
      const files = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', ...built.sort()];
      const source = readFileSync('src/sw.js', 'utf8');
      const version = createHash('sha256').update(files.join() + source + readFileSync('index.html', 'utf8')).digest('hex').slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)) });
    },
  };
}

export default defineConfig({ plugins: [react(), serviceWorker()] });
