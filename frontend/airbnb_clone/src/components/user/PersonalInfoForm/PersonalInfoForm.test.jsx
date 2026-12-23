import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PersonalInfoForm } from './PersonalInfoForm'
import { AuthProvider } from '../../../context/authContext'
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
})
