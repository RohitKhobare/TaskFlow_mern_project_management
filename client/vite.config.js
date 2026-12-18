import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the React app calls /api on its own origin and Vite forwards
// it to Express. That keeps cookies first-party and mirrors a production setup
// where a reverse proxy serves the frontend and API from one domain.
const apiTarget = process.env.VITE_PROXY_TARGET || 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        configure(proxy) {
          // The proxy is server-to-server. Removing Origin prevents a false
          // CORS rejection when the app is exposed through a preview domain.
          proxy.on('proxyReq', (proxyRequest) => {
            proxyRequest.removeHeader('origin');
          });
        },
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    rollupOptions: {
      output: {
        // Keep the large chart and React libraries in separate cacheable chunks.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
