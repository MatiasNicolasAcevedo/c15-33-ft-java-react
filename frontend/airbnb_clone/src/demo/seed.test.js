import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEMO_PASSWORD, demoProperties, demoUsers } from './seed'

const SCRIPTS = '../../scripts/'

/** Propiedades de seed-demo.sh, en el orden de sus argumentos. */
const seededByScript = () => {
  const script = readFileSync(`${SCRIPTS}seed-demo.sh`, 'utf8').replace(/\\\n\s*/g, '')
  return script.split('\n')
    .filter((line) => /^property .*\.jpg/.test(line))
    .map((line) => [...line.slice('property '.length).matchAll(/"([^"]*)"|(\S+)/g)].map(([, quoted, plain]) => quoted ?? plain))
}

describe('datos de la demo online', () => {
  it('son las mismas propiedades que crea seed-demo.sh', () => {
    const inDemo = demoProperties.map((property) => [
      property.imageIds.join(' '), property.title, property.description, String(property.value),
      property.location.country, property.location.city, property.category.toLowerCase(), property.subCategory.toLowerCase(),
      String(property.bathroom), String(property.bed), String(property.bedroom), property.services.join(',').toLowerCase(),
    ])

    expect(inDemo).toHaveLength(12)
    expect(inDemo).toEqual(seededByScript())
  })

  it('usa fotos que existen en scripts/demo-images', () => {
    const files = readdirSync(`${SCRIPTS}demo-images`)

    expect(demoProperties.flatMap(({ imageIds }) => imageIds).filter((photo) => !files.includes(photo))).toEqual([])
  })

  it('usa las cuentas de los scripts', () => {
    const scripts = readFileSync(`${SCRIPTS}seed-demo.sh`, 'utf8') + readFileSync(`${SCRIPTS}create-admin.sh`, 'utf8')

    for (const text of [DEMO_PASSWORD, ...demoUsers.map(({ username }) => username)]) expect(scripts).toContain(text)
  })
})
