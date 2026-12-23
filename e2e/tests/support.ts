import { expect, type Page } from '@playwright/test'

/** API que usa el front de compose y de dev.sh. */
export const API_URL = 'http://localhost:8080/v1/api'

/** Usuario que crea ./scripts/seed-demo.sh. Solo para local. */
export const demoOwner = {
  username: 'demo-owner@clonair.local',
  password: 'Demo1234!',
  firstname: 'Demo',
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

/** Inicia sesión desde el formulario, como lo haría una persona. */
export async function loginAsDemoOwner(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Iniciar Sesión', exact: true }).click()

  const dialog = page.getByRole('dialog')
  await dialog.locator('input[name="username"]').fill(demoOwner.username)
  await dialog.locator('input[name="password"]').fill(demoOwner.password)
  await dialog.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()

  await expectSession(page)
  await expect(dialog).toBeHidden()
}

export async function expectSession(page: Page) {
  await expect(page.getByText(`Bienvenido: ${demoOwner.firstname}`)).toBeVisible()
}
