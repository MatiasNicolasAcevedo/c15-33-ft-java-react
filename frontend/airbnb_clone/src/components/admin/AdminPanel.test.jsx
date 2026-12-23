import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { AdminPanel } from './AdminPanel'
import { API_URL } from '../../services/config'
import { server } from '../../test/msw/server'
import { ana, problem } from '../../test/session'

it('no deja a la vista las propiedades de otro usuario cuando falla la carga', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const user = userEvent.setup({ pointerEventsCheck: 0 })
  let secondLoadFailed = false
  server.use(
    http.get(`${API_URL}/user`, () => HttpResponse.json([
      ana,
      { ...ana, id: 'user-test-2', username: 'beto@example.test', firstname: 'Beto' },
    ])),
    http.get(`${API_URL}/property/user/${ana.id}`, () =>
      HttpResponse.json([{ id: '1', title: 'Casa de Ana', hostName: 'Ana', active: true }])),
    http.get(`${API_URL}/property/user/user-test-2`, () => {
      secondLoadFailed = true
      return problem(500)
    }),
  )
  render(<AdminPanel />)

  const [openAna, openBeto] = await screen.findAllByRole('button', { name: 'Propiedades' })
  await user.click(openAna)
  expect((await screen.findAllByText('Casa de Ana')).length).toBeGreaterThan(0)
  await user.click(openAna) // el mismo botón cierra el listado
  await user.click(openBeto)

  await waitFor(() => expect(secondLoadFailed).toBe(true))
  await waitFor(() => expect(screen.getAllByText('No hay propiedades registradas').length).toBeGreaterThan(0))
  expect(screen.queryByText('Casa de Ana')).not.toBeInTheDocument()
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
    await user.click(await screen.findByRole('button', { name: 'Propiedades' }))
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
  const beto = { ...ana, id: 'user-test-2', username: 'beto@example.test', firstname: 'Beto' }
  const caro = { ...ana, id: 'user-test-3', username: 'caro@example.test', firstname: 'Caro', role: 'USER' }
  const admin = { ...ana, id: 'user-test-4', username: 'admin@example.test', firstname: 'Admin', role: 'ADMIN' }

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
    const dialog = within(await screen.findByRole('dialog', { name: `¿Eliminar a «${beto.username}»?` }))
    return { user, deleted, dialog }
  }

  it('borra al elegido, no al último de la lista', async () => {
    const { user, deleted, dialog } = await askToDeleteBeto(noContent)

    expect(screen.getAllByRole('dialog', { hidden: true })).toHaveLength(1)
    expect(dialog.getByText(/la cuenta de Beto Prueba, con todas sus propiedades y fotos, las reservas de esas propiedades y sus propios viajes/)).toBeInTheDocument()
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
