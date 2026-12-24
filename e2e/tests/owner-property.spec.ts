import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, expectSession, loginAsDemoOwner, photo, propertyCard, seededProperty } from './support'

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

    await expect(page).toHaveURL(/\/property-detail\/[^/]+$/)
    await expect(page.getByText(`Publicaste «${title}».`)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Alojamiento' }).getByText('Villa La Angostura, Argentina')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await expect(page.getByText(/^Publicaste/)).toHaveCount(0)
  })

  const card = propertyCard(page, title)

  await test.step('verla en «Propiedades»', async () => {
    await openMyProperties(page)
    await expect(card).toBeVisible()
    await expect(card.getByRole('img')).toHaveJSProperty('naturalWidth', 1)
  })

  await test.step('agregar una foto y después quitar solo la primera', async () => {
    const photos = page.getByRole('list', { name: 'Fotos en orden' }).getByRole('img')
    await page.getByRole('link', { name: `Editar ${title}` }).click()
    await expect(photos).toHaveCount(1)
    await page.getByLabel('Agregar fotos').setInputFiles({ ...photo, name: 'otra.png' })
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText('Guardamos los cambios.')).toBeVisible()
    await expect(photos).toHaveCount(2)
    const added = await photos.nth(1).getAttribute('src')

    await page.getByRole('button', { name: 'Quitar foto 1' }).click()
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(photos).toHaveCount(1)
    await expect(photos).toHaveAttribute('src', added!)
    await expect(photos).toHaveJSProperty('naturalWidth', 1)
  })

  await test.step('elegir otra portada y ordenar con el teclado', async () => {
    const photos = page.getByRole('list', { name: 'Fotos en orden' }).getByRole('img')
    const previous = await photos.getAttribute('src')
    await page.getByLabel('Agregar fotos').setInputFiles([{ ...photo, name: 'dos.png' }, { ...photo, name: 'tres.png' }])
    await expect(photos).toHaveCount(3)
    await expect(photos.nth(2)).toHaveJSProperty('naturalWidth', 1)
    await test.step('el botón enfocado sigue a la vista cuando la foto cambia de fila', async () => {
      const inView = async (name: string) => {
        const button = page.getByRole('button', { name })
        await expect(button).toBeFocused()
        await expect(button).toBeInViewport({ ratio: 1 })
        // El encabezado es fijo: estar en la pantalla no alcanza si queda detrás.
        expect(await button.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        })).toBe(true)
      }
      await page.getByLabel('Agregar fotos').setInputFiles(['dos', 'tres', 'cuatro', 'cinco', 'seis'].map((name) => ({ ...photo, name: `${name}.png` })))
      await expect(photos).toHaveCount(6)
      await page.getByRole('button', { name: 'Mover foto 1 después' }).focus()
      for (let place = 2; place <= 6; place++) {
        await page.keyboard.press('Enter')
        await inView(`Mover foto ${place} después`)
      }
      await page.keyboard.press('Shift+Tab')
      for (let place = 5; place >= 1; place--) {
        await page.keyboard.press('Enter')
        await inView(`Mover foto ${place} antes`)
      }
    })
    await page.getByLabel('Agregar fotos').setInputFiles([{ ...photo, name: 'dos.png' }, { ...photo, name: 'tres.png' }])
    await expect(photos).toHaveCount(3)
    await page.getByRole('button', { name: 'Usar como portada: foto 3' }).click()
    await expect(photos.nth(1)).toHaveAttribute('src', previous!)
    await page.getByRole('button', { name: 'Mover foto 2 después' }).press('Enter')
    await expect(page.getByRole('button', { name: 'Mover foto 3 después' })).toBeFocused()
    await expectAccessible(page)
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText('Guardamos los cambios.')).toBeVisible()
    await expect(photos).toHaveCount(3)
    await expect(photos.nth(2)).toHaveAttribute('src', previous!)
    const cover = await photos.nth(0).getAttribute('src')

    await page.goto('/properties')
    await expect(card.getByRole('img')).toHaveAttribute('src', cover!)
    await page.getByRole('link', { name: `Editar ${title}` }).click()
  })

  await test.step('un archivo que no es una foto se avisa en su campo', async () => {
    await page.getByLabel('Agregar fotos').setInputFiles({ ...photo, buffer: Buffer.from('no es una foto') })
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByLabel('Agregar fotos')).toHaveAccessibleDescription(/^solo admite fotos JPEG, PNG o WebP/)
    await expect(page.getByLabel('Agregar fotos')).toBeFocused()
    await expectAccessible(page)
    await page.goto('/properties')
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
