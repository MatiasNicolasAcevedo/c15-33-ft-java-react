import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { NavBar } from '../components/navbar/NavBar'
import { AccountSettings } from '../components/user'
import { API_URL } from '../services/config'
import { server } from '../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../test/session'
import { AuthProvider } from './authContext'

const renderApp = (page = null) =>
  render(<MemoryRouter><AuthProvider><NavBar hideSearch />{page}</AuthProvider></MemoryRouter>)

const loginButton = () => screen.queryByRole('button', { name: 'Iniciar Sesión' })

describe('sesión al abrir la app', () => {
  it('recupera al usuario cuando el token guardado sigue siendo válido', async () => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token))

    renderApp()

    expect(await screen.findByText('Bienvenido: Ana')).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBe(token)
  })

  it('borra el token cuando la API lo rechaza', async () => {
    localStorage.setItem('token', tokenFor(ana.username))
    server.use(http.get(`${API_URL}/user/username/:username`, () => problem(401)))

    renderApp()

    await waitFor(() => expect(localStorage.getItem('token')).toBeNull())
    expect(loginButton()).toBeInTheDocument()
  })

  it('borra un token que no se puede leer, sin llamar a la API', async () => {
    localStorage.setItem('token', 'no-es-un-jwt')

    renderApp()

    await waitFor(() => expect(localStorage.getItem('token')).toBeNull())
    expect(loginButton()).toBeInTheDocument()
  })

  it('conserva el token cuando la API está caída', async () => {
    const token = tokenFor(ana.username)
    let requested = false
    localStorage.setItem('token', token)
    server.use(http.get(`${API_URL}/user/username/:username`, () => {
      requested = true
      return HttpResponse.error()
    }))

    renderApp(<AccountSettings />)

    expect(await screen.findByText('Iniciá sesión para ver tu cuenta.')).toBeInTheDocument()
    expect(requested).toBe(true)
    expect(localStorage.getItem('token')).toBe(token)
  })

  it('no pisa una sesión nueva con la respuesta tardía de la anterior', async () => {
    const oldToken = tokenFor(ana.username, 'vieja')
    const newToken = tokenFor(ana.username, 'nueva')
    let rejectOld
    localStorage.setItem('token', oldToken)
    server.use(
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ token: newToken })),
      http.get(`${API_URL}/user/username/:username`, async ({ request }) => {
        if (request.headers.get('Authorization') === `Bearer ${newToken}`) return HttpResponse.json(ana)
        await new Promise((resolve) => { rejectOld = resolve })
        return problem(401)
      }),
    )
    const user = userEvent.setup()
    renderApp()

    await user.click(loginButton())
    await screen.findByRole('dialog')
    await user.type(document.querySelector('input[name="username"]'), ana.username)
    await user.type(document.querySelector('input[name="password"]'), 'Clave1234')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    await screen.findByText('Bienvenido: Ana')
    rejectOld()
    await new Promise((resolve) => { setTimeout(resolve, 50) })

    expect(localStorage.getItem('token')).toBe(newToken)
    expect(screen.getByText('Bienvenido: Ana')).toBeInTheDocument()
  })

  it('ignora el perfil de la sesión anterior si llega después de iniciar otra', async () => {
    const eva = { ...ana, id: 'user-test-2', username: 'eva@example.test', firstname: 'Eva' }
    const anaToken = tokenFor(ana.username)
    const evaToken = tokenFor(eva.username)
    let answerOld
    let oldAnswered = false
    localStorage.setItem('token', anaToken)
    server.use(
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ token: evaToken })),
      http.get(`${API_URL}/user/username/:username`, async ({ params }) => {
        if (params.username === eva.username) return HttpResponse.json(eva)
        await new Promise((resolve) => { answerOld = resolve })
        oldAnswered = true
        return HttpResponse.json(ana)
      }),
    )
    const user = userEvent.setup()
    renderApp()

    await user.click(loginButton())
    await screen.findByRole('dialog')
    await user.type(document.querySelector('input[name="username"]'), eva.username)
    await user.type(document.querySelector('input[name="password"]'), 'Clave1234')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    await screen.findByText('Bienvenido: Eva')
    answerOld()
    await waitFor(() => expect(oldAnswered).toBe(true))
    await new Promise((resolve) => { setTimeout(resolve, 50) })

    expect(screen.getByText('Bienvenido: Eva')).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBe(evaToken)
  })

  it('muestra «Cuenta» al recargarla con la sesión iniciada', async () => {
    const token = tokenFor(ana.username)
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token))

    renderApp(<AccountSettings />)

    expect(await screen.findByText(`Ana, ${ana.username}`)).toBeInTheDocument()
  })
})
