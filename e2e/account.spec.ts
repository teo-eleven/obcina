import { accountCartSaved, expect, signUp, test } from './fixtures'

/*
 * Against the Auth and Firestore emulators. Needs a real browser: Firebase Auth keeps the session in
 * IndexedDB, Firestore Lite must send its token to the rules, and only real layout shows overflow.
 * The redirect logic itself is unit-tested (RequireAccount, AccountPage, safeReturnPath).
 */

test('sends a signed-out shopper to sign in, then back to checkout and its own data', async ({
  page,
}) => {
  await page.goto('/comanda')

  await expect(page).toHaveURL(/\/cont\?inapoi=%2Fcomanda$/)
  await expect(page.getByText('Intră în cont ca să continui.')).toBeVisible()
  await signUp(page, 'Ana Pop')

  await expect(page).toHaveURL(/\/comanda$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Finalizează comanda')
  // Read through the rules with the shopper's token: a refused read would show an error instead.
  await expect(page.getByText('Nu ai încă nicio adresă salvată.')).toBeVisible()

  // Back must not return to the sign-in form the shopper just left.
  await page.goBack()
  await expect(page).not.toHaveURL(/inapoi=/)

  await page.goto('/cont')
  await page.getByRole('link', { name: 'Comenzile mele' }).click()
  await expect(page).toHaveURL(/\/cont\/comenzi$/)
  await expect(page.getByText('Nu ai încă nicio comandă.')).toBeVisible()
})

test('keeps the shopper signed in on a protected page after a reload', async ({ page }) => {
  await page.goto('/cont/comenzi')
  await signUp(page, 'Ion')
  await expect(page).toHaveURL(/\/cont\/comenzi$/)
  // Loaded first: a reload in mid-read would cut the request (WebKit logs that as an error).
  const noOrders = page.getByText('Nu ai încă nicio comandă.')
  await expect(noOrders).toBeVisible()

  // The session comes back and syncs the cart again: let that save finish too.
  const savedAgain = accountCartSaved(page)
  await page.reload()
  await savedAgain

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comenzile mele')
  await expect(noOrders).toBeVisible()
  await expect(page).toHaveURL(/\/cont\/comenzi$/)
})

// Bug found while testing 5.2: a long name with no spaces widened the page by 58 px on a phone.
test('wraps a long name with no spaces on a 375 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/cont')
  const name = 'MariaMagdalenaConstantinescuPopescuIonescuVasilescu'

  await signUp(page, name)

  await expect(page.getByText(`Bună, ${name}!`)).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
