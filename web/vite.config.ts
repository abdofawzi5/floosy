import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // fonts/ and vendor/ are imported by src (bundled); publicDir would copy them twice.
  publicDir: false,
  build: { outDir: 'dist' },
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
