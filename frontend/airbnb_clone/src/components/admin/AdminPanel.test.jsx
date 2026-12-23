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

  it('borra al elegido, no al último de la lista', async () => {
    const deleted = []
    server.use(
      http.get(`${API_URL}/user`, () => HttpResponse.json([ana, beto, caro].filter(({ id }) => !deleted.includes(id)))),
      http.delete(`${API_URL}/user/:id`, ({ params }) => {
        deleted.push(params.id)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<AdminPanel />)

    const row = (await screen.findByText(beto.username)).closest('tr')
    await user.click(within(row).getAllByRole('button').at(-1))
    // Si se abre más de un diálogo, queda arriba el último y los demás se ocultan entre sí.
    await user.click((await screen.findAllByRole('button', { name: /^(Confirm|Eliminar)$/, hidden: true })).at(-1))

    await waitFor(() => expect(deleted).toHaveLength(1))
    expect(deleted).toEqual([beto.id])
  })
})
