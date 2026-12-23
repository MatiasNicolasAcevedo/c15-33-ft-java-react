import { http, HttpResponse } from 'msw'
import { API_URL } from '../../services/config'

// GET /v1/api/property → PropertyResponse[] de /v3/api-docs (T-009).
// imageIds: cada imagen se sirve en GET /v1/api/img/{id} (T-012).
const catalog = [
  {
    id: 'property-test-1',
    title: 'Casa de prueba',
    hostName: 'Ana',
    category: 'HOUSE',
    subCategory: 'BEACH',
    description: 'Alojamiento ficticio para tests',
    value: 120,
    active: true,
    imageIds: ['image-test-1', 'image-test-2'],
    location: { id: 'location-test-1', country: 'Argentina', city: 'Mar del Plata' },
    bathroom: 1,
    bed: 2,
    bedroom: 1,
    services: ['WIFI'],
  },
]

export const handlers = [
  http.get(`${API_URL}/property`, () => HttpResponse.json(catalog)),
  http.get(`${API_URL}/property/:id/reserved-dates`, () => HttpResponse.json([])),
  http.get(`${API_URL}/property/:id`, ({ params }) => {
    const property = catalog.find(({ id }) => id === params.id)
    return property ? HttpResponse.json(property) : new HttpResponse(null, { status: 404 })
  }),
]
