import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
    },
  },
  resolve: {
    alias: {
      '@strand-social/domain': resolve(__dirname, 'src/domain'),
      '@strand-social/application': resolve(__dirname, 'src/application'),
      '@strand-social/adapters': resolve(__dirname, 'src/adapters'),
      '@strand-social/ui': resolve(__dirname, 'src/ui'),
    },
  },
  test: {
    // vitest configuration
  },
});

// Extension build configuration
// Build with: npx vite build --config vite.extension.config.ts
// Or use the extension config below as a separate file.