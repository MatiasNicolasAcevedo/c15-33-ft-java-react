import { expect, test, type Page } from '@playwright/test'
import { expectSession, loginAsDemoOwner, photo, seededProperty } from './support'

/** Elige una opción de la enésima lista: las de baños, camas y dormitorios no tienen nombre accesible. */
async function choose(page: Page, index: number, option: string) {
  await page.getByRole('combobox').nth(index).click()
  await page.getByRole('option', { name: option, exact: true }).click()
  await expect(page.getByRole('listbox')).toBeHidden()
}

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
  const title = `Cabaña ${testInfo.project.name} ${Date.now()}`
  await loginAsDemoOwner(page)

  await test.step('publicar', async () => {
    await openFromMenu(page, 'Registrar una Propiedad')
    await page.locator('input[name="title"]').fill(title)
    await page.locator('textarea[name="description"]').fill('Con vista al lago.')
    await page.locator('input[name="images"]').setInputFiles(photo)
    await page.locator('input[name="value"]').fill('150')
    await choose(page, 0, 'Argentina')
    await choose(page, 1, 'Casa')
    await choose(page, 2, 'Lago')
    await choose(page, 3, '1')
    await choose(page, 4, '2')
    await choose(page, 5, '1')
    await page.getByRole('button', { name: 'Enviar Formulario' }).click()

    await expect(page.getByText('¡Propiedad Registrada!')).toBeVisible()
    await page.getByRole('button', { name: 'Volver a Inicio' }).click()
    await expect(page).toHaveURL('/')
  })

  const card = page.getByRole('link', { name: title })

  await test.step('verla en «Propiedades»', async () => {
    await openMyProperties(page)
    await expect(card).toBeVisible()
    await expect(card.getByRole('img')).toHaveJSProperty('naturalWidth', 1)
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
    await expect(page.getByRole('link', { name: seededProperty().title })).toBeVisible()
    await expect(card).toHaveCount(0)

    // Un token viejo no alcanza para probarlo: la cuenta tiene que poder iniciar sesión de nuevo.
    await page.evaluate(() => localStorage.clear())
    await loginAsDemoOwner(page)
  })
})
