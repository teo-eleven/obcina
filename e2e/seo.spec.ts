import { expect, test } from './fixtures'

test('a shared product link carries its own title, text and picture without JavaScript', async ({
  request,
}) => {
  const html = await (await request.get('/produs/miere-de-tei')).text()

  expect(html).toContain('<title>Miere de tei din Bucovina, neîncălzită, 500 g — Obcina</title>')
  expect(html).toMatch(/og:image" content="https:[^"]+\/images\/products\/miere-de-tei\.webp"/)
})

test('the description follows the page, and there is only one', async ({ page }) => {
  const description = page.locator('meta[name="description"]')
  await page.goto('/livrare')
  await expect(description).toHaveAttribute('content', /^Cât costă livrarea/)

  await page.getByRole('contentinfo').getByRole('link', { name: 'Retur' }).click()
  await expect(description).toHaveAttribute('content', /^Cum returnezi/)
  await expect(description).toHaveCount(1)

  // The visit began on /livrare, whose name is written in the HTML file itself.
  await page.getByRole('banner').getByRole('link', { name: 'Obcina' }).click()
  await expect(page).toHaveTitle('Obcina — cămară de munte din Bucovina')
})
