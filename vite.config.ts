import { defineConfig } from 'vite';

export default defineConfig({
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
