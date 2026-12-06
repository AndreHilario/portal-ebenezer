import { expect, test } from '@playwright/test'

test('entrar como membro (persona) mostra só a área do membro', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Miguel/ }).click()
  await expect(page).toHaveURL(/\/app$/)
  await expect(page.getByRole('heading', { name: /Miguel/ })).toBeVisible()
  await page.goto('/admin')
  await expect(page).not.toHaveURL(/\/admin$/)
})

test('persona também entra pelo formulário com demo1234; líder acessa as escalas', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill('pedro@ipe.demo')
  await page.getByLabel('Senha').fill('demo1234')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/app$/)
  await page.goto('/admin/escalas')
  await expect(page).toHaveURL(/\/admin\/escalas$/)
  await expect(page.getByRole('link', { name: /Louvor/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Diáconos/ })).toHaveCount(0) // líder só vê o próprio ministério
})
