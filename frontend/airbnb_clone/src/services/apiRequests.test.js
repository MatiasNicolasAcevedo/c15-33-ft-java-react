import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { ApiError } from './apiErrors'
import { getAllProperties } from './apiRequests'
import { API_URL } from './config'
import { server } from '../test/msw/server'

describe('getAllProperties', () => {
  it('devuelve la lista de alojamientos del catálogo público', async () => {
    const properties = await getAllProperties()

    expect(properties).toEqual([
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
    ])
  })

  it('devuelve una lista vacía cuando no hay alojamientos', async () => {
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.json([])))

    const properties = await getAllProperties()

    expect(properties).toEqual([])
  })

  it('lanza ApiError con el código cuando la API responde 500', async () => {
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.json({
      type: 'about:blank',
      title: 'Internal Server Error',
      status: 500,
      detail: 'Ocurrió un error interno. Intentá nuevamente más tarde.',
      instance: '/v1/api/property',
    }, { status: 500, headers: { 'Content-Type': 'application/problem+json' } })))

    const error = await getAllProperties().catch((reason) => reason)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(500)
  })

  it('lanza ApiError con código 0 cuando falla la red', async () => {
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.error()))

    const error = await getAllProperties().catch((reason) => reason)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
  })

  it('lanza ApiError cuando la respuesta no es una lista', async () => {
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.json({})))

    await expect(getAllProperties()).rejects.toBeInstanceOf(ApiError)
  })
})
