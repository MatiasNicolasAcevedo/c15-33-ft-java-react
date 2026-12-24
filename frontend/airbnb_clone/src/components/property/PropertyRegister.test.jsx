import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../context/authContext'
import { API_URL } from '../../services/config'
import { seriousViolations } from '../../test/axe'
import { server } from '../../test/msw/server'
import { privatePhotoHandler } from '../../test/photos'
import { ana, problem, profileHandler, tokenFor } from '../../test/session'
import { uploadRequired } from '../../test/upload'
import { NavBar } from '../navbar/NavBar'
import { DetailContainerCard } from '../cards'
import { PropertyRegister } from './PropertyRegister'

const photo = (name) => new File(['x'], name, { type: 'image/jpeg' })

const cabin = {
  id: 'nueva-1', title: 'Cabaña', hostName: 'Ana', category: 'APARTMENT', subCategory: 'MOUNTAIN', description: 'Con vista al lago.',
  value: 95.5, active: true, imageIds: ['foto-1'], location: { id: 'lugar-1', country: 'Argentina', city: 'Bariloche' },
  bathroom: 1, bed: 6, bedroom: 2, services: [],
}

const created = () => HttpResponse.json(cabin, { status: 201 })

/** Abre el alta con sesión. Devuelve los FormData enviados con POST. */
const openForm = (respond = created, stored = cabin) => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  const token = tokenFor(ana.username)
  localStorage.setItem('token', token)
  server.use(
    profileHandler(ana, token),
    http.post(`${API_URL}/property`, respond),
    http.get(`${API_URL}/property/${cabin.id}`, () => HttpResponse.json(stored)),
    http.get(`${API_URL}/property/${cabin.id}/reserved-dates`, () => HttpResponse.json([])),
  )
  // Se mira el pedido en fetch: MSW no puede leer el FormData de jsdom.
  const fetch = vi.spyOn(globalThis, 'fetch')
  render(
    <MemoryRouter initialEntries={['/property-register']}>
      <AuthProvider>
        <NavBar hideSearch />
        <Routes>
          <Route path="/property-register" element={<PropertyRegister />} />
          <Route path="/property-detail/:id" element={<DetailContainerCard />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  )
  return () => fetch.mock.calls.filter(([, options]) => options?.method === 'POST').map(([, { body }]) => body)
}

const fillForm = async (user) => {
  await user.type(screen.getByLabelText('Título'), 'Cabaña')
  await user.type(screen.getByLabelText('Descripción'), 'Con vista al lago.')
  await uploadRequired(user, screen.getByLabelText('Fotos'), photo('frente.jpg'))
  await user.type(screen.getByLabelText('Precio por noche (USD)'), '95.5')
  await user.selectOptions(screen.getByLabelText('País'), 'Argentina')
  await user.type(screen.getByLabelText('Ciudad'), 'Bariloche')
  await user.selectOptions(screen.getByLabelText('Categoría'), 'Departamento')
  await user.selectOptions(screen.getByLabelText('Subcategoría'), 'Montaña')
  await user.type(screen.getByLabelText('Baños'), '1')
  await user.type(screen.getByLabelText('Camas'), '6')
  await user.type(screen.getByLabelText('Dormitorios'), '2')
}

const publish = (user) => user.click(screen.getByRole('button', { name: 'Publicar' }))

describe('alta de propiedad', () => {
  it('envía todo lo escrito, con la ciudad, y lleva a su detalle con un aviso', async () => {
    const user = userEvent.setup()
    const sent = openForm()

    await fillForm(user)
    await user.click(screen.getByLabelText('Cocina'))
    await user.click(screen.getByLabelText('Parrilla'))
    await publish(user)

    expect(await screen.findByText('Publicaste «Cabaña».')).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Cabaña' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver tus propiedades' })).toHaveAttribute('href', '/properties')
    expect(screen.queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument()
    expect(sent()).toHaveLength(1)
    const { images, ...fields } = Object.fromEntries(sent()[0])
    expect(images.name).toBe('frente.jpg')
    expect(fields).toEqual({
      title: 'Cabaña',
      description: 'Con vista al lago.',
      value: '95.5',
      country: 'Argentina',
      city: 'Bariloche',
      category: 'apartment',
      subCategory: 'mountain',
      bathroom: '1',
      bed: '6',
      bedroom: '2',
      services: 'kitchen,grill',
      active: 'true',
    })
  })

  it('si se guarda sin publicar, el aviso dice que quedó inactiva', async () => {
    const user = userEvent.setup()
    const sent = openForm(created, { ...cabin, active: false })
    server.use(privatePhotoHandler(tokenFor(ana.username)))

    await fillForm(user)
    await user.click(screen.getByLabelText(/^Publicada/))
    await publish(user)

    expect(await screen.findByText('Guardamos «Cabaña» como inactiva: solo la ves vos.')).toBeVisible()
    expect(sent()[0].get('active')).toBe('false')
  })

  it.each([
    ['400', () => problem(400), 'Hay algún dato inválido'],
    ['403', () => problem(403), 'cuenta de propietario'],
    ['413', () => problem(413), 'Las fotos pesan demasiado'],
    ['500', () => problem(500), 'Algo salió mal de nuestro lado.'],
    ['red caída', () => HttpResponse.error(), 'No pudimos conectarnos con el servidor'],
  ])('muestra el motivo, conserva lo escrito y no informa éxito si falla (%s)', async (_case, respond, message) => {
    const user = userEvent.setup()
    openForm(respond)

    await fillForm(user)
    await publish(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByText(/^Publicaste/)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Ciudad')).toHaveValue('Bariloche')
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeVisible()
  })

  it('muestra en cada campo el motivo de la API, lleva el foco al primero y lo saca al volver a enviar', async () => {
    const user = userEvent.setup()
    let answers = 0
    openForm(() => {
      answers += 1
      return answers === 1
        ? problem(400, { city: 'es obligatorio', images: 'solo admite fotos JPEG, PNG o WebP', services: 'no es una opción válida' })
        : created()
    })

    await fillForm(user)
    await publish(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Hay algún dato inválido. Revisá los campos marcados.')
    expect(screen.getByLabelText('Fotos')).toHaveFocus()
    expect(screen.getByLabelText('Fotos')).toHaveAccessibleDescription(/^solo admite fotos JPEG, PNG o WebP Elegí de 1 a 10/)
    expect(screen.getByLabelText('Ciudad')).toHaveAccessibleDescription('es obligatorio')
    expect(screen.getByRole('group', { name: 'Servicios disponibles' })).toHaveAccessibleDescription('no es una opción válida')
    expect(screen.getByLabelText('Título')).toHaveAttribute('aria-invalid', 'false')
    expect(await seriousViolations()).toEqual([])

    await publish(user)

    expect(await screen.findByText('Publicaste «Cabaña».')).toBeInTheDocument()
  })

  it('con más de 10 fotos avisa sin llamar a la API', async () => {
    const user = userEvent.setup()
    const sent = openForm()

    await fillForm(user)
    await uploadRequired(user, screen.getByLabelText('Fotos'), Array.from({ length: 11 }, (_, index) => photo(`${index}.jpg`)))
    await publish(user)

    expect(screen.getByLabelText('Fotos')).toHaveAccessibleDescription(/^admite hasta 10 fotos y hay 11/)
    expect(screen.getByLabelText('Fotos')).toHaveFocus()
    expect(sent()).toEqual([])
  })

  it('avisa que la sesión venció y la cierra sin perder lo escrito', async () => {
    const user = userEvent.setup()
    openForm(() => problem(401))

    await fillForm(user)
    await publish(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció')
    expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
    expect(screen.getByLabelText('Título')).toHaveValue('Cabaña')
  })

  it('los países se eligen en español', async () => {
    openForm()

    expect(within(await screen.findByLabelText('País')).getByRole('option', { name: 'Brasil' })).toHaveValue('Brazil')
  })

  it.each(['Título', 'Descripción', 'Fotos', 'Precio por noche (USD)', 'País', 'Ciudad', 'Categoría', 'Subcategoría',
    'Baños', 'Camas', 'Dormitorios'])('«%s» es obligatorio: sin completar nada no llama a la API', async (label) => {
    const user = userEvent.setup()
    const sent = openForm()

    await publish(user)

    expect(screen.getByLabelText(label)).toBeInvalid()
    expect(sent()).toEqual([])
  })

  it('envía un solo pedido mientras espera la respuesta', async () => {
    const user = userEvent.setup()
    let answer
    const pending = new Promise((resolve) => { answer = resolve })
    const sent = openForm(async () => {
      await pending
      return created()
    })

    await fillForm(user)
    await publish(user)
    await user.click(await screen.findByRole('button', { name: 'Publicando…' }))
    answer()

    await screen.findByText('Publicaste «Cabaña».')
    await waitFor(() => expect(sent()).toHaveLength(1))
  })

  it('envía solo la última selección de fotos', async () => {
    const user = userEvent.setup()
    const sent = openForm()

    await fillForm(user)
    await uploadRequired(user, screen.getByLabelText('Fotos'), [photo('a.jpg'), photo('b.jpg')])
    await uploadRequired(user, screen.getByLabelText('Fotos'), [photo('c.jpg')])
    await publish(user)

    await screen.findByText('Publicaste «Cabaña».')
    expect(sent()[0].getAll('images').map(({ name }) => name)).toEqual(['c.jpg'])
  })

  it('publica con la portada y el orden elegidos, sin las fotos quitadas', async () => {
    const user = userEvent.setup()
    const sent = openForm()

    await fillForm(user)
    await uploadRequired(user, screen.getByLabelText('Fotos'), [photo('a.jpg'), photo('b.jpg'), photo('c.jpg')])
    await user.click(screen.getByRole('button', { name: 'Usar como portada: foto 3' }))
    await user.click(screen.getByRole('button', { name: 'Quitar foto 2' }))
    expect(await seriousViolations()).toEqual([])
    await publish(user)

    await screen.findByText('Publicaste «Cabaña».')
    expect(sent()[0].getAll('images').map(({ name }) => name)).toEqual(['c.jpg', 'b.jpg'])
    expect(sent()[0].has('newImagePositions')).toBe(false)
  })

  it('si se quitan todas las fotos elegidas avisa sin llamar a la API', async () => {
    const user = userEvent.setup()
    const sent = openForm()

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Quitar foto 1' }))
    await publish(user)

    expect(screen.getByLabelText('Fotos')).toHaveAccessibleDescription(/^elegí al menos una foto/)
    expect(sent()).toEqual([])
  })

  it('avisa los límites de la API antes de enviar, sin fallas graves de axe', async () => {
    openForm()

    expect(screen.getByLabelText('Fotos')).toHaveAccessibleDescription(/de 1 a 10 fotos .* hasta 10 MB cada una/)
    expect(screen.getByLabelText('Descripción')).toHaveAttribute('maxlength', '255')
    expect(screen.getByLabelText('Precio por noche (USD)')).toHaveAttribute('max', '1000000')
    expect(await seriousViolations()).toEqual([])
  })
})
