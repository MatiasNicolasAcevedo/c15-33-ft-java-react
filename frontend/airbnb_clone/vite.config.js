import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react-swc'
import { demo } from './demo.vite.js'
import { retryableImports } from './retry.vite.js'

const materialTailwind = fileURLToPath(new URL('./src/materialTailwind.js', import.meta.url))

/** La lista solo reexporta: sin esto, la carga inicial la conserva entera, con los diálogos y el menú que se descargan aparte. */
const splitMaterialTailwind = {
  name: 'split-material-tailwind',
  transform: (_code, id) => (id === materialTailwind ? { moduleSideEffects: false } : null),
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), splitMaterialTailwind, retryableImports(), mode === 'demo' && demo()],
  resolve: {
    alias: [{
      find: /^@material-tailwind\/react$/,
      replacement: materialTailwind,
    }],
  },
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
