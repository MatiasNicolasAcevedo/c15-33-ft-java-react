import { expect, test } from '@playwright/test'
import { seededProperty } from './support'

test('el detalle empieza arriba y al volver la lista recupera la posición', async ({ page, isMobile }) => {
  // En escritorio, el catálogo de demo entra casi completo en la pantalla.
  if (!isMobile) await page.setViewportSize({ width: 1280, height: 400 })
  await page.goto('/')
  const card = page.locator('a[href^="/property-detail/"]').last()
  await expect(card).toBeVisible()

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  // Al hacer clic, Playwright puede volver a desplazar la página: vale la posición de ese momento.
  await page.evaluate(() => {
    addEventListener('click', () => { document.documentElement.dataset.clickedAt = String(scrollY) }, true)
  })
  await card.click()

  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
  const clickedAt = Number(await page.evaluate(() => document.documentElement.dataset.clickedAt))
  expect(clickedAt).toBeGreaterThan(0)
  expect(await page.evaluate(() => scrollY)).toBe(0)

  await page.goBack()
  await expect(card).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(clickedAt)
})

test('la galería pasa las fotos con botones y con el teclado', async ({ page }) => {
  await page.goto(`/property-detail/${seededProperty().id}`)
  const gallery = page.getByRole('group', { name: 'Fotos del alojamiento' })
  const photo = gallery.getByRole('img', { name: /^Foto de/ })
  const first = await photo.getAttribute('src')

  await gallery.getByRole('button', { name: 'Foto siguiente' }).click()
  await expect(gallery.getByText('2 de 2')).toBeVisible()
  await expect(photo).not.toHaveAttribute('src', first!)
  await expect(photo).toHaveJSProperty('naturalWidth', 1)

  await page.keyboard.press('ArrowLeft')
  await expect(gallery.getByText('1 de 2')).toBeVisible()
  await expect(photo).toHaveAttribute('src', first!)
})
