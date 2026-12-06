import { expect, test } from '@playwright/test'

test('membro do Louvor abre o espaço: repertório do domingo, música, cifras no Drive', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Miguel/ }).click()
  await expect(page).toHaveURL(/\/app$/)

  await page.getByRole('link', { name: /Espaço do Louvor/ }).click()
  await expect(page).toHaveURL(/\/app\/ministerio\/louvor/)
  await expect(page.getByRole('heading', { name: 'Domingo, 6 de dezembro' })).toBeVisible()
  await expect(page.getByText('Você toca:')).toBeVisible()

  // pasta de cifras do Drive
  await expect(page.getByRole('link', { name: 'Abrir no Google Drive' })).toHaveAttribute('href', /drive\.google\.com\/drive\/folders\/1IolVZa2EVXW0zzr_rQxPRBvmsKfWQLPu/)

  // outra data e uma música do setlist
  await page.getByRole('link', { name: /dom, 20\/12/ }).click()
  await expect(page.getByRole('heading', { name: 'Domingo, 20 de dezembro' })).toBeVisible()
  await page.getByRole('link', { name: /Noite de paz/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Noite de paz' })).toBeVisible()
  await expect(page.getByText('Hino 243')).toBeVisible()
  // sem link cadastrado: busca de reserva
  await expect(page.getByRole('link', { name: 'YouTube' })).toHaveAttribute('href', /youtube\.com\/results\?search_query=Noite%20de%20paz/)

  // repertório completo com busca
  await page.goto('/app/ministerio/louvor/repertorio')
  await page.getByLabel('Buscar música').fill('239')
  await expect(page.getByText('1 música')).toBeVisible()
  await expect(page.getByRole('link', { name: /Nasce Jesus/ })).toBeVisible()
})

test('detalhe da escala do Louvor leva ao repertório daquele culto', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Miguel/ }).click()
  await page.getByRole('link', { name: 'Ver detalhes' }).click()
  await page.getByRole('link', { name: /Ouvir, tom e cifras/ }).click()
  await expect(page).toHaveURL(/\/app\/ministerio\/louvor\?d=/)
  await expect(page.getByRole('heading', { name: 'Domingo, 6 de dezembro' })).toBeVisible()
})
