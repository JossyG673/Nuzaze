import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// NUZAZE — local-first PWA. No backend is required for any core feature.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // The Arena preview proxies requests from *.e2b.app; allow that host.
    allowedHosts: true,
    hmr: { clientPort: 443 },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  assetsInclude: ['**/*.ttf'],
});
