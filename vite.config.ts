import { defineConfig } from 'vite';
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
  build: {
    // No source maps in the public build.
    sourcemap: false,
  },
});
