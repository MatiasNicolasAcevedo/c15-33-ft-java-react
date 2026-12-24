import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

/** API que usa el front de compose y de dev.sh. */
export const API_URL = 'http://localhost:8080/v1/api'

/** Usuarios que crea ./scripts/seed-demo.sh. Solo para local. */
export const demoOwner = {
  username: 'demo-owner@clonair.local',
  password: 'Demo1234!',
  firstname: 'Demo',
}

/** Rol USER. */
export const demoGuest = {
  username: 'demo-guest@clonair.local',
  password: demoOwner.password,
  firstname: 'Huésped',
}

/** PNG de 1×1: la API comprueba la firma del archivo. */
export const photo = {
  name: 'foto.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  ),
}

/** Propiedad que publica global-setup.ts antes de los tests. */
export const seededProperty = () => ({
  id: process.env.E2E_PROPERTY_ID!,
  title: process.env.E2E_PROPERTY_TITLE!,
})

/** Tarjeta de una propiedad. El texto deja afuera a «Editar», cuyo nombre accesible también lleva el título. */
export const propertyCard = (page: Page, title: string) =>
  page.getByRole('link', { name: title }).filter({ hasText: title })

/** Ancho de celular. No sirve `isMobile`: Playwright no lo admite en Firefox. */
export const isNarrow = (page: Page) => page.viewportSize()!.width < 768

/** Fecha local AAAA-MM-DD, `days` días después de hoy. */
export function dayFromToday(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}

/** El diálogo toma el foco un cuadro después de abrirse: lo que se escribe antes puede ir a parar a otro campo. */
export const expectDialogReady = (dialog: Locator) => expect(dialog.locator(':focus')).toHaveCount(1)

/** Inicia sesión desde el formulario, como lo haría una persona. */
export async function login(page: Page, user: typeof demoOwner) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Iniciar Sesión', exact: true }).click()

  const dialog = page.getByRole('dialog')
  await expectDialogReady(dialog)
  await dialog.locator('input[name="username"]').fill(user.username)
  await dialog.locator('input[name="password"]').fill(user.password)
  await dialog.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()

  await expectSession(page, user.firstname)
  await expect(dialog).toBeHidden()
}

export const loginAsDemoOwner = (page: Page) => login(page, demoOwner)

export async function expectSession(page: Page, firstname = demoOwner.firstname) {
  await expect(page.getByText(`Bienvenido: ${firstname}`)).toBeVisible()
}

/** Sin fallas críticas ni serias de axe (WCAG 2 A y AA, con contraste) y sin desplazamiento horizontal. */
export async function expectAccessible(page: Page) {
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
