import { expect, test, type Locator } from '@playwright/test'
import { API_URL, dayFromToday, demoGuest, expectDialogReady, expectSession, isNarrow, login, propertyCard, seededProperty } from './support'

/** A la vista de verdad: `toBeVisible` también acepta lo que quedó fuera de la pantalla o detrás del encabezado fijo. */
const expectReadable = async (message: Locator) => {
  await expect(message).toBeVisible()
  await expect.poll(() => message.evaluate((element) => {
    const { x, y } = element.getBoundingClientRect()
    return document.elementFromPoint(x + 5, y + 5) === element
  })).toBe(true)
}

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
    await expectDialogReady(dialog)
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
    // La página se acomoda para que se lea.
    await expectReadable(page.getByText('¡Listo! Tu reserva está confirmada.'))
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

test('la confirmación queda a la vista aunque la página se acorte al reservar', async ({ page }) => {
  await page.route(`${API_URL}/reservation`, (route) => (route.request().method() === 'POST'
    ? route.fulfill({
      status: 201,
      json: { id: 'viaje', checkIn: dayFromToday(100), checkOut: dayFromToday(103), nights: 3, guests: 1, total: 360 },
    })
    : route.continue()))
  await login(page, demoGuest)

  // En WebKit el desplazamiento se perdía solo a veces: se repite para no depender de la suerte.
  for (let attempt = 1; attempt <= 5; attempt++) {
    await test.step(`intento ${attempt}`, async () => {
      await page.goto(`/property-detail/${seededProperty().id}`)
      await page.getByLabel('Llegada').fill(dayFromToday(100))
      await page.getByLabel('Salida').fill(dayFromToday(103))
      const reserve = page.getByRole('button', { name: 'Reservar' })
      await reserve.evaluate((button) => window.scrollBy(0, button.getBoundingClientRect().top - 260))
      await reserve.click()
      await expectReadable(page.getByText('¡Listo! Tu reserva está confirmada.'))
    })
  }
})
