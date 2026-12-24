import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PropertiesUpdateForm } from './PropertiesUpdateForm'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'
import { privatePhotoHandler } from '../../../test/photos'
import { ana, problem, profileHandler, tokenFor } from '../../../test/session'
import { uploadRequired } from '../../../test/upload'
import { NavBar } from '../../navbar/NavBar'

const token = tokenFor(ana.username)

const stored = {
  id: 'casa-1',
  title: 'Casa',
  hostName: 'Ana',
  category: 'GUEST_HOUSE',
  subCategory: 'BEACH',
  description: 'Alojamiento ficticio para tests',
  value: 120,
  active: true,
  imageIds: ['foto-vieja'],
  location: { id: 'location-1', country: 'Argentina', city: 'Mar del Plata' },
  bathroom: 1,
  bed: 8,
  bedroom: 3,
  services: ['WIFI', 'PARKING_LOT'],
}

const ownProperties = (...answers) => answers.map((properties, index) =>
  http.get(`${API_URL}/property/user/${ana.id}`, () => HttpResponse.json(properties), { once: index < answers.length - 1 }))

const putHandler = (respond) => http.put(`${API_URL}/property/casa-1`, ({ request }) =>
  request.headers.get('Authorization') === `Bearer ${token}` ? respond() : problem(401))

const photo = (name) => new File(['x'], name, { type: 'image/jpeg' })

const ok = () => new HttpResponse(null, { status: 200 })

const renderPage = (id = 'casa-1') => render(
  <MemoryRouter initialEntries={[`/properties-form/${id}`]}>
    <AuthProvider>
      <NavBar hideSearch />
      <Routes><Route path="/properties-form/:id" element={<PropertiesUpdateForm />} /></Routes>
    </AuthProvider>
  </MemoryRouter>
)

/** Entra por URL, con la sesión guardada en el navegador. Devuelve los FormData enviados con PUT. */
const openAsOwner = (...handlers) => {
  localStorage.setItem('token', token)
  server.use(profileHandler(ana, token), ...handlers)
  // Se mira el pedido en fetch: MSW no puede leer el FormData de jsdom.
  const fetch = vi.spyOn(globalThis, 'fetch')
  renderPage()
  return () => fetch.mock.calls.filter(([, options]) => options?.method === 'PUT').map(([, { body }]) => body)
}

const fill = async (user, label, value) => {
  const input = await screen.findByLabelText(label)
  await user.clear(input)
  await user.type(input, value)
}

const save = (user) => user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

describe('editar una propiedad', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  it('muestra los datos guardados', async () => {
    openAsOwner(...ownProperties([stored]))

    expect(await screen.findByLabelText('Título')).toHaveValue('Casa')
    expect(screen.getByLabelText('Descripción')).toHaveValue('Alojamiento ficticio para tests')
    expect(screen.getByLabelText('Precio por noche (USD)')).toHaveValue(120)
    expect(screen.getByLabelText('País')).toHaveDisplayValue('Argentina')
    expect(screen.getByLabelText('Ciudad')).toHaveValue('Mar del Plata')
    expect(screen.getByLabelText('Categoría')).toHaveDisplayValue('Casa de huéspedes')
    expect(screen.getByLabelText('Subcategoría')).toHaveDisplayValue('Playa')
    expect(screen.getByLabelText('Camas')).toHaveValue(8)
    expect(screen.getAllByRole('checkbox', { checked: true }).map((box) => box.labels[0].textContent))
      .toEqual(['Wi-Fi', 'Estacionamiento', 'Publicada: la ven todos. Si la desmarcás, solo la ves vos.'])
    expect(screen.getByRole('img', { name: 'Foto actual 1' })).toHaveAttribute('src', `${API_URL}/img/foto-vieja`)
  })

  it('muestra las fotos actuales de una propiedad inactiva', async () => {
    openAsOwner(...ownProperties([{ ...stored, active: false }]), privatePhotoHandler(token))

    const photo = await screen.findByRole('img', { name: 'Foto actual 1' })
    await waitFor(() => expect(photo).toHaveAttribute('src', expect.stringMatching(/^blob:/)))
  })

  it('si los datos nuevos llegan antes de que se redibuje la pantalla, igual muestra el formulario con ellos', async () => {
    const user = userEvent.setup()
    openAsOwner(...ownProperties([stored]))
    await fill(user, 'Título', 'Casa editada')
    await user.upload(screen.getByLabelText('Agregar fotos'), photo('nueva.jpg'))
    // user-event deja puesto el último evento y React dibujaría enseguida; en un navegador, a esa altura ya no hay ninguno.
    vi.spyOn(window, 'event', 'get').mockReturnValue(undefined)
    // Sin red de por medio, como en la demo: todo se resuelve antes del próximo dibujo.
    const saved = { ...stored, title: 'Casa editada', imageIds: ['foto-vieja', 'foto-nueva'] }
    globalThis.fetch.mockImplementation(async (_url, options) => (
      { ok: true, status: 200, json: async () => (options?.method === 'PUT' ? null : [saved]) }))

    await save(user)

    expect(await screen.findByText('Guardamos los cambios.')).toBeVisible()
    expect(await screen.findByRole('button', { name: 'Guardar cambios' })).toHaveAttribute('aria-disabled', 'false')
    expect(screen.getAllByRole('img', { name: /^Foto/ }).map((image) => image.alt)).toEqual(['Foto actual 1', 'Foto actual 2'])
  })

  it('«Guardar cambios» manda todos los campos con PUT y muestra lo que quedó guardado', async () => {
    const user = userEvent.setup()
    const sent = openAsOwner(
      ...ownProperties([stored], [{ ...stored, value: 95.5, imageIds: ['foto-nueva'] }]), putHandler(ok))

    await fill(user, 'Precio por noche (USD)', '95.5')
    await user.click(screen.getByLabelText('Cocina'))
    await user.click(screen.getByLabelText('Wi-Fi'))
    await user.click(screen.getByLabelText(/^Publicada/))
    await user.upload(screen.getByLabelText('Agregar fotos'), photo('nueva.jpg'))
    expect(screen.getByText(/^Al guardar quedan 2 de hasta 10 fotos/)).toBeVisible()
    await save(user)

    expect(await screen.findByText('Guardamos los cambios.')).toHaveFocus()
    expect(await screen.findByRole('img', { name: 'Foto actual 1' })).toHaveAttribute('src', `${API_URL}/img/foto-nueva`)
    expect(screen.getByLabelText('Precio por noche (USD)')).toHaveValue(95.5)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(sent()).toHaveLength(1)
    const { images, ...fields } = Object.fromEntries(sent()[0])
    expect(images.name).toBe('nueva.jpg')
    expect(fields).toEqual({
      title: 'Casa',
      description: 'Alojamiento ficticio para tests',
      value: '95.5',
      country: 'Argentina',
      city: 'Mar del Plata',
      category: 'guest_house',
      subCategory: 'beach',
      bathroom: '1',
      bed: '8',
      bedroom: '3',
      services: 'parking_lot,kitchen',
      keptImageIds: 'foto-vieja',
      newImagePositions: '1',
      active: 'false',
    })
  })

  it('no manda fotos si no se eligió ninguna y conserva un país que no está en la lista', async () => {
    const user = userEvent.setup()
    const legacy = { ...stored, location: { ...stored.location, country: 'AR' } }
    const sent = openAsOwner(...ownProperties([legacy]), putHandler(ok))

    await fill(user, 'Título', 'Casa nueva')
    await save(user)

    await screen.findByText('Guardamos los cambios.')
    expect(sent()[0].has('images')).toBe(false)
    expect(sent()[0].getAll('keptImageIds')).toEqual(['foto-vieja'])
    expect(sent()[0].get('country')).toBe('AR')
  })

  it('quita una sola foto, deja arrepentirse y agrega otra sin tocar las demás', async () => {
    const user = userEvent.setup()
    const sent = openAsOwner(...ownProperties([{ ...stored, imageIds: ['a', 'b', 'c'] }]), putHandler(ok))

    await user.click(await screen.findByRole('button', { name: 'Quitar foto 1' }))
    expect(screen.getByRole('button', { name: 'Conservar foto 1' })).toHaveFocus()
    expect(screen.getByRole('img', { name: 'Foto actual 1, se quita al guardar' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Conservar foto 1' }))
    await user.click(screen.getByRole('button', { name: 'Quitar foto 2' }))
    await user.upload(screen.getByLabelText('Agregar fotos'), photo('nueva.jpg'))
    expect(screen.getByText(/^Al guardar quedan 3 de hasta 10 fotos/)).toBeVisible()
    expect(await seriousViolations()).toEqual([])
    await save(user)

    await screen.findByText('Guardamos los cambios.')
    expect(sent()[0].getAll('keptImageIds')).toEqual(['a', 'c'])
    expect(sent()[0].getAll('images').map(({ name }) => name)).toEqual(['nueva.jpg'])
  })

  /** Texto alternativo y dirección de cada foto, en el orden en que se ven. */
  const shownPhotos = () => within(screen.getByRole('list', { name: 'Fotos en orden' })).getAllByRole('img')
    .map((image) => [image.alt, image.getAttribute('src').split('/').at(-1)])

  it('ordena con el teclado, sin perder el foco, y elige una foto nueva como portada', async () => {
    const user = userEvent.setup()
    const sent = openAsOwner(...ownProperties([{ ...stored, imageIds: ['a', 'b', 'c'] }]), putHandler(ok))

    const forward = await screen.findByRole('button', { name: 'Mover foto 1 después' })
    forward.focus()
    await user.keyboard('{Enter}')
    expect(shownPhotos()).toEqual([['Foto actual 1', 'b'], ['Foto actual 2', 'a'], ['Foto actual 3', 'c']])
    expect(screen.getByRole('button', { name: 'Mover foto 2 después' })).toHaveFocus()
    expect(screen.getByText('La foto 1 pasó al lugar 2 de 3.')).toBeInTheDocument()
    await user.keyboard(' ')
    expect(shownPhotos().map(([, id]) => id)).toEqual(['b', 'c', 'a'])
    // En la punta el botón no hace nada, pero conserva el foco.
    expect(forward).toHaveFocus()
    expect(forward).toHaveAttribute('aria-disabled', 'true')
    await user.keyboard('{Enter}')
    expect(shownPhotos().map(([, id]) => id)).toEqual(['b', 'c', 'a'])

    await user.upload(screen.getByLabelText('Agregar fotos'), [photo('x.jpg'), photo('y.jpg')])
    expect(await screen.findByRole('img', { name: 'Foto nueva 5' })).toHaveAttribute('src', expect.stringMatching(/^blob:/))
    await user.click(screen.getByRole('button', { name: 'Usar como portada: foto 5' }))
    expect(screen.getByRole('button', { name: 'Portada: foto 1' })).toHaveFocus()
    expect(screen.getByText('La foto 5 es ahora la portada.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Mover foto 5 antes' }))
    expect(shownPhotos().map(([name]) => name))
      .toEqual(['Foto nueva 1', 'Foto actual 2', 'Foto actual 3', 'Foto nueva 4', 'Foto actual 5'])
    expect(await seriousViolations()).toEqual([])
    await save(user)

    await screen.findByText('Guardamos los cambios.')
    expect(sent()[0].getAll('keptImageIds')).toEqual(['b', 'c', 'a'])
    expect(sent()[0].getAll('images').map(({ name }) => name)).toEqual(['y.jpg', 'x.jpg'])
    expect(sent()[0].getAll('newImagePositions')).toEqual(['0', '3'])
  })

  it('una foto quitada no ocupa lugar: la portada es la primera que queda, y mover la saltea', async () => {
    const user = userEvent.setup()
    const sent = openAsOwner(...ownProperties([{ ...stored, imageIds: ['a', 'b', 'c'] }]), putHandler(ok))

    await user.click(await screen.findByRole('button', { name: 'Quitar foto 2' }))
    await user.click(screen.getByRole('button', { name: 'Mover foto 3 antes' }))
    expect(screen.getByRole('button', { name: 'Portada: foto 1' })).toBeInTheDocument()
    expect(shownPhotos()).toEqual(
      [['Foto actual 1', 'c'], ['Foto actual 2', 'a'], ['Foto actual 3, se quita al guardar', 'b']])
    await user.click(screen.getByRole('button', { name: 'Quitar foto 1' }))
    expect(screen.getByRole('button', { name: 'Portada: foto 2' })).toBeInTheDocument()
    await save(user)

    await screen.findByText('Guardamos los cambios.')
    expect(sent()[0].getAll('keptImageIds')).toEqual(['a'])
  })

  it('sin ninguna foto no llama a la API, y con una nueva manda que no se conserva ninguna', async () => {
    const user = userEvent.setup()
    const sent = openAsOwner(...ownProperties([stored]), putHandler(ok))

    await user.click(await screen.findByRole('button', { name: 'Quitar foto 1' }))
    await save(user)
    expect(screen.getByLabelText('Agregar fotos')).toBeInvalid()
    expect(sent()).toEqual([])

    await uploadRequired(user, screen.getByLabelText('Agregar fotos'), photo('nueva.jpg'))
    await save(user)

    await screen.findByText('Guardamos los cambios.')
    expect(sent()[0].getAll('keptImageIds')).toEqual([''])
  })

  it('cuenta juntas las fotos que quedan y las nuevas: con más de 10 avisa sin llamar a la API', async () => {
    const user = userEvent.setup()
    const imageIds = Array.from({ length: 10 }, (_, index) => `foto-${index}`)
    const sent = openAsOwner(...ownProperties([{ ...stored, imageIds }]), putHandler(ok))

    await user.upload(await screen.findByLabelText('Agregar fotos'), photo('nueva.jpg'))
    await save(user)

    expect(screen.getByLabelText('Agregar fotos')).toHaveAccessibleDescription(/^admite hasta 10 fotos y hay 11/)
    expect(sent()).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Quitar foto 10' }))
    await save(user)

    await screen.findByText('Guardamos los cambios.')
    expect(sent()).toHaveLength(1)
  })

  it('muestra en el campo el motivo de la API y le pasa el foco', async () => {
    const user = userEvent.setup()
    openAsOwner(...ownProperties([stored]), putHandler(() => problem(400, { title: 'es obligatorio' })))

    await fill(user, 'Título', '   ')
    await save(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Revisá los campos marcados.')
    expect(screen.getByLabelText('Título')).toHaveAccessibleDescription('es obligatorio')
    expect(screen.getByLabelText('Título')).toHaveFocus()
  })

  it('un error solo en los servicios también recibe el foco', async () => {
    const user = userEvent.setup()
    openAsOwner(...ownProperties([stored]), putHandler(() => problem(400, { services: 'tiene un valor desconocido' })))

    await screen.findByLabelText('Título')
    await save(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Revisá los campos marcados.')
    expect(screen.getByRole('group', { name: 'Servicios disponibles' })).toHaveAccessibleDescription('tiene un valor desconocido')
    expect(screen.getByLabelText('Wi-Fi')).toHaveFocus()
    expect(await seriousViolations()).toEqual([])
  })

  describe('si una foto se borró desde otra pestaña', () => {
    const reason = 'alguna de las fotos que querés conservar ya no está'
    const withPhotos = (...imageIds) => [{ ...stored, imageIds }]

    it.each([
      ['una', ['a', 'c'], 'la foto 2 ya no está guardada: quitala y volvé a guardar'],
      ['varias', ['b'], 'las fotos 1 y 3 ya no están guardadas: quitalas y volvé a guardar'],
    ])('dice cuál es (%s)', async (_case, left, message) => {
      const user = userEvent.setup()
      openAsOwner(
        ...ownProperties(withPhotos('a', 'b', 'c'), withPhotos(...left)),
        putHandler(() => problem(400, { images: reason })))

      await fill(user, 'Título', 'Casa nueva')
      await save(user)

      expect(await screen.findByRole('alert')).toHaveTextContent('Revisá los campos marcados.')
      expect(screen.getByLabelText('Agregar fotos')).toHaveAccessibleDescription(expect.stringContaining(message))
      expect(screen.getByLabelText('Agregar fotos')).toHaveFocus()
      expect(screen.getByLabelText('Título')).toHaveValue('Casa nueva')
    })

    it('la nombra por el lugar en el que se ve, aunque se haya movido', async () => {
      const user = userEvent.setup()
      openAsOwner(
        ...ownProperties(withPhotos('a', 'b', 'c'), withPhotos('b', 'c')), putHandler(() => problem(400, { images: reason })))

      await user.click(await screen.findByRole('button', { name: 'Mover foto 1 después' }))
      await save(user)

      await screen.findByRole('alert')
      expect(screen.getByLabelText('Agregar fotos')).toHaveAccessibleDescription(expect.stringContaining('la foto 2 ya no está'))
    })

    it.each([
      ['no falta ninguna', () => HttpResponse.json(withPhotos('a', 'b'))],
      ['no se puede averiguar', () => problem(500)],
    ])('muestra el motivo de la API cuando %s', async (_case, respond) => {
      const user = userEvent.setup()
      openAsOwner(
        http.get(`${API_URL}/property/user/${ana.id}`, () => HttpResponse.json(withPhotos('a', 'b')), { once: true }),
        http.get(`${API_URL}/property/user/${ana.id}`, respond),
        putHandler(() => problem(400, { images: reason })))

      await screen.findByLabelText('Título')
      await save(user)

      await screen.findByRole('alert')
      expect(screen.getByLabelText('Agregar fotos')).toHaveAccessibleDescription(expect.stringContaining(reason))
    })
  })

  it.each([
    ['400', () => problem(400), 'Hay algún dato inválido'],
    ['403', () => problem(403), 'No tenés permiso para editar esta propiedad.'],
    ['404', () => problem(404), 'Esta propiedad ya no existe.'],
    ['413', () => problem(413), 'Las fotos pesan demasiado'],
    ['500', () => problem(500), 'Algo salió mal de nuestro lado.'],
    ['red caída', () => HttpResponse.error(), 'No pudimos conectarnos con el servidor.'],
  ])('muestra el motivo y conserva lo escrito si no se pudo guardar (%s)', async (_case, respond, message) => {
    const user = userEvent.setup()
    openAsOwner(...ownProperties([stored]), putHandler(respond))

    await fill(user, 'Título', 'Casa nueva')
    await save(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByText('Guardamos los cambios.')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Título')).toHaveValue('Casa nueva')
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeVisible()
  })

  it('cierra la sesión vencida sin perder lo escrito', async () => {
    const user = userEvent.setup()
    openAsOwner(...ownProperties([stored]), putHandler(() => problem(401)))

    await fill(user, 'Título', 'Casa nueva')
    await save(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció')
    expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
    expect(screen.getByLabelText('Título')).toHaveValue('Casa nueva')
  })

  it('no llama a la API con un campo obligatorio vacío', async () => {
    const user = userEvent.setup()
    const sent = openAsOwner(...ownProperties([stored]))

    await user.clear(await screen.findByLabelText('Título'))
    await save(user)

    expect(screen.getByLabelText('Título')).toBeInvalid()
    expect(sent()).toEqual([])
  })

  it('envía un solo pedido mientras espera la respuesta', async () => {
    const user = userEvent.setup()
    let answer
    const pending = new Promise((resolve) => { answer = resolve })
    const sent = openAsOwner(...ownProperties([stored]), putHandler(async () => {
      await pending
      return ok()
    }))

    await screen.findByLabelText('Título')
    await save(user)
    await user.click(await screen.findByRole('button', { name: 'Guardando…' }))
    answer()

    await screen.findByText('Guardamos los cambios.')
    await waitFor(() => expect(sent()).toHaveLength(1))
  })

  it('no abre una propiedad que no es del usuario', async () => {
    openAsOwner(...ownProperties([{ ...stored, id: 'otra' }]))

    expect(await screen.findByText('No encontramos esta propiedad entre las tuyas')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument()
  })

  it('muestra un error al cargar y permite reintentar', async () => {
    const user = userEvent.setup()
    openAsOwner(
      http.get(`${API_URL}/property/user/${ana.id}`, () => problem(500), { once: true }), ...ownProperties([stored]))

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar la propiedad')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByLabelText('Título')).toHaveValue('Casa')
    expect(screen.getByRole('region', { name: 'Editar propiedad' })).toHaveFocus()
    expect(await seriousViolations()).toEqual([])
  })

  it('pide iniciar sesión cuando no hay sesión', async () => {
    renderPage()

    expect(await screen.findByText('Iniciá sesión para editar tu propiedad.')).toBeVisible()
  })
})
