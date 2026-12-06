import { expect, test, type Page } from '@playwright/test'

async function login(page: Page, email: string, password: string) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

async function logout(page: Page) {
  await page.context().clearCookies()
}

test('super admin cadastra líder, monta escala da EBD, publica; membro e líder veem o certo', async ({ page }) => {
  // 1) super admin entra pelo formulário (.env)
  await login(page, 'root@e2e.test', 'e2e-password-123')
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { name: 'Painel' })).toBeVisible()

  // 2) cadastra um líder com senha
  await page.goto('/admin/pessoas/nova')
  await page.getByLabel('Nome').fill('Carlos Líder')
  await page.getByLabel('E-mail (login)').fill('carlos@teste.com')
  await page.getByLabel('Senha inicial (opcional)').fill('senha12345')
  await page.getByRole('button', { name: 'Cadastrar' }).click()
  await expect(page).toHaveURL(/\/admin\/pessoas\/.+\?criado=1/)

  // 3) papel: líder do Louvor
  await page.getByText('Líder de Louvor').click()
  await page.getByRole('button', { name: 'Salvar papéis' }).click()
  await expect(page.getByText('Papéis atualizados.')).toBeVisible()

  // 4) escala da EBD (rascunho): Carol como professora da sala Pré-adolescentes em 06/12
  await page.goto('/admin/escalas/s-ebd-2026-12')
  const firstDate = page.locator('section.card').first()
  await firstDate.getByRole('button', { name: /Pré-adolescentes/ }).click()
  await page.getByLabel('Buscar pessoa').fill('carol')
  await page.getByRole('button', { name: /^Carol/ }).click()
  await page.getByRole('button', { name: 'Salvar' }).last().click()
  await expect(firstDate.getByRole('button', { name: /Pré-adolescentes.*Carol/ })).toBeVisible()

  // 5) publica
  await page.getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByText(/Escala publicada/)).toBeVisible()

  // 6) pega o link de convite da Carol
  await page.goto('/admin/pessoas/p-carol')
  const inviteUrl = (await page.locator('code').first().textContent())!.trim()
  expect(inviteUrl).toContain('/convite/')
  await logout(page)

  // 7) Carol aceita o convite e vê a EBD publicada + louvor
  await page.goto(new URL(inviteUrl).pathname)
  await page.getByLabel('Seu e-mail').fill('carol@teste.com')
  await page.getByLabel('Crie uma senha').fill('carolsenha1')
  await page.getByLabel('Confirme a senha').fill('carolsenha1')
  await page.getByRole('button', { name: 'Criar acesso' }).click()
  await expect(page).toHaveURL(/\/app$/)
  await expect(page.getByRole('heading', { name: 'Sua próxima escala' })).toBeVisible()
  await expect(page.getByText('Pré-adolescentes').first()).toBeVisible()
  await expect(page.getByText(/Teclado · manhã/).first()).toBeVisible()

  // notificação da publicação
  await page.goto('/app/notificacoes') // redireciona para /app/avisos
  await expect(page.getByText(/Escala publicada: EBD/)).toBeVisible()

  // favoritar a próxima escala
  await page.goto('/app')
  await page.getByRole('button', { name: 'Destacar' }).first().click()
  await page.goto('/app/agenda?f=destacadas')
  await expect(page.getByText(/EBD|Louvor/).first()).toBeVisible()
  await logout(page)

  // 8) líder do Louvor entra: vê o painel, só edita o Louvor
  await login(page, 'carlos@teste.com', 'senha12345')
  await expect(page).toHaveURL(/\/app$/)
  await page.goto('/admin/escalas')
  await expect(page.getByRole('link', { name: /Louvor/ }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^EBD/ })).toHaveCount(0)
  // Com o loading.tsx a resposta já está em streaming quando notFound() roda, então o status HTTP
  // fica 200 (o Next marca noindex). O que importa: a página de "não encontrada" e nenhum dado da EBD.
  await page.goto('/admin/escalas/s-ebd-2026-12')
  await expect(page.getByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeVisible()
  await expect(page.getByText(/Pré-adolescentes|Publicar/)).toHaveCount(0)
})

test('formulário de pedido de oração no site público', async ({ page }) => {
  await page.goto('/contato')
  await page.getByLabel('Seu nome').fill('Visitante')
  await page.getByLabel('Pelo que podemos orar?').fill('Pela minha família')
  await page.getByText(/Concordo que a igreja/).click()
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText(/Recebemos sua mensagem/)).toBeVisible()
})

test('login com senha errada mostra erro', async ({ page }) => {
  await login(page, 'root@e2e.test', 'errada')
  await expect(page.getByText('E-mail ou senha incorretos.')).toBeVisible()
})
