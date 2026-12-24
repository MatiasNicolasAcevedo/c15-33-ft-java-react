import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DetailContainerCard } from './DetailContainerCard'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'
import { privatePhotoHandler } from '../../../test/photos'
import { ana, problem, profileHandler, tokenFor } from '../../../test/session'

const property = {
  id: 'property-test-1',
  title: 'Casa de prueba',
  hostName: 'Ana',
  category: 'HOUSE',
  subCategory: 'BEACH',
  description: 'Alojamiento ficticio para tests',
  value: 120,
  active: true,
  imageIds: ['primera', 'segunda'],
  location: { id: 'location-test-1', country: 'Argentina', city: 'Mar del Plata' },
  bathroom: 1,
  bed: 2,
  bedroom: 1,
  services: ['WIFI', 'PETS_ALLOWED'],
}

const detailUrl = `${API_URL}/property/:id`

/** Abre el detalle como un enlace compartido: sin estado de navegación. */
const openDetail = (id = property.id) => render(
  <MemoryRouter initialEntries={[`/property-detail/${id}`]}>
    <Link to="/property-detail/otra">Otra propiedad</Link>
    <AuthProvider>
      <Routes>
        <Route path="/property-detail/:id" element={<DetailContainerCard />} />
      </Routes>
    </AuthProvider>
  </MemoryRouter>
)

const renderDetail = (overrides) => {
  server.use(http.get(detailUrl, () => HttpResponse.json({ ...property, ...overrides })))
  openDetail()
}

describe('DetailContainerCard', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  it('muestra el nombre del anfitrión', async () => {
    renderDetail()

    expect(await screen.findByText('Anfitrión: Ana')).toBeVisible()
  })

  it('muestra el precio por noche y ofrece reservar, sin un total hasta elegir fechas', async () => {
    openDetail()

    expect(await screen.findByText('$ 120')).toBeVisible()
    expect(screen.getByText('la noche')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Reservar' })).toBeVisible()
    expect(screen.queryByText('Total')).not.toBeInTheDocument()
  })

  it('el aviso del alta se muestra una sola vez y no vuelve al recargar', async () => {
    const Location = () => <output>{JSON.stringify(useLocation().state)}</output>
    server.use(http.get(detailUrl, () => HttpResponse.json(property)))
    render(
      <MemoryRouter initialEntries={[{ pathname: '/property-detail/property-test-1', state: { justCreated: true } }]}>
        <AuthProvider>
          <Routes><Route path="/property-detail/:id" element={<><DetailContainerCard /><Location /></>} /></Routes>
        </AuthProvider>
      </MemoryRouter>
    )

    expect(await screen.findByText('Publicaste «Casa de prueba».')).toHaveFocus()
    // El navegador conserva el estado de la entrada al recargar: si quedara, el aviso se repetiría.
    expect(await screen.findByText('null')).toBeInTheDocument()
    expect(await seriousViolations()).toEqual([])
  })

  it('sin venir del alta no muestra el aviso', async () => {
    renderDetail()

    await screen.findByText('Anfitrión: Ana')
    expect(screen.queryByText(/^Publicaste/)).not.toBeInTheDocument()
  })

  it('muestra en español un país guardado en inglés', async () => {
    renderDetail({ location: { id: 'location-test-1', country: 'Spain', city: 'Cádiz' } })

    expect(await screen.findByText('Cádiz, España')).toBeVisible()
  })

  it('muestra la primera imagen del alojamiento', async () => {
    renderDetail()

    expect(await screen.findByRole('img', { name: 'Foto de Casa de prueba' }))
      .toHaveAttribute('src', `${API_URL}/img/primera`)
  })

  it('no pide ninguna imagen si el alojamiento no tiene fotos', async () => {
    renderDetail({ imageIds: [] })

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
    expect(screen.queryByRole('img', { name: 'Foto de Casa de prueba' })).not.toBeInTheDocument()
  })
})

describe('Datos de la propiedad en español', () => {
  it('muestra ciudad y país, tipo, ambiente y servicios sin valores de la API', async () => {
    renderDetail({ category: 'GUEST_HOUSE', subCategory: 'MOUNTAIN' })

    expect(await screen.findByRole('heading', { level: 1, name: 'Casa de prueba' })).toBeVisible()
    expect(screen.getByText('Mar del Plata, Argentina')).toBeVisible()
    expect(screen.getByText('Casa de huéspedes')).toBeVisible()
    expect(screen.getByText('Montaña')).toBeVisible()
    const services = within(screen.getByRole('region', { name: 'Servicios' })).getAllByRole('listitem')
    expect(services.map(({ textContent }) => textContent)).toEqual(['Wi-Fi', 'Permite mascotas'])
    expect(document.body).not.toHaveTextContent(/[A-Z]{3,}/)
  })

  it.each([
    [1, ['1 dormitorio', '1 cama', '1 baño']],
    [2, ['2 dormitorios', '2 camas', '2 baños']],
  ])('concuerda las cantidades con %i', async (amount, texts) => {
    renderDetail({ bedroom: amount, bed: amount, bathroom: amount })

    expect(await screen.findByText(texts[0])).toBeVisible()
    for (const text of texts) expect(screen.getByText(text)).toBeVisible()
  })

  it('lo explica cuando no hay servicios', async () => {
    renderDetail({ services: [] })

    expect(await screen.findByText('El anfitrión no indicó servicios.')).toBeVisible()
  })

  it('una propiedad activa no lleva aviso de disponibilidad', async () => {
    renderDetail()

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
    expect(screen.queryByText(/disponible/i)).not.toBeInTheDocument()
  })
})

describe('Detalle abierto desde un enlace', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  it('pide la propiedad del enlace y avisa mientras carga', async () => {
    server.use(http.get(detailUrl, async ({ params }) => {
      await delay(50)
      return HttpResponse.json({ ...property, title: `Título de ${params.id}` })
    }))

    openDetail('abc')

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    expect(await screen.findByText('Título de abc')).toBeVisible()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('avisa que la propiedad no existe, sin ofrecer reintentar', async () => {
    server.use(http.get(detailUrl, () => problem(404)))

    openDetail()

    expect(await screen.findByText('No encontramos este alojamiento')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Empieza a buscar' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })

  it.each([
    ['responde 500', () => problem(500)],
    ['no está disponible', () => HttpResponse.error()],
  ])('muestra un error cuando la API %s y permite reintentar', async (_name, resolver) => {
    const user = userEvent.setup()
    server.use(
      http.get(detailUrl, resolver, { once: true }),
      http.get(detailUrl, () => HttpResponse.json(property)),
    )
    openDetail()

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar el alojamiento')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Alojamiento' })).toHaveFocus()
  })

  it('no tiene fallas graves de axe', async () => {
    openDetail()
    await screen.findByText('Casa de prueba')

    expect(await seriousViolations()).toEqual([])
  })

  it('envía el token guardado, para que el dueño vea su propiedad inactiva', async () => {
    localStorage.setItem('token', 'token-del-dueno')
    server.use(http.get(detailUrl, ({ request }) =>
      request.headers.get('Authorization') === 'Bearer token-del-dueno'
        ? HttpResponse.json({ ...property, active: false })
        : problem(404)))

    openDetail()

    expect(await screen.findByText('No disponible')).toBeVisible()
  })

  it('al dueño le muestra las fotos de su propiedad inactiva', async () => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token), privatePhotoHandler(token))
    renderDetail({ active: false })

    const photo = await screen.findByRole('img', { name: 'Foto de Casa de prueba' })
    await waitFor(() => expect(photo).toHaveAttribute('src', expect.stringMatching(/^blob:/)))
  })

  it('muestra una propiedad pública aunque el token guardado haya vencido', async () => {
    localStorage.setItem('token', 'vencido')
    server.use(http.get(detailUrl, ({ request }) =>
      request.headers.has('Authorization') ? problem(401) : HttpResponse.json(property)))

    openDetail()

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
  })

  it('al pasar a otra propiedad no la pisa la respuesta tardía de la anterior', async () => {
    const user = userEvent.setup()
    let answerFirst
    server.use(http.get(detailUrl, async ({ params }) => {
      if (params.id === property.id) {
        await new Promise((resolve) => { answerFirst = resolve })
        return HttpResponse.json(property)
      }
      return HttpResponse.json({ ...property, title: 'Otra casa' })
    }))
    openDetail()

    await vi.waitFor(() => expect(answerFirst).toBeDefined())
    await user.click(screen.getByText('Otra propiedad'))
    expect(await screen.findByText('Otra casa')).toBeVisible()
    answerFirst()
    await delay(50)

    expect(screen.getByText('Otra casa')).toBeVisible()
    expect(screen.queryByText('Casa de prueba')).not.toBeInTheDocument()
  })
})
