import { expect, test, type Page } from '@playwright/test'

const mode = (page: Page) => page.locator('html').getAttribute('data-mode')

async function login(page: Page, email: string, password: string) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

test('tema claro é o padrão e a página inicial alterna para o escuro (e lembra)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' }) // o padrão é claro mesmo com o celular no escuro
  await page.goto('/')
  expect(await mode(page)).toBe('light')

  await page.getByRole('button', { name: 'Usar tema escuro' }).click()
  expect(await mode(page)).toBe('dark')
  await expect.poll(async () => (await page.context().cookies()).find((c) => c.name === 'pe-mode')?.value).toBe('dark')

  await page.reload()
  expect(await mode(page)).toBe('dark')
  await page.getByRole('button', { name: 'Usar tema claro' }).click()
  expect(await mode(page)).toBe('light')
})

test('a escolha do membro fica salva na conta e volta ao entrar em outro aparelho', async ({ page }) => {
  // admin cadastra um membro com senha
  await login(page, 'root@e2e.test', 'e2e-password-123')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto('/admin/pessoas/nova')
  await page.getByLabel('Nome').fill('Rita Tema')
  await page.getByLabel('E-mail (login)').fill('rita@teste.com')
  await page.getByLabel('Senha inicial (opcional)').fill('senha12345')
  await page.getByRole('button', { name: 'Cadastrar' }).click()
  await expect(page).toHaveURL(/\?criado=1/)
  await page.context().clearCookies()

  // membro escolhe "Escuro" no perfil
  await login(page, 'rita@teste.com', 'senha12345')
  await expect(page).toHaveURL(/\/app$/)
  await page.goto('/app/perfil')
  await page.getByRole('radio', { name: 'Escuro' }).click()
  expect(await mode(page)).toBe('dark')
  await expect.poll(async () => (await page.context().cookies()).find((c) => c.name === 'pe-mode')?.value).toBe('dark')

  // "outro aparelho": sem cookies, abre claro; ao entrar, volta o escuro da conta
  await page.context().clearCookies()
  await page.goto('/')
  expect(await mode(page)).toBe('light')
  await login(page, 'rita@teste.com', 'senha12345')
  await expect(page).toHaveURL(/\/app$/)
  expect(await mode(page)).toBe('dark')
})
