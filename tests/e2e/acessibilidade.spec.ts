import { expect, test } from '@playwright/test'

const VERSE = 'Até aqui nos ajudou o Senhor.'

test('o versículo-lema aparece, inteiro e uma vez para o leitor de tela, em público, login e área do membro', async ({ page }) => {
  for (const path of ['/', '/contato', '/entrar']) {
    await page.goto(path)
    const quote = page.locator('blockquote').filter({ hasText: VERSE })
    await expect(quote, path).toHaveCount(1)
    await expect(quote).toBeVisible()
    await expect(quote).not.toContainText('…')
  }
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Miguel/ }).click()
  await expect(page).toHaveURL(/\/app$/)
  for (const path of ['/app', '/app/agenda', '/app/avisos', '/app/perfil']) {
    await page.goto(path)
    await expect(page.locator('blockquote').filter({ hasText: VERSE }), path).toHaveCount(1)
  }
})

test('tamanho do texto A++ vale na hora, fica salvo e cabe em 320 px sem rolagem lateral', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Miguel/ }).click()
  await expect(page).toHaveURL(/\/app$/)
  await page.goto('/app/perfil')
  const group = page.getByRole('radiogroup', { name: 'Tamanho do texto' })
  await group.getByRole('radio').last().click()
  await expect(page.locator('html')).toHaveAttribute('style', /--text-scale:\s*1\.3/)

  for (const path of ['/app', '/app/agenda', '/app/agenda?v=calendario', '/app/avisos', '/app/perfil', '/', '/contato']) {
    await page.goto(path)
    await expect(page.locator('html'), path).toHaveAttribute('style', /--text-scale:\s*1\.3/)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, `rolagem lateral em ${path}`).toBeLessThanOrEqual(0)
  }
  // rótulos da tab bar inteiros (sem quebrar palavra nem vazar da aba)
  await page.goto('/app')
  const tabs = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('nav[aria-label="Navegação principal"] a')].map((a) => {
      const label = a.querySelector<HTMLElement>('.tab-label')!
      return { t: label.innerText, fits: label.getBoundingClientRect().width <= a.getBoundingClientRect().width + 0.5, lines: Math.round(label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)) }
    }),
  )
  for (const t of tabs) expect(t, t.t).toMatchObject({ fits: true, lines: 1 })
})

test('nada de toque menor que 48 px nos botões principais do membro', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Miguel/ }).click()
  await expect(page).toHaveURL(/\/app$/)
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main button, main a.btn, nav a')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ t: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30), h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 47.5),
  )
  expect(small).toEqual([])
})
