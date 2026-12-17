import { defineConfig } from 'vite';

export default defineConfig({
  base: '/maiden-studio/',
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    sourcemap: true,
    assetsDir: 'assets',
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
