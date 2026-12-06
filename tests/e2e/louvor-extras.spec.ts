import { expect, test, type Page } from '@playwright/test'

async function persona(page: Page, name: RegExp) {
  await page.goto('/entrar')
  await page.getByRole('button', { name }).click()
  await expect(page).toHaveURL(/\/app$/)
}

test('cifra no app: muda o tom e volta ao original', async ({ page }) => {
  await persona(page, /Miguel/)
  await page.goto('/app/ministerio/louvor/musica/song-243-noite-de-paz')
  const chart = page.getByRole('region', { name: 'Cifra', exact: true })
  await expect(chart).toContainText('G7')
  await page.getByRole('button', { name: 'Meio tom acima' }).click()
  await expect(chart).toContainText('Ab7')
  await expect(page.getByRole('group', { name: 'Tom da cifra' })).toContainText('Db')
  await page.getByRole('button', { name: /Tom original/ }).click()
  await expect(chart).toContainText('G7')
})

test('modo palco: uma música por vez, próxima pelo botão e pelo teclado', async ({ page }) => {
  await persona(page, /Miguel/)
  await page.goto('/app/ministerio/louvor')
  await page.getByRole('link', { name: 'Modo palco' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Jesus em Tua presença' })).toBeVisible()
  await expect(page.getByText(/^1 de 8/)).toBeVisible()
  await page.getByRole('button', { name: /Próxima/ }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Perdão e graça' })).toBeVisible()
  await page.keyboard.press('PageDown')
  await expect(page.getByRole('heading', { level: 2, name: 'Ao pé da cruz' })).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { level: 2, name: 'Perdão e graça' })).toBeVisible()
})

test('sugerir música: membro sugere, líder recebe aviso e marca "Vou usar", membro é avisado', async ({ page }) => {
  await persona(page, /Miguel/)
  await page.goto('/app/ministerio/louvor')
  await page.getByRole('button', { name: 'Sugerir uma música' }).click()
  await page.getByLabel('Música', { exact: true }).fill('Grande é o Senhor')
  await page.getByLabel('Para qual culto?').selectOption({ index: 2 })
  await page.getByLabel('Por que essa música?').fill('Combina com o tema de gratidão')
  await page.getByRole('button', { name: 'Enviar sugestão' }).click()
  await expect(page.getByText('Obrigado! O líder vai ver sua sugestão.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Enviada ao líder')).toBeVisible()

  // líder
  await page.context().clearCookies()
  await persona(page, /Pedro/)
  await page.goto('/app/avisos')
  await expect(page.getByText('Sugestão de música: Grande é o Senhor')).toBeVisible()
  await page.goto('/app/ministerio/louvor#sugestoes')
  await expect(page.getByRole('heading', { name: 'Sugestões da equipe' })).toBeVisible()
  await page.getByRole('button', { name: 'Vou usar' }).click()
  await expect(page.getByText('Vai entrar no repertório 🙌')).toBeVisible()

  // membro recebe o retorno
  await page.context().clearCookies()
  await persona(page, /Miguel/)
  await page.goto('/app/avisos')
  await expect(page.getByText('Sua sugestão vai entrar no repertório 🙌')).toBeVisible()
})
