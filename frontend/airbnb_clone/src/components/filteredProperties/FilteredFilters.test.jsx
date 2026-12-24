import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import FilteredFilters from './FilteredFilters'
import { Filters } from '../filters'
import { API_URL } from '../../services/config'
import { server } from '../../test/msw/server'

const property = (id, title, category, services, data) => ({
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
  ...data,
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
const chooseFilters = async ({ types = [], services = [], rooms = {}, maxPrice }) => {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Filtrar' }))
  const dialog = within(await screen.findByRole('dialog'))
  for (const name of types) await user.click(dialog.getByRole('button', { name }))
  for (const name of services) await user.click(dialog.getByRole('checkbox', { name }))
  for (const [name, option] of Object.entries(rooms)) {
    const group = within(dialog.getByRole('heading', { name }).parentElement)
    await user.click(group.getByRole('radio', { name: option }))
  }
  if (maxPrice) fireEvent.change(dialog.getByLabelText(/^Valor Máximo/), { target: { value: maxPrice } })
  await user.click(dialog.getByRole('button', { name: 'Filtrar' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}

const applyFilters = async (filters) => {
  renderAt('/')
  await chooseFilters(filters)
}

const expectOnly = async (titles, properties = catalog) => {
  for (const title of titles) expect(await screen.findByText(title)).toBeInTheDocument()
  for (const { title } of properties.filter(({ title }) => !titles.includes(title))) {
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
    ['por servicio, sin elegir tipo', { services: ['Wi-Fi'] }, ['Casa con wifi', 'Hotel con wifi']],
    ['por varios servicios exige todos', { services: ['Wi-Fi', 'Cocina'] }, ['Casa con wifi']],
    ['por tipo y servicio', { types: ['Hotel'], services: ['Wi-Fi'] }, ['Hotel con wifi']],
  ])('%s', async (_name, filters, titles) => {
    await applyFilters(filters)

    await expectOnly(titles)
  })

  it('muestra el estado vacío cuando ninguna propiedad cumple', async () => {
    await applyFilters({ types: ['Hotel'], services: ['Cocina'] })

    expect(await screen.findByText('Ningún alojamiento coincide con tu búsqueda')).toBeInTheDocument()
    await expectOnly([])
  })

  it('abierta sin parámetros muestra todo el catálogo', async () => {
    renderAt('/filtered-filters')

    await expectOnly(catalog.map(({ title }) => title))
  })

  it.each(['x', 'null'])('un «services» inválido en la URL (%s) no filtra', async (services) => {
    renderAt(`/filtered-filters?services=${services}`)

    await expectOnly(catalog.map(({ title }) => title))
  })

  it('al volver a filtrar aplica los servicios nuevos y no los anteriores', async () => {
    await applyFilters({ services: ['Wi-Fi'] })
    await expectOnly(['Casa con wifi', 'Hotel con wifi'])

    // El diálogo conserva lo elegido: tocar «Wi-Fi» otra vez lo desmarca.
    await chooseFilters({ services: ['Wi-Fi', 'Cocina'] })

    await expectOnly(['Casa con wifi', 'Departamento con cocina'])
  })

  it.each([
    ['Dormitorios', 'bedroom'],
    ['Camas', 'bed'],
    ['Baños', 'bathroom'],
  ])('«6+» en %s muestra las que tienen 6 o más', async (group, field) => {
    const properties = [5, 6, 8].map((n) => property(`p${n}`, `Casa de ${n}`, 'HOUSE', [], { [field]: n }))
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.json(properties)))

    await applyFilters({ rooms: { [group]: '6+' } })

    await expectOnly(['Casa de 6', 'Casa de 8'], properties)
  })

  it.each([
    ['sin tocar el precio no hay tope', undefined, ['Casa de 500', 'Casa de 1000', 'Casa de 1500']],
    ['con un precio máximo elegido se respeta', 999, ['Casa de 500']],
    ['al volver al máximo de la barra no hay tope', 1000, ['Casa de 500', 'Casa de 1000', 'Casa de 1500']],
  ])('%s', async (_name, maxPrice, titles) => {
    const properties = [500, 1000, 1500].map((value) => property(`p${value}`, `Casa de ${value}`, 'HOUSE', [], { value }))
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.json(properties)))
    renderAt('/')
    if (maxPrice === 1000) await chooseFilters({ maxPrice: 300 })

    await chooseFilters({ maxPrice })

    await expectOnly(titles, properties)
  })

  describe('precio escrito a mano', () => {
    const properties = [100, 500, 1000, 1500, 2500].map((value) => property(`p${value}`, `Casa de ${value}`, 'HOUSE', [], { value }))
    const write = async (user, name, text) => {
      const input = await screen.findByRole('textbox', { name })
      await user.clear(input)
      if (text) await user.type(input, text)
      return input
    }

    it.each([
      ['un mínimo mayor que 1000, sin tocar el máximo', '1200', undefined, ['Casa de 1500', 'Casa de 2500']],
      ['los dos mayores que 1000', '1200', '2000', ['Casa de 1500']],
      ['un máximo de 1000 justos', undefined, '1000', ['Casa de 100', 'Casa de 500', 'Casa de 1000']],
      ['un máximo cuya primera cifra es menor que el mínimo', '300', '1000', ['Casa de 500', 'Casa de 1000']],
      ['un máximo menor que el mínimo: se dan vuelta', '1500', '500', ['Casa de 500', 'Casa de 1000', 'Casa de 1500']],
      ['un mínimo con centavos', '500.01', undefined, ['Casa de 1000', 'Casa de 1500', 'Casa de 2500']],
      ['centavos con coma', undefined, '99,90', []],
      ['puntos de miles', '1.500', undefined, ['Casa de 1500', 'Casa de 2500']],
      ['un mínimo sin cifras no filtra', '.', undefined, properties.map(({ title }) => title)],
      ['el mínimo vacío no filtra', '', undefined, properties.map(({ title }) => title)],
    ])('%s', async (_name, min, max, titles) => {
      server.use(http.get(`${API_URL}/property`, () => HttpResponse.json(properties)))
      const user = userEvent.setup()
      renderAt('/')
      await user.click(screen.getByRole('button', { name: 'Filtrar' }))
      if (min !== undefined) await write(user, '$ Mínimo', min)
      if (max !== undefined) await write(user, '$ Máximo', max)

      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Filtrar' }))

      await expectOnly(titles, properties)
    })

    it('solo acepta números', async () => {
      const user = userEvent.setup()
      renderAt('/')
      await user.click(screen.getByRole('button', { name: 'Filtrar' }))

      expect(await write(user, '$ Mínimo', '-1a5')).toHaveValue('15')
    })

    it.each([
      ['99.90', '99.9'],
      ['99,90', '99.9'],
      ['1.500', '1500'],
      ['1,500.50', '1500.5'],
      ['$ 1.000.000', '1000000'],
      ['0.999', '0.999'],
      ['0,999', '0.999'],
      ['.125', '0.125'],
      ['0.0000019', '0.000001'],
    ])('pegar «%s» filtra desde %s', async (pasted, price) => {
      server.use(http.get(`${API_URL}/property`, () => HttpResponse.json(properties)))
      const user = userEvent.setup()
      renderAt('/')
      await user.click(screen.getByRole('button', { name: 'Filtrar' }))
      const input = await write(user, '$ Mínimo', '')
      await user.click(input)
      await user.paste(pasted)

      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Filtrar' }))

      expect(await screen.findByText(`Desde $${price}`, { exact: false })).toBeInTheDocument()
    })
  })
})
