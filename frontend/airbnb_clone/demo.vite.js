import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { demoProperties } from './src/demo/seed.js'

const PHOTOS = fileURLToPath(new URL('../../scripts/demo-images/', import.meta.url))
const PHOTOS_PATH = 'demo-api/v1/api/img/'

/** Pantallas que GitHub Pages sirve con 200 al abrirlas o recargarlas. Las demás salen por 404.html. */
const PAGES = [
  'trips', 'properties', 'property-register', 'account-settings', 'personal-info', 'admin-panel',
  'filtered-search', 'filtered-filters', ...demoProperties.map(({ id }) => `property-detail/${id}`),
]

/**
 * Configuración de la demo online (`--mode demo`): API simulada en el navegador, para GitHub Pages.
 * `DEMO_BASE` es la carpeta del sitio, con barra al principio y al final: en Pages, el nombre del repositorio que la publica.
 */
export const demo = (base = process.env.DEMO_BASE || '/demo/') => ({
  name: 'clonair-demo',

  config: () => ({
    base,
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(`${base}demo-api`) },
    build: { outDir: 'dist-demo' },
  }),

  configureServer(server) {
    server.middlewares.use(`${base}${PHOTOS_PATH}`, async (request, response, next) => {
      const name = path.basename(request.url)
      if (!(await readdir(PHOTOS)).includes(name)) return next()
      response.setHeader('Content-Type', 'image/jpeg')
      response.end(await readFile(PHOTOS + name))
    })
  },

  async generateBundle() {
    for (const name of await readdir(PHOTOS)) {
      this.emitFile({ type: 'asset', fileName: PHOTOS_PATH + name, source: await readFile(PHOTOS + name) })
    }
  },

  async writeBundle({ dir }) {
    for (const page of ['404', ...PAGES]) {
      const file = path.join(dir, `${page}.html`)
      await mkdir(path.dirname(file), { recursive: true })
      await copyFile(path.join(dir, 'index.html'), file)
    }
  },
})
