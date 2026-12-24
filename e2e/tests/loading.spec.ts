import { expect, test, type Page } from '@playwright/test'
import { loginAsDemoOwner, seededProperty } from './support'

/** El archivo del detalle, tanto en el build como en `dev.sh`. */
const DETAIL_CODE = /DetailContainerCard[^/]*\.jsx?(\?.*)?$/

const FORMS_CODE = /\/Forms[^/]*\.jsx?(\?.*)?$/
const MENU_CODE = /\/AccountMenuList[^/]*\.jsx?(\?.*)?$/
const FILTERS_CODE = /\/FiltersDialog[^/]*\.jsx?(\?.*)?$/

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

test('si el código de una pantalla no llega, se puede reintentar sin recargar la página', async ({ page }) => {
  await page.goto('/')
  await expect(card(page)).toBeVisible()
  await page.evaluate(() => { document.body.dataset.sameDocument = 'yes' })
  await page.route(DETAIL_CODE, (route) => route.abort())
  await card(page).click()
  await expect(page.getByText('No pudimos abrir esta pantalla')).toBeVisible()
  await expect(page.getByRole('banner')).toBeVisible()

  // Volver al inicio y abrirla otra vez la descarga de nuevo.
  await page.getByRole('link', { name: 'Clonair, ir al inicio' }).click()
  await card(page).click()
  await expect(page.getByText('No pudimos abrir esta pantalla')).toBeVisible()

  await page.unroute(DETAIL_CODE)
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
  expect(await page.evaluate(() => document.body.dataset.sameDocument)).toBe('yes')
})

test('si el código de una pantalla no llega, «Recargar» también la recupera', async ({ page }) => {
  await page.goto('/')
  await expect(card(page)).toBeVisible()
  await page.route(DETAIL_CODE, (route) => route.abort())
  await card(page).click()
  const reload = page.getByRole('button', { name: 'Recargar' })
  await expect(reload).toBeVisible()

  await page.unroute(DETAIL_CODE)
  await reload.click()
  await expect(page.getByText(/^Anfitrión:/)).toBeVisible()
})

test('los diálogos se descargan recién al abrirlos', async ({ page }) => {
  const requested: string[] = []
  page.on('request', (request) => { requested.push(request.url()) })
  const wasRequested = (code: RegExp) => requested.some((url) => code.test(url))
  await page.goto('/')
  await expect(card(page)).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(wasRequested(FORMS_CODE)).toBe(false)
  expect(wasRequested(FILTERS_CODE)).toBe(false)

  await page.getByRole('button', { name: 'Filtrar' }).click()
  await expect(page.getByRole('dialog', { name: 'Filtros' })).toBeVisible()
  expect(wasRequested(FILTERS_CODE)).toBe(true)
  expect(wasRequested(FORMS_CODE)).toBe(false)
})

test('si un diálogo no llega, hay un aviso y al volver a tocar el botón se abre', async ({ page }) => {
  await page.goto('/')
  await page.route(FORMS_CODE, (route) => route.abort())
  const open = page.getByRole('button', { name: 'Iniciar Sesión' })
  await open.click()
  const notice = page.getByRole('alert').filter({ hasText: 'No pudimos abrir' })
  await expect(notice).toBeVisible()

  await page.unroute(FORMS_CODE)
  await open.click()
  await expect(page.getByRole('dialog', { name: 'Iniciar Sesión' })).toBeVisible()
  await expect(notice).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('el menú de la cuenta se descarga y se abre con el primer clic, aunque la descarga falle antes', async ({ page }) => {
  await page.route(MENU_CODE, (route) => route.abort())
  await loginAsDemoOwner(page)
  const button = page.getByRole('button', { name: 'Menu', exact: true })
  await button.click()
  await expect(page.getByRole('alert').filter({ hasText: 'No pudimos abrir' })).toBeVisible()

  await page.unroute(MENU_CODE)
  await button.click()
  await expect(page.getByRole('menu')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(button).toBeFocused()
  await button.click()
  await page.getByRole('menuitem', { name: 'Cuenta' }).click()
  await expect(page).toHaveURL(/\/account-settings$/)
})
