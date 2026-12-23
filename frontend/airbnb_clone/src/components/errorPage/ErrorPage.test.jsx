import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seriousViolations } from '../../test/axe'
import { ErrorPage } from './ErrorPage'

const Broken = () => { throw new Error('Detalle interno') }

const openAt = (path) => render(<RouterProvider router={createMemoryRouter(
  [{ path: '/', errorElement: <ErrorPage />, children: [{ path: '/rota', element: <Broken /> }] }],
  { initialEntries: [path] },
)} />)

describe('página de error', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('dice que la página no existe cuando la ruta es desconocida', async () => {
    openAt('/no-existe')

    expect(await screen.findByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Recargar' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a Inicio' })).toHaveAttribute('href', '/')
    expect(await seriousViolations()).toEqual([])
  })

  it('dice que algo falló, sin mostrar el detalle, cuando una pantalla se rompe', async () => {
    openAt('/rota')

    expect(await screen.findByRole('heading', { name: 'Algo salió mal' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeVisible()
    expect(screen.queryByText(/Detalle interno|no encontr/i)).not.toBeInTheDocument()
    expect(await seriousViolations()).toEqual([])
  })

  it('no pide imágenes a otros sitios', async () => {
    const { container } = openAt('/no-existe')
    await screen.findByRole('heading')

    container.querySelectorAll('img').forEach((img) => expect(img.getAttribute('src')).not.toMatch(/^https?:/))
  })
})
