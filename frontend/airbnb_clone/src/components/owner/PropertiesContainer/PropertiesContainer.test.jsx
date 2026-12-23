import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PropertiesContainer } from './PropertiesContainer'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { server } from '../../../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../../../test/session'

const token = tokenFor(ana.username)

const property = (id, title, overrides) => ({
  id,
  title,
  hostName: 'Ana',
  category: 'HOUSE',
  subCategory: 'BEACH',
  description: 'Alojamiento ficticio para tests',
  value: 120,
  active: true,
  imageIds: [`foto-${id}`],
  location: { id: `location-${id}`, country: 'Argentina', city: 'Mar del Plata' },
  bathroom: 1,
  bed: 2,
  bedroom: 1,
  ...overrides,
})

const ownPropertiesUrl = `${API_URL}/property/user/${ana.id}`

/** Entra a «Propiedades» por URL, con la sesión guardada en el navegador. */
const openAsOwner = (...handlers) => {
  localStorage.setItem('token', token)
  server.use(profileHandler(ana, token), ...handlers)
  renderPage()
}

const renderPage = () => render(
  <MemoryRouter initialEntries={['/properties']}>
    <AuthProvider><PropertiesContainer /></AuthProvider>
  </MemoryRouter>
)

describe('Propiedades del dueño', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('muestra las dos propiedades del usuario con sesión, con foto y enlace al detalle', async () => {
    openAsOwner(http.get(ownPropertiesUrl, ({ request }) =>
      request.headers.get('Authorization') === `Bearer ${token}`
        ? HttpResponse.json([property('1', 'Casa'), property('2', 'Cabaña', { imageIds: [] })])
        : problem(401)))

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    expect(await screen.findByRole('link', { name: /Casa/ })).toHaveAttribute('href', '/property-detail/1')
    expect(screen.getByRole('link', { name: /Cabaña/ })).toHaveAttribute('href', '/property-detail/2')
    expect(screen.getAllByText('Argentina')).toHaveLength(2)
    expect(screen.getAllByRole('img').map((img) => img.getAttribute('src'))).toEqual([`${API_URL}/img/foto-1`])
  })

  it('avisa que no hay propiedades solo si la API devuelve una lista vacía', async () => {
    openAsOwner(http.get(ownPropertiesUrl, () => HttpResponse.json([])))

    expect(await screen.findByText(/No tenés ninguna propiedad publicada/)).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('muestra un error y no la lista vacía cuando la API falla, y permite reintentar', async () => {
    const user = userEvent.setup()
    openAsOwner(
      http.get(ownPropertiesUrl, () => problem(500), { once: true }),
      http.get(ownPropertiesUrl, () => HttpResponse.json([property('1', 'Casa')])),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar tus propiedades')
    expect(screen.queryByText(/No tenés ninguna propiedad/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Casa')).toBeVisible()
  })

  it('pide iniciar sesión de nuevo cuando la sesión venció', async () => {
    openAsOwner(http.get(ownPropertiesUrl, () => problem(401)))

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció')
  })

  it('pide iniciar sesión, sin llamar a la API, cuando no hay sesión', async () => {
    renderPage()

    expect(await screen.findByText('Iniciá sesión para ver tus propiedades.')).toBeVisible()
  })
})
