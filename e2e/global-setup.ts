import { request, type APIResponse } from '@playwright/test'
import { API_URL, demoOwner, photo } from './tests/support'

async function check(response: APIResponse, step: string) {
  if (!response.ok()) throw new Error(`${step}: HTTP ${response.status()} ${await response.text()}`)
  return response
}

/** Con dos fotos, para que el detalle muestre la galería. */
function form(fields: Record<string, string>) {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.append(name, value)
  for (const name of ['foto-1.png', 'foto-2.png']) {
    data.append('images', new File([new Uint8Array(photo.buffer)], name, { type: photo.mimeType }))
  }
  return data
}

/** Publica por API una propiedad del usuario demo y la borra al terminar. */
export default async function globalSetup() {
  const api = await request.newContext()
  const login = await api
    .post(`${API_URL}/auth/login`, { data: { username: demoOwner.username, password: demoOwner.password } })
    .catch(() => {
      throw new Error(`La API no responde en ${API_URL}. Levantá la app con ./scripts/e2e.sh --keep o ./scripts/dev.sh.`)
    })
  const { token } = await (await check(login, 'login del usuario demo (¿corriste ./scripts/seed-demo.sh?)')).json()
  const headers = { Authorization: `Bearer ${token}` }

  const title = `Casa sembrada ${Date.now()}`
  await check(
    await api.post(`${API_URL}/property`, {
      headers,
      multipart: form({
        title,
        description: 'Propiedad sembrada para las pruebas de punta a punta.',
        value: '120',
        country: 'Argentina',
        city: 'ciudad',
        category: 'house',
        subCategory: 'beach',
        bathroom: '1',
        bed: '2',
        bedroom: '1',
        services: 'wifi',
        active: 'true',
      }),
    }),
    'alta de la propiedad sembrada',
  )

  // El alta no devuelve el id: se busca por el título, que es único.
  const properties: { id: string; title: string }[] = await (
    await check(await api.get(`${API_URL}/property`), 'catálogo')
  ).json()
  const seeded = properties.find((property) => property.title === title)
  if (!seeded) throw new Error('La propiedad sembrada no aparece en el catálogo')

  process.env.E2E_PROPERTY_ID = seeded.id
  process.env.E2E_PROPERTY_TITLE = title

  return async () => {
    await check(await api.delete(`${API_URL}/property/${seeded.id}`, { headers }), 'borrado de la propiedad sembrada')
    await api.dispose()
  }
}
