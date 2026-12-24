import { defineConfig } from '@playwright/test'
import base from './playwright.config'

/** Pruebas de la demo online: el build de `npm run build:demo`, servido como GitHub Pages y sin API. */
export default defineConfig({
  ...base,
  testDir: './demo-tests',
  globalSetup: undefined,
  use: { ...base.use, baseURL: `http://localhost:4173${process.env.DEMO_BASE || '/demo/'}` },
  webServer: { command: 'node pages-server.mjs 4173', port: 4173 },
})
