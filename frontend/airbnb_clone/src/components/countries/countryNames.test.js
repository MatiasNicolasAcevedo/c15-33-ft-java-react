import { describe, expect, it } from 'vitest'
import { countryLabel, isSameCountry } from './countryNames'

describe('nombres de países', () => {
  it.each([
    ['Brazil', 'Brasil'],
    ['Brasil', 'Brasil'],
    ['peru', 'Perú'],
    ['Argentina', 'Argentina'],
    ['Narnia', 'Narnia'],
  ])('%s se muestra como %s', (name, label) => {
    expect(countryLabel(name)).toBe(label)
  })

  it('reconoce el mismo país en los dos idiomas y no confunde los que se parecen', () => {
    expect(isSameCountry('Brazil', 'brasil')).toBe(true)
    expect(isSameCountry('Narnia', 'narnia')).toBe(true)
    expect(isSameCountry('Niger', 'Nigeria')).toBe(false)
    expect(isSameCountry('Dominica', 'Dominican Republic')).toBe(false)
  })
})
