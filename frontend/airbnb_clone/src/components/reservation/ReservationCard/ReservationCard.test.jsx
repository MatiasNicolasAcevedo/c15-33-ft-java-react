import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../../../test/session'
import { addDays, today } from '../reservationDates'
import { ReservationCard } from './ReservationCard'

const day = (offset) => addDays(today(), offset)
const token = tokenFor(ana.username)

const signInAs = (role) => {
  localStorage.setItem('token', token)
  server.use(profileHandler({ ...ana, role }, token))
}

const renderCard = () => {
  render(
    <MemoryRouter>
      <AuthProvider><ReservationCard propertyId="casa-1" value={1200} maxGuests={3} /></AuthProvider>
    </MemoryRouter>
  )
  return userEvent.setup()
}

const checkIn = () => screen.getByLabelText('Llegada')
const checkOut = () => screen.getByLabelText('Salida')
const reserve = () => screen.getByRole('button', { name: 'Reservar' })
const chooseDates = (from, to) => {
  fireEvent.change(checkIn(), { target: { value: day(from) } })
  fireEvent.change(checkOut(), { target: { value: day(to) } })
}
const ready = () => waitFor(() => expect(reserve()).toHaveAttribute('aria-disabled', 'false'))

/** Responde a la reserva y guarda los pedidos recibidos. */
const answerReservation = (resolver) => {
  const requests = []
  server.use(http.post(`${API_URL}/reservation`, async ({ request }) => {
    requests.push({ authorization: request.headers.get('Authorization'), body: await request.json() })
    return resolver()
  }))
  return requests
}

const confirmed = () => HttpResponse.json({
  id: 'reserva-1', propertyId: 'casa-1', checkIn: day(10), checkOut: day(13), nights: 3, guests: 2, total: 3600, status: 'CONFIRMED',
}, { status: 201 })

const reservedDates = (...stays) => http.get(`${API_URL}/property/casa-1/reserved-dates`, () =>
  HttpResponse.json(stays.map(([from, to]) => ({ checkIn: day(from), checkOut: day(to) }))))

describe('reservar', () => {
  it('muestra el total por noches y avisa que no se cobra antes de confirmar', async () => {
    renderCard()
    await ready()

    chooseDates(10, 13)

    expect(screen.getByText('$ 1.200 × 3 noches')).toBeVisible()
    expect(screen.getByText('Total').nextSibling).toHaveTextContent('$ 3.600')
    expect(screen.getByText(/no se cobra nada/)).toBeVisible()
    expect(await seriousViolations()).toEqual([])
  })

  it('envía lo elegido con el token y muestra la confirmación con el enlace a los viajes', async () => {
    signInAs('USER')
    const requests = answerReservation(confirmed)
    const user = renderCard()
    await ready()
    chooseDates(10, 13)
    await user.selectOptions(screen.getByLabelText('Huéspedes'), '2 huéspedes')

    await user.click(reserve())

    const message = await screen.findByText('¡Listo! Tu reserva está confirmada.')
    await waitFor(() => expect(message).toHaveFocus())
    expect(screen.getByText(/3 noches · 2 huéspedes/)).toBeVisible()
    expect(screen.getByText('Total: $ 3.600. Es una demo: no se cobró nada.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ver mis viajes' })).toHaveAttribute('href', '/trips')
    expect(requests).toEqual([{
      authorization: `Bearer ${token}`,
      body: { propertyId: 'casa-1', checkIn: day(10), checkOut: day(13), guests: 2 },
    }])
  })

  it('ofrece hasta la cantidad de camas', async () => {
    renderCard()

    expect(within(screen.getByLabelText('Huéspedes')).getAllByRole('option', { hidden: true }).map(({ textContent }) => textContent))
      .toEqual(['Elegí una opción', '1 huésped', '2 huéspedes', '3 huéspedes'])
  })
})

describe('fechas que no sirven', () => {
  it('pide las fechas que faltan y lleva el foco a la primera', async () => {
    const user = renderCard()
    await ready()

    await user.click(reserve())

    expect(checkIn()).toHaveFocus()
    expect(checkIn()).toHaveAccessibleDescription('Elegí la fecha de llegada.')
    expect(checkOut()).toHaveAccessibleDescription('Elegí la fecha de salida.')
  })

  it('avisa apenas se eligen, sin mostrar un total ni enviar nada', async () => {
    signInAs('USER')
    const requests = answerReservation(confirmed)
    const user = renderCard()
    await ready()

    chooseDates(10, 9)
    expect(checkOut()).toHaveAccessibleDescription('La salida tiene que ser posterior a la llegada.')
    expect(screen.queryByText('Total')).not.toBeInTheDocument()
    await user.click(reserve())

    expect(checkOut()).toHaveFocus()
    expect(requests).toEqual([])
  })

  it('lista las ocupadas y avisa antes de enviar', async () => {
    server.use(reservedDates([5, 8]))
    renderCard()

    expect(within(await screen.findByRole('list', { name: 'Fechas ocupadas' })).getAllByRole('listitem')).toHaveLength(1)
    chooseDates(6, 9)
    expect(checkIn()).toHaveAccessibleDescription(/^Esa noche está ocupada/)

    chooseDates(8, 9)
    expect(checkIn()).toHaveAccessibleDescription('')
    expect(screen.getByText('Total')).toBeVisible()
  })

  it('pide las fechas ocupadas con el token, para que el dueño vea las de su propiedad inactiva', async () => {
    signInAs('USER')
    server.use(http.get(`${API_URL}/property/casa-1/reserved-dates`, ({ request }) =>
      request.headers.get('Authorization') === `Bearer ${token}`
        ? HttpResponse.json([{ checkIn: day(2), checkOut: day(4) }])
        : problem(404)))

    renderCard()

    expect(await screen.findByRole('list', { name: 'Fechas ocupadas' })).toBeInTheDocument()
  })

  it('muestra las fechas ocupadas aunque el token guardado haya vencido', async () => {
    localStorage.setItem('token', 'vencido')
    server.use(http.get(`${API_URL}/property/casa-1/reserved-dates`, ({ request }) =>
      request.headers.has('Authorization') ? problem(401) : HttpResponse.json([{ checkIn: day(2), checkOut: day(4) }])))

    renderCard()

    expect(await screen.findByRole('list', { name: 'Fechas ocupadas' })).toBeInTheDocument()
  })

  it('si no se pueden cargar las ocupadas, lo dice y deja reservar', async () => {
    signInAs('USER')
    server.use(http.get(`${API_URL}/property/casa-1/reserved-dates`, () => problem(500)))
    answerReservation(confirmed)
    const user = renderCard()

    expect(await screen.findByText(/No pudimos cargar las fechas ocupadas/)).toBeVisible()
    await ready()
    chooseDates(10, 13)
    await user.click(reserve())

    expect(await screen.findByText(/reserva está confirmada/)).toBeVisible()
  })
})

describe('errores de la API', () => {
  it.each([
    [400, /Revisá las fechas/],
    [401, /Tu sesión venció/],
    [403, /Tu cuenta no puede reservar/],
    [404, /ya no está publicado/],
    [409, /Alguien reservó esas fechas recién/],
    [500, /Algo salió mal/],
  ])('%i muestra su motivo y no pierde lo elegido', async (status, message) => {
    signInAs('USER')
    answerReservation(() => problem(status))
    const user = renderCard()
    await ready()
    chooseDates(10, 13)
    await user.selectOptions(screen.getByLabelText('Huéspedes'), '3 huéspedes')

    await user.click(reserve())

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(checkIn()).toHaveValue(day(10))
    expect(checkOut()).toHaveValue(day(13))
    expect(screen.getByLabelText('Huéspedes')).toHaveValue('3')
  })

  it('sin conexión también lo explica', async () => {
    signInAs('USER')
    answerReservation(() => HttpResponse.error())
    const user = renderCard()
    await ready()
    chooseDates(10, 13)

    await user.click(reserve())

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectarnos')
  })

  it('un 400 marca el campo que rechazó la API hasta que se cambia', async () => {
    signInAs('USER')
    answerReservation(() => HttpResponse.json({ status: 400, errors: { checkOut: 'admite hasta 30 noches' } }, { status: 400 }))
    const user = renderCard()
    await ready()
    chooseDates(10, 13)

    await user.click(reserve())

    await waitFor(() => expect(checkOut()).toHaveAccessibleDescription('admite hasta 30 noches'))
    await waitFor(() => expect(checkOut()).toHaveFocus())
    fireEvent.change(checkOut(), { target: { value: day(12) } })
    expect(checkOut()).toHaveAccessibleDescription('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('un 409 vuelve a pedir las fechas ocupadas', async () => {
    signInAs('USER')
    answerReservation(() => {
      server.use(reservedDates([11, 12]))
      return problem(409)
    })
    const user = renderCard()
    await ready()
    chooseDates(10, 13)

    await user.click(reserve())

    expect(await screen.findByRole('list', { name: 'Fechas ocupadas' })).toBeVisible()
    expect(checkOut()).toHaveAccessibleDescription(/^Hay noches ocupadas en el medio/)
  })
})

describe('quién puede reservar', () => {
  /** Reserva sin sesión y entra con ese rol desde el diálogo que se abre. */
  const reserveAndLogin = async (role) => {
    server.use(
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ token })),
      profileHandler({ ...ana, role }, token),
    )
    const user = renderCard()
    await ready()
    chooseDates(10, 13)
    await user.click(reserve())

    await screen.findByRole('dialog', { name: 'Iniciar Sesión' })
    await user.type(screen.getByLabelText('Mail'), ana.username)
    await user.type(screen.getByLabelText('Contraseña'), 'Clave1234{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    return user
  }

  it('sin sesión abre el inicio de sesión, conserva lo elegido y después deja reservar', async () => {
    const requests = answerReservation(confirmed)

    const user = await reserveAndLogin('USER')

    // La tarjeta tiene el foco solo mientras se cierra el diálogo: después vuelve al botón que lo abrió.
    await waitFor(() => expect(reserve()).toHaveFocus())
    expect(checkIn()).toHaveValue(day(10))
    expect(checkOut()).toHaveValue(day(13))
    expect(requests).toEqual([])
    await ready()
    await user.click(reserve())
    expect(await screen.findByText(/reserva está confirmada/)).toBeVisible()
  })

  it('si quien entra es ADMIN, ve el aviso y no pierde el foco', async () => {
    await reserveAndLogin('ADMIN')

    expect(screen.getByText('Las cuentas de administrador no pueden reservar.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Reservar' })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('region', { name: 'Reserva' })).toHaveFocus())
  })

  it('el dueño ve un aviso en lugar del botón', async () => {
    signInAs('OWNER')
    server.use(http.get(`${API_URL}/property/user/${ana.id}`, () => HttpResponse.json([{ id: 'casa-1' }])))
    renderCard()

    expect(await screen.findByText('Este alojamiento es tuyo: no podés reservarlo.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Reservar' })).not.toBeInTheDocument()
  })

  it('un OWNER puede reservar una propiedad ajena', async () => {
    signInAs('OWNER')
    server.use(http.get(`${API_URL}/property/user/${ana.id}`, () => HttpResponse.json([{ id: 'otra' }])))
    answerReservation(confirmed)
    const user = renderCard()
    await ready()
    chooseDates(10, 13)

    await user.click(reserve())

    expect(await screen.findByText(/reserva está confirmada/)).toBeVisible()
  })
})
