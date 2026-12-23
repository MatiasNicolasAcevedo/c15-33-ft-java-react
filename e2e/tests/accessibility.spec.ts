import { expect, test } from '@playwright/test'
import { expectAccessible, loginAsDemoOwner, seededProperty } from './support'

test('home, detalle, login y registro son accesibles', async ({ page }) => {
  const { id, title } = seededProperty()

  await test.step('home', async () => {
    await page.goto('/')
    await expect(page.getByText(title)).toBeVisible()
    await expectAccessible(page)
  })

  await test.step('detalle', async () => {
    await page.goto(`/property-detail/${id}`)
    await expect(page.getByText(title)).toBeVisible()
    await expectAccessible(page)
  })

  await test.step('login', async () => {
    await page.getByRole('button', { name: 'Iniciar Sesión', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Iniciar Sesión' })).toBeVisible()
    await expectAccessible(page)
  })

  await test.step('registro, con sus errores a la vista', async () => {
    const dialog = page.getByRole('dialog', { name: 'Registrarse' })
    await page.getByRole('button', { name: 'Registrate' }).click()
    await dialog.getByText('Soy propietario').click()
    await dialog.getByRole('button', { name: 'Registrarse' }).click()
    await expect(dialog.getByText('Existen campos incompletos')).toBeVisible()
    await expectAccessible(page)
  })
})

test('alta y cuenta son accesibles', async ({ page }) => {
  await loginAsDemoOwner(page)

  await test.step('alta', async () => {
    await page.goto('/property-register')
    await expect(page.getByRole('combobox', { name: 'País' })).toBeVisible()
    await expectAccessible(page)
  })

  await test.step('cuenta', async () => {
    await page.goto('/account-settings')
    await expect(page.getByText('Cuenta:')).toBeVisible()
    await expectAccessible(page)
  })

  await test.step('perfil, con un error a la vista', async () => {
    await page.goto('/personal-info')
    await page.getByLabel('Apellido').fill('')
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByLabel('Apellido')).toHaveAccessibleDescription('es obligatorio')
    await expectAccessible(page)
  })

  await test.step('menú de la cuenta', async () => {
    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByRole('menu')).toBeVisible()
    await expectAccessible(page)
  })
})
