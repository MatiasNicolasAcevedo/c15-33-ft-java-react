import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { demoGuest, login, loginAsDemoOwner, seededProperty } from './support'

/** Sin fallas críticas ni serias de axe (WCAG 2 A y AA, con contraste) y sin desplazamiento horizontal. */
async function expectAccessible(page: Page) {
  // Durante las animaciones de entrada el contraste todavía no es el final.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))))
  await expect(async () => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const serious = violations
      .filter(({ impact }) => impact === 'critical' || impact === 'serious')
      .map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(' ')).join(', ')}`)
    expect(serious).toEqual([])
  }).toPass({ timeout: 10_000 })

  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
}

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

  await test.step('reserva, con un error a la vista', async () => {
    await page.getByRole('button', { name: 'Reservar' }).click()
    await expect(page.getByLabel('Llegada')).toHaveAccessibleDescription('Elegí la fecha de llegada.')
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

test('«Mis viajes» y su confirmación son accesibles', async ({ page }) => {
  await login(page, demoGuest)

  await page.goto('/trips')
  await expect(page.getByRole('heading', { name: 'Mis viajes' })).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: /^Cancelar viaje: Casa del lago/ }).first().click()
  await expect(page.getByRole('dialog', { name: '¿Cancelar este viaje?' })).toBeVisible()
  await expectAccessible(page)
})
