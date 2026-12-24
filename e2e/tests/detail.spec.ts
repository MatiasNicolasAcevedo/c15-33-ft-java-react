import { expect, test } from '@playwright/test'
import { isNarrow, seededProperty } from './support'

test('el detalle empieza arriba y al volver la lista recupera la posición', async ({ page }) => {
  // En escritorio, el catálogo de demo entra casi completo en la pantalla.
  if (!isNarrow(page)) await page.setViewportSize({ width: 1280, height: 400 })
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

test('el detalle abierto por su dirección empieza arriba, y al recargarlo conserva la posición', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 400 })
  const scrollY = () => page.evaluate(() => window.scrollY)
  await page.goto('/')
  await expect(page.locator('a[href^="/property-detail/"]').last()).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 300))
  await expect.poll(scrollY).toBe(300)

  await page.goto(`/property-detail/${seededProperty().id}`)
  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reservar' })).toBeAttached()
  expect(await scrollY()).toBe(0)

  await page.evaluate(() => window.scrollTo(0, 200))
  await expect.poll(scrollY).toBe(200)
  await page.reload()
  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
  await expect.poll(scrollY).toBe(200)
})

test('al volver a escribir una dirección ya visitada, el detalle empieza arriba', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 400 })
  const scrollY = () => page.evaluate(() => window.scrollY)
  const detail = `/property-detail/${seededProperty().id}`
  await page.goto(detail)
  await expect(page.getByRole('button', { name: 'Reservar' })).toBeAttached()
  await page.evaluate(() => window.scrollTo(0, 200))
  await expect.poll(scrollY).toBe(200)

  await page.goto('/')
  await expect(page.locator('a[href^="/property-detail/"]').last()).toBeVisible()
  await page.goto(detail)

  await expect(page.getByRole('button', { name: 'Reservar' })).toBeAttached()
  expect(await scrollY()).toBe(0)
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
