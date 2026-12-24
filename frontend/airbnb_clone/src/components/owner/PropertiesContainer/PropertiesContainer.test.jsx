import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PropertiesContainer } from './PropertiesContainer'
import { AuthProvider } from '../../../context/authContext'
import { API_URL } from '../../../services/config'
import { findFocusedDialog } from '../../../test/dialog'
import { seriousViolations } from '../../../test/axe'
import { server } from '../../../test/msw/server'
import { privatePhotoHandler } from '../../../test/photos'
import { ana, problem, profileHandler, tokenFor } from '../../../test/session'

const token = tokenFor(ana.username)

const property = (id, title, overrides) => ({
  id,
  title,
  hostName: 'Ana',
  category: 'HOUSE',
  subCategory: 'BEACH',
  description: 'Alojamiento ficticio para tests',
  value: 120,
  active: true,
  imageIds: [`foto-${id}`],
  location: { id: `location-${id}`, country: 'Argentina', city: 'Mar del Plata' },
  bathroom: 1,
  bed: 2,
  bedroom: 1,
  ...overrides,
})

const ownPropertiesUrl = `${API_URL}/property/user/${ana.id}`

/** Entra a «Propiedades» por URL, con la sesión guardada en el navegador. */
const openAsOwner = (...handlers) => {
  localStorage.setItem('token', token)
  server.use(profileHandler(ana, token), ...handlers)
  renderPage()
}

const renderPage = () => render(
  <MemoryRouter initialEntries={['/properties']}>
    <AuthProvider><PropertiesContainer /></AuthProvider>
  </MemoryRouter>
)

describe('Propiedades del dueño', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('muestra las dos propiedades del usuario con sesión, con foto y enlace al detalle', async () => {
    openAsOwner(http.get(ownPropertiesUrl, ({ request }) =>
      request.headers.get('Authorization') === `Bearer ${token}`
        ? HttpResponse.json([property('1', 'Casa'), property('2', 'Cabaña', { imageIds: [] })])
        : problem(401)))

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    expect(await screen.findByRole('link', { name: /Casa Mar del Plata, Argentina/ })).toHaveAttribute('href', '/property-detail/1')
    expect(screen.getByRole('link', { name: /Cabaña Mar del Plata, Argentina/ })).toHaveAttribute('href', '/property-detail/2')
    expect(screen.getByRole('link', { name: 'Editar Casa' })).toHaveAttribute('href', '/properties-form/1')
    expect(screen.getByRole('link', { name: 'Editar Cabaña' })).toHaveAttribute('href', '/properties-form/2')
    expect(screen.getAllByText('Mar del Plata, Argentina')).toHaveLength(2)
    expect(screen.getAllByRole('img').map((img) => img.getAttribute('src'))).toEqual([`${API_URL}/img/foto-1`])
  })

  it('avisa que no hay propiedades solo si la API devuelve una lista vacía', async () => {
    openAsOwner(http.get(ownPropertiesUrl, () => HttpResponse.json([])))

    expect(await screen.findByText(/No tenés ninguna propiedad publicada/)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Publicar una propiedad' })).toHaveAttribute('href', '/property-register')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('marca solo las inactivas y ofrece publicar otra, sin fallas graves de axe', async () => {
    openAsOwner(http.get(ownPropertiesUrl, () =>
      HttpResponse.json([property('1', 'Casa'), property('2', 'Cabaña', { active: false })])), privatePhotoHandler(token))

    expect(await screen.findByRole('link', { name: /Cabaña Mar del Plata, Argentina.*Inactiva/ })).toBeVisible()
    expect(screen.getAllByText('Inactiva')).toHaveLength(1)
    await waitFor(() => expect(screen.getByRole('img', { name: 'Foto de Cabaña' })).toHaveAttribute('src', expect.stringMatching(/^blob:/)))
    expect(screen.getByRole('heading', { name: 'Propiedades' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Publicar una propiedad' })).toHaveAttribute('href', '/property-register')
    expect(await seriousViolations()).toEqual([])
  })

  it('el aviso del alta se muestra una sola vez y no vuelve al recargar', async () => {
    localStorage.setItem('token', token)
    server.use(profileHandler(ana, token), http.get(ownPropertiesUrl, () => HttpResponse.json([property('1', 'Casa')])))
    const Location = () => <output>{JSON.stringify(useLocation().state)}</output>
    render(
      <MemoryRouter initialEntries={[{ pathname: '/properties', state: { published: { title: 'Casa', active: true } } }]}>
        <AuthProvider><PropertiesContainer /><Location /></AuthProvider>
      </MemoryRouter>
    )

    expect(await screen.findByText('Publicaste «Casa».')).toHaveFocus()
    // El navegador conserva el estado de la entrada al recargar: si quedara, el aviso se repetiría.
    expect(await screen.findByText('null')).toBeInTheDocument()
  })

  it('muestra un error y no la lista vacía cuando la API falla, y permite reintentar', async () => {
    const user = userEvent.setup()
    openAsOwner(
      http.get(ownPropertiesUrl, () => problem(500), { once: true }),
      http.get(ownPropertiesUrl, () => HttpResponse.json([property('1', 'Casa')])),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar tus propiedades')
    expect(screen.queryByText(/No tenés ninguna propiedad/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Casa')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Tus propiedades' })).toHaveFocus()
  })

  it('pide iniciar sesión de nuevo cuando la sesión venció', async () => {
    openAsOwner(http.get(ownPropertiesUrl, () => problem(401)))

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció')
  })

  it('pide iniciar sesión, sin llamar a la API, cuando no hay sesión', async () => {
    renderPage()

    expect(await screen.findByText('Iniciá sesión para ver tus propiedades.')).toBeVisible()
  })
})

describe('Eliminar una propiedad', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  const twoProperties = http.get(ownPropertiesUrl, () =>
    HttpResponse.json([property('1', 'Casa'), property('2', 'Cabaña')]))

  /** DELETE /property/{id}: anota los ids pedidos y responde lo que devuelve `respond`. */
  const deleteHandler = (deletedIds, respond) => http.delete(`${API_URL}/property/:id`, ({ params, request }) => {
    deletedIds.push(params.id)
    return request.headers.get('Authorization') === `Bearer ${token}` ? respond() : problem(401)
  })

  const noContent = () => new HttpResponse(null, { status: 204 })

  const openDialogFor = async (user, title) => {
    await user.click(await screen.findByRole('button', { name: `Eliminar ${title}` }))
    return within(await findFocusedDialog(`¿Eliminar «${title}»?`))
  }

  it('borra la propiedad elegida al confirmar y conserva la otra', async () => {
    const user = userEvent.setup()
    const deletedIds = []
    openAsOwner(twoProperties, deleteHandler(deletedIds, noContent))

    const dialog = await openDialogFor(user, 'Casa')
    expect(dialog.getByText(/también sus fotos y sus reservas/)).toBeInTheDocument()
    expect(deletedIds).toEqual([])
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(deletedIds).toEqual(['1'])
    expect(screen.getByText('Eliminaste «Casa».')).toBeVisible()
    expect(screen.getByText('Eliminaste «Casa».')).toHaveFocus()
    expect(screen.queryByRole('link', { name: /Casa/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Cabaña Mar del Plata, Argentina/ })).toBeVisible()
    expect(localStorage.getItem('token')).toBe(token)
  })

  it('muestra la lista vacía al borrar la última propiedad', async () => {
    const user = userEvent.setup()
    openAsOwner(
      http.get(ownPropertiesUrl, () => HttpResponse.json([property('1', 'Casa')])),
      deleteHandler([], noContent),
    )

    const dialog = await openDialogFor(user, 'Casa')
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText(/No tenés ninguna propiedad publicada/)).toBeVisible()
    expect(screen.getByText('Eliminaste «Casa».')).toBeVisible()
  })

  it('no llama a la API al cancelar', async () => {
    const user = userEvent.setup()
    const deletedIds = []
    openAsOwner(twoProperties, deleteHandler(deletedIds, noContent))

    const dialog = await openDialogFor(user, 'Casa')
    await user.click(dialog.getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('link', { name: /Casa Mar del Plata, Argentina/ })).toBeVisible()
    expect(deletedIds).toEqual([])
  })

  it.each([
    ['403', () => problem(403), 'No tenés permiso para eliminar esta propiedad.'],
    ['401', () => problem(401), 'Tu sesión venció. Iniciá sesión de nuevo.'],
    ['404', () => problem(404), 'Esta propiedad ya no existe. Recargá la página para actualizar la lista.'],
    ['500', () => problem(500), 'Algo salió mal de nuestro lado.'],
    ['red caída', () => HttpResponse.error(), 'No pudimos conectarnos con el servidor.'],
  ])('muestra el motivo y conserva la propiedad si falla el borrado (%s)', async (_case, respond, message) => {
    const user = userEvent.setup()
    openAsOwner(twoProperties, deleteHandler([], respond))

    const dialog = await openDialogFor(user, 'Casa')
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(message)
    await user.click(dialog.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('link', { name: /Casa Mar del Plata, Argentina/ })).toBeVisible()
    expect(screen.queryByText('Eliminaste «Casa».')).not.toBeInTheDocument()
  })

  it('permite reintentar después de un error y no arrastra el mensaje a otra propiedad', async () => {
    const user = userEvent.setup()
    openAsOwner(twoProperties, deleteHandler([], () => problem(500)))

    const first = await openDialogFor(user, 'Casa')
    await user.click(first.getByRole('button', { name: 'Eliminar' }))
    await first.findByRole('alert')
    await user.click(first.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const second = await openDialogFor(user, 'Cabaña')
    expect(second.queryByRole('alert')).not.toBeInTheDocument()
    server.use(deleteHandler([], noContent))
    await user.click(second.getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('link', { name: /Cabaña/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Casa Mar del Plata, Argentina/ })).toBeVisible()
  })

  it('envía un solo pedido y no se cierra mientras espera la respuesta', async () => {
    const user = userEvent.setup()
    const deletedIds = []
    let answer
    const pending = new Promise((resolve) => { answer = resolve })
    openAsOwner(twoProperties, deleteHandler(deletedIds, async () => {
      await pending
      return noContent()
    }))

    const dialog = await openDialogFor(user, 'Casa')
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))
    await user.click(await dialog.findByRole('button', { name: 'Eliminando…' }))
    await user.click(dialog.getByRole('button', { name: 'Cancelar' }))
    await user.keyboard('{Escape}')

    expect(screen.getByRole('dialog')).toBeVisible()
    expect(screen.getByRole('link', { name: /Casa Mar del Plata, Argentina/, hidden: true })).toBeInTheDocument()
    answer()
    await waitFor(() => expect(screen.queryByRole('link', { name: /Casa/, hidden: true })).not.toBeInTheDocument())
    expect(deletedIds).toEqual(['1'])
  })
})
