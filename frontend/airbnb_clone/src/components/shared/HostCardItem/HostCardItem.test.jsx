import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HostCardItem } from './HostCardItem'
import { API_URL } from '../../../services/config'

describe('HostCardItem', () => {
  it('muestra el título, ciudad, país y precio por noche del alojamiento', () => {
    render(<HostCardItem
      title="Casa de prueba"
      location={{ city: 'Mendoza', country: 'Argentina' }}
      value={120}
      imageIds={['casa']}
    />)

    expect(screen.getByText('Casa de prueba')).toBeVisible()
    expect(screen.getByText('Mendoza, Argentina')).toBeVisible()
    expect(screen.getByText('$120 por noche')).toBeVisible()
  })

  it('muestra solo el país si falta la ciudad', () => {
    render(<HostCardItem
      title="Casa de prueba"
      location={{ city: null, country: 'Argentina' }}
      value={120}
      imageIds={[]}
    />)

    expect(screen.getByText('Argentina')).toBeVisible()
  })

  it('muestra en español un país guardado en inglés', () => {
    render(<HostCardItem title="Casa" location={{ city: 'Gramado', country: 'Brazil' }} value={120} imageIds={[]} />)

    expect(screen.getByText('Gramado, Brasil')).toBeVisible()
  })

  it('usa la primera imagen y actualiza los datos al cambiar las props', () => {
    const { rerender } = render(<HostCardItem
      title="Casa de prueba"
      location={{ country: 'Argentina' }}
      value={120}
      imageIds={['primera', 'segunda']}
    />)

    expect(screen.getByRole('img', { name: 'Foto de Casa de prueba' }))
      .toHaveAttribute('src', `${API_URL}/img/primera`)

    rerender(<HostCardItem
      title="Otro alojamiento"
      location={{ country: 'Uruguay' }}
      value={80}
      imageIds={['otra']}
    />)

    expect(screen.queryByText('Casa de prueba')).not.toBeInTheDocument()
    expect(screen.getByText('Otro alojamiento')).toBeVisible()
    expect(screen.getByText('Uruguay')).toBeVisible()
    expect(screen.getByText('$80 por noche')).toBeVisible()
    expect(screen.getByRole('img', { name: 'Foto de Otro alojamiento' }))
      .toHaveAttribute('src', `${API_URL}/img/otra`)
  })

  it('no pide ninguna imagen si el alojamiento no tiene fotos', () => {
    render(<HostCardItem
      title="Casa sin fotos"
      location={{ country: 'Argentina' }}
      value={120}
      imageIds={[]}
    />)

    expect(screen.getByText('Casa sin fotos')).toBeVisible()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
