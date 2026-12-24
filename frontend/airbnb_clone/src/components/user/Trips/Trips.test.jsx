import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { findFocusedDialog } from '../../../test/dialog'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'
import { privatePhotoHandler } from '../../../test/photos'
import { ana, problem, profileHandler, tokenFor } from '../../../test/session'
import { addDays, today } from '../../reservation/reservationDates'
import { Trips } from './Trips'

const token = tokenFor(ana.username)

const trip = (title, from, to, overrides) => ({
  id: title,
  propertyId: `propiedad-${title}`,
  propertyTitle: title,
  propertyActive: true,
  city: 'Puerto Varas',
  country: 'Chile',
  imageId: 'foto-1',
  checkIn: addDays(today(), from),
  checkOut: addDays(today(), to),
  nights: to - from,
  guests: 2,
  nightlyPrice: 210,
  total: 210 * (to - from),
  status: 'CONFIRMED',
  cancellable: from > 0,
  ...overrides,
})

const answerTrips = (...trips) => server.use(http.get(`${API_URL}/reservation/mine`, ({ request }) =>
  request.headers.get('Authorization') === `Bearer ${token}` ? HttpResponse.json(trips) : problem(401)))

const renderTrips = () => {
  render(<MemoryRouter><AuthProvider><Trips /></AuthProvider></MemoryRouter>)
  return userEvent.setup()
}

/** Títulos de los viajes de una sección. */
const titles = (heading) => within(screen.getByRole('heading', { level: 2, name: heading }).parentElement)
  .queryAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)

beforeEach(() => {
  localStorage.setItem('token', token)
  server.use(profileHandler({ ...ana, role: 'USER' }, token))
})

describe('Mis viajes', () => {
  it('muestra en español un país guardado en inglés', async () => {
    answerTrips(trip('Cabaña', 5, 8, { city: 'Gramado', country: 'Brazil' }))
    renderTrips()

    expect(await screen.findByText('Gramado, Brasil')).toBeVisible()
  })

  it('separa próximos, pasados y cancelados, y ofrece cancelar solo lo que la API permite', async () => {
    answerTrips(
      trip('Vieja', -30, -25),
      trip('Reciente', -10, -5),
      trip('Actual', -1, 2),
      trip('Termina hoy', -3, 0),
      trip('Cancelada', 5, 8, { status: 'CANCELLED', cancellable: false }),
      trip('Futura', 10, 13),
    )
    renderTrips()

    expect(await screen.findByRole('heading', { level: 1, name: 'Mis viajes' })).toBeVisible()
    expect(titles('Próximos')).toEqual(['Actual', 'Termina hoy', 'Futura'])
    expect(titles('Pasados')).toEqual(['Reciente', 'Vieja'])
    expect(titles('Cancelados')).toEqual(['Cancelada'])
    expect(screen.getAllByText('En curso')).toHaveLength(2)
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label')))
      .toEqual([expect.stringMatching(/^Cancelar viaje: Futura, /)])
    expect(await seriousViolations()).toEqual([])
  })

  it('muestra lugar, noches, huéspedes, total y el enlace al alojamiento', async () => {
    answerTrips(trip('Casa del lago', 10, 13))
    renderTrips()

    expect(await screen.findByRole('link', { name: 'Casa del lago' }))
      .toHaveAttribute('href', '/property-detail/propiedad-Casa del lago')
    expect(screen.getByText('Puerto Varas, Chile')).toBeVisible()
    expect(screen.getByText('3 noches · 2 huéspedes · Total: $ 630')).toBeVisible()
    expect(screen.getByText('Es una demo: ninguna reserva se cobra.')).toBeVisible()
  })

  it('una propiedad inactiva no lleva enlace', async () => {
    answerTrips(trip('Casa del lago', 10, 13, { propertyActive: false, imageId: null }))
    renderTrips()

    expect(await screen.findByText('Ya no está publicado')).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Casa del lago' })).not.toBeInTheDocument()
  })

  it('muestra la portada aunque la propiedad ya no esté publicada', async () => {
    server.use(privatePhotoHandler(token))
    answerTrips(trip('Casa del lago', 10, 13, { propertyActive: false }))
    renderTrips()

    await screen.findByText('Ya no está publicado')
    // Es decorativa: no tiene nombre accesible.
    await waitFor(() => expect(screen.getByRole('presentation')).toHaveAttribute('src', expect.stringMatching(/^blob:/)))
  })

  it('sin viajes invita a buscar', async () => {
    answerTrips()
    renderTrips()

    expect(await screen.findByText('Todavía no reservaste ningún alojamiento.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Empieza a buscar' })).toHaveAttribute('href', '/')
  })

  it.each([
    ['falla', () => problem(500), 'Algo salió mal'],
    ['rechaza la sesión', () => problem(401), 'Tu sesión venció'],
  ])('avisa mientras carga y, si la API %s, permite reintentar', async (_name, resolver, message) => {
    answerTrips(trip('Casa del lago', 10, 13))
    server.use(http.get(`${API_URL}/reservation/mine`, resolver, { once: true }))
    const user = renderTrips()

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Casa del lago')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Mis viajes' })).toHaveFocus()
  })
})

describe('cancelar un viaje', () => {
  const openDialog = async (user) => {
    await user.click(await screen.findByRole('button', { name: /^Cancelar viaje: Elegida/ }))
    return findFocusedDialog('¿Cancelar este viaje?')
  }

  it('cancela el elegido después de confirmar y lo pasa a «Cancelados»', async () => {
    const cancelled = []
    answerTrips(trip('Otra', 5, 8), trip('Elegida', 10, 13))
    server.use(http.delete(`${API_URL}/reservation/:id`, ({ params }) => {
      cancelled.push(params.id)
      return new HttpResponse(null, { status: 204 })
    }))
    const user = renderTrips()

    const dialog = await openDialog(user)
    expect(dialog).toHaveTextContent('«Elegida»')
    expect(await seriousViolations(dialog)).toEqual([])
    expect(cancelled).toEqual([])
    await user.click(within(dialog).getByRole('button', { name: 'Sí, cancelar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(cancelled).toEqual(['Elegida'])
    expect(titles('Próximos')).toEqual(['Otra'])
    expect(titles('Cancelados')).toEqual(['Elegida'])
    await waitFor(() => expect(screen.getByText('Cancelaste el viaje a «Elegida».')).toHaveFocus())
  })

  it('«Volver» no cancela nada', async () => {
    answerTrips(trip('Elegida', 10, 13))
    const user = renderTrips()

    const dialog = await openDialog(user)
    await user.click(within(dialog).getByRole('button', { name: 'Volver' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(titles('Próximos')).toEqual(['Elegida'])
  })

  it.each([
    [401, 'Tu sesión venció'],
    [403, 'No tenés permiso'],
    [404, 'Este viaje ya no existe'],
    [409, 'El viaje ya empezó'],
    [500, 'Algo salió mal'],
  ])('con un %i explica el motivo y el viaje sigue en «Próximos»', async (status, message) => {
    answerTrips(trip('Elegida', 10, 13))
    server.use(http.delete(`${API_URL}/reservation/:id`, () => problem(status)))
    const user = renderTrips()

    const dialog = await openDialog(user)
    await user.click(within(dialog).getByRole('button', { name: 'Sí, cancelar' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(message)
    await user.click(within(dialog).getByRole('button', { name: 'Volver' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(titles('Próximos')).toEqual(['Elegida'])
  })
})
