import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_TARGET = process.env.API_URL || 'http://127.0.0.1:3000';

// The dev server proxies the Rails API and ActionCable so the browser only
// ever talks to one origin (no CORS or cookie issues in development).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/cable': { target: API_TARGET, ws: true, changeOrigin: true },
    },
  },
});
