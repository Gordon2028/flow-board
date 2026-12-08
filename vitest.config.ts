import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Separate from vite.config.ts so the build-only SEO plugin never runs in tests.
export default defineConfig({
  plugins: [react()],
  // Tests read .env.example as text to check it only holds placeholders (Vite denies .env* files by default).
  server: { fs: { deny: ['**/.git/**'] } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Process CSS normally so regression tests can read stylesheets as raw text (`?raw`); jsdom ignores layout anyway.
    css: { include: /.+/ },
  },
})
