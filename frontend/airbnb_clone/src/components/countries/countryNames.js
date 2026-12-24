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

/** «Gramado, Brasil». Una propiedad vieja puede no tener ciudad. */
export const placeText = ({ city, country }) => [city, country && countryLabel(country)].filter(Boolean).join(', ')

const options = Object.entries(countries)
  .map(([code, { name }]) => ({ name: spanishNames.of(code), value: name }))
  .sort((a, b) => a.name.localeCompare(b.name, 'es'))

/** Opciones de una lista: se leen en español y mandan el nombre en inglés. Un valor guardado que no está se agrega, para no cambiarlo sin querer. */
export const countryOptions = (value) => !value || options.some((option) => option.value === value)
  ? options
  : [{ name: value, value }, ...options]

export const isSameCountry = (a, b) => normalize(countryLabel(a)) === normalize(countryLabel(b))
