import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../../context/authContext'
import { API_URL } from '../../services/config'
import { server } from '../../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../../test/session'
import { NavBar } from '../navbar/NavBar'

// Los campos no tienen etiqueta asociada (T-027): se buscan por su atributo name.
const field = (name) => document.querySelector(`input[name="${name}"]`)

const renderNavBar = () => {
  render(<MemoryRouter><AuthProvider><NavBar hideSearch /></AuthProvider></MemoryRouter>)
  return userEvent.setup()
}

const submitLogin = async (user) => {
  await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))
  await screen.findByRole('dialog')
  await user.type(field('username'), ana.username)
  await user.type(field('password'), 'Clave1234')
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

const submitRegister = async (user) => {
  await user.click(screen.getByRole('button', { name: 'Registrarse' }))
  const dialog = await screen.findByRole('dialog')
  await user.type(field('username'), ana.username)
  await user.type(field('password'), 'Clave1234')
  await user.type(field('lastname'), ana.lastname)
  await user.type(field('firstname'), ana.firstname)
  await user.click(screen.getByRole('combobox'))
  await user.click(await screen.findByText('Argentina'))
  await user.click([...dialog.querySelectorAll('button')].find((button) => button.textContent === 'Registrarse'))
}

describe('inicio de sesión', () => {
  it('muestra el motivo y deja el diálogo abierto cuando la contraseña es incorrecta', async () => {
    server.use(http.post(`${API_URL}/auth/login`, () => problem(401)))
    const user = renderNavBar()

    await submitLogin(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('El mail o la contraseña no son correctos')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(field('password')).toHaveValue('Clave1234')
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('avisa que no hay conexión cuando falla la red', async () => {
    server.use(http.post(`${API_URL}/auth/login`, () => HttpResponse.error()))
    const user = renderNavBar()

    await submitLogin(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectarnos con el servidor')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('cierra el diálogo y saluda al usuario cuando los datos son correctos', async () => {
    const token = tokenFor(ana.username)
    server.use(
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ token })),
      profileHandler(ana, token),
    )
    const user = renderNavBar()

    await submitLogin(user)

    expect(await screen.findByText('Bienvenido: Ana')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(localStorage.getItem('token')).toBe(token)
  })

  it('no deja una sesión a medias cuando no se puede cargar el perfil', async () => {
    server.use(
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ token: tokenFor(ana.username) })),
      http.get(`${API_URL}/user/username/:username`, () => problem(500)),
    )
    const user = renderNavBar()

    await submitLogin(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal')
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('no envía dos veces ni se cierra mientras espera la respuesta', async () => {
    let requests = 0
    server.use(http.post(`${API_URL}/auth/login`, async () => {
      requests += 1
      await delay(100)
      return problem(401)
    }))
    const user = renderNavBar()

    await submitLogin(user)
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    await user.keyboard('{Escape}')

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(requests).toBe(1)
  })
})

describe('registro', () => {
  it('avisa que ya existe una cuenta con ese mail', async () => {
    server.use(http.post(`${API_URL}/auth/register`, () => problem(409)))
    const user = renderNavBar()

    await submitRegister(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe una cuenta con ese mail')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('avisa que hay datos inválidos cuando la API responde 400', async () => {
    server.use(http.post(`${API_URL}/auth/register`, () => problem(400)))
    const user = renderNavBar()

    await submitRegister(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Revisá los datos')
  })

  it('deja la sesión iniciada después de registrarse', async () => {
    const token = tokenFor(ana.username)
    let sent
    server.use(
      http.post(`${API_URL}/auth/register`, async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ token }, { status: 201 })
      }),
      profileHandler(ana, token),
    )
    const user = renderNavBar()

    await submitRegister(user)

    expect(await screen.findByText('Bienvenido: Ana')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent).toMatchObject({ username: ana.username, country: 'Argentina', role: 'USER' })
  })

  it('aclara que la cuenta quedó creada si no se puede iniciar la sesión', async () => {
    server.use(
      http.post(`${API_URL}/auth/register`, () => HttpResponse.json({ token: tokenFor(ana.username) }, { status: 201 })),
      http.get(`${API_URL}/user/username/:username`, () => problem(500)),
    )
    const user = renderNavBar()

    await submitRegister(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu cuenta ya está creada')
  })
})
