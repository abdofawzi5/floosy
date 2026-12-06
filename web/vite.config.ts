import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const root = import.meta.dirname;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Old static folders (fonts, vendor) are referenced by relative URLs; publicDir would copy them twice.
  publicDir: false,
  build: {
    outDir: 'dist',
    rollupOptions: {
      // Old dashboard stays at index.html until cutover (task 418); the React app is next.html.
      input: { index: resolve(root, 'index.html'), next: resolve(root, 'next.html') },
    },
  },
  preview: { host: '127.0.0.1' },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test-setup.ts'],
    // Vitest blanks CSS by default; the theme reads tokens.css as text (?raw).
    css: { include: /tokens\.css/ },
  },
});
