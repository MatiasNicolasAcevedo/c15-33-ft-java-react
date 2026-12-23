import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import FilteredFilters from './FilteredFilters'
import { Filters } from '../filters'
import { API_URL } from '../../services/config'
import { server } from '../../test/msw/server'

const property = (id, title, category, services) => ({
  id,
  title,
  category,
  services,
  description: 'Alojamiento ficticio para tests',
  value: 120,
  active: true,
  imageIds: [],
  location: { id: `location-${id}`, country: 'Argentina', city: 'Mar del Plata' },
  bathroom: 1,
  bed: 2,
  bedroom: 1,
})

const catalog = [
  property('property-test-1', 'Casa con wifi', 'HOUSE', ['WIFI', 'KITCHEN']),
  property('property-test-2', 'Casa sin servicios', 'HOUSE', []),
  property('property-test-3', 'Hotel con wifi', 'HOTEL', ['WIFI']),
  property('property-test-4', 'Departamento con cocina', 'APARTMENT', ['KITCHEN']),
]

const renderAt = (url) => render(
  <MemoryRouter initialEntries={[url]}>
    <Filters />
    <Routes>
      <Route path="/" element={null} />
      <Route path="/filtered-filters" element={<FilteredFilters />} />
    </Routes>
  </MemoryRouter>
)

/** Abre el diálogo, marca lo pedido y toca «Filtrar», como lo haría una persona. */
const applyFilters = async ({ types = [], services = [] }) => {
  const user = userEvent.setup()
  renderAt('/')
  await user.click(screen.getByRole('button', { name: 'Filtrar' }))
  const dialog = within(await screen.findByRole('dialog'))
  for (const name of types) await user.click(dialog.getByRole('button', { name }))
  for (const name of services) await user.click(dialog.getByRole('checkbox', { name }))
  await user.click(dialog.getByRole('button', { name: 'Filtrar' }))
}

const expectOnly = async (titles) => {
  for (const title of titles) expect(await screen.findByText(title)).toBeInTheDocument()
  for (const { title } of catalog.filter(({ title }) => !titles.includes(title))) {
    expect(screen.queryByText(title)).not.toBeInTheDocument()
  }
}

describe('Filtros del catálogo', () => {
  beforeEach(() => {
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.json(catalog)))
  })

  it.each([
    ['sin elegir nada muestra todos los tipos', {}, catalog.map(({ title }) => title)],
    ['por tipo', { types: ['Casa'] }, ['Casa con wifi', 'Casa sin servicios']],
    ['por varios tipos', { types: ['Casa', 'Hotel'] }, ['Casa con wifi', 'Casa sin servicios', 'Hotel con wifi']],
    ['por servicio, sin elegir tipo', { services: ['Wifi'] }, ['Casa con wifi', 'Hotel con wifi']],
    ['por varios servicios exige todos', { services: ['Wifi', 'Cocina'] }, ['Casa con wifi']],
    ['por tipo y servicio', { types: ['Hotel'], services: ['Wifi'] }, ['Hotel con wifi']],
  ])('%s', async (_name, filters, titles) => {
    await applyFilters(filters)

    await expectOnly(titles)
  })

  it('muestra el estado vacío cuando ninguna propiedad cumple', async () => {
    await applyFilters({ types: ['Hotel'], services: ['Cocina'] })

    expect(await screen.findByText(/No hay ningún alojamiento publicado/)).toBeInTheDocument()
    await expectOnly([])
  })

  it('abierta sin parámetros muestra todo el catálogo', async () => {
    renderAt('/filtered-filters')

    await expectOnly(catalog.map(({ title }) => title))
  })
})
