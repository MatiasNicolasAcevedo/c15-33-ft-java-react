import { describe, expect, it } from 'vitest'
import { countryLabel, countryOptions, isSameCountry } from './countryNames'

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

  it('las listas muestran el nombre en español, en orden alfabético, y guardan el nombre en inglés', () => {
    const options = countryOptions('')
    const names = options.map(({ name }) => name)

    expect(options).toContainEqual({ name: 'Brasil', value: 'Brazil' })
    expect(options).toContainEqual({ name: 'España', value: 'Spain' })
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es')))
    expect(new Set(names).size).toBe(names.length)
  })

  it('un valor guardado que no está en la lista se agrega, sin cambiarlo', () => {
    expect(countryOptions('Atlántida')[0]).toEqual({ name: 'Atlántida', value: 'Atlántida' })
    expect(countryOptions('Spain')).toHaveLength(countryOptions('').length)
  })
})
