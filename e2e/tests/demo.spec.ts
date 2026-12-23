import { expect, test } from '@playwright/test'
import { loginAsDemoOwner, propertyCard } from './support'

/** Propiedades que crea ./scripts/seed-demo.sh. */
const demoTitles = ['Casa frente al mar', 'Refugio en los Andes', 'Casa del lago', 'Departamento con vista a la ciudad']

test('la home muestra las propiedades de demo, sin duplicados y con su foto', async ({ page }) => {
  await page.goto('/')

  for (const title of demoTitles) {
    const card = propertyCard(page, title)
    await expect(card).toHaveCount(1)
    await expect(card.getByRole('img')).toHaveJSProperty('naturalWidth', 1200)
  }
})

test('la app todavía no ofrece reservas', async ({ page }) => {
  await loginAsDemoOwner(page)

  await propertyCard(page, demoTitles[0]).click()
  await expect(page.getByText('$ 180')).toBeVisible()
  await expect(page.getByRole('button', { name: /reservar/i })).toHaveCount(0)

  await page.goto('/trips')
  await expect(page.getByText('No encontramos esta página')).toBeVisible()
})
