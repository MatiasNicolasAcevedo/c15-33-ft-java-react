import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, it, vi } from 'vitest'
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
