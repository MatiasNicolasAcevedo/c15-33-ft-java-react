import { expect, test, type Page } from '@playwright/test'
import { expectSession, loginAsDemoOwner, photo, propertyCard, seededProperty } from './support'

async function openFromMenu(page: Page, item: string) {
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('menu').getByText(item, { exact: true }).click()
}

async function openMyProperties(page: Page) {
  await openFromMenu(page, 'Cuenta')
  await page.getByRole('link', { name: 'Información de las propiedades' }).click()
  await expect(page).toHaveURL('/properties')
}

test('el propietario publica una propiedad con foto y la borra sin perder lo demás', async ({ page }, testInfo) => {
  const title = `Cabaña ${testInfo.project.name} ${testInfo.repeatEachIndex} ${Date.now()}`
  await loginAsDemoOwner(page)

  await test.step('publicar', async () => {
    await openFromMenu(page, 'Publicar una propiedad')
    await page.getByLabel('Título').fill(title)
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

    await expect(page).toHaveURL('/properties')
    await expect(page.getByText(`Publicaste «${title}».`)).toBeVisible()
  })

  const card = propertyCard(page, title)

  await test.step('verla en «Propiedades»', async () => {
    await openMyProperties(page)
    await expect(card).toBeVisible()
    await expect(card.getByRole('img')).toHaveJSProperty('naturalWidth', 1)
    await expect(page.getByText(/^Publicaste/)).toHaveCount(0)
  })

  await test.step('el detalle muestra la ciudad escrita', async () => {
    await card.click()
    await expect(page.getByRole('region', { name: 'Alojamiento' }).getByText('Villa La Angostura, Argentina')).toBeVisible()
    await page.goBack()
  })

  await test.step('borrarla', async () => {
    await page.getByRole('button', { name: `Eliminar ${title}` }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Eliminar', exact: true }).click()
    await expect(page.getByRole('status')).toHaveText(`Eliminaste «${title}».`)
    await expect(card).toHaveCount(0)
  })

  await test.step('el propietario y su otra propiedad siguen', async () => {
    await page.reload()
    await expectSession(page)
    await expect(propertyCard(page, seededProperty().title)).toBeVisible()
    await expect(card).toHaveCount(0)

    // Un token viejo no alcanza para probarlo: la cuenta tiene que poder iniciar sesión de nuevo.
    await page.evaluate(() => localStorage.clear())
    await loginAsDemoOwner(page)
  })
})
