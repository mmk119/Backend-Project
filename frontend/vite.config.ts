import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  // send /api requests to the backend in development
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },

  // tests run in jsdom with the fake API from src/test
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
