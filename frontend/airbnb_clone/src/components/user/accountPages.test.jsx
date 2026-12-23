import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../../context/authContext'
import { seriousViolations } from '../../test/axe'
import { server } from '../../test/msw/server'
import { ana, profileHandler, tokenFor } from '../../test/session'
import { AccountSettings, TripsContainer } from '.'

describe('cuenta y viajes', () => {
  it('la cuenta no tiene fallas graves de axe', async () => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token))
    render(<MemoryRouter><AuthProvider><AccountSettings /></AuthProvider></MemoryRouter>)

    expect(await screen.findByRole('link', { name: /Información personal/ })).toHaveAttribute('href', '/personal-info')
    expect(await seriousViolations()).toEqual([])
  })

  it('los viajes no piden imágenes a otros sitios y cada «Cancelar» dice qué cancela', async () => {
    const { container } = render(<MemoryRouter><TripsContainer /></MemoryRouter>)

    const images = [...container.querySelectorAll('img')]
    expect(images.length).toBeGreaterThan(0)
    images.forEach((img) => expect(img.getAttribute('src')).not.toMatch(/^https?:/))
    expect(screen.getByRole('button', { name: 'Cancelar Hotel Ritz, París, Francia' })).toBeVisible()
    expect(await seriousViolations()).toEqual([])
  })
})
