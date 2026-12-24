import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { seriousViolations } from '../test/axe'
import { LateScreen } from './LateScreen'

const Screen = () => <h1>Mis viajes</h1>

it('«Reintentar» descarga la pantalla otra vez y conserva el foco', async () => {
  const load = vi.fn(async () => Screen).mockRejectedValueOnce(new TypeError('sin conexión'))
  render(<MemoryRouter><LateScreen load={load} /></MemoryRouter>)

  expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos abrir esta pantalla')
  // El título cambia en un efecto, que puede correr después de que aparece el aviso.
  await waitFor(() => expect(document.title).toBe('No pudimos abrir la pantalla · Clonair'))
  expect(screen.getByRole('button', { name: 'Recargar' })).toBeInTheDocument()
  expect(await seriousViolations()).toEqual([])
  await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }))

  const title = await screen.findByRole('heading', { name: 'Mis viajes' })
  expect(document.activeElement).toContainElement(title)
  expect(document.body).not.toHaveFocus()
})

it('al abrirla de nuevo la pide sin tocar nada', async () => {
  const load = vi.fn(async () => Screen).mockRejectedValueOnce(new TypeError('sin conexión'))
  const { unmount } = render(<MemoryRouter><LateScreen load={load} /></MemoryRouter>)
  await screen.findByRole('alert')

  unmount()
  render(<MemoryRouter><LateScreen load={load} /></MemoryRouter>)

  expect(await screen.findByRole('heading', { name: 'Mis viajes' })).toBeInTheDocument()
})
