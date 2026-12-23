import { expect, test } from '@playwright/test'
import { demoGuest, expectAccessible, login, loginAsDemoOwner, seededProperty } from './support'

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

  await test.step('propiedades, con una inactiva', async () => {
    await page.route('**/v1/api/property/user/*', async (route) => {
      const response = await route.fetch()
      const properties = await response.json()
      await route.fulfill({ response, json: properties.map((property: object) => ({ ...property, active: false })) })
    })
    await page.goto('/properties')
    await expect(page.getByText('Inactiva').first()).toBeVisible()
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

// La base de estas pruebas no tiene un ADMIN: se simula en el navegador. Los permisos los prueba el back.
test('el panel de administración es accesible y entra en la pantalla', async ({ page }) => {
  const account = (id: string, role: string, username: string) =>
    ({ id, role, username, firstname: 'Maximiliana', lastname: 'Fernández Etcheverry', country: 'Argentina', contact: null })
  const owner = account('owner', 'OWNER', 'una.direccion.de.mail.larguisima.sin.espacios@ejemplo-de-dominio.test')
  await loginAsDemoOwner(page)
  await page.route('**/v1/api/user/username/*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), role: 'ADMIN' } })
  })
  await page.route('**/v1/api/user', (route) =>
    route.fulfill({ json: [owner, account('guest', 'USER', 'huesped@clonair.test'), account('admin', 'ADMIN', 'admin@clonair.test')] }))
  await page.route('**/v1/api/property/user/owner', (route) => route.fulfill({
    json: [{ id: 'casa', title: 'Casa', active: true }, { id: 'depto', title: 'Departamento', active: false }],
  }))

  await test.step('usuarios', async () => {
    await page.goto('/admin-panel')
    await expect(page.getByText(owner.username)).toBeVisible()
    await expectAccessible(page)
  })

  await test.step('propiedades de un usuario', async () => {
    await page.getByRole('button', { name: `Propiedades de ${owner.username}` }).click()
    await expect(page.getByRole('dialog').getByText('Departamento')).toBeVisible()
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
