import { expect, test } from '@playwright/test'
import { seededProperty } from './support'

test('la pestaña tiene ícono y título, y «Saltar al contenido» funciona con el teclado', async ({ page, request }) => {
  const { id, title } = seededProperty()
  await page.goto('/')
  await expect(page).toHaveTitle(/^Clonair/)
  await expect(page.getByText(title)).toBeVisible()

  // El servidor responde index.html a lo que no existe: se mira el tipo, no solo el estado.
  const icon = await page.locator('link[rel="icon"]').getAttribute('href')
  const response = await request.get(icon!)
  expect(response.headers()['content-type']).toContain('image/svg+xml')

  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Saltar al contenido' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()

  await page.goto(`/property-detail/${id}`)
  await expect(page).toHaveTitle(`${title} · Clonair`)
})
