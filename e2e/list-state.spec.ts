import { expect, test } from './fixtures'

/*
 * Needs a real browser: only real scrolling and history show that Back from a product returns to
 * the same place on the shelf, and that the filters survive it. Reading and writing the URL is
 * unit-tested.
 */

test('Back from a product returns to the same place on the shelf, filters kept', async ({
  page,
}) => {
  await page.goto('/categorie/dulceturi?ordine=pret-descrescator')
  const list = page.getByRole('list', { name: 'Produse' })
  const lastCard = list.getByRole('listitem').last()
  await lastCard.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => window.scrollY)
  expect(before).toBeGreaterThan(200)

  await lastCard.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/produs\//)
  await page.goBack()

  await expect(page).toHaveURL(/ordine=pret-descrescator/)
  await expect(page.getByRole('combobox', { name: 'Ordonează' })).toHaveValue('pret-descrescator')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(before, -1)
})

test('a new page still starts at the top', async ({ page }) => {
  await page.goto('/categorie/dulceturi')
  const lastCard = page.getByRole('list', { name: 'Produse' }).getByRole('listitem').last()
  await lastCard.scrollIntoViewIfNeeded()

  await lastCard.getByRole('link').first().click()

  await expect(page).toHaveURL(/\/produs\//)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('typing in the middle of the shelf filter keeps the caret where it was', async ({ page }) => {
  await page.goto('/categorie/dulceturi')
  await expect(page.getByRole('list', { name: 'Produse' })).toBeVisible()
  const field = page.getByRole('searchbox', { name: 'Caută pe raft' })
  // On a phone the filters fold behind a button; from `sm` up they are always shown.
  if (!(await field.isVisible())) await page.getByRole('button', { name: 'Filtre' }).click()

  await field.pressSequentially('de afine')
  await field.press('ArrowLeft')
  await field.press('ArrowLeft')
  await field.press('ArrowLeft')
  await field.pressSequentially('Z')

  await expect(field).toHaveValue('de afZine')
  await expect(page).toHaveURL(/text=de\+afZine/)
})
