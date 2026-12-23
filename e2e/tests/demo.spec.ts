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

test('el detalle y la cuenta no ofrecen reservas ni ediciones que no existen', async ({ page }) => {
  await loginAsDemoOwner(page)

  await propertyCard(page, demoTitles[0]).click()
  await expect(page.getByText('$ 180')).toBeVisible()
  await expect(page.getByRole('button', { name: /reservar/i })).toHaveCount(0)

  await page.goto('/personal-info')
  await expect(page.getByRole('textbox', { name: 'Primer nombre' })).toHaveValue('Demo')
  await expect(page.getByRole('button', { name: /guardar|editar/i })).toHaveCount(0)

  await page.goto('/trips')
  await expect(page.getByText('No encontramos esta página')).toBeVisible()
})
