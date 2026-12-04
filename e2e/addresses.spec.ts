import { expect, signUp, test, viewportWidth } from './fixtures'

/*
 * Against the Auth and Firestore emulators (PLAN 5.5): the addresses go through the real rules,
 * which check every field again. The form's checks and states are unit-tested (CheckoutPage).
 */

test('adds, changes and removes a delivery address that stays after a reload', async ({ page }) => {
  await page.goto('/comanda')
  await signUp(page, 'Ana Pop')
  await expect(page.getByText('Nu ai încă nicio adresă salvată.')).toBeVisible()

  // Add: the phone is typed the way people write it; the rules only accept 0722123456.
  await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
  await page.getByLabel('Nume și prenume').fill('Ana Pop')
  await page.getByLabel('Telefon').fill('+40 722 123 456')
  await page.getByLabel('Strada și numărul').fill('Str. Bradului 3, ap. 5')
  await page.getByLabel('Localitate').fill('Vama')
  await page.getByLabel('Județ').selectOption('Suceava')
  await page.getByLabel('Cod poștal').fill('727610')
  await page.getByRole('button', { name: 'Salvează adresa' }).click()
  await expect(page.getByText('Am salvat adresa.')).toBeVisible()

  const addresses = page.getByRole('list', { name: 'Adresele tale salvate' })
  await expect(addresses).toContainText('Telefon: 0722123456')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    viewportWidth(page),
  )

  // Saved in Firestore, not just on screen.
  await page.reload()
  await expect(addresses).toContainText('Vama, Suceava, 727610')

  // Change.
  await page.getByRole('button', { name: 'Modifică adresa pentru Ana Pop' }).click()
  await page.getByLabel('Localitate').fill('Câmpulung Moldovenesc')
  await page.getByLabel('Cod poștal').fill('725100')
  await page.getByRole('button', { name: 'Salvează adresa' }).click()
  await expect(addresses).toContainText('Câmpulung Moldovenesc, Suceava, 725100')

  // Remove.
  await page.getByRole('button', { name: 'Șterge adresa pentru Ana Pop' }).click()
  await expect(page.getByText('Am șters adresa.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Nu ai încă nicio adresă salvată.')).toBeVisible()
})
