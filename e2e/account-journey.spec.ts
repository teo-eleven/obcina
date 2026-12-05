import { accountCartSaved, deviceCart, expect, signIn, signUp, test } from './fixtures'
import type { Page } from '@playwright/test'

/*
 * PLAN 5.6: one shopper's whole account journey, on the Auth and Firestore emulators, through the
 * real rules: sign-up from checkout, an address, the cart kept with the account, merged on the next
 * sign-in and never doubled by a reload. Each piece's edge cases live in their own specs (account,
 * addresses) and in unit tests (RequireAccount, cartSync, CheckoutPage).
 */

async function addFromProductPage(page: Page, slug: string) {
  await page.goto(`/produs/${slug}`)
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Adaugă în coș/ })
    .click()
}

/** From the cart page to checkout; signed out, it asks for an account first. */
async function checkoutFromCart(page: Page) {
  await page.goto('/cos')
  await page.getByRole('link', { name: 'Finalizează comanda' }).click()
}

test('signs up from checkout, saves an address, and finds both again after signing back in', async ({
  page,
}) => {
  // 1. An anonymous cart; checkout asks for an account and brings the shopper back.
  await addFromProductPage(page, 'dulceata-de-afine')
  await checkoutFromCart(page)
  await expect(page).toHaveURL(/\/cont\?inapoi=%2Fcomanda$/)
  const email = await signUp(page, 'Ana Pop')
  await expect(page).toHaveURL(/\/comanda$/)
  await expect
    .poll(() => deviceCart(page))
    .toEqual([{ productId: 'dulceata-de-afine', quantity: 1 }])

  // 2. A delivery address, saved through the rules.
  await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
  await page.getByLabel('Nume și prenume').fill('Ana Pop')
  await page.getByLabel('Telefon').fill('0722 123 456')
  await page.getByLabel('Strada și numărul').fill('Str. Bradului 3')
  await page.getByLabel('Localitate').fill('Vama')
  await page.getByLabel('Județ').selectOption('Suceava')
  await page.getByLabel('Cod poștal').fill('727610')
  await page.getByRole('button', { name: 'Salvează adresa' }).click()
  await expect(page.getByText('Am salvat adresa.')).toBeVisible()

  // 3. Signing out (in the app, through the header) empties this device's cart.
  await page
    .getByRole('banner')
    .getByRole('link', { name: /^Contul meu/ })
    .click()
  await page.getByRole('button', { name: 'Ieși din cont' }).click()
  await expect(page.getByRole('tab', { name: 'Intră' })).toBeVisible()
  await expect.poll(() => deviceCart(page)).toEqual([])

  // 4. A new anonymous cart, then checkout again: signing in merges it with the account's.
  await addFromProductPage(page, 'dulceata-de-afine')
  await addFromProductPage(page, 'miere-de-tei')
  await checkoutFromCart(page)
  await signIn(page, email)
  await expect(page).toHaveURL(/\/comanda$/)
  const merged = [
    { productId: 'dulceata-de-afine', quantity: 2 },
    { productId: 'miere-de-tei', quantity: 1 },
  ]
  await expect.poll(() => deviceCart(page)).toEqual(merged)
  await expect(page.getByRole('list', { name: 'Adresele tale salvate' })).toContainText(
    'Vama, Suceava, 727610',
  )

  // 5. A reload brings the session back and syncs again: once that sync has saved, the cart must
  // still be the merged one (a doubling would show here), on the device and in the drawer.
  const savedAfterReload = accountCartSaved(page)
  await page.reload()
  await savedAfterReload
  await expect.poll(() => deviceCart(page)).toEqual(merged)
  await page
    .getByRole('banner')
    .getByRole('button', { name: /^Coș 3/ })
    .click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toContainText('Dulceață de afine')
  await expect(drawer).toContainText('Miere de tei')
})
