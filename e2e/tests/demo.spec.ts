import { expect, test } from '@playwright/test'
import { demoGuest, login, loginAsDemoOwner, propertyCard } from './support'

/** Propiedades que crea ./scripts/seed-demo.sh, por ambiente. */
const demoCatalogue = {
  Playa: ['Casa frente al mar', 'Hotel sobre la playa'],
  Lago: ['Casa del lago', 'Departamento con balcón al lago'],
  Montaña: ['Refugio en los Andes'],
  Campo: ['Casa de campo entre viñedos'],
  Pileta: ['Hotel con pileta y jardín'],
  Urbana: ['Departamento con vista a la ciudad', 'Loft con terraza'],
  Tropical: ['Posada en la selva'],
  Cabaña: ['Cabaña alpina en el bosque'],
  Camping: ['Domo bajo las estrellas'],
}
const demoTitles = Object.values(demoCatalogue).flat()

test('la home muestra las 12 propiedades de demo, sin duplicados, con su foto y su lugar', async ({ page }) => {
  expect(demoTitles).toHaveLength(12)
  await page.goto('/')

  for (const title of demoTitles) {
    const card = propertyCard(page, title)
    await expect(card).toHaveCount(1)
    await expect(card.getByRole('img')).toHaveJSProperty('naturalWidth', 1200)
  }
  await expect(propertyCard(page, 'Casa frente al mar')).toContainText('Punta del Diablo, Uruguay')
})

test('cada ambiente de la barra muestra sus propiedades de demo', async ({ page }) => {
  await page.goto('/')

  for (const [environment, titles] of Object.entries(demoCatalogue)) {
    await test.step(environment, async () => {
      await page.getByRole('link', { name: environment, exact: true }).click()

      for (const title of demoTitles) {
        await expect(propertyCard(page, title)).toHaveCount(titles.includes(title) ? 1 : 0)
      }
    })
  }
})

test('el huésped de demo inicia sesión', async ({ page }) => {
  await login(page, demoGuest)

  await expect(page.getByText('Bienvenido: Huésped')).toBeVisible()
})

test('el huésped de demo tiene un viaje reservado', async ({ page }) => {
  await login(page, demoGuest)

  await page.goto('/trips')

  await expect(page.getByRole('link', { name: 'Casa del lago' }).first()).toBeVisible()
})

test('el dueño ve un aviso en lugar del botón para reservar', async ({ page }) => {
  await loginAsDemoOwner(page)

  await propertyCard(page, demoTitles[0]).click()

  await expect(page.getByText('$ 180')).toBeVisible()
  await expect(page.getByText('Este alojamiento es tuyo: no podés reservarlo.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reservar' })).toHaveCount(0)
})
