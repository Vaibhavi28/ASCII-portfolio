import { defineConfig } from 'vite';
import { CONTENT_SECURITY_POLICY } from './build/headers';
import { renderContent } from './build/render-content';

export default defineConfig({
  // Turns src/content.ts into the page's static HTML.
  plugins: [renderContent()],
  server: {
    // Listen on all interfaces so the Codespace port forward can reach it.
    // Keep the forwarded port set to Private in the Ports tab.
    host: true,
    port: 5173,
    strictPort: true,
  },
  preview: {
    // The built site is served with the same CSP it will have live, so
    // local checks catch anything that breaks it. (The dev server cannot
    // use it: Vite's dev mode needs inline scripts.)
    headers: { 'Content-Security-Policy': CONTENT_SECURITY_POLICY },
  },
  build: {
    // No source maps in the public build.
    sourcemap: false,
  },
});
