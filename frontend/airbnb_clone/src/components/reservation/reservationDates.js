// Las fechas son textos AAAA-MM-DD, como los manda la API: se pueden comparar con < y >.

/** Reglas de docs/specs/reservations.md. */
const MAX_NIGHTS = 30
const MAX_DAYS_AHEAD = 365

const DAY = 24 * 60 * 60 * 1000

const formatter = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const formatDate = (date) => formatter.format(new Date(date))

export const formatStay = ({ checkIn, checkOut }) => `${formatDate(checkIn)} al ${formatDate(checkOut)}`

export const addDays = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

/** Hoy en la zona horaria de la persona. */
export const today = () => {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10)
}

/** Última llegada que acepta la API, que calcula «hoy» en UTC−12. */
export const lastCheckIn = () => addDays(new Date(Date.now() - DAY / 2).toISOString().slice(0, 10), MAX_DAYS_AHEAD)

export const lastCheckOut = (checkIn) => addDays(checkIn, MAX_NIGHTS)

export const countNights = ({ checkIn, checkOut }) => Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY)

/**
 * Motivo por el que no se puede reservar, por campo; vacío si las fechas elegidas sirven.
 * Una fecha sin elegir no es un error. `reserved`: [{ checkIn, checkOut }]; se puede llegar el día en que otro sale.
 */
export const validateStay = ({ checkIn, checkOut }, reserved = []) => {
  if (!checkIn) return {}

  if (checkIn < today()) return { checkIn: 'La llegada no puede ser una fecha pasada.' }
  if (checkIn > lastCheckIn()) return { checkIn: `Se puede reservar con hasta ${MAX_DAYS_AHEAD} días de anticipación.` }

  const taken = reserved.find((stay) => stay.checkIn <= checkIn && checkIn < stay.checkOut)
  if (taken) return { checkIn: `Esa noche está ocupada: del ${formatStay(taken)}.` }

  if (!checkOut) return {}

  const nights = countNights({ checkIn, checkOut })
  if (nights < 1) return { checkOut: 'La salida tiene que ser posterior a la llegada.' }
  if (nights > MAX_NIGHTS) return { checkOut: `Se pueden reservar hasta ${MAX_NIGHTS} noches.` }

  const crossed = reserved.find((stay) => stay.checkIn < checkOut && stay.checkOut > checkIn)
  if (crossed) return { checkOut: `Hay noches ocupadas en el medio: del ${formatStay(crossed)}.` }

  return {}
}
