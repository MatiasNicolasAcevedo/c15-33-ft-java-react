import { expect, test, type Page } from '@playwright/test'
import { dayFromToday, expectAccessible, expectSession, photo, propertyCard } from '../tests/support'

/** Fallas de la página y pedidos que salen de la demo: tienen que quedar vacíos. */
const problems: string[] = []

test.beforeEach(async ({ page, baseURL }) => {
  problems.length = 0
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()) })
  page.on('request', (request) => {
    // data: y blob: son fotos que ya están en el navegador.
    const isLocal = [baseURL!, 'data:', 'blob:'].some((start) => request.url().startsWith(start))
    if (!isLocal || request.method() !== 'GET') problems.push(`${request.method()} ${request.url()}`)
  })
  await page.goto('./')
  // Cambiar de página con código en camino lo cancela, y Firefox y WebKit lo anotan como error.
  await expect(propertyCard(page, 'Casa del lago')).toBeVisible()
})

test.afterEach(() => expect(problems).toEqual([]))

const enterAs = (page: Page, name: string) =>
  page.getByRole('complementary', { name: 'Demo' }).getByRole('button', { name }).click()

test('la portada avisa que es una demo y muestra las 12 propiedades con su foto', async ({ page }) => {
  await expect(page.getByText(/datos simulados en tu navegador, sin relación con Airbnb/)).toBeVisible()

  const photos = page.getByRole('region', { name: 'Alojamientos' }).getByRole('img')
  await expect(photos).toHaveCount(12)
  for (const image of await photos.all()) await expect(image).toHaveJSProperty('naturalWidth', 1200)
  await expectAccessible(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0)
})

test('la banda aparece junto con la página, sin moverla', async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('header, main') && !document.querySelector('aside[aria-label="Demo"]')) {
        document.documentElement.dataset.withoutBanner = 'true'
      }
    }).observe(document, { childList: true, subtree: true })
  })
  await page.reload()

  await expect(page.getByRole('complementary', { name: 'Demo' })).toBeVisible()
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-without-banner')
})

test('un huésped entra en un clic, reserva y ve su viaje después de recargar', async ({ page }) => {
  await enterAs(page, 'Huésped')
  await expectSession(page, 'Huésped')

  await propertyCard(page, 'Loft con terraza').click()
  await expect(page).toHaveURL(/\/property-detail\/loft-con-terraza$/)
  await page.reload()
  await page.getByLabel('Llegada').fill(dayFromToday(10))
  await page.getByLabel('Salida').fill(dayFromToday(12))
  await page.getByRole('button', { name: 'Reservar' }).click()
  await expect(page.getByText('¡Listo! Tu reserva está confirmada.')).toBeVisible()

  await page.goto('trips')
  await expect(page.getByRole('listitem').filter({ hasText: 'Loft con terraza' })).toContainText('Total: $ 210')
  await expect(page.getByRole('listitem').filter({ hasText: 'Casa del lago' })).toBeVisible()
})

test('un anfitrión publica con su foto, que sigue después de recargar', async ({ page }) => {
  await enterAs(page, 'Anfitrión')
  await expect(page).toHaveURL(/\/properties$/)

  await page.goto('property-register')
  await page.getByLabel('Título').fill('Cabaña de prueba')
  await page.getByLabel('Descripción').fill('Con vista al lago.')
  await page.getByLabel('Fotos').setInputFiles(photo)
  await page.getByLabel('Precio por noche (USD)').fill('150')
  await page.getByRole('combobox', { name: 'País', exact: true }).selectOption('Argentina')
  await page.getByLabel('Ciudad', { exact: true }).fill('Villa La Angostura')
  await page.getByRole('combobox', { name: 'Categoría', exact: true }).selectOption('Casa')
  await page.getByRole('combobox', { name: 'Subcategoría', exact: true }).selectOption('Lago')
  await page.getByLabel('Baños').fill('1')
  await page.getByLabel('Camas').fill('2')
  await page.getByLabel('Dormitorios').fill('1')
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.getByText('Publicaste «Cabaña de prueba».')).toBeVisible()
  await expect(page).toHaveURL(/\/property-detail\/[^/]+$/)

  await page.goto('properties')
  await expect(propertyCard(page, 'Cabaña de prueba').getByRole('img')).toHaveJSProperty('naturalWidth', 1)

  await test.step('agrega una foto idéntica, la pone de portada y quita la otra', async () => {
    const photos = page.getByRole('list', { name: 'Fotos en orden' }).getByRole('img')
    await page.getByRole('link', { name: 'Editar Cabaña de prueba' }).click()
    await page.getByLabel('Agregar fotos').setInputFiles(photo)
    await page.getByRole('button', { name: 'Usar como portada: foto 2' }).click()
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText('Guardamos los cambios.')).toBeVisible()
    await expect(photos).toHaveCount(2)
    const cover = await photos.first().getAttribute('src')
    await page.getByRole('button', { name: 'Quitar foto 2' }).click()
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(photos).toHaveCount(1)
    await expect(photos).toHaveAttribute('src', cover!)
    await expect(photos).toHaveJSProperty('naturalWidth', 1)
  })

  await page.getByRole('button', { name: 'Reiniciar datos' }).click()
  await expect(page.getByRole('button', { name: 'Iniciar Sesión', exact: true })).toBeVisible()
  await expect(propertyCard(page, 'Casa del lago')).toBeVisible()
  await expect(propertyCard(page, 'Cabaña de prueba')).toHaveCount(0)
})

test('un administrador ve el panel', async ({ page }) => {
  await enterAs(page, 'Admin')

  await expect(page).toHaveURL(/\/admin-panel$/)
  await expect(page.getByText('demo-guest@clonair.local')).toBeVisible()
  await expectAccessible(page)
})

test('las direcciones que no son un archivo también abren', async ({ page }) => {
  // GitHub Pages manda la app con código 404: el navegador lo anota en la consola, pero la pantalla es la que corresponde.
  await page.goto('filtered-properties/Playa')
  await expect(page.getByRole('heading', { name: /Playa/ })).toBeVisible()
  await page.goto('no-existe')
  await expect(page.getByText('No encontramos esta página')).toBeVisible()

  expect(problems.every((problem) => problem.includes('404'))).toBe(true)
  problems.length = 0
})
