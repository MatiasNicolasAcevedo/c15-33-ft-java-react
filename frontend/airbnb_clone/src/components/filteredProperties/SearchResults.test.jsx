import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { API_URL } from '../../services/config'
import { seriousViolations } from '../../test/axe'
import { server } from '../../test/msw/server'
import { openPage } from '../../test/openPage'

const property = (id, title, data) => ({
  id,
  title,
  category: 'HOUSE',
  subCategory: 'BEACH',
  services: ['WIFI'],
  value: 120,
  active: true,
  imageIds: [],
  location: { id: `location-${id}`, country: 'Argentina', city: 'Mar del Plata' },
  bathroom: 1,
  bed: 2,
  bedroom: 1,
  ...data,
})

const catalog = [
  property('1', 'Casa en la playa'),
  property('2', 'Hotel en la playa', { category: 'HOTEL', bed: 5 }),
  property('3', 'Cabaña en Brasil', { subCategory: 'MOUNTAIN', bedroom: 3, location: { id: 'l3', country: 'Brazil', city: 'Gramado' } }),
]

const routes = [
  '/filtered-properties/Playa',
  '/filtered-search?destination=Argentina&adults=1&children=0&rooms=1',
  '/filtered-filters?propType=HOUSE',
]

const heading = (name) => screen.findByRole('heading', { level: 1, name })

beforeEach(() => {
  server.use(http.get(`${API_URL}/property`, () => HttpResponse.json(catalog)))
})

describe('cuando la API falla', () => {
  it.each(routes)('%s muestra el error y se puede reintentar', async (url) => {
    server.use(http.get(`${API_URL}/property`, () => new HttpResponse(null, { status: 500 }), { once: true }))
    const user = userEvent.setup()
    openPage(url)

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los alojamientos')
    expect(screen.queryByText(/No hay ningún alojamiento|Ningún alojamiento/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Casa en la playa')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Resultados' })).toHaveFocus()
  })
})

describe('qué se buscó y cuántos hay', () => {
  it.each([
    ['/filtered-properties/Playa', 'Playa · 2 alojamientos', []],
    ['/filtered-properties/Montaña', 'Montaña · 1 alojamiento', []],
    ['/filtered-search?destination=Argentina&adults=2&children=1&rooms=1', 'Argentina · 1 alojamiento', ['3 huéspedes', '1 dormitorio o más']],
    ['/filtered-search?destination=Brazil&adults=1&children=0&rooms=2', 'Brasil · 1 alojamiento', ['1 huésped', '2 dormitorios o más']],
    ['/filtered-filters', 'Todos los tipos · 3 alojamientos', []],
    ['/filtered-filters?minValue=0&propType=&selectedRooms=cualquiera&services={"WIFI":false}', 'Todos los tipos · 3 alojamientos', []],
    ['/filtered-filters?minValue=50&maxValue=300&propType=HOUSE,HOTEL&selectedRooms=1&selectedBeds=2&selectedBaths=1&services={"WIFI":true}',
      'Casa, Hotel · 1 alojamiento', ['Desde $50', 'Hasta $300', '1 dormitorio', '2 camas', '1 baño', 'Wi-Fi']],
    // Un valor mal escrito en la URL no filtra.
    ['/filtered-filters?minValue=abc&maxValue=xyz', 'Todos los tipos · 3 alojamientos', []],
    ['/filtered-filters?minValue=-5&maxValue=-1', 'Todos los tipos · 3 alojamientos', []],
    ['/filtered-filters?services=["WIFI"]', 'Todos los tipos · 3 alojamientos', []],
    ['/filtered-filters?services="WIFI"', 'Todos los tipos · 3 alojamientos', []],
  ])('%s', async (url, title, criteria) => {
    openPage(url)

    expect(await heading(title)).toBeVisible()
    const region = within(screen.getByRole('region', { name: 'Resultados' }))
    expect(region.queryAllByRole('listitem').map((item) => item.textContent)).toEqual(criteria)
  })

  it.each([
    ['/filtered-properties/otra', 'otra · 0 alojamientos'],
    ['/filtered-search?destination=Chile', 'Chile · 0 alojamientos'],
    ['/filtered-filters?propType=APARTMENT', 'Departamento · 0 alojamientos'],
  ])('%s avisa que no hay resultados, sin decir que el catálogo está vacío', async (url, title) => {
    openPage(url)

    expect(await screen.findByText('Ningún alojamiento coincide con tu búsqueda')).toBeVisible()
    expect(await heading(title)).toBeVisible()
    expect(screen.queryByText(/No hay ningún alojamiento publicado/)).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it.each([...routes, '/filtered-properties/otra'])('%s no tiene fallas graves de axe', async (url) => {
    openPage(url)
    await heading(/alojamiento/)

    expect(await seriousViolations()).toEqual([])
  })
})

describe('quitar filtros', () => {
  it('vuelve a todo el catálogo y limpia lo elegido en el diálogo', async () => {
    const user = userEvent.setup()
    openPage('/')
    await user.click(await screen.findByRole('button', { name: 'Filtrar' }))
    let dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Hotel' }))
    await user.click(dialog.getByRole('button', { name: 'Filtrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await heading('Hotel · 1 alojamiento')

    await user.click(screen.getByRole('link', { name: 'Quitar filtros' }))

    expect(await screen.findByText('Cabaña en Brasil')).toBeVisible()
    expect(window.location.pathname).toBe('/')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByRole('button', { name: 'Hotel' })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('barra de ambientes', () => {
  it('marca el ambiente que se está viendo, también con tilde, y solo ese', async () => {
    const user = userEvent.setup()
    openPage('/')
    const bar = within(await screen.findByRole('navigation', { name: 'Ambientes' }))
    const current = () => bar.getAllByRole('link').filter((link) => link.hasAttribute('aria-current')).map((link) => link.textContent)
    expect(current()).toEqual([])

    await user.click(bar.getByRole('link', { name: 'Playa' }))
    await heading('Playa · 2 alojamientos')
    expect(current()).toEqual(['Playa'])

    await user.click(bar.getByRole('link', { name: 'Montaña' }))
    await heading('Montaña · 1 alojamiento')
    expect(current()).toEqual(['Montaña'])
    expect(bar.getByRole('link', { name: 'Montaña' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('buscador', () => {
  const openSearch = async (user) => {
    await user.click(await screen.findByRole('button', { name: /País de Destino/ }))
    await screen.findByRole('option', { name: 'Argentina' })
    return screen.getByRole('combobox', { name: 'País de destino' })
  }

  it('ofrece en español solo los países con propiedades y encuentra los guardados en inglés', async () => {
    const user = userEvent.setup()
    openPage('/')
    const select = await openSearch(user)
    expect(within(select).getAllByRole('option').map((option) => option.textContent)).toEqual(['País', 'Argentina', 'Brasil'])

    await user.selectOptions(select, 'Brasil')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(await heading('Brasil · 1 alojamiento')).toBeVisible()
    expect(screen.getByText('Cabaña en Brasil')).toBeVisible()
  })

  it('se cierra al buscar, sin perder el foco, y al reabrirlo conserva la búsqueda', async () => {
    const user = userEvent.setup()
    openPage('/')
    await user.selectOptions(await openSearch(user), 'Argentina')
    await user.click(screen.getByRole('button', { name: /1 adulto · 0 menores · 1 habitación$/ }))
    await user.click(screen.getByRole('button', { name: 'Más adultos' }))
    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    await heading('Argentina · 2 alojamientos')
    expect(screen.queryByRole('combobox', { name: 'País de destino' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /País de Destino/ })).toHaveFocus()

    expect(await openSearch(user)).toHaveValue('Argentina')
    expect(screen.getByRole('button', { name: /2 adultos · 0 menores · 1 habitación$/ })).toBeVisible()
  })

  it('conserva el país de la búsqueda aunque ya no tenga propiedades', async () => {
    const user = userEvent.setup()
    openPage('/filtered-search?destination=Chile')

    expect(await openSearch(user)).toHaveValue('Chile')
  })

  it('no busca sin un país elegido', async () => {
    const user = userEvent.setup()
    openPage('/')
    const select = await openSearch(user)
    await user.selectOptions(select, 'Argentina')
    await user.selectOptions(select, 'País')

    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(await screen.findByText(/Faltan datos/)).toBeVisible()
    expect(window.location.pathname).toBe('/')
  })

  it('si no se pudieron cargar los países lo dice y deja reintentar', async () => {
    const user = userEvent.setup()
    openPage('/')
    await screen.findByText('Casa en la playa')
    server.use(http.get(`${API_URL}/property`, () => new HttpResponse(null, { status: 500 }), { once: true }))
    await user.click(screen.getByRole('button', { name: /País de Destino/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los países')

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('option', { name: 'Brasil' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'País de destino' })).toHaveFocus()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
