import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CATEGORY_NAMES, SERVICE_NAMES, SUBCATEGORY_NAMES } from './propertyOptions'

const apiSources = resolve(import.meta.dirname, '../../../../../backend/src/main/java/com/clonair/back/property')

const enumValues = (name) => readFileSync(resolve(apiSources, `${name}.java`), 'utf8')
  .match(/enum \w+ \{([^;}]*)/)[1]
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)

describe('Textos de los valores de la API', () => {
  it.each([
    ['Category', CATEGORY_NAMES],
    ['SubCategory', SUBCATEGORY_NAMES],
    ['ServiceType', SERVICE_NAMES],
  ])('cada valor de %s tiene su texto', (name, texts) => {
    const values = enumValues(name)

    expect(values.length).toBeGreaterThan(0)
    expect(Object.keys(texts).sort()).toEqual(values.sort())
    for (const text of Object.values(texts)) expect(text).toMatch(/^[A-ZÁÉÍÓÚ][a-záéíóúñ]/)
  })
})
