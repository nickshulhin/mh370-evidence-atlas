import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: { exclude: ['maplibre-gl'] },
  server: { port: 5173 },
  preview: { port: 4173 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo: any) => {
          const names = assetInfo.names ?? (assetInfo.name ? [assetInfo.name] : []);
          if (names.some((n: string) => n.endsWith('.mjs'))) return 'assets/[name]-[hash].js';
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
