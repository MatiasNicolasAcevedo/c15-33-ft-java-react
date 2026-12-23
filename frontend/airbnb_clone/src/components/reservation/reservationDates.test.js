import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { countNights, lastCheckIn, today, validateStay } from './reservationDates'
import { formatPrice } from './reservationText'

const reserved = [{ checkIn: '2027-03-10', checkOut: '2027-03-15' }]

describe('fechas de una reserva', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-03-01T15:00:00Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it.each([
    ['llegada pasada', '2027-02-28', '', { checkIn: 'La llegada no puede ser una fecha pasada.' }],
    ['llegada a más de 365 días', '2028-03-01', '', { checkIn: 'Se puede reservar con hasta 365 días de anticipación.' }],
    ['salida anterior a la llegada', '2027-03-05', '2027-03-04', { checkOut: 'La salida tiene que ser posterior a la llegada.' }],
    ['salida el mismo día', '2027-03-05', '2027-03-05', { checkOut: 'La salida tiene que ser posterior a la llegada.' }],
    ['31 noches', '2027-04-01', '2027-05-02', { checkOut: 'Se pueden reservar hasta 30 noches.' }],
    ['llegada en una noche ocupada', '2027-03-14', '', { checkIn: expect.stringMatching(/^Esa noche está ocupada: del 10 .* al 15 /) }],
    ['estadía que cruza una reserva', '2027-03-08', '2027-03-16', { checkOut: expect.stringMatching(/^Hay noches ocupadas en el medio/) }],
  ])('rechaza: %s', (_name, checkIn, checkOut, errors) => {
    expect(validateStay({ checkIn, checkOut }, reserved)).toEqual(errors)
  })

  it.each([
    ['sin elegir', '', ''],
    ['solo la salida', '', '2027-03-04'],
    ['hoy', '2027-03-01', '2027-03-02'],
    ['a 365 días', '2028-02-29', '2028-03-01'],
    ['30 noches', '2027-04-01', '2027-05-01'],
    ['sale el día en que llega otra persona', '2027-03-08', '2027-03-10'],
    ['llega el día en que se va otra persona', '2027-03-15', '2027-03-17'],
  ])('acepta: %s', (_name, checkIn, checkOut) => {
    expect(validateStay({ checkIn, checkOut }, reserved)).toEqual({})
  })

  it('cuenta las noches entre meses y años', () => {
    expect(countNights({ checkIn: '2027-12-30', checkOut: '2028-01-02' })).toBe(3)
  })

  it('calcula la última llegada con el «hoy» de la API, en UTC−12', () => {
    vi.setSystemTime(new Date('2027-03-02T11:59:00Z'))
    expect(lastCheckIn()).toBe('2028-02-29')
    vi.setSystemTime(new Date('2027-03-02T12:00:00Z'))
    expect(lastCheckIn()).toBe('2028-03-01')
  })

  it('«hoy» es el día local de la persona, aunque en UTC ya sea mañana', () => {
    vi.stubEnv('TZ', 'America/Argentina/Buenos_Aires')
    vi.setSystemTime(new Date('2027-03-02T01:00:00Z'))

    expect(today()).toBe('2027-03-01')
  })
})

it.each([[120, '$ 120'], [1250, '$ 1.250'], [99.5, '$ 99,50'], [30000000, '$ 30.000.000']])('escribe el precio %d', (amount, text) => {
  expect(formatPrice(amount)).toBe(text)
})
