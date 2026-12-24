import { defineConfig, devices } from '@playwright/test'

const devicesByBrowser = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
}

/** Por defecto, Chromium. Los otros: E2E_BROWSER=firefox o E2E_BROWSER=webkit (el motor de Safari, no Safari). */
const browser = (process.env.E2E_BROWSER || 'chromium') as keyof typeof devicesByBrowser
if (!(browser in devicesByBrowser)) throw new Error(`E2E_BROWSER=${browser}: tiene que ser ${Object.keys(devicesByBrowser).join(', ')}`)
// Un solo factor de escala: Desktop Safari trae 2 y no cambia lo que se prueba.
const device = { ...devicesByBrowser[browser], deviceScaleFactor: 1 }

// Firefox no admite isMobile en Playwright: ahí el ancho de celular se prueba sin emular el dispositivo.
const mobile = browser === 'firefox' ? { hasTouch: true } : { isMobile: true, hasTouch: true }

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
    { name: 'desktop', use: { ...device, viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...device, ...mobile, viewport: { width: 375, height: 812 } } },
  ],
})
