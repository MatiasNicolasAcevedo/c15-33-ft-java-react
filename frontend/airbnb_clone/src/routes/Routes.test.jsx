import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from '../services/config'
import { seriousViolations } from '../test/axe'
import { DEFAULT_TITLE } from '../hooks/useTitle'
import { server } from '../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../test/session'
import { openPage, stubNodeAbort } from '../test/openPage'
import { uploadRequired } from '../test/upload'

const screens = {
  '/property-register': () => screen.findByRole('heading', { name: 'Publicar una propiedad' }),
  '/properties': () => screen.findByText('No tenés ninguna propiedad publicada... ¡por ahora!'),
  '/properties-form/casa-1': () => screen.findByText('No encontramos esta propiedad entre las tuyas'),
  '/admin-panel': () => screen.findByRole('heading', { name: 'Panel de administración' }),
  '/account-settings': () => screen.findByText(`Ana, ${ana.username}`),
  '/trips': () => screen.findByText('Todavía no reservaste ningún alojamiento.'),
  '/personal-info': () => screen.findByDisplayValue('Prueba'),
}

const login = () => screen.findByText('Iniciá sesión para ver esta página.')
const onlyOwners = () => screen.findByText('Esta página es solo para propietarios.')
const onlyAdmins = () => screen.findByText('Esta página es solo para administradores.')

const notForAdmins = () => screen.findByText('Las cuentas de administrador no tienen esta página.')

const signInAs = (role) => {
  const user = { ...ana, role }
  const token = tokenFor(user.username)
  localStorage.setItem('token', token)
  server.use(profileHandler(user, token))
}

beforeEach(() => {
  server.use(
    http.get(`${API_URL}/user`, () => HttpResponse.json([])),
    http.get(`${API_URL}/property/user/:id`, () => HttpResponse.json([])),
    http.get(`${API_URL}/reservation/mine`, () => HttpResponse.json([])),
  )
})

describe('acceso a cada pantalla según el rol', () => {
  const allowed = 'accede'
  it.each([
    // ruta, sin sesión, USER, OWNER, ADMIN
    ['/property-register', login, onlyOwners, allowed, onlyOwners],
    ['/properties', login, onlyOwners, allowed, onlyOwners],
    ['/properties-form/casa-1', login, onlyOwners, allowed, onlyOwners],
    ['/admin-panel', login, onlyAdmins, onlyAdmins, allowed],
    ['/account-settings', login, allowed, allowed, allowed],
    ['/personal-info', login, allowed, allowed, allowed],
    ['/trips', login, allowed, allowed, notForAdmins],
  ].flatMap(([path, ...expected]) => ['sin sesión', 'USER', 'OWNER', 'ADMIN']
    .map((role, index) => ({ path, role, expected: expected[index] }))
  ))('$path · $role', async ({ path, role, expected }) => {
    if (role !== 'sin sesión') signInAs(role)

    openPage(path)

    if (expected === allowed) {
      expect(await screens[path]()).toBeInTheDocument()
      expect(screen.queryByText(/^Esta página es solo para|^Las cuentas de administrador|^Iniciá sesión para/)).not.toBeInTheDocument()
    } else {
      expect(await expected()).toBeInTheDocument()
    }
  })

  it.each(['sin sesión', 'USER', 'OWNER', 'ADMIN'])('la home es pública · %s', async (role) => {
    if (role !== 'sin sesión') signInAs(role)

    openPage('/')

    expect(await screen.findByText('Casa de prueba')).toBeInTheDocument()
  })

  it('/test no existe', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    openPage('/test')

    expect(await screen.findByText('No encontramos esta página')).toBeInTheDocument()
  })
})

describe('sesión en una pantalla protegida', () => {
  it('espera a que se restaure la sesión, sin pedir login ni cambiar la URL', async () => {
    const token = tokenFor(ana.username)
    let answer
    localStorage.setItem('token', token)
    server.use(http.get(`${API_URL}/user/username/:username`, async () => {
      await new Promise((resolve) => { answer = resolve })
      return HttpResponse.json({ ...ana, role: 'ADMIN' })
    }))

    openPage('/admin-panel')

    await waitFor(() => expect(answer).toBeDefined())
    expect(screen.getByText('Cargando…')).toBeInTheDocument()
    expect(screen.queryByText(/^Iniciá sesión para/)).not.toBeInTheDocument()
    answer()
    expect(await screens['/admin-panel']()).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin-panel')
  })

  it('después de iniciar sesión desde el aviso muestra la pantalla pedida', async () => {
    const token = tokenFor(ana.username)
    server.use(
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ token })),
      profileHandler(ana, token),
    )
    const user = userEvent.setup()
    openPage('/properties')

    await user.click(await screen.findByRole('button', { name: 'Ingresar' }))
    await screen.findByRole('dialog')
    await user.type(document.querySelector('input[name="username"]'), ana.username)
    await user.type(document.querySelector('input[name="password"]'), 'Clave1234')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screens['/properties']()).toBeInTheDocument()
    await waitFor(() => expect(document.activeElement).toContainElement(screen.getByRole('region', { name: 'Tus propiedades' })))
    expect(document.body).not.toHaveFocus()
    expect(window.location.pathname).toBe('/properties')
  })

  it('no pierde lo escrito en el alta cuando la sesión vence al enviar', async () => {
    signInAs('OWNER')
    server.use(http.post(`${API_URL}/property`, () => problem(401)))
    const user = userEvent.setup()
    openPage('/property-register')
    await screens['/property-register']()
    const photo = new File(['x'], 'casa.jpg', { type: 'image/jpeg' })
    await user.type(screen.getByLabelText('Título'), 'Casa')
    await user.type(screen.getByLabelText('Descripción'), 'Frente al mar')
    await uploadRequired(user, screen.getByLabelText('Fotos'), photo)
    await user.selectOptions(screen.getByLabelText('País'), 'Argentina')
    await user.type(screen.getByLabelText('Ciudad'), 'Mar del Plata')
    await user.selectOptions(screen.getByLabelText('Categoría'), 'Casa')
    await user.selectOptions(screen.getByLabelText('Subcategoría'), 'Playa')
    for (const label of ['Precio por noche (USD)', 'Baños', 'Camas', 'Dormitorios']) {
      await user.type(screen.getByLabelText(label), '1')
    }

    await user.click(screen.getByRole('button', { name: 'Publicar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció')
    expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument()
    expect(screen.getByLabelText('Título')).toHaveValue('Casa')
  })

  it('al cerrar sesión vuelve a la home y la pantalla pide login de nuevo', async () => {
    signInAs('OWNER')
    const user = userEvent.setup()
    const { unmount } = openPage('/properties')
    await screens['/properties']()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(await screen.findByText('Cerrar Sesión'))
    expect(await screen.findByText('Casa de prueba')).toBeInTheDocument()

    unmount()
    openPage('/properties')
    expect(await login()).toBeInTheDocument()
  })
})

it('al abrir una dirección, el encabezado y «Cargando…» se ven mientras se descarga la pantalla', async () => {
  openPage('/property-detail/property-test-1')

  expect(screen.getByRole('banner')).toBeInTheDocument()
  expect(within(screen.getByRole('main')).getByText('Cargando…')).toBeInTheDocument()
  expect(await screen.findByText('Anfitrión: Ana')).toBeInTheDocument()
})

describe('desplazamiento', () => {
  let resizePage

  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback) { this.callback = callback }
      observe(element) { if (element === document.body) resizePage = this.callback }
      unobserve() {}
      disconnect() { if (resizePage === this.callback) resizePage = undefined }
    })
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    return () => {
      vi.unstubAllGlobals()
      stubNodeAbort()
      window.scrollY = 0
    }
  })

  /** Abre el detalle desde la home desplazada 600 px y vuelve atrás. */
  const goToDetailAndBack = async () => {
    openPage('/')
    const card = await screen.findByText('Casa de prueba')
    window.scrollY = 600
    await userEvent.setup().click(card)
    expect(await screen.findByText('Anfitrión: Ana')).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0)
    expect(resizePage).toBeUndefined()

    act(() => window.history.back())
    expect(await screen.findByRole('region', { name: 'Alojamientos' })).toBeInTheDocument()
    await waitFor(() => expect(resizePage).toBeDefined())
    window.scrollTo.mockClear()
  }

  it('el detalle empieza arriba y al volver se recupera la posición cuando llegan los datos', async () => {
    await goToDetailAndBack()

    resizePage()

    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 600)
  })

  it('no mueve la página si la persona ya la está usando', async () => {
    await goToDetailAndBack()

    fireEvent.wheel(document.body)

    expect(resizePage).toBeUndefined()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })
})

it('«Cuenta» no le ofrece a un ADMIN propiedades ni viajes', async () => {
  signInAs('ADMIN')

  openPage('/account-settings')

  expect(await screen.findByText('Administrador')).toBeInTheDocument()
  expect(screen.queryByText('Información de las propiedades')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Mis viajes/ })).not.toBeInTheDocument()
})

it('«Saltar al contenido» recibe el foco con el primer Tab y lleva a main', async () => {
  const user = userEvent.setup()
  openPage('/')
  await screen.findByText('Casa de prueba')

  await user.tab()
  expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveFocus()
  await user.keyboard('{Enter}')

  expect(screen.getByRole('main')).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('link', { name: /Casa de prueba/ })).toHaveFocus()
})

describe('marca', () => {
  it('la home muestra el logo, un pie con el repositorio y no tiene fallas graves de axe', async () => {
    openPage('/')
    await screen.findByText('Casa de prueba')

    expect(screen.getByRole('link', { name: /^Clonair/ })).toHaveAttribute('href', '/')
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByText(/proyecto de portfolio/)).toBeVisible()
    expect(footer.getByRole('link', { name: 'Código en GitHub' }))
      .toHaveAttribute('href', 'https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react')
    expect(footer.getByRole('link', { name: 'Equipo de No Country' })).toBeVisible()
    expect(await seriousViolations()).toEqual([])
  })

  it('el pie también está en la página de error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    openPage('/no-existe')

    expect(await screen.findByRole('contentinfo')).toBeVisible()
    await waitFor(() => expect(document.title).toBe('No encontramos esta página · Clonair'))
  })

  it('el título cambia al pasar de la home a un detalle y al volver', async () => {
    const user = userEvent.setup()
    openPage('/')

    await user.click(await screen.findByRole('link', { name: /Casa de prueba/ }))
    await waitFor(() => expect(document.title).toBe('Casa de prueba · Clonair'))

    await user.click(screen.getByRole('link', { name: /^Clonair/ }))
    await waitFor(() => expect(document.title).toBe(DEFAULT_TITLE))
  })

  it.each([
    ['/property-detail/no-existe', null, 'Alojamiento no encontrado'],
    ['/filtered-properties/Playa', null, 'Alojamientos: Playa'],
    ['/filtered-search?destination=Argentina', null, 'Alojamientos en Argentina'],
    ['/filtered-filters', null, 'Alojamientos filtrados'],
    ['/properties', null, 'Iniciá sesión'],
    ['/admin-panel', 'USER', 'Sin permiso'],
    ['/admin-panel', 'ADMIN', 'Panel de administración'],
    ['/property-register', 'OWNER', 'Publicar una propiedad'],
    ['/properties', 'OWNER', 'Tus propiedades'],
    ['/properties-form/casa-1', 'OWNER', 'Editar propiedad'],
    ['/account-settings', 'OWNER', 'Cuenta'],
    ['/personal-info', 'OWNER', 'Información personal'],
    ['/trips', 'OWNER', 'Mis viajes'],
  ])('título de %s (%s)', async (path, role, title) => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    if (role) signInAs(role)

    openPage(path)

    await waitFor(() => expect(document.title).toBe(`${title} · Clonair`))
  })
})
