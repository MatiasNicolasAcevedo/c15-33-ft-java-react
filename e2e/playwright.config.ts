import { defineConfig, devices } from '@playwright/test'

const chrome = devices['Desktop Chrome']

export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts',
  forbidOnly: Boolean(process.env.CI),
  // Sin reintentos: un test que pasa al segundo intento esconde una falla.
  retries: 0,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // El front de compose. Para probar contra ./scripts/dev.sh: E2E_BASE_URL=http://localhost:5173
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8081',
    locale: 'es-AR',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...chrome, viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...chrome, viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
})
