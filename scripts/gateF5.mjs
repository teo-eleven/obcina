// F5 gate battery: account, protected pages, cart kept with the account, saved addresses.
// Usage: node scripts/gateF5.mjs [baseUrl], with the emulators running (Auth + Firestore, seeded)
// and the app on them (npm run dev:emulators). Part 1 attacks the rules over REST, as a client that
// skips the app; part 2 drives real browsers: Chromium on desktop, WebKit at phone width.
import { createRequire } from 'node:module'
const require = createRequire(process.cwd() + '/package.json')
const { chromium, webkit } = require('@playwright/test')

const BASE = process.argv[2] ?? 'http://localhost:5181'
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1'
const DOCS = 'http://127.0.0.1:8180/v1/projects/demo-obcina/databases/(default)/documents'
const FIRESTORE = /127\.0\.0\.1:8180\//
const PASSWORD = 'parola-de-poarta-1'
const results = []
const log = (name, ok, detail = '') => {
  results.push({ name, ok })
  console.log(`${ok ? '[PASS]' : '[FAIL]'} ${name}${detail ? ' — ' + detail : ''}`)
}
const uid = () => Math.random().toString(36).slice(2, 8)
const email = () => `poarta-${Date.now()}-${uid()}@obcina.test`

// ---------- Part 1: the rules, attacked over REST ----------

async function restAccount() {
  const response = await fetch(`${AUTH}/accounts:signUp?key=demo-api-key`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: email(), password: PASSWORD, returnSecureToken: true }),
  })
  const body = await response.json()
  return { token: body.idToken, id: body.localId }
}

const str = (value) => ({ stringValue: value })
const addressFields = (extra = {}) => ({
  name: str('Ana Pop'),
  phone: str('0722123456'),
  street: str('Str. Bradului 3'),
  city: str('Vama'),
  county: str('Suceava'),
  postalCode: str('727610'),
  ...extra,
})

/** A Firestore commit (writes with a server timestamp), as one shopper. */
async function commit(token, writes) {
  const response = await fetch(`${DOCS}:commit`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ writes }),
  })
  return response.status
}
const createAt = (path, fields) => ({
  update: { name: `projects/demo-obcina/databases/(default)/documents/${path}`, fields },
  updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
  currentDocument: { exists: false },
})
const cartWrite = (path, fields) => ({
  update: { name: `projects/demo-obcina/databases/(default)/documents/${path}`, fields },
  updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
})
const line = (id, qty) => ({
  mapValue: { fields: { productId: str(id), quantity: { integerValue: String(qty) } } },
})
const get = async (token, path) =>
  (
    await fetch(`${DOCS}/${path}`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    })
  ).status

async function restBattery() {
  const ana = await restAccount()
  const ion = await restAccount()
  const t = (n) => `REST: ${n}`
  log(
    t('Ana saves her own address in slot 1'),
    (await commit(ana.token, [createAt(`users/${ana.id}/addresses/1`, addressFields())])) === 200,
  )
  log(
    t('Ion cannot read Ana’s address (IDOR)'),
    (await get(ion.token, `users/${ana.id}/addresses/1`)) === 403,
  )
  log(t('a visitor cannot read it'), (await get(null, `users/${ana.id}/addresses/1`)) === 403)
  log(
    t('Ion cannot write into Ana’s addresses'),
    (await commit(ion.token, [createAt(`users/${ana.id}/addresses/2`, addressFields())])) === 403,
  )
  log(
    t('no sixth slot'),
    (await commit(ana.token, [createAt(`users/${ana.id}/addresses/6`, addressFields())])) === 403,
  )
  log(
    t('no extra field (a price) in an address'),
    (await commit(ana.token, [
      createAt(`users/${ana.id}/addresses/3`, addressFields({ totalBani: { integerValue: '1' } })),
    ])) === 403,
  )
  log(
    t('no script-sized name (5000 chars)'),
    (await commit(ana.token, [
      createAt(`users/${ana.id}/addresses/3`, addressFields({ name: str('A'.repeat(5000)) })),
    ])) === 403,
  )
  log(
    t('Ana saves her own cart'),
    (await commit(ana.token, [
      cartWrite(`users/${ana.id}/cart/current`, {
        lines: { arrayValue: { values: [line('miere-de-tei', 2)] } },
      }),
    ])) === 200,
  )
  log(
    t('Ion cannot overwrite Ana’s cart'),
    (await commit(ion.token, [
      cartWrite(`users/${ana.id}/cart/current`, { lines: { arrayValue: { values: [] } } }),
    ])) === 403,
  )
  log(
    t('no price in a cart'),
    (await commit(ana.token, [
      cartWrite(`users/${ana.id}/cart/current`, {
        lines: { arrayValue: { values: [] } },
        totalBani: { integerValue: '1' },
      }),
    ])) === 403,
  )
  log(
    t('no 51-line cart'),
    (await commit(ana.token, [
      cartWrite(`users/${ana.id}/cart/current`, {
        lines: { arrayValue: { values: Array.from({ length: 51 }, (_, i) => line(`p${i}`, 1)) } },
      }),
    ])) === 403,
  )
  log(
    t('no order written from a client'),
    (await commit(ana.token, [
      {
        update: {
          name: 'projects/demo-obcina/databases/(default)/documents/orders/x',
          fields: { uid: str(ana.id), status: str('paid') },
        },
      },
    ])) === 403,
  )
  log(
    t('Ion cannot read Ana’s cart'),
    (await get(ion.token, `users/${ana.id}/cart/current`)) === 403,
  )
}

// ---------- Part 2: real browsers ----------

async function newPage(context, width) {
  const page = await context.newPage()
  await page.setViewportSize({ width, height: 900 })
  page.problems = []
  page.on('pageerror', (e) => page.problems.push('pageerror: ' + e.message))
  page.on('dialog', (d) => {
    page.problems.push('dialog: ' + d.message())
    void d.dismiss()
  })
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    // Requests this battery cuts on purpose, and the app's own report of them.
    if (/Could not|ERR_FAILED|Failed to load resource|RPC_ERROR|network/i.test(m.text())) return
    page.problems.push('console: ' + m.text())
  })
  return page
}
const clean = (page) => page.problems.length === 0
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
/** Waits until the cart sync has saved to the account (nothing left marked unsaved). */
const synced = (page) =>
  page.waitForFunction(
    () =>
      localStorage.getItem('obcina.cart.owner.v1') &&
      !localStorage.getItem('obcina.cart.unsaved.v1'),
    null,
    { timeout: 15000 },
  )

async function signUp(page, name, path = '/cont?fila=cont-nou') {
  const address = email()
  await page.goto(BASE + path)
  if (!path.includes('fila=cont-nou')) await page.getByRole('tab', { name: 'Cont nou' }).click()
  const form = page.getByRole('tabpanel', { name: 'Cont nou' })
  await form.getByLabel('Nume', { exact: true }).fill(name)
  await form.getByLabel('Email', { exact: true }).fill(address)
  await form.getByLabel('Parolă', { exact: true }).fill(PASSWORD)
  await form.getByLabel('Confirmă parola', { exact: true }).fill(PASSWORD)
  await form.getByRole('button', { name: 'Creează contul' }).click()
  await synced(page)
  return address
}

async function fillAddress(page, { name = 'Ana Pop', street = 'Str. Bradului 3' } = {}) {
  await page.getByLabel('Nume și prenume').fill(name)
  await page.getByLabel('Telefon').fill('0722 123 456')
  await page.getByLabel('Strada și numărul').fill(street)
  await page.getByLabel('Localitate').fill('Vama')
  await page.getByLabel('Județ').selectOption('Suceava')
  await page.getByLabel('Cod poștal').fill('727610')
}
const addressList = (page) => page.getByRole('list', { name: 'Adresele tale salvate' })
const addressCount = async (page) =>
  (await addressList(page).count()) ? addressList(page).getByRole('listitem').count() : 0

async function run(browserType, label, width) {
  const browser = await browserType.launch()
  const t = (n) => `${label}@${width}: ${n}`
  const fresh = async () => {
    const context = await browser.newContext()
    return { context, page: await newPage(context, width) }
  }

  // Adversarial: a way back to another site is never followed.
  {
    const { context, page } = await fresh()
    await signUp(page, 'Ana', '/cont?fila=cont-nou&inapoi=%2F%2Fevil.example%2Fcomanda')
    await page.getByText('Bună, Ana!').waitFor()
    log(
      t('?inapoi=//evil.example: stays on /cont after sign-up'),
      new URL(page.url()).host === new URL(BASE).host &&
        new URL(page.url()).pathname === '/cont' &&
        clean(page),
      page.url(),
    )
    await context.close()
  }

  // Adversarial + limits: script-like and Unicode text in an address stays text.
  {
    const { context, page } = await fresh()
    await signUp(page, 'Ana', '/comanda')
    await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
    const hostile = '<img src=x onerror=alert(1)>'
    await fillAddress(page, { name: hostile, street: 'Ștrada Ălbă 🍯 nr. 3' })
    await page.getByRole('button', { name: 'Salvează adresa' }).click()
    await page.getByText('Am salvat adresa.').waitFor()
    const text = await addressList(page).textContent()
    log(
      t('script-like name and emoji + diacritics: saved and shown as text'),
      text.includes(hostile) &&
        text.includes('Ștrada Ălbă 🍯') &&
        (await page.locator('img[src="x"]').count()) === 0 &&
        clean(page),
    )
    log(t('/comanda with an address: no horizontal scroll'), (await overflow(page)) <= 0)

    // Keyboard: the add button opens the form with focus on its heading.
    await page.getByRole('button', { name: 'Adaugă o adresă' }).focus()
    await page.keyboard.press('Enter')
    const focused = await page.evaluate(() => document.activeElement?.textContent)
    log(
      t('keyboard: Enter opens the form, focus on its heading'),
      focused === 'Adresă nouă',
      focused,
    )
    await page.getByRole('button', { name: 'Renunță' }).click()

    // Concurrency: a double click saves one address.
    await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
    await fillAddress(page, { name: 'Ion Rusu' })
    await page.getByRole('button', { name: 'Salvează adresa' }).dblclick()
    await page.getByText('Am salvat adresa.').waitFor()
    await page.waitForTimeout(800)
    log(
      t('double click on “Salvează adresa”: one address'),
      (await addressCount(page)) === 2,
      `${await addressCount(page)} addresses`,
    )
    await context.close()
  }

  // Concurrency: two tabs add at once; then signing out in one leaves the other's protected page.
  {
    const { context, page } = await fresh()
    await signUp(page, 'Ana', '/comanda')
    const other = await newPage(context, width)
    await other.goto(BASE + '/comanda')
    await other.getByText('Nu ai încă nicio adresă salvată.').waitFor()
    for (const tab of [page, other]) {
      await tab.getByRole('button', { name: 'Adaugă o adresă' }).click()
      await fillAddress(tab, { name: tab === page ? 'Din primul tab' : 'Din al doilea tab' })
    }
    await Promise.all(
      [page, other].map((tab) => tab.getByRole('button', { name: 'Salvează adresa' }).click()),
    )
    await Promise.all([page, other].map((tab) => tab.getByText('Am salvat adresa.').waitFor()))
    await page.reload()
    await addressList(page).waitFor()
    log(
      t('two tabs add at once: both addresses kept, in different slots'),
      (await addressCount(page)) === 2 && clean(page) && clean(other),
      `${await addressCount(page)} addresses`,
    )

    await page.goto(BASE + '/cont')
    await page.getByRole('button', { name: 'Ieși din cont' }).click()
    const left = await other.waitForURL(/\/cont\?inapoi=%2Fcomanda/, { timeout: 8000 }).then(
      () => true,
      () => false,
    )
    log(t('sign-out in one tab: the other leaves /comanda for sign-in'), left, other.url())
    await context.close()
  }

  // Corrupt storage: a cart marked as another account's is dropped, not merged, and nothing breaks.
  {
    const { context, page } = await fresh()
    await page.goto(BASE + '/')
    await page.evaluate(() => {
      localStorage.setItem('obcina.cart.owner.v1', 'un-alt-cont')
      localStorage.setItem(
        'obcina.cart.v1',
        JSON.stringify([{ productId: 'miere-de-tei', quantity: 7 }]),
      )
    })
    await signUp(page, 'Ana')
    const cart = await page.evaluate(() => localStorage.getItem('obcina.cart.v1'))
    log(
      t('another account’s leftover cart: dropped on sign-in'),
      cart === '[]' && clean(page),
      cart,
    )
    await context.close()
  }

  // Network: Firestore unreachable on /comanda, then back.
  {
    const { context, page } = await fresh()
    await signUp(page, 'Ana', '/comanda')
    await page.route(FIRESTORE, (r) => r.abort())
    await page.reload()
    await page
      .getByText('Nu am putut încărca adresele.', { exact: false })
      .waitFor({ timeout: 15000 })
    await page.unroute(FIRESTORE)
    await page.getByRole('button', { name: 'Încearcă din nou' }).click()
    const back = await page
      .getByText('Nu ai încă nicio adresă salvată.')
      .waitFor({ timeout: 10000 })
      .then(
        () => true,
        () => false,
      )
    log(t('Firestore down on /comanda: error, then the list on retry'), back)

    await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
    await fillAddress(page)
    await page.route(FIRESTORE, (r) => r.abort())
    await page.getByRole('button', { name: 'Salvează adresa' }).click()
    const failed = await page
      .getByText('Nu am putut salva adresa.', { exact: false })
      .waitFor({ timeout: 15000 })
      .then(
        () => true,
        () => false,
      )
    const kept = (await page.getByLabel('Nume și prenume').inputValue()) === 'Ana Pop'
    log(t('Firestore down on save: Romanian error, typed address kept'), failed && kept)
    await page.unroute(FIRESTORE)
    await context.close()
  }

  // Network: signing in while Firestore is down keeps the anonymous cart; it syncs once back.
  {
    const { context, page } = await fresh()
    const address = await signUp(page, 'Ana')
    await page.getByRole('button', { name: 'Ieși din cont' }).click()
    await page.getByRole('tab', { name: 'Intră' }).waitFor()
    await page.goto(BASE + '/produs/miere-de-tei')
    await page
      .getByRole('main')
      .getByRole('button', { name: /^Adaugă în coș/ })
      .click()
    await page.goto(BASE + '/cont')
    await page.route(FIRESTORE, (r) => r.abort())
    const form = page.getByRole('tabpanel', { name: 'Intră' })
    await form.getByLabel('Email', { exact: true }).fill(address)
    await form.getByLabel('Parolă', { exact: true }).fill(PASSWORD)
    await form.getByRole('button', { name: 'Intră în cont' }).click()
    await page.getByText('Bună, Ana!').waitFor()
    await page.waitForTimeout(1500)
    const kept = await page.evaluate(() => localStorage.getItem('obcina.cart.v1'))
    await page.unroute(FIRESTORE)
    await page.goto(BASE + '/produs/dulceata-de-afine')
    await page
      .getByRole('main')
      .getByRole('button', { name: /^Adaugă în coș/ })
      .click()
    const recovered = await synced(page).then(
      () => true,
      () => false,
    )
    log(
      t('sign-in with Firestore down: cart kept; synced on the next change'),
      kept.includes('miere-de-tei') && recovered,
      kept,
    )
    await context.close()
  }

  await browser.close()
}

await restBattery()
await run(chromium, 'chromium', 1280)
await run(webkit, 'webkit', 375)
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
