import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PersonalInfoForm } from './PersonalInfoForm'
import { NavBar } from '../../navbar/NavBar'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../../../test/session'

/** Entra por URL: sin estado de navegación. */
const openByUrl = () => render(
  <MemoryRouter initialEntries={['/personal-info']}>
    <AuthProvider><NavBar hideSearch /><PersonalInfoForm /></AuthProvider>
  </MemoryRouter>
)

const openAs = async (profile) => {
  const token = tokenFor(profile.username)
  localStorage.setItem('token', token)
  server.use(profileHandler(profile, token))
  openByUrl()
  await screen.findByLabelText('Nombre')
  return { user: userEvent.setup(), token }
}

/** PUT /user/{id}: guarda los pedidos recibidos y responde como la API. */
const saveHandler = (requests, respond = (body) => HttpResponse.json({ ...ana, ...body })) =>
  http.put(`${API_URL}/user/:id`, async ({ params, request }) => {
    const body = await request.json()
    requests.push({ id: params.id, authorization: request.headers.get('Authorization'), body })
    return respond(body)
  })

const save = (user) => user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
const retype = async (user, label, text) => {
  await user.clear(screen.getByLabelText(label))
  await user.type(screen.getByLabelText(label), text)
}

describe('Información personal abierta por URL', () => {
  it('muestra los datos del usuario con sesión, sin fallas graves de axe', async () => {
    await openAs({ ...ana, contact: '11 5555 1234', description: 'Hola' })

    expect(screen.getByLabelText('Nombre')).toHaveValue('Ana')
    expect(screen.getByLabelText('Apellido')).toHaveValue('Prueba')
    expect(screen.getByLabelText('País')).toHaveValue('Argentina')
    expect(screen.getByLabelText('Teléfono (opcional)')).toHaveValue('11 5555 1234')
    expect(screen.getByLabelText('Sobre vos (opcional)')).toHaveValue('Hola')
    expect(await seriousViolations()).toEqual([])
  })

  it('pide iniciar sesión cuando no hay sesión', async () => {
    openByUrl()

    expect(await screen.findByText('Iniciá sesión para ver tu información.')).toBeVisible()
  })
})

describe('editar el perfil', () => {
  it('guarda los cambios, avisa y actualiza el saludo sin recargar', async () => {
    const requests = []
    const { user, token } = await openAs(ana)
    server.use(saveHandler(requests))

    await retype(user, 'Nombre', '  Anita ')
    await user.selectOptions(screen.getByLabelText('País'), 'Uruguay')
    await user.type(screen.getByLabelText('Teléfono (opcional)'), '+598 99 123')
    await save(user)

    expect(await screen.findByText('Guardamos los cambios.')).toBeVisible()
    expect(screen.getByText('Bienvenido: Anita')).toBeVisible()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Anita')
    expect(requests).toEqual([{
      id: ana.id,
      authorization: `Bearer ${token}`,
      body: { firstname: 'Anita', lastname: 'Prueba', country: 'Uruguay', contact: '+598 99 123', description: null },
    }])
  })

  it('un país guardado como código se ve con su nombre y se puede guardar', async () => {
    const requests = []
    const { user } = await openAs({ ...ana, country: 'AR' })
    server.use(saveHandler(requests))

    expect(screen.getByLabelText('País')).toHaveValue('Argentina')
    await save(user)

    expect(await screen.findByText('Guardamos los cambios.')).toBeVisible()
    expect(requests[0].body.country).toBe('Argentina')
  })

  it('conserva un país guardado que no está en la lista', async () => {
    await openAs({ ...ana, country: 'Atlántida' })

    expect(screen.getByLabelText('País')).toHaveValue('Atlántida')
  })

  it('marca los campos obligatorios vacíos sin llamar a la API', async () => {
    const requests = []
    const { user } = await openAs({ ...ana, country: null })
    server.use(saveHandler(requests))

    await retype(user, 'Apellido', '   ')
    await save(user)

    expect(screen.getByLabelText('Apellido')).toHaveAccessibleDescription('es obligatorio')
    expect(screen.getByLabelText('Apellido')).toHaveFocus()
    expect(screen.getByLabelText('País')).toHaveAccessibleDescription('es obligatorio')
    expect(screen.getByLabelText('Nombre')).toBeValid()
    expect(await seriousViolations()).toEqual([])
    expect(requests).toEqual([])
  })

  it('muestra en cada campo el motivo de la API y conserva lo escrito', async () => {
    const { user } = await openAs(ana)
    server.use(saveHandler([], () => HttpResponse.json(
      { status: 400, detail: 'Hay datos inválidos', errors: { contact: 'admite hasta 30 caracteres' } },
      { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
    )))

    await retype(user, 'Nombre', 'Anita')
    await user.type(screen.getByLabelText('Teléfono (opcional)'), '123')
    await save(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Hay algún dato inválido')
    expect(screen.getByLabelText('Teléfono (opcional)')).toHaveAccessibleDescription('admite hasta 30 caracteres')
    expect(screen.getByLabelText('Teléfono (opcional)')).toHaveFocus()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Anita')
    expect(screen.getByText('Bienvenido: Ana')).toBeVisible()
  })

  it('si la API falla, avisa, conserva lo escrito y deja reintentar', async () => {
    const { user } = await openAs(ana)
    server.use(saveHandler([], () => problem(500)))

    await retype(user, 'Nombre', 'Anita')
    await save(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal de nuestro lado')
    expect(screen.getByLabelText('Nombre')).toHaveValue('Anita')

    server.use(saveHandler([]))
    await save(user)

    expect(await screen.findByText('Guardamos los cambios.')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('si la sesión venció, la cierra y conserva lo escrito', async () => {
    const { user } = await openAs(ana)
    server.use(saveHandler([], () => problem(401)))

    await retype(user, 'Nombre', 'Anita')
    await save(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció')
    expect(screen.getByLabelText('Nombre')).toHaveValue('Anita')
    expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeVisible()
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('no manda dos veces el mismo cambio ni reabre una sesión cerrada mientras guardaba', async () => {
    const requests = []
    const { user } = await openAs(ana)
    server.use(saveHandler(requests, async (body) => {
      await delay(300)
      return HttpResponse.json({ ...ana, ...body })
    }))

    await save(user)
    await user.click(await screen.findByRole('button', { name: 'Guardando…' }))
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(await screen.findByText('Cerrar Sesión'))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar cambios', hidden: true })).toBeInTheDocument())
    expect(requests).toHaveLength(1)
    expect(screen.queryByText(/Bienvenido/)).not.toBeInTheDocument()
  })
})
