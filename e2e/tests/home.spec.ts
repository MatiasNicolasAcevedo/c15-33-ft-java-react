import { expect, test } from '@playwright/test'
import { propertyCard, seededProperty } from './support'

test('la home muestra una propiedad con su foto y lleva al detalle', async ({ page }) => {
  const { id, title } = seededProperty()
  await page.goto('/')

  const card = propertyCard(page, title)
  await expect(card).toBeVisible()
  await expect(card.getByRole('img')).toHaveJSProperty('naturalWidth', 1)

  await card.click()
  await expect(page).toHaveURL(`/property-detail/${id}`)
  await expect(page.getByText(title)).toBeVisible()
})

test('el detalle se abre por enlace y sigue al recargar', async ({ page }) => {
  const { id, title } = seededProperty()
  await page.goto(`/property-detail/${id}`)
  await expect(page.getByText(title)).toBeVisible()
  await expect(page.getByText('Anfitrión: Demo')).toBeVisible()

  await page.reload()
  await expect(page.getByText(title)).toBeVisible()
})

test('un enlace a una propiedad inexistente lo explica', async ({ page }) => {
  await page.goto('/property-detail/no-existe')

  await expect(page.getByText('No encontramos este alojamiento')).toBeVisible()
})
