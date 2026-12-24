import { expect, test } from '@playwright/test'
import { API_URL, expectDialogReady } from './support'

test('una persona edita su perfil y lo ve guardado al recargar', async ({ page, request }, testInfo) => {
  // Cuenta propia: cambiar el nombre de la de demo rompería a los tests que corren a la vez.
  // País «AR», como las cuentas que crean los scripts.
  const registration = await request.post(`${API_URL}/auth/register`, {
    data: {
      username: `perfil-${testInfo.project.name}-${Date.now()}@e2e.local`,
      password: 'Demo1234!',
      firstname: 'Ana',
      lastname: 'Prueba',
      country: 'AR',
      role: 'USER',
    },
  })
  expect(registration.status()).toBe(201)
  const { token } = await registration.json()
  await page.goto('/')
  await page.evaluate((value) => localStorage.setItem('token', value), token)

  await page.goto('/personal-info')
  await expect(page.getByText('Bienvenido: Ana')).toBeVisible()
  await expect(page.getByLabel('País')).toHaveValue('Argentina')
  await page.getByLabel('Nombre').fill('Anita')
  await page.getByLabel('Teléfono (opcional)').fill('+54 11 5555 1234')
  await page.getByLabel('Sobre vos (opcional)').fill('Viajo con mi perro.')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()

  await expect(page.getByText('Guardamos los cambios.')).toBeVisible()
  await expect(page.getByText('Bienvenido: Anita')).toBeVisible()

  await page.reload()

  await expect(page.getByText('Bienvenido: Anita')).toBeVisible()
  await expect(page.getByLabel('Nombre')).toHaveValue('Anita')
  await expect(page.getByLabel('Apellido')).toHaveValue('Prueba')
  await expect(page.getByLabel('Teléfono (opcional)')).toHaveValue('+54 11 5555 1234')
  await expect(page.getByLabel('Sobre vos (opcional)')).toHaveValue('Viajo con mi perro.')
})

test('el teléfono que pide el registro a un propietario queda en su perfil', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Registrarse', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Registrarse' })
  await expectDialogReady(dialog)
  await dialog.getByLabel('Mail').fill(`dueno-${testInfo.project.name}-${testInfo.repeatEachIndex}-${Date.now()}@e2e.local`)
  await dialog.getByLabel('Contraseña', { exact: true }).fill('Demo1234!')
  await dialog.getByLabel('Apellido/s').fill('Prueba')
  await dialog.getByLabel('Nombre/s').fill('Dora')
  await dialog.getByLabel('País').selectOption('Argentina')
  await dialog.getByText('Soy propietario').click()
  await dialog.getByLabel('Teléfono').fill('+54 11 5555 1234')
  await dialog.getByRole('button', { name: 'Registrarse' }).click()
  await expect(page.getByText('Bienvenido: Dora')).toBeVisible()

  await page.goto('/personal-info')

  await expect(page.getByLabel('Teléfono (opcional)')).toHaveValue('+54 11 5555 1234')
})
