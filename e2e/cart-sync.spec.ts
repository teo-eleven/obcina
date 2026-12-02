import { accountCartSaved, expect, test } from './fixtures'
import type { Page } from '@playwright/test'

/*
 * Against the Auth and Firestore emulators: the cart saved with the account, merged on sign-in and
 * emptied from the device on sign-out (PLAN 5.4). The merge rules themselves are unit-tested
 * (stores/cartSync.test.ts); this proves the real round trip through Firestore and its rules.
 */

const PASSWORD = 'parola-de-test-1'
const uniqueEmail = () => `cos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@obcina.test`

/** The cart this device holds, as saved by the app. */
const deviceCart = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('obcina.cart.v1') ?? '[]') as unknown)

async function addFromProductPage(page: Page, slug: string) {
  await page.goto(`/produs/${slug}`)
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Adaugă în coș/ })
    .click()
}

/** Signs out from /cont, reached through the header (in the app: no reload cuts a sync short). */
async function signOut(page: Page) {
  await page
    .getByRole('banner')
    .getByRole('link', { name: /^Contul meu/ })
    .click()
  await page.getByRole('button', { name: 'Ieși din cont' }).click()
  await expect(page.getByRole('tab', { name: 'Intră' })).toBeVisible()
}

test('keeps the cart with the account and merges an anonymous one on sign-in', async ({ page }) => {
  const email = uniqueEmail()

  // 1. An anonymous cart survives creating an account.
  await addFromProductPage(page, 'dulceata-de-afine')
  await page.goto('/cont?fila=cont-nou')
  const signUpForm = page.getByRole('tabpanel', { name: 'Cont nou' })
  await signUpForm.getByLabel('Nume', { exact: true }).fill('Ana')
  await signUpForm.getByLabel('Email', { exact: true }).fill(email)
  await signUpForm.getByLabel('Parolă', { exact: true }).fill(PASSWORD)
  await signUpForm.getByLabel('Confirmă parola', { exact: true }).fill(PASSWORD)
  const savedOnSignUp = accountCartSaved(page)
  await signUpForm.getByRole('button', { name: 'Creează contul' }).click()
  await savedOnSignUp
  await expect(page.getByText('Bună, Ana!')).toBeVisible()
  await expect
    .poll(() => deviceCart(page))
    .toEqual([{ productId: 'dulceata-de-afine', quantity: 1 }])

  // 2. Signing out empties this device; the account keeps the cart.
  await signOut(page)
  await expect.poll(() => deviceCart(page)).toEqual([])

  // 3. A new anonymous cart is merged in on sign-in: quantities add up.
  await addFromProductPage(page, 'dulceata-de-afine')
  await addFromProductPage(page, 'miere-de-tei')
  await page.goto('/cont')
  const signInForm = page.getByRole('tabpanel', { name: 'Intră' })
  await signInForm.getByLabel('Email', { exact: true }).fill(email)
  await signInForm.getByLabel('Parolă', { exact: true }).fill(PASSWORD)
  const savedOnSignIn = accountCartSaved(page)
  await signInForm.getByRole('button', { name: 'Intră în cont' }).click()
  await savedOnSignIn

  await expect
    .poll(() => deviceCart(page))
    .toEqual([
      { productId: 'dulceata-de-afine', quantity: 2 },
      { productId: 'miere-de-tei', quantity: 1 },
    ])

  // 4. A reload brings the session back without adding the cart to itself again.
  const savedAfterReload = accountCartSaved(page)
  await page.reload()
  await savedAfterReload
  expect(await deviceCart(page)).toEqual([
    { productId: 'dulceata-de-afine', quantity: 2 },
    { productId: 'miere-de-tei', quantity: 1 },
  ])
})
