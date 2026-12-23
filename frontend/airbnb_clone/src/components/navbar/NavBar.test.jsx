import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NavBarFilters } from './NavBarFilters'
import { AuthProvider } from '../../context/authContext'
import { API_URL } from '../../services/config'
import { seriousViolations } from '../../test/axe'
import { server } from '../../test/msw/server'
import { ana, profileHandler, tokenFor } from '../../test/session'
import { Header } from '../header/Header'

const Path = () => <output aria-label="ruta">{useLocation().pathname}</output>

const renderHeader = () => {
  render(<MemoryRouter><AuthProvider><Header /></AuthProvider><Path /></MemoryRouter>)
  return userEvent.setup()
}

const renderWithSession = () => {
  const token = tokenFor(ana.username)
  localStorage.setItem('token', token)
  server.use(profileHandler(ana, token))
  return renderHeader()
}

describe('barra de navegación', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  it('no tiene fallas graves de axe, tampoco con la búsqueda abierta', async () => {
    const user = renderHeader()

    expect(screen.getByRole('link', { name: 'Clonair, ir al inicio' })).toHaveAttribute('href', '/')
    expect(await seriousViolations()).toEqual([])

    await user.click(screen.getByRole('button', { name: /País de Destino/ }))

    expect(screen.getByRole('combobox', { name: 'País de destino' })).toBeVisible()
    expect(await seriousViolations()).toEqual([])
  })

  it('no falla si el navegador avisa un cambio de tamaño cuando la barra ya no está', () => {
    // React vacía la referencia antes de desconectar el observador: el aviso puede llegar en el medio.
    let notifyResize
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback) { notifyResize = callback }
      observe() {}
      disconnect() {}
    })
    const { unmount } = render(<MemoryRouter><NavBarFilters /></MemoryRouter>)
    vi.unstubAllGlobals()

    unmount()

    expect(notifyResize).not.toThrow()
  })

  it('no oculta «Registrarse» en celular', () => {
    renderHeader()

    // jsdom no aplica Tailwind: se mira la clase que lo ocultaba en pantallas chicas.
    expect(screen.getByRole('button', { name: 'Registrarse' })).not.toHaveClass('hidden')
  })

  it('permite elegir huéspedes y buscar solo con el teclado', async () => {
    const user = renderHeader()

    screen.getByRole('button', { name: /País de Destino/ }).focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('option', { name: 'Argentina' })
    await user.selectOptions(screen.getByRole('combobox', { name: 'País de destino' }), 'Argentina')
    await user.tab()
    await user.keyboard('{Enter}')
    screen.getByRole('button', { name: 'Más adultos' }).focus()
    await user.keyboard('{Enter}')

    expect(screen.getByRole('button', { name: /2 adultos/ })).toHaveAttribute('aria-expanded', 'true')
    screen.getByRole('button', { name: 'Buscar' }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('ruta')).toHaveTextContent('/filtered-search')
  })

  it('el menú tiene sus opciones como hijas directas y se recorre con el teclado', async () => {
    const user = renderWithSession()

    ;(await screen.findByRole('button', { name: 'Menu' })).focus()
    await user.keyboard('{Enter}')
    const menu = await screen.findByRole('menu')

    expect(screen.getAllByRole('menuitem').map((item) => item.textContent))
      .toEqual(['Registrar una Propiedad', 'Mis viajes', 'Cuenta', 'Cerrar Sesión'])
    expect(await seriousViolations(menu)).toEqual([])

    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Registrar una Propiedad' })).toHaveFocus())
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Mis viajes' })).toHaveFocus())
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Cuenta' })).toHaveFocus())
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('ruta')).toHaveTextContent('/account-settings')
  })

  it('cierra la sesión desde el menú', async () => {
    const user = renderWithSession()

    await user.click(await screen.findByRole('button', { name: 'Menu' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Cerrar Sesión' }))

    expect(await screen.findByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('los filtros no tienen fallas graves de axe', async () => {
    const user = renderHeader()

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Filtros' })

    expect(await seriousViolations(dialog)).toEqual([])
    const house = screen.getByRole('button', { name: 'Casa' })
    await user.click(house)
    expect(house).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('radiogroup', { name: 'Camas' })).toBeInTheDocument()
  })
})

describe('foco al entrar', () => {
  it('pasa al menú después de iniciar sesión', async () => {
    const token = tokenFor(ana.username)
    server.use(http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ token })), profileHandler(ana, token))
    const user = renderHeader()

    await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))
    await user.type(await screen.findByLabelText('Mail'), ana.username)
    await user.type(screen.getByLabelText('Contraseña'), 'Clave1234{Enter}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus())
  })
})
