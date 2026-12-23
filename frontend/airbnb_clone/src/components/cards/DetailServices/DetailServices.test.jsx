import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { DetailServices } from './DetailServices'
import { SERVICE_NAMES } from '../../property/propertyOptions'

it('cada servicio de la API tiene su ícono y su texto', () => {
  render(<DetailServices services={Object.keys(SERVICE_NAMES)} />)

  const items = screen.getAllByRole('listitem')
  expect(items.map(({ textContent }) => textContent)).toEqual(Object.values(SERVICE_NAMES))
  for (const item of items) expect(item.querySelector('svg')).toBeInTheDocument()
})
