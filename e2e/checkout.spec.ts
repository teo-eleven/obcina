import { expect, signUp, test, viewportWidth } from './fixtures'

/*
 * The way to the payment page (PLAN 6.5), with our server and Stripe answered here: the preview
 * build has no /api, and the server function has its own tests. What needs a real browser: leaving
 * for Stripe, and coming back.
 */

const STRIPE = 'https://checkout.stripe.com/c/pay/cs_test_e2e'

test('pays for the cart at the chosen address, and can pay again after coming back', async ({
  page,
}) => {
  const requests: unknown[] = []
  await page.route('**/api/checkout', async (route) => {
    expect(route.request().headers().authorization).toMatch(/^Bearer \S+/)
    requests.push(route.request().postDataJSON())
    await route.fulfill({ json: { url: STRIPE } })
  })
  await page.route(`${STRIPE}*`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Stripe</h1>' }),
  )

  await page.goto('/produs/miere-de-tei')
  await page.getByRole('button', { name: 'Adaugă în coș' }).click()
  await page.goto('/comanda')
  await signUp(page, 'Ana Pop')

  const pay = page.getByRole('button', { name: /^Plătește/ })
  await expect(pay).toContainText('61,99')
  await pay.click()
  await expect(page.getByText('Adaugă întâi o adresă de livrare.')).toBeVisible()

  await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
  await page.getByLabel('Nume și prenume').fill('Ana Pop')
  await page.getByLabel('Telefon').fill('0722123456')
  await page.getByLabel('Strada și numărul').fill('Str. Bradului 3')
  await page.getByLabel('Localitate').fill('Vama')
  await page.getByLabel('Județ').selectOption('Suceava')
  await page.getByLabel('Cod poștal').fill('727610')
  await page.getByRole('button', { name: 'Salvează adresa' }).click()
  await expect(page.getByRole('radio', { name: /Ana Pop/ })).toBeChecked()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    viewportWidth(page),
  )

  await pay.click()
  await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible()
  expect(requests).toEqual([
    {
      requestId: expect.any(String) as unknown,
      addressId: '1',
      lines: [{ productId: 'miere-de-tei', quantity: 1 }],
    },
  ])

  await page.goBack()
  await expect(pay).toBeEnabled()
  await pay.click()
  await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible()
})
