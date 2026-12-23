import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PersonalInfoForm } from './PersonalInfoForm'
import { AuthProvider } from '../../../context/authContext'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'
import { ana, profileHandler, tokenFor } from '../../../test/session'

/** Entra por URL: sin estado de navegación. */
const openByUrl = () => render(
  <MemoryRouter initialEntries={['/personal-info']}>
    <AuthProvider><PersonalInfoForm /></AuthProvider>
  </MemoryRouter>
)

describe('Información personal abierta por URL', () => {
  it('muestra los datos del usuario con sesión', async () => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token))

    openByUrl()

    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    expect(await screen.findByDisplayValue('Ana')).toBeVisible()
    expect(screen.getByDisplayValue('Prueba')).toBeVisible()
    expect(screen.getByDisplayValue('Argentina')).toBeVisible()
  })

  it('pide iniciar sesión cuando no hay sesión', async () => {
    openByUrl()

    expect(await screen.findByText('Iniciá sesión para ver tu información.')).toBeVisible()
  })

  it('se puede editar un campo con el teclado, sin perder el foco ni fallas graves de axe', async () => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token))
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const user = userEvent.setup()
    openByUrl()
    const country = await screen.findByRole('textbox', { name: 'País' })
    expect(await seriousViolations()).toEqual([])
    expect(country).toHaveAttribute('readonly')

    screen.getByRole('button', { name: 'Editar País' }).focus()
    await user.keyboard('{Enter}')
    expect(country).toHaveFocus()
    await user.clear(country)
    await user.keyboard('Uruguay')
    screen.getByRole('button', { name: 'Guardar País' }).focus()
    await user.keyboard('{Enter}')

    expect(country).toHaveValue('Uruguay')
    expect(country).toHaveAttribute('readonly')
    expect(country).toHaveFocus()
  })
})
