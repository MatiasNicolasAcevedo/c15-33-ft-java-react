import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SCROLL_POSITIONS, forgetTypedPosition, scrollKey } from './scrollPosition'

const positions = () => JSON.parse(sessionStorage.getItem(SCROLL_POSITIONS))
const openedBy = (type) => vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type }])

describe('posición guardada de cada página', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/property-detail/casa-1?x=1')
    sessionStorage.setItem(SCROLL_POSITIONS, JSON.stringify({ '/property-detail/casa-1?x=1': 200, '/': 300, abc: 50 }))
    return () => window.history.replaceState(null, '', '/')
  })

  it('al escribir la dirección se olvida solo la suya', () => {
    openedBy('navigate')

    forgetTypedPosition()

    expect(positions()).toEqual({ '/': 300, abc: 50 })
  })

  it('en la demo, la clave no lleva la ruta base', () => {
    openedBy('navigate')
    vi.stubEnv('BASE_URL', '/c15-33-ft-java-react/')
    window.history.replaceState(null, '', '/c15-33-ft-java-react/property-detail/casa-1?x=1')

    forgetTypedPosition()

    vi.unstubAllEnvs()
    expect(positions()).toEqual({ '/': 300, abc: 50 })
  })

  it.each(['reload', 'back_forward'])('con %s se conserva', (type) => {
    openedBy(type)

    forgetTypedPosition()

    expect(positions()).toHaveProperty(['/property-detail/casa-1?x=1'], 200)
  })

  it('una página abierta por su dirección usa la ruta como clave; las demás, la suya', () => {
    expect(scrollKey({ key: 'default', pathname: '/trips', search: '' })).toBe('/trips')
    expect(scrollKey({ key: 'abc', pathname: '/trips', search: '' })).toBe('abc')
  })
})
