import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { AdminPanel } from './AdminPanel'
import { API_URL } from '../../services/config'
import { findFocusedDialog } from '../../test/dialog'
import { seriousViolations } from '../../test/axe'
import { server } from '../../test/msw/server'
import { ana, problem } from '../../test/session'

const beto = { ...ana, id: 'user-test-2', username: 'beto@example.test', firstname: 'Beto', lastname: 'Gómez', country: 'Spain' }
const caro = { ...ana, id: 'user-test-3', username: 'caro@example.test', firstname: 'Caro', role: 'USER', country: 'AR' }
const admin = { ...ana, id: 'user-test-4', username: 'admin@example.test', firstname: 'Admin', role: 'ADMIN' }

const usersHandler = (...users) => http.get(`${API_URL}/user`, () => HttpResponse.json(users))

const openPropertiesOf = async (user, { username }) =>
  user.click(await screen.findByRole('button', { name: `Propiedades de ${username}` }))

describe('listado de usuarios', () => {
  it('muestra los datos en español, sin identificadores ni fallas graves de axe', async () => {
    server.use(usersHandler(ana, beto, caro, { ...admin, country: null }))
    render(<AdminPanel />)

    const table = within(await screen.findByRole('table', { name: 'Usuarios' }))
    expect(table.getAllByRole('columnheader').map((header) => header.textContent))
      .toEqual(['Usuario', 'Tipo', 'Contacto', 'País', 'Acciones'])
    const row = within(table.getByRole('row', { name: /Caro Prueba/ }))
    expect(row.getByText('Huésped')).toBeVisible()
    expect(row.getByText('Argentina')).toBeVisible()
    expect(row.queryByRole('button', { name: /^Propiedades/ })).not.toBeInTheDocument()
    expect(within(table.getByRole('row', { name: /Beto Gómez/ })).getByText('España')).toBeVisible()
    expect(within(table.getByRole('row', { name: /Admin Prueba/ })).getAllByText('Sin datos')).toHaveLength(2)
    expect(table.getAllByText('Propietario')).toHaveLength(2)
    expect(table.getByText('Administrador')).toBeVisible()
    expect(screen.queryByText(caro.id)).not.toBeInTheDocument()
    expect(await seriousViolations()).toEqual([])
  })

  it.each([
    ['nombre', 'beto', [beto]],
    ['apellido', 'GÓMEZ', [beto]],
    ['nombre y apellido', ' caro prueba ', [caro]],
    ['mail', 'ana.ñandú', [ana]],
  ])('busca por %s en el campo con etiqueta', async (_field, text, expected) => {
    const user = userEvent.setup()
    server.use(usersHandler(ana, beto, caro))
    render(<AdminPanel />)

    await user.type(await screen.findByLabelText('Buscar por nombre o mail'), text)

    expect(screen.getAllByText(/@example\.test$/).map((mail) => mail.textContent))
      .toEqual(expected.map(({ username }) => username))
    expect(screen.getByText('Usuarios: 1 de 3')).toBeVisible()
  })

  it('filtra por tipo de usuario y avisa cuando nadie coincide', async () => {
    const user = userEvent.setup()
    server.use(usersHandler(ana, caro))
    render(<AdminPanel />)

    await user.selectOptions(await screen.findByLabelText('Tipo de usuario'), 'Huésped')
    expect(screen.getByText(caro.username)).toBeVisible()
    expect(screen.queryByText(ana.username)).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Tipo de usuario'), 'Administrador')
    expect(screen.getByText('Ningún usuario coincide con la búsqueda.')).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('muestra un error si falla la carga y permite reintentar', async () => {
    const user = userEvent.setup()
    server.use(http.get(`${API_URL}/user`, () => problem(500), { once: true }), usersHandler(ana))
    render(<AdminPanel />)

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los usuarios')
    expect(await seriousViolations()).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText(ana.username)).toBeVisible()
    expect(screen.getByRole('region', { name: 'Panel de administración' })).toHaveFocus()
  })
})

describe('propiedades de un usuario', () => {
  it('si falla la carga muestra el error, no las de otro usuario, y permite reintentar', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    server.use(
      usersHandler(ana, beto),
      http.get(`${API_URL}/property/user/${ana.id}`, () =>
        HttpResponse.json([{ id: '1', title: 'Casa de Ana', hostName: 'Ana', active: true }])),
      http.get(`${API_URL}/property/user/${beto.id}`, () => problem(500), { once: true }),
      http.get(`${API_URL}/property/user/${beto.id}`, () => HttpResponse.json([])),
    )
    render(<AdminPanel />)

    await openPropertiesOf(user, ana)
    expect(await screen.findByText('Casa de Ana')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cerrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await openPropertiesOf(user, beto)

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar las propiedades')
    expect(screen.queryByText('Casa de Ana')).not.toBeInTheDocument()
    expect(screen.queryByText('No hay propiedades registradas')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('No hay propiedades registradas')).toBeInTheDocument()
  })

  it('distingue las inactivas, no muestra identificadores y tiene un solo botón para cerrar', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    server.use(usersHandler(ana), http.get(`${API_URL}/property/user/${ana.id}`, () => HttpResponse.json([
      { id: 'id-casa', title: 'Casa', active: true }, { id: 'id-depto', title: 'Depto', active: false },
    ])))
    render(<AdminPanel />)

    await openPropertiesOf(user, ana)

    const dialog = await screen.findByRole('dialog', { name: 'Propiedades de Ana Prueba' })
    const items = await within(dialog).findAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['CasaActiva', 'DeptoInactiva'])
    expect(within(dialog).getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent))
      .toEqual(['Borrar propiedad Casa', 'Borrar propiedad Depto', 'Cerrar'])
    expect(await seriousViolations(dialog)).toEqual([])
  })
})

describe('borrado de una propiedad por ADMIN', () => {
  const openList = async (respondDelete) => {
    const deleted = []
    server.use(
      http.get(`${API_URL}/user`, () => HttpResponse.json([ana])),
      http.get(`${API_URL}/property/user/${ana.id}`, () => HttpResponse.json([
        { id: 'casa', title: 'Casa', hostName: 'Ana', active: true },
        { id: 'depto', title: 'Depto', hostName: 'Ana', active: false },
      ])),
      http.delete(`${API_URL}/property/:id`, ({ params }) => {
        deleted.push(params.id)
        return respondDelete()
      }),
    )
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<AdminPanel />)
    await openPropertiesOf(user, ana)
    await user.click(await screen.findByRole('button', { name: 'Borrar propiedad Casa' }))
    await screen.findByRole('dialog', { name: '¿Eliminar «Casa»?' })
    return { user, deleted }
  }

  it('borra la elegida, no otra de la lista, y la quita al confirmarlo la API', async () => {
    const { user, deleted } = await openList(() => new HttpResponse(null, { status: 204 }))

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('Eliminaste «Casa».')).toBeInTheDocument()
    expect(deleted).toEqual(['casa'])
    expect(await screen.findByRole('button', { name: 'Borrar propiedad Depto' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Borrar propiedad Casa' })).not.toBeInTheDocument()
  })

  it('si la API la rechaza muestra el error y la propiedad sigue en la lista', async () => {
    const { user } = await openList(() => problem(403))

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No tenés permiso')
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(await screen.findByRole('button', { name: 'Borrar propiedad Casa' })).toBeInTheDocument()
  })

  it('cancelar no llama a la API', async () => {
    const { user, deleted } = await openList(() => new HttpResponse(null, { status: 204 }))

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(await screen.findByRole('button', { name: 'Borrar propiedad Casa' })).toBeInTheDocument()
    expect(deleted).toEqual([])
  })
})

describe('borrado de un usuario por ADMIN', () => {
  const noContent = () => new HttpResponse(null, { status: 204 })

  /** Abre el panel con cuatro usuarios y pide borrar a Beto, que no es ni el primero ni el último. */
  const askToDeleteBeto = async (respondDelete) => {
    const deleted = []
    server.use(
      http.get(`${API_URL}/user`, () => HttpResponse.json([ana, beto, caro, admin])),
      http.delete(`${API_URL}/user/:id`, ({ params }) => {
        deleted.push(params.id)
        return respondDelete()
      }),
    )
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<AdminPanel />)
    await user.click(await screen.findByRole('button', { name: `Borrar usuario ${beto.username}` }))
    const dialog = within(await findFocusedDialog(`¿Eliminar a «${beto.username}»?`))
    return { user, deleted, dialog }
  }

  it('borra al elegido, no al último de la lista', async () => {
    const { user, deleted, dialog } = await askToDeleteBeto(noContent)

    expect(screen.getAllByRole('dialog', { hidden: true })).toHaveLength(1)
    expect(dialog.getByText(/la cuenta de Beto Gómez, con todas sus propiedades y fotos, las reservas de esas propiedades y sus propios viajes/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(deleted).toEqual([beto.id])
    expect(screen.getByText(`Eliminaste a «${beto.username}».`)).toHaveFocus()
    expect(screen.queryByText(beto.username)).not.toBeInTheDocument()
    expect(screen.getByText(ana.username)).toBeInTheDocument()
    expect(screen.getByText(caro.username)).toBeInTheDocument()
  })

  it.each([
    ['403', () => problem(403), 'No tenés permiso para eliminar usuarios.'],
    ['404', () => problem(404), 'Este usuario ya no existe.'],
    ['red caída', () => HttpResponse.error(), 'No pudimos conectarnos con el servidor.'],
  ])('muestra el motivo y conserva al usuario si falla el borrado (%s)', async (_case, respond, message) => {
    const { user, dialog } = await askToDeleteBeto(respond)

    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent(message)
    await user.click(dialog.getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText(beto.username)).toBeInTheDocument()
    expect(screen.queryByText(/^Eliminaste a/)).not.toBeInTheDocument()
  })

  it('cancelar no llama a la API', async () => {
    const { user, deleted, dialog } = await askToDeleteBeto(noContent)

    await user.click(dialog.getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText(beto.username)).toBeInTheDocument()
    expect(deleted).toEqual([])
  })

  it('no ofrece borrar a otro ADMIN', async () => {
    server.use(http.get(`${API_URL}/user`, () => HttpResponse.json([ana, admin])))
    render(<AdminPanel />)

    expect(await screen.findByRole('button', { name: `Borrar usuario ${ana.username}` })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Borrar usuario ${admin.username}` })).not.toBeInTheDocument()
  })
})
