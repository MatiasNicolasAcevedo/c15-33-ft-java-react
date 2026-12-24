import { expect, test, type Page } from '@playwright/test'
import { seededProperty } from './support'

/** El archivo del detalle, tanto en el build como en `dev.sh`. */
const DETAIL_CODE = /DetailContainerCard[^/]*\.jsx?(\?.*)?$/

/** Retiene el código del detalle hasta llamar a la función que devuelve. */
const holdDetailCode = async (page: Page) => {
  let release = () => {}
  const released = new Promise<void>((resolve) => { release = resolve })
  await page.route(DETAIL_CODE, async (route) => {
    await released
    await route.continue()
  })
  return release
}

const card = (page: Page) => page.locator(`a[href="/property-detail/${seededProperty().id}"]`)

test('al cambiar de pantalla, la anterior sigue a la vista con un aviso hasta que llega la nueva', async ({ page }) => {
  const release = await holdDetailCode(page)
  await page.goto('/')
  await card(page).click()

  await expect(page.getByRole('status').filter({ hasText: 'Cargando…' })).toBeVisible()
  await expect(card(page)).toBeVisible()

  release()
  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
  await expect(page).toHaveURL(/\/property-detail\//)
  await expect(page.getByText('Cargando…')).toHaveCount(0)
})

test('al abrir una pantalla por su dirección, el encabezado aparece antes que su código y no se mueve', async ({ page }) => {
  const release = await holdDetailCode(page)
  // Sin esperar a «load»: el código retenido lo demora.
  await page.goto(`/property-detail/${seededProperty().id}`, { waitUntil: 'commit' })

  const header = page.getByRole('banner')
  await expect(header).toBeVisible()
  await expect(page.getByRole('main').getByText('Cargando…')).toBeVisible()
  const before = await header.boundingBox()

  release()
  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
  expect(await header.boundingBox()).toEqual(before)
})

test('si el código de una pantalla no llega, hay un error con la opción de recargar', async ({ page }) => {
  await page.goto('/')
  await expect(card(page)).toBeVisible()
  await page.route(DETAIL_CODE, (route) => route.abort())
  await card(page).click()
  await expect(page.getByText('Algo salió mal')).toBeVisible()

  await page.unroute(DETAIL_CODE)
  await page.getByRole('button', { name: 'Recargar' }).click()
  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
})
