import { expect, test } from '@playwright/test'

test('visitante vê a fachada, o próximo culto e chega ao passo a passo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Que bom ter você aqui!' })).toBeAttached()
  await expect(page.getByRole('img', { name: /fachada/i }).first()).toBeVisible()
  await expect(page.getByText(/Próximo encontro/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chegando, procure por' })).toBeVisible()

  // a foto aparece quando o link é compartilhado
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /fachada\.jpg/)

  await page.getByRole('link', { name: 'Como chegar' }).first().click()
  await expect(page).toHaveURL(/\/contato$/)
  await expect(page.getByRole('heading', { name: /Passo 1: O endereço/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Passo 2: Procure esta fachada/ })).toBeVisible()
  await expect(page.getByText('Pontos para reconhecer')).toBeVisible()

  // o mapa já aparece em prévia (sem precisar tocar) e tocar abre o mapa grande com rota
  await expect(page.locator('iframe[title="Prévia do mapa"]')).toBeAttached()
  await page.getByRole('button', { name: /Ampliar mapa/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Mapa' })
  await expect(sheet.locator('iframe[title="Mapa da igreja"]')).toBeAttached()
  await expect(sheet.getByRole('link', { name: 'Traçar rota' })).toHaveAttribute('href', /google\.com\/maps\/dir/)
  await sheet.getByRole('button', { name: /Fechar/ }).click()
  await expect(sheet).toBeHidden()
})
