import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../../context/authContext'
import { API_URL } from '../../services/config'
import { seriousViolations } from '../../test/axe'
import { server } from '../../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../../test/session'
import { NavBar } from '../navbar/NavBar'

const field = (label) => screen.getByLabelText(label)

const renderNavBar = () => {
  render(<MemoryRouter><AuthProvider><NavBar hideSearch /></AuthProvider></MemoryRouter>)
  return userEvent.setup()
}

const submitLogin = async (user) => {
  await user.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))
  await screen.findByRole('dialog')
  await user.type(field('Mail'), ana.username)
  await user.type(field('Contraseña'), 'Clave1234')
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

const submitRegister = async (user) => {
  await user.click(screen.getByRole('button', { name: 'Registrarse' }))
  const dialog = await screen.findByRole('dialog')
  await user.type(field('Mail'), ana.username)
  await user.type(field('Contraseña'), 'Clave1234')
  await user.type(field('Apellido/s'), ana.lastname)
  await user.type(field('Nombre/s'), ana.firstname)
  await user.selectOptions(screen.getByRole('combobox', { name: 'País' }), 'Argentina')
  await user.click([...dialog.querySelectorAll('button')].find((button) => button.textContent === 'Registrarse'))
}

describe('inicio de sesión', () => {
  it('muestra el motivo y deja el diálogo abierto cuando la contraseña es incorrecta', async () => {
    server.use(http.post(`${API_URL}/auth/login`, () => problem(401)))
    const user = renderNavBar()

    await submitLogin(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('El mail o la contraseña no son correctos')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(field('Contraseña')).toHaveValue('Clave1234')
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

  it('muestra en cada campo el motivo de la API y lo saca al corregirlo, sin mover el foco', async () => {
    server.use(http.post(`${API_URL}/auth/register`, () => problem(400, {
      password: 'debe ocupar hasta 72 bytes', firstname: 'es obligatorio', country: 'admite hasta 255 caracteres',
    })))
    const user = renderNavBar()

    await submitRegister(user)

    await waitFor(() => expect(field('Contraseña')).toHaveFocus())
    expect(field('Contraseña')).toHaveAccessibleDescription('debe ocupar hasta 72 bytes')
    expect(field('Nombre/s')).toHaveAccessibleDescription('es obligatorio')
    expect(screen.getByRole('combobox', { name: 'País' })).toHaveAccessibleDescription('admite hasta 255 caracteres')
    expect(field('Mail')).toBeValid()
    expect(await seriousViolations(screen.getByRole('dialog'))).toEqual([])

    await user.type(field('Contraseña'), '5')

    expect(field('Contraseña')).toHaveFocus()
    expect(field('Contraseña')).toBeValid()
    expect(field('Contraseña')).not.toHaveAccessibleDescription()
    expect(field('Nombre/s')).toBeInvalid()
  })

  it('no manda un teléfono que quedó escrito al desmarcar «Soy propietario», aunque esté incompleto', async () => {
    let sent
    server.use(http.post(`${API_URL}/auth/register`, async ({ request }) => {
      sent = await request.json()
      return problem(409)
    }))
    const user = renderNavBar()

    await user.click(screen.getByRole('button', { name: 'Registrarse' }))
    await screen.findByRole('dialog')
    const owner = screen.getByRole('checkbox', { name: 'Soy propietario' })
    await user.click(owner)
    await user.type(field('Teléfono'), '+54 11')
    await user.click(owner)
    await user.type(field('Mail'), ana.username)
    await user.type(field('Contraseña'), 'Clave1234')
    await user.type(field('Apellido/s'), ana.lastname)
    await user.type(field('Nombre/s'), ana.firstname)
    await user.selectOptions(screen.getByRole('combobox', { name: 'País' }), 'Argentina')
    await user.click(screen.getByRole('button', { name: 'Registrarse' }))

    await screen.findByText(/Ya existe una cuenta con ese mail/)
    expect(sent).toMatchObject({ role: 'USER', contact: null })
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

describe('accesibilidad de los formularios', () => {
  it.each(['Iniciar Sesión', 'Registrarse'])('«%s» no tiene fallas graves de axe', async (name) => {
    const user = renderNavBar()

    await user.click(screen.getByRole('button', { name }))
    const dialog = await screen.findByRole('dialog', { name })

    expect(await seriousViolations(dialog)).toEqual([])
  })

  it.each([
    ['Iniciar Sesión', 'Registrate', 'Registrarse'],
    ['Registrarse', 'Iniciar Sesión', 'Iniciar Sesión'],
  ])('«%s» deja el foco en Mail y al cerrar con Escape vuelve al botón, también después de cambiar de formulario', async (name, switchTo, otherName) => {
    const user = renderNavBar()
    const opener = screen.getByRole('button', { name })
    const closeAndExpectFocusOnOpener = async () => {
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      await waitFor(() => expect(opener).toHaveFocus())
    }

    await user.click(opener)
    await screen.findByRole('dialog', { name })
    await waitFor(() => expect(field('Mail')).toHaveFocus())
    await closeAndExpectFocusOnOpener()

    await user.keyboard('{Enter}')
    await screen.findByRole('dialog', { name })
    await waitFor(() => expect(field('Mail')).toHaveFocus())
    await user.click(screen.getByRole('button', { name: switchTo }))
    await screen.findByRole('dialog', { name: otherName })
    await waitFor(() => expect(field('Mail')).toHaveFocus())
    await closeAndExpectFocusOnOpener()
  })

  it('completa el registro de un propietario solo con el teclado, desde el inicio de sesión', async () => {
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

    screen.getByRole('button', { name: 'Iniciar Sesión' }).focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('dialog', { name: 'Iniciar Sesión' })
    // Dialog mueve el foco un cuadro después de abrirse: sin esperarlo, puede pisar el paso siguiente.
    await waitFor(() => expect(field('Mail')).toHaveFocus())
    screen.getByRole('button', { name: 'Registrate' }).focus()
    await user.keyboard('{Enter}')

    await screen.findByRole('dialog', { name: 'Registrarse' })
    await waitFor(() => expect(field('Mail')).toHaveFocus())
    await user.keyboard(ana.username)
    await user.tab()
    await user.keyboard('Clave1234')
    await user.tab()
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(field('Contraseña')).toHaveAttribute('type', 'text')
    await user.tab()
    await user.keyboard(ana.lastname)
    await user.tab()
    await user.keyboard(ana.firstname)
    await user.tab()
    // jsdom no implementa el teclado de las listas nativas.
    expect(screen.getByRole('combobox', { name: 'País' })).toHaveFocus()
    await user.selectOptions(document.activeElement, 'Argentina')
    await user.tab()
    expect(screen.getByRole('checkbox', { name: 'Soy propietario' })).toHaveFocus()
    await user.keyboard(' ')
    await user.tab()
    expect(field('Teléfono')).toHaveFocus()
    await user.keyboard('+54 11 2233-4455{Enter}')

    expect(await screen.findByText('Bienvenido: Ana')).toBeInTheDocument()
    expect(sent).toMatchObject({
      username: ana.username, country: 'Argentina', role: 'OWNER', contact: '+54 11 2233-4455',
    })
  })

  it('anuncia los errores, marca los campos y deja enviar al corregirlos', async () => {
    let requests = 0
    server.use(http.post(`${API_URL}/auth/register`, () => {
      requests += 1
      return problem(409)
    }))
    const user = renderNavBar()

    await user.click(screen.getByRole('button', { name: 'Registrarse' }))
    await screen.findByRole('dialog', { name: 'Registrarse' })
    await user.click(screen.getByRole('checkbox', { name: 'Soy propietario' }))
    await user.click(screen.getByRole('button', { name: 'Registrarse' }))

    expect(screen.getAllByRole('alert').map(({ textContent }) => textContent))
      .toContain('Existen campos incompletos')
    expect(field('Mail')).toBeInvalid()
    expect(field('Mail')).toHaveAccessibleDescription(/Formato de mail inválido/)
    expect(field('Contraseña')).toHaveAccessibleDescription(/Mín. 8 caracteres/)
    expect(field('Teléfono')).toHaveAccessibleDescription(/Número de contacto inválido/)
    expect(screen.getByRole('combobox', { name: 'País' })).toBeInvalid()

    await user.type(field('Mail'), ana.username)
    await user.type(field('Contraseña'), 'Clave1234')
    await user.type(field('Apellido/s'), ana.lastname)
    await user.type(field('Nombre/s'), ana.firstname)
    await user.type(field('Teléfono'), '1122334455')
    await user.selectOptions(screen.getByRole('combobox', { name: 'País' }), 'Argentina')
    await user.click(screen.getByRole('button', { name: 'Registrarse' }))

    expect(await screen.findByText(/Ya existe una cuenta con ese mail/)).toBeVisible()
    expect(requests).toBe(1)
  })
})
