import { http, HttpResponse } from 'msw'
import { API_URL } from '../../services/config'

// GET /v1/api/property → PropertyResponse[] de /v3/api-docs (T-009).
// imageIds: cada imagen se sirve en GET /v1/api/img/{id} (T-012).
export const handlers = [
  http.get(`${API_URL}/property`, () => HttpResponse.json([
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
    },
  ])),
]
