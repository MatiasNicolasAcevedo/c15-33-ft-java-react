import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DetailContainerCard } from './DetailContainerCard'
import { API_URL } from '../../../services/config'

const renderDetail = (overrides) => {
  const state = {
    title: 'Casa de prueba',
    hostName: 'Ana',
    category: 'HOUSE',
    subCategory: 'BEACH',
    description: 'Alojamiento ficticio para tests',
    value: 120,
    active: true,
    imageIds: ['primera', 'segunda'],
    location: { country: 'Argentina', city: 'Mar del Plata' },
    bathroom: 1,
    bed: 2,
    bedroom: 1,
    ...overrides,
  }

  render(
    <MemoryRouter initialEntries={[{ pathname: '/property-detail/property-test-1', state }]}>
      <Routes>
        <Route path="/property-detail/:id" element={<DetailContainerCard />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('DetailContainerCard', () => {
  it('muestra el nombre del anfitrión', () => {
    renderDetail()

    expect(screen.getByText('Anfitrión: Ana')).toBeVisible()
  })

  it('muestra la primera imagen del alojamiento', () => {
    renderDetail()

    expect(screen.getByRole('img', { name: 'image' }))
      .toHaveAttribute('src', `${API_URL}/img/primera`)
  })

  it('no pide ninguna imagen si el alojamiento no tiene fotos', () => {
    renderDetail({ imageIds: [] })

    expect(screen.getByText('Casa de prueba')).toBeVisible()
    expect(screen.queryByRole('img', { name: 'image' })).not.toBeInTheDocument()
  })
})
