import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { CardContainer } from './CardContainer'
import FilteredFilters from '../../filteredProperties/FilteredFilters'
import FilteredSearch from '../../filteredProperties/FilteredSearch'
import FilteredSubcategory from '../../filteredProperties/FilteredSubcategory'
import { DetailContainerCard } from '../../cards'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'

const filters = '?minValue=0&maxValue=500&propType=HOUSE&selectedRooms=cualquiera&selectedBeds=cualquiera&selectedBaths=cualquiera'

// Las cuatro pantallas arman las mismas cards con la respuesta real de GET /property.
const screens = [
  ['la home', '/', '/', <CardContainer key="home" />],
  ['la búsqueda', '/search', '/search?destination=Argentina&adults=2&children=0&rooms=1', <FilteredSearch key="search" />],
  ['los filtros', '/filters', `/filters${filters}`, <FilteredFilters key="filters" />],
  ['la subcategoría', '/sub/:text', '/sub/Playa', <FilteredSubcategory key="sub" />],
]

describe('Cards del catálogo', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  it.each(screens)('%s muestra la primera foto y la lleva al detalle', async (_name, path, url, element) => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path={path} element={element} />
          <Route path="/property-detail/:id" element={<AuthProvider><DetailContainerCard /></AuthProvider>} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
    expect(screen.getByRole('img', { name: 'Foto de Casa de prueba' }))
      .toHaveAttribute('src', `${API_URL}/img/image-test-1`)

    await user.click(screen.getByText('Casa de prueba'))

    expect(await screen.findByText('Anfitrión: Ana')).toBeVisible()
    expect(screen.getByRole('img', { name: 'Foto de Casa de prueba' }))
      .toHaveAttribute('src', `${API_URL}/img/image-test-1`)
  })
})

describe('Estados de la home', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  const renderHome = () => render(
    <MemoryRouter>
      <CardContainer />
    </MemoryRouter>
  )

  it('avisa que está cargando mientras espera la respuesta', async () => {
    server.use(http.get(`${API_URL}/property`, async () => {
      await delay(50)
      return HttpResponse.json([])
    }))

    renderHome()

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    expect(await screen.findByText(/No hay ningún alojamiento publicado/)).toBeVisible()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it.each([
    ['responde 500', () => new HttpResponse(null, { status: 500 })],
    ['no está disponible', () => HttpResponse.error()],
    ['responde algo que no es una lista', () => HttpResponse.json({})],
  ])('muestra un error y no el catálogo vacío cuando la API %s', async (_name, resolver) => {
    server.use(http.get(`${API_URL}/property`, resolver))

    renderHome()

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los alojamientos')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeVisible()
    expect(screen.queryByText(/No hay ningún alojamiento publicado/)).not.toBeInTheDocument()
  })

  it('muestra el estado vacío y no un error cuando no hay propiedades', async () => {
    server.use(http.get(`${API_URL}/property`, () => HttpResponse.json([])))

    renderHome()

    expect(await screen.findByText(/No hay ningún alojamiento publicado/)).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('vuelve a pedir el catálogo al tocar Reintentar', async () => {
    const user = userEvent.setup()
    // jsdom no implementa animate, que usa el efecto de onda del Button.
    Element.prototype.animate = () => ({})
    onTestFinished(() => { delete Element.prototype.animate })
    // Falla una sola vez; después responde el handler por defecto con una propiedad.
    server.use(http.get(`${API_URL}/property`, () => new HttpResponse(null, { status: 500 }), { once: true }))
    renderHome()

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('no pierde el foco al reintentar con el teclado', async () => {
    const user = userEvent.setup()
    server.use(http.get(`${API_URL}/property`, () => new HttpResponse(null, { status: 500 }), { once: true }))
    renderHome()

    ;(await screen.findByRole('button', { name: 'Reintentar' })).focus()
    await user.keyboard('{Enter}')

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Alojamientos' })).toHaveFocus()
  })

  it.each([
    ['con alojamientos', () => HttpResponse.json([{ id: '1', title: 'Casa', value: 1, imageIds: ['a'], location: { country: 'Argentina' } }]), 'Casa'],
    ['vacía', () => HttpResponse.json([]), /No hay ningún alojamiento/],
    ['con error', () => new HttpResponse(null, { status: 500 }), 'No pudimos cargar los alojamientos'],
  ])('no tiene fallas graves de axe %s', async (_name, resolver, text) => {
    server.use(http.get(`${API_URL}/property`, resolver))
    renderHome()
    await screen.findByText(text)

    expect(await seriousViolations()).toEqual([])
  })
})
