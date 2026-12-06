import { expect, test } from '@playwright/test'

test('menu da conta: atalhos, tamanho do texto, Esc devolve o foco e Sair', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Miguel/ }).click()
  await expect(page).toHaveURL(/\/app$/)

  const button = page.getByRole('button', { name: /Menu da conta de Miguel/ }).last()
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  const menu = page.getByRole('region', { name: /Conta de Miguel/ })
  await expect(menu.getByRole('link', { name: 'Minhas escalas' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Configurações' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Administração' })).toHaveCount(0) // membro comum

  await menu.getByRole('radio', { name: /Muito grande/ }).click()
  await expect(page.locator('html')).toHaveAttribute('style', /--text-scale:\s*1\.3/)

  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(button).toBeFocused()

  await button.click()
  await page.getByRole('region', { name: /Conta de Miguel/ }).getByRole('button', { name: 'Sair' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('button', { name: 'Entrar e preferências' }).last()).toBeVisible()
})

test('visitante vê "Entrar" no menu', async ({ page }) => {
  await page.goto('/contato')
  await page.getByRole('button', { name: 'Entrar e preferências' }).last().click()
  await page.getByRole('region', { name: 'Entrar e preferências' }).getByRole('link', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/entrar$/)
})
