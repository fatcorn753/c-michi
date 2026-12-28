/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages ではリポジトリ名の下に置かれるので、相対パスで出力する
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react')) return 'vendor-react';
          if (id.includes('node_modules/@codemirror') || id.includes('node_modules/@lezer')) return 'vendor-codemirror';
          if (id.includes('node_modules/lucide-react')) return 'vendor-icons';
          if (id.includes('/src/content/')) return 'content';
          if (id.includes('/src/interp/')) return 'interp';
        },
      },
    },
  },
  test: { environment: 'node' },
});
