import { expect, test } from '@playwright/test'

test('compromissos fixos: regras por extenso no site e tema do estudo editado pelo admin', async ({ page }) => {
  await page.goto('/')
  const horarios = page.locator('li.card', { has: page.getByRole('heading', { name: 'Terça' }) })
  await expect(horarios.getByText('Reunião de oração')).toBeVisible()
  await expect(horarios.getByText(/1ª terça-feira do mês · próximo:/)).toBeVisible()
  await expect(page.getByText(/3º domingo dos meses com 5 domingos/)).toBeVisible()
  await expect(page.getByText('Estudo bíblico com o Pastor')).toBeVisible()

  // super admin define o tema do estudo
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill('root@e2e.test')
  await page.getByLabel('Senha').fill('e2e-password-123')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.waitForURL(/\/admin/)
  await page.goto('/admin/site')
  const estudo = page.getByRole('group', { name: /Compromisso/ }).filter({ has: page.locator('input[value="Estudo bíblico com o Pastor"]') })
  await estudo.getByLabel('Tema atual (opcional)').fill('Carta aos Romanos')
  await page.getByRole('button', { name: 'Salvar site' }).click()
  await expect(page.getByText('Site atualizado.')).toBeVisible()

  await page.goto('/')
  await expect(page.getByText('Carta aos Romanos')).toBeVisible()
})
