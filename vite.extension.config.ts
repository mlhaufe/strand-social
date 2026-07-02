/**
 * Vite configuration for building the browser extension.
 *
 * Builds the popup and background service worker as separate entry points.
 * The popup entry pulls in the HTML which references the component scripts.
 *
 * Usage: npx vite build --config vite.extension.config.ts
 */

import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    outDir: 'dist/extension',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'extension/popup.html'),
        background: resolve(__dirname, 'extension/background.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
    // Chrome extensions don't need CORS
    target: 'esnext',
  },
  resolve: {
    alias: {
      '@strand-social/domain': resolve(__dirname, 'src/domain'),
      '@strand-social/application': resolve(__dirname, 'src/application'),
      '@strand-social/adapters': resolve(__dirname, 'src/adapters'),
      '@strand-social/ui': resolve(__dirname, 'src/ui'),
    },
  },
});