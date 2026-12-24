import { expect, test } from '@playwright/test'
import { expectAccessible, isNarrow, propertyCard, seededProperty } from './support'

test('la barra de ambientes muestra que hay más, marca el elegido y lleva a sus resultados', async ({ page }) => {
  const { title } = seededProperty()
  await page.goto('/filtered-properties/Camping')
  const bar = page.getByRole('navigation', { name: 'Ambientes' })
  const camping = bar.getByRole('link', { name: 'Camping' })
  await expect(camping).toHaveAttribute('aria-current', 'page')
  // Es el último: en celular solo se ve si la barra se desplaza hasta él.
  await expect(camping).toBeInViewport({ ratio: 0.9 })
  await expect(bar.locator('button')).toHaveCount(isNarrow(page) ? 1 : 0)

  await bar.getByRole('link', { name: 'Playa' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /^Playa · \d+ alojamientos?$/ })).toBeVisible()
  await expect(propertyCard(page, title)).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Quitar filtros' }).click()
  await expect(page).toHaveURL('/')
})

test('busca por país y conserva la búsqueda al reabrir el buscador', async ({ page }) => {
  const { title } = seededProperty()
  await page.goto('/')
  await page.getByRole('button', { name: /País de Destino/ }).click()
  const country = page.getByRole('combobox', { name: 'País de destino' })
  await country.selectOption('Argentina')
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()

  await expect(page.getByRole('heading', { level: 1, name: /^Argentina · \d+ alojamientos?$/ })).toBeVisible()
  await expect(propertyCard(page, title)).toBeVisible()
  await expect(country).toBeHidden()

  await page.getByRole('button', { name: /País de Destino/ }).click()
  await expect(country).toHaveValue('Argentina')
  await expectAccessible(page)
})
