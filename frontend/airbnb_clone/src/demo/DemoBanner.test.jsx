import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/authContext'
import { login, deleteUser } from '../services/apiRequests'
import { seriousViolations } from '../test/axe'
import { installDemoApi } from './demoApi'
import { DemoBanner } from './DemoBanner'
import { DEMO_PASSWORD } from './seed'

const Path = () => <output aria-label="ruta">{useLocation().pathname}</output>

const renderBanner = () => {
  render(<MemoryRouter><AuthProvider><DemoBanner /></AuthProvider><Path /></MemoryRouter>)
  return userEvent.setup()
}

describe('aviso de la demo online', () => {
  let uninstall
  beforeEach(() => { uninstall = installDemoApi() })
  afterEach(() => uninstall())

  it('aclara que los datos son simulados y enlaza al código', async () => {
    renderBanner()

    expect(screen.getByRole('complementary', { name: 'Demo' }))
      .toHaveTextContent('datos simulados en tu navegador, sin relación con Airbnb. Nada de lo que escribas se envía.')
    expect(screen.getByRole('link', { name: 'Ver el código' })).toHaveAttribute('href', expect.stringContaining('github.com'))
    expect(await seriousViolations()).toEqual([])
  })

  it.each([['Huésped', '/'], ['Anfitrión', '/properties'], ['Administrador', '/admin-panel']])('entra como %s en un clic', async (name, path) => {
    const user = renderBanner()

    await user.click(screen.getByRole('button', { name }))

    expect(await screen.findByRole('button', { name, pressed: true })).toBeVisible()
    expect(screen.getByLabelText('ruta')).toHaveTextContent(path)
  })

  it('avisa si esa cuenta se borró', async () => {
    await login({ username: 'demo-admin@clonair.local', password: DEMO_PASSWORD })
    await deleteUser('demo-guest')
    const user = renderBanner()

    await user.click(screen.getByRole('button', { name: 'Huésped' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Tocá «Reiniciar»')
  })
})

describe('build normal', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('las fotos siempre se piden a la API; solo la demo muestra una foto guardada en el navegador', async () => {
    const photo = 'data:image/jpeg;base64,abc'
    vi.resetModules()
    const normal = await import('../services/config')
    expect(normal.IS_DEMO).toBe(false)
    expect(normal.getImageUrl(photo)).toBe(`${normal.API_URL}/img/${photo}`)

    vi.resetModules()
    vi.stubEnv('MODE', 'demo')
    const demo = await import('../services/config')
    expect(demo.getImageUrl(photo)).toBe(photo)
    expect(demo.getImageUrl('casa-mar.jpg')).toBe(`${demo.API_URL}/img/casa-mar.jpg`)
  })
})
