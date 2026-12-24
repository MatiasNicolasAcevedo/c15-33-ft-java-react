import { expect, test } from '@playwright/test'
import { dayFromToday, demoGuest, expectSession, isNarrow, propertyCard, seededProperty } from './support'

test('un huésped entra al reservar, ve su viaje, no puede repetir las fechas y lo cancela', async ({ page }) => {
  const { title } = seededProperty()
  // Los dos anchos corren a la vez sobre la misma propiedad: cada uno usa sus fechas.
  const start = isNarrow(page) ? 60 : 20
  const checkIn = page.getByLabel('Llegada')
  const checkOut = page.getByLabel('Salida')
  const reserve = page.getByRole('button', { name: 'Reservar' })

  await test.step('elige fechas sin sesión y ve el total y el aviso', async () => {
    await page.goto('/')
    await propertyCard(page, title).click()
    await checkIn.fill(dayFromToday(start))
    await checkOut.fill(dayFromToday(start + 3))
    await page.getByLabel('Huéspedes').selectOption('2 huéspedes')

    await expect(page.getByText('$ 120 × 3 noches')).toBeVisible()
    await expect(page.getByText('$ 360').last()).toBeVisible()
    await expect(page.getByText(/no se cobra nada/)).toBeVisible()
  })

  await test.step('al reservar entra y conserva lo elegido', async () => {
    await reserve.click()
    const dialog = page.getByRole('dialog', { name: 'Iniciar Sesión' })
    await dialog.getByLabel('Mail').fill(demoGuest.username)
    await dialog.getByLabel('Contraseña', { exact: true }).fill(demoGuest.password)
    await dialog.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await expectSession(page, demoGuest.firstname)
    await expect(dialog).toBeHidden()

    await expect(checkIn).toHaveValue(dayFromToday(start))
    await expect(checkOut).toHaveValue(dayFromToday(start + 3))
  })

  await test.step('reserva', async () => {
    // Con el botón apenas debajo del encabezado fijo, la confirmación aparece más arriba, detrás de él.
    await reserve.evaluate((button) => window.scrollBy(0, button.getBoundingClientRect().top - 260))
    await reserve.click()
    const message = page.getByText('¡Listo! Tu reserva está confirmada.')
    await expect(message).toBeVisible()
    // La página se acomoda para que se lea.
    await expect.poll(() => message.evaluate((element) => {
      const { x, y } = element.getBoundingClientRect()
      return document.elementFromPoint(x + 5, y + 5) === element
    })).toBe(true)
  })

  await test.step('esas fechas quedan ocupadas', async () => {
    await page.reload()
    await expect(page.getByRole('list', { name: 'Fechas ocupadas' })).toBeVisible()
    await checkIn.fill(dayFromToday(start + 1))
    await expect(checkIn).toHaveAccessibleDescription(/^Esa noche está ocupada/)
  })

  // El botón de cancelar lleva la llegada en su nombre: distingue este viaje del que reserva el otro ancho.
  const arrival = `, ${Number(dayFromToday(start).slice(-2))} `
  const trip = page.getByRole('listitem').filter({ hasText: title })
  const ownTrip = trip.filter({ has: page.getByRole('button', { name: `Cancelar viaje: ${title}${arrival}` }) })

  await test.step('lo ve en «Mis viajes», desde el menú', async () => {
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('menuitem', { name: 'Mis viajes' }).click()
    await expect(ownTrip).toHaveCount(1)
    await expect(ownTrip).toContainText('2 huéspedes · Total: $ 360')
  })

  await test.step('lo cancela', async () => {
    await ownTrip.getByRole('button', { name: /^Cancelar viaje/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Sí, cancelar' }).click()

    await expect(page.getByText(`Cancelaste el viaje a «${title}».`)).toBeVisible()
    await expect(ownTrip).toHaveCount(0)
    await expect(trip.filter({ hasText: 'Cancelado' }).first()).toBeVisible()
  })
})
