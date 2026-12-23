import { expect, test } from '@playwright/test'
import { expectSession, loginAsDemoOwner } from './support'

test('el usuario demo inicia sesión y la conserva al recargar', async ({ page }) => {
  await loginAsDemoOwner(page)

  await page.reload()

  await expectSession(page)
  await expect(page.getByRole('button', { name: 'Iniciar Sesión', exact: true })).toBeHidden()
})
