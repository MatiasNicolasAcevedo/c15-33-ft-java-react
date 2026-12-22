import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CardContainer } from './CardContainer'
import FilteredFilters from '../../filteredProperties/FilteredFilters'
import FilteredSearch from '../../filteredProperties/FilteredSearch'
import FilteredSubcategory from '../../filteredProperties/FilteredSubcategory'
import { DetailContainerCard } from '../../cards'
import { API_URL } from '../../../services/config'

const filters = '?minValue=0&maxValue=500&propType=HOUSE&selectedRooms=cualquiera&selectedBeds=cualquiera&selectedBaths=cualquiera'

// Las cuatro pantallas arman las mismas cards con la respuesta real de GET /property.
const screens = [
  ['la home', '/', '/', <CardContainer key="home" />],
  ['la búsqueda', '/search', '/search?destination=Argentina&adults=2&children=0&rooms=1', <FilteredSearch key="search" />],
  ['los filtros', '/filters', `/filters${filters}`, <FilteredFilters key="filters" />],
  ['la subcategoría', '/sub/:text', '/sub/Playa', <FilteredSubcategory key="sub" />],
]

describe('Cards del catálogo', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  it.each(screens)('%s muestra la primera foto y la lleva al detalle', async (_name, path, url, element) => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path={path} element={element} />
          <Route path="/property-detail/:id" element={<DetailContainerCard />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText('Casa de prueba')).toBeVisible()
    expect(screen.getByRole('img', { name: 'image 2' }))
      .toHaveAttribute('src', `${API_URL}/img/image-test-1`)

    await user.click(screen.getByText('Casa de prueba'))

    expect(await screen.findByText('Anfitrión: Ana')).toBeVisible()
    expect(screen.getByRole('img', { name: 'image' }))
      .toHaveAttribute('src', `${API_URL}/img/image-test-1`)
  })
})
