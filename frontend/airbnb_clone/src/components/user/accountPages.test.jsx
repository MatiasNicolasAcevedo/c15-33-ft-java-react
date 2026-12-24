import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../../context/authContext'
import { seriousViolations } from '../../test/axe'
import { server } from '../../test/msw/server'
import { ana, profileHandler, tokenFor } from '../../test/session'
import { AccountSettings } from '.'

describe('cuenta', () => {
  it('la cuenta no tiene fallas graves de axe', async () => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token))
    render(<MemoryRouter><AuthProvider><AccountSettings /></AuthProvider></MemoryRouter>)

    expect(await screen.findByRole('link', { name: /Información personal/ })).toHaveAttribute('href', '/personal-info')
    expect(screen.getByRole('link', { name: /Mis viajes/ })).toHaveAttribute('href', '/trips')
    expect(await seriousViolations()).toEqual([])
  })

  it.each([['USER', 'Huésped'], ['OWNER', 'Propietario'], ['ADMIN', 'Administrador']])('un %s se lee «%s»', async (role, name) => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler({ ...ana, role }, token))
    render(<MemoryRouter><AuthProvider><AccountSettings /></AuthProvider></MemoryRouter>)

    expect(await screen.findByText(name)).toBeVisible()
  })
})
