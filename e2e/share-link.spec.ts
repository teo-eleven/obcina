import type { Page } from '@playwright/test'
import { expect, isNarrow, test } from './fixtures'

/*
 * Needs a real browser: the whole visitor path, from the header search through filters and order
 * to a link opened in another tab, with nothing shared but the URL. Reading and writing each
 * parameter, and the debounce of typed text, are unit-tested.
 */

const productNames = (page: Page) =>
  page.getByRole('list', { name: 'Produse' }).getByRole('heading').allTextContents()

test('searches, filters and sorts, and the copied link reopens the same list', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.getByRole('search').getByLabel('Caută în cămară').focus()
  await page.getByRole('combobox', { name: 'Caută în cămară' }).fill('de')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/cautare\?q=de$/)
  await expect(page.getByRole('list', { name: 'Produse' })).toBeVisible()

  // On a phone the filters fold behind a button; from `sm` up they are always shown.
  if (isNarrow(page)) await page.getByRole('button', { name: 'Filtre' }).click()
  // The checkbox is visually hidden inside its chip; a visitor clicks the chip.
  const chip = (name: string) =>
    page.locator('label').filter({ has: page.getByRole('checkbox', { name }) })
  await chip('Miere').click()
  await chip('Dulcețuri și gemuri').click()
  await expect(page.getByRole('checkbox', { name: 'Miere' })).toBeChecked()
  await page.getByRole('combobox', { name: 'Ordonează' }).selectOption('pret-descrescator')

  await expect(page).toHaveURL(/categorie=miere&categorie=dulceturi&ordine=pret-descrescator/)
  const shown = await productNames(page)
  expect(shown[0]).toBe('Miere de mană de brad')
  expect(shown).not.toContain('Zacuscă de vinete')

  const shared = await context.newPage()
  await shared.goto(page.url())

  await expect(shared.getByRole('heading', { level: 1 })).toHaveText('Căutare')
  await expect(shared.getByRole('combobox', { name: 'Ordonează' })).toHaveValue('pret-descrescator')
  // On a phone the shared list opens folded, with the count of filters on the button
  // (the chosen categories count as one filter).
  if (isNarrow(shared)) await shared.getByRole('button', { name: 'Filtre (1)' }).click()
  await expect(shared.getByRole('checkbox', { name: 'Miere' })).toBeChecked()
  await expect(shared.getByRole('checkbox', { name: 'Dulcețuri și gemuri' })).toBeChecked()
  expect(await productNames(shared)).toEqual(shown)
})
