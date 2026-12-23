import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DetailContainerCard } from './DetailContainerCard'

describe('DetailContainerCard', () => {
  it('muestra el nombre del anfitrión', () => {
    const state = {
      title: 'Casa de prueba',
      hostName: 'Ana',
      category: 'HOUSE',
      subCategory: 'BEACH',
      description: 'Alojamiento ficticio para tests',
      value: 120,
      active: true,
      images: ['casa.jpg'],
      location: { country: 'Argentina', city: 'Mar del Plata' },
      bathroom: 1,
      bed: 2,
      bedroom: 1,
    }

    render(
      <MemoryRouter initialEntries={[{ pathname: '/property-detail/property-test-1', state }]}>
        <Routes>
          <Route path="/property-detail/:id" element={<DetailContainerCard />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Anfitrión: Ana')).toBeVisible()
  })
})
