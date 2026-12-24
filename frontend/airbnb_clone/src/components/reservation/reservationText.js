/** «1 noche», «2 noches». */
export const count = (amount, singular, plural) => `${amount} ${amount === 1 ? singular : plural}`

export const nightsText = (nights) => count(nights, 'noche', 'noches')

export const guestsText = (guests) => count(guests, 'huésped', 'huéspedes')

/** «$ 1.250» o «$ 99,50»: los centavos aparecen solo si los hay. */
export const formatPrice = (amount) => `$ ${amount.toLocaleString('es-AR', {
  minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
})}`
