import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react-swc'
import { demo } from './demo.vite.js'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'demo' && demo()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    env: { VITE_API_URL: 'http://localhost:8080' },
    restoreMocks: true,
    testTimeout: 20000, // mayor que las esperas de Testing Library (src/test/setup.js)
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/test/**', 'src/**/*.test.{js,jsx}'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: { lines: 1 },
    },
  },
}))
