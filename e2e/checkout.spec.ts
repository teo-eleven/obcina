import { randomBytes } from 'node:crypto'
import type { Page } from '@playwright/test'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'
import { accountCartSaved, deviceCart, expect, signUp, test, viewportWidth } from './fixtures'

/*
 * The way to the payment page (PLAN 6.5), with our server and Stripe answered here: the preview
 * build has no /api, and the server function has its own tests. What needs a real browser: leaving
 * for Stripe, and coming back.
 */

const STRIPE = 'https://checkout.stripe.com/c/pay/cs_test_e2e'

async function addAddress(page: Page) {
  await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
  await page.getByLabel('Nume și prenume').fill('Ana Pop')
  await page.getByLabel('Telefon').fill('0722123456')
  await page.getByLabel('Strada și numărul').fill('Str. Bradului 3')
  await page.getByLabel('Localitate').fill('Vama')
  await page.getByLabel('Județ').selectOption('Suceava')
  await page.getByLabel('Cod poștal').fill('727610')
  await page.getByRole('button', { name: 'Salvează adresa' }).click()
  // Paying waits for the address to be saved, so the tests do too.
  await expect(page.getByRole('radio', { name: /Ana Pop/ })).toBeChecked()
}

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

  await addAddress(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    viewportWidth(page),
  )

  await pay.click()
  await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible()
  expect(requests).toEqual([
    {
      requestId: expect.any(String) as unknown,
      addressId: '1',
      payment: 'card',
      lines: [{ productId: 'miere-de-tei', quantity: 1 }],
    },
  ])

  // The page loads again and syncs the cart: leaving waits for that (see accountCartSaved).
  const synced = accountCartSaved(page)
  await page.goBack()
  await synced
  await expect(pay).toBeEnabled()
  await pay.click()
  await expect(page.getByRole('heading', { name: 'Stripe' })).toBeVisible()
})

/** Writes the order as our server would, past the rules ("owner" is the emulator's admin). */
async function writeOrder(id: string, uid: string, status: string, payment = 'card') {
  const text = (stringValue: string) => ({ stringValue })
  const number = (integerValue: number) => ({ integerValue })
  const line = {
    productId: text('miere-de-tei'),
    name: text('Miere de tei'),
    priceBani: number(4200),
    quantity: number(1),
  }
  const response = await fetch(
    `http://${EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}/v1/projects/${EMULATOR_PROJECT_ID}/databases/(default)/documents/orders/${id}`,
    {
      method: 'PATCH',
      headers: { authorization: 'Bearer owner', 'content-type': 'application/json' },
      body: JSON.stringify({
        fields: {
          uid: text(uid),
          status: text(status),
          payment: text(payment),
          createdAt: text(new Date().toISOString()),
          totalBani: number(6199),
          shippingBani: number(1999),
          address: {
            mapValue: {
              fields: {
                name: text('Ana Pop'),
                phone: text('0722123456'),
                street: text('Str. Bradului 3'),
                city: text('Vama'),
                county: text('Suceava'),
                postalCode: text('727610'),
              },
            },
          },
          lines: { arrayValue: { values: [{ mapValue: { fields: line } }] } },
        },
      }),
    },
  )
  expect(response.ok).toBe(true)
}

test('back from paying: waits for the confirmation, then thanks and empties the cart for good', async ({
  page,
}) => {
  const id = randomBytes(20).toString('hex')
  let uid = ''
  await page.route('**/api/checkout', async (route) => {
    const [, payload = ''] = (route.request().headers().authorization ?? '').split('.')
    uid = (JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string }).sub
    await writeOrder(id, uid, 'pending')
    await route.fulfill({ json: { url: STRIPE } })
  })
  await page.route(`${STRIPE}*`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<a href="${new URL(`/comanda/succes?comanda=${id}`, page.url()).href}">gata</a>`,
    }),
  )

  await page.goto('/produs/miere-de-tei')
  await page.getByRole('button', { name: 'Adaugă în coș' }).click()
  await page.goto('/comanda')
  await signUp(page, 'Ana Pop')
  await addAddress(page)
  await page.getByRole('button', { name: /^Plătește/ }).click()
  // Each page load syncs the cart with the account; leaving waits for that (see accountCartSaved).
  const synced = accountCartSaved(page)
  await page.getByRole('link', { name: 'gata' }).click()

  await expect(page.getByText('Așteptăm confirmarea plății.')).toBeVisible()
  expect(await deviceCart(page)).toHaveLength(1)

  await synced
  const emptied = accountCartSaved(page)
  await writeOrder(id, uid, 'paid')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mulțumim pentru comandă!')
  await expect.poll(() => deviceCart(page)).toEqual([])
  await emptied
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    viewportWidth(page),
  )

  // Gone from the account too: a new page load brings the account's cart.
  const checked = accountCartSaved(page)
  await page.goto('/cos')
  await checked
  await expect(page.getByText('Coșul e gol deocamdată.')).toBeVisible()

  // The order's own page, from the history; the refresh shows what the server changed meanwhile.
  const listed = accountCartSaved(page)
  await page.goto('/cont/comenzi')
  await listed
  await page.getByRole('link', { name: /^Vezi comanda din / }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Detalii comandă')
  await expect(page.getByText('Plătită')).toBeVisible()
  await expect(page.getByText('Str. Bradului 3')).toBeVisible()
  await writeOrder(id, uid, 'shipped')
  await page.getByRole('button', { name: 'Reîmprospătează' }).click()
  await expect(page.getByText('Trimisă')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    viewportWidth(page),
  )
})

test('orders with cash on delivery, without Stripe, and finds the order in the account', async ({
  page,
}) => {
  const id = randomBytes(20).toString('hex')
  await page.route('**/api/checkout', async (route) => {
    const [, payload = ''] = (route.request().headers().authorization ?? '').split('.')
    const { sub } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string }
    expect(route.request().postDataJSON()).toMatchObject({ payment: 'cash' })
    await writeOrder(id, sub, 'placed', 'cash')
    await route.fulfill({ json: { orderId: id } })
  })

  await page.goto('/produs/miere-de-tei')
  await page.getByRole('button', { name: 'Adaugă în coș' }).click()
  await page.goto('/comanda')
  await signUp(page, 'Ana Pop')
  await addAddress(page)
  await page.getByRole('radio', { name: 'Ramburs, la livrare' }).check()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    viewportWidth(page),
  )
  await page.getByRole('button', { name: /^Trimite comanda: 61,99/ }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mulțumim pentru comandă!')
  await expect(page.getByText('Plătești curierului, la livrare.')).toBeVisible()
  await expect.poll(() => deviceCart(page)).toEqual([])
  await page.getByRole('link', { name: 'Comenzile mele' }).click()
  await page.getByRole('link', { name: /^Vezi comanda din / }).click()
  await expect(page.getByText('Înregistrată')).toBeVisible()
  await expect(page.getByText('Ramburs, la livrare')).toBeVisible()
})

test('a cancelled payment says nothing was charged and leads back to paying', async ({ page }) => {
  await page.goto('/comanda/anulata')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plata nu s-a făcut')
  await page.getByRole('link', { name: 'Înapoi la plată' }).click()
  await expect(page).toHaveURL(/\/cont\?inapoi=%2Fcomanda$/)
})
