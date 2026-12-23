import { countries } from 'countries-list'

const spanishNames = new Intl.DisplayNames('es', { type: 'region' })

const normalize = (name) => name.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

// La base guarda el nombre en inglés, como lo mandan los formularios. En español se escribe en el buscador y en la URL.
const codes = new Map(
  Object.entries(countries).flatMap(([code, { name }]) =>
    [name, spanishNames.of(code)].map((text) => [normalize(text), code]))
)

/** Nombre en español de un país escrito en inglés o en español; uno desconocido queda como está. */
export const countryLabel = (name) => {
  const code = codes.get(normalize(name))
  return code ? spanishNames.of(code) : name
}

export const isSameCountry = (a, b) => normalize(countryLabel(a)) === normalize(countryLabel(b))
