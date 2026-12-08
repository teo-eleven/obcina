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
const DOC_NAME = 'projects/demo-obcina/databases/(default)/documents'
const FIRESTORE = /127\.0\.0\.1:8180\//
// An emulator-only test password, never a real one.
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
const line = (id, qty) => ({
  mapValue: { fields: { productId: str(id), quantity: { integerValue: String(qty) } } },
})
const lines = (values) => ({ lines: { arrayValue: { values } } })

/** A write with a server timestamp in `field`, as Firestore's own clients send it. */
const write = (path, fields, field, extra = {}) => ({
  update: { name: `${DOC_NAME}/${path}`, fields },
  updateTransforms: [{ fieldPath: field, setToServerValue: 'REQUEST_TIME' }],
  ...extra,
})
const newAddress = (path, fields) =>
  write(path, fields, 'createdAt', { currentDocument: { exists: false } })
const cart = (path, fields) => write(path, fields, 'updatedAt')

/** Commits writes as one shopper; returns the HTTP status. */
async function commit(token, writes) {
  const response = await fetch(`${DOCS}:commit`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ writes }),
  })
  return response.status
}
const get = async (token, path) =>
  (await fetch(`${DOCS}/${path}`, { headers: token ? { authorization: `Bearer ${token}` } : {} }))
    .status

/** Each case: what is tried, the request, and the status the rules must answer. */
function addressCases(ana, ion) {
  const at = (slot) => `users/${ana.id}/addresses/${slot}`
  const asAna = (slot, extra) => () =>
    commit(ana.token, [newAddress(at(slot), addressFields(extra))])
  return [
    ['Ana saves her own address in slot 1', asAna(1), 200],
    ['Ion cannot read Ana’s address (IDOR)', () => get(ion.token, at(1)), 403],
    ['a visitor cannot read it', () => get(null, at(1)), 403],
    [
      'Ion cannot write into Ana’s addresses',
      () => commit(ion.token, [newAddress(at(2), addressFields())]),
      403,
    ],
    ['no sixth slot', asAna(6), 403],
    ['no extra field (a price) in an address', asAna(3, { totalBani: { integerValue: '1' } }), 403],
    ['no script-sized name (5000 chars)', asAna(3, { name: str('A'.repeat(5000)) }), 403],
  ]
}

function cartAndOrderCases(ana, ion) {
  const anaCart = `users/${ana.id}/cart/current`
  const asAna = (fields) => () => commit(ana.token, [cart(anaCart, fields)])
  const many = Array.from({ length: 51 }, (_, i) => line(`p${i}`, 1))
  const order = { update: { name: `${DOC_NAME}/orders/x`, fields: { uid: str(ana.id) } } }
  return [
    ['Ana saves her own cart', asAna(lines([line('miere-de-tei', 2)])), 200],
    ['Ion cannot overwrite Ana’s cart', () => commit(ion.token, [cart(anaCart, lines([]))]), 403],
    ['no price in a cart', asAna({ ...lines([]), totalBani: { integerValue: '1' } }), 403],
    ['no 51-line cart', asAna(lines(many)), 403],
    ['no order written from a client', () => commit(ana.token, [order]), 403],
    ['Ion cannot read Ana’s cart', () => get(ion.token, anaCart), 403],
  ]
}

async function restBattery() {
  const ana = await restAccount()
  const ion = await restAccount()
  // In order: the reads and refusals rely on the writes before them.
  for (const [name, request, expected] of [
    ...addressCases(ana, ion),
    ...cartAndOrderCases(ana, ion),
  ]) {
    const status = await request()
    log(`REST: ${name}`, status === expected, status === expected ? '' : `HTTP ${status}`)
  }
}

// ---------- Part 2: real browsers ----------

// What a page cut off from Firestore on purpose logs: the request failure and the app's own report.
const CUT_OFF = /Could not|ERR_FAILED|Failed to load resource|RPC_ERROR|network/i

async function newPage(context, width) {
  const page = await context.newPage()
  await page.setViewportSize({ width, height: 900 })
  page.problems = []
  // Set by the network scenarios only; everywhere else any console error fails the check.
  page.cutsNetwork = false
  // Console errors a scenario expects on purpose (see twoTabs).
  page.expected = []
  page.on('pageerror', (e) => page.problems.push('pageerror: ' + e.message))
  page.on('dialog', (d) => {
    page.problems.push('dialog: ' + d.message())
    void d.dismiss()
  })
  page.on('console', (m) => {
    if (m.type() !== 'error' || (page.cutsNetwork && CUT_OFF.test(m.text()))) return
    if (page.expected.some((pattern) => pattern.test(m.text()))) return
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
const saveAddress = (page) => page.getByRole('button', { name: 'Salvează adresa' })
const until = (promise) =>
  promise.then(
    () => true,
    () => false,
  )

/** Adversarial: a way back to another site is never followed. */
async function openRedirect({ page, t }) {
  await signUp(page, 'Ana', '/cont?fila=cont-nou&inapoi=%2F%2Fevil.example%2Fcomanda')
  await page.getByText('Bună, Ana!').waitFor()
  const url = new URL(page.url())
  const stays = url.host === new URL(BASE).host && url.pathname === '/cont'
  log(t('?inapoi=//evil.example: stays on /cont after sign-up'), stays && clean(page), page.url())
}

/** Adversarial + limits + keyboard + double click, on one account's addresses. */
async function addressesUnderStress({ page, t }) {
  await signUp(page, 'Ana', '/comanda')
  await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
  const hostile = '<img src=x onerror=alert(1)>'
  await fillAddress(page, { name: hostile, street: 'Ștrada Ălbă 🍯 nr. 3' })
  await saveAddress(page).click()
  await page.getByText('Am salvat adresa.').waitFor()
  const text = await addressList(page).textContent()
  const asText = text.includes(hostile) && text.includes('Ștrada Ălbă 🍯')
  const injected = await page.locator('img[src="x"]').count()
  log(t('script-like name, emoji + diacritics: shown as text'), asText && !injected && clean(page))
  log(t('/comanda with an address: no horizontal scroll'), (await overflow(page)) <= 0)

  await page.getByRole('button', { name: 'Adaugă o adresă' }).focus()
  await page.keyboard.press('Enter')
  const focused = await page.evaluate(() => document.activeElement?.textContent)
  log(t('keyboard: Enter opens the form, focus on its heading'), focused === 'Adresă nouă', focused)
  await page.getByRole('button', { name: 'Renunță' }).click()

  await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
  await fillAddress(page, { name: 'Ion Rusu' })
  await saveAddress(page).dblclick()
  await page.getByText('Am salvat adresa.').waitFor()
  await page.waitForTimeout(800)
  const count = await addressCount(page)
  log(t('double click on “Salvează adresa”: one address'), count === 2, `${count} addresses`)
}

/** Concurrency: two tabs add at once; then signing out in one sends the other to sign in. */
async function twoTabs({ page, context, width, t }) {
  await signUp(page, 'Ana', '/comanda')
  const other = await newPage(context, width)
  // Both tabs pick the same free slot; the rules refuse the second write (the browser logs that
  // 403) and the app retries in the next slot. Only that refusal is expected.
  const refused = /status of 403/
  page.expected = [refused]
  other.expected = [refused]
  await other.goto(BASE + '/comanda')
  await other.getByText('Nu ai încă nicio adresă salvată.').waitFor()
  for (const [tab, name] of [
    [page, 'Din primul tab'],
    [other, 'Din al doilea tab'],
  ]) {
    await tab.getByRole('button', { name: 'Adaugă o adresă' }).click()
    await fillAddress(tab, { name })
  }
  await Promise.all([page, other].map((tab) => saveAddress(tab).click()))
  await Promise.all([page, other].map((tab) => tab.getByText('Am salvat adresa.').waitFor()))
  await page.reload()
  await addressList(page).waitFor()
  const count = await addressCount(page)
  const bothClean = clean(page) && clean(other)
  log(
    t('two tabs add at once: both kept, in different slots'),
    count === 2 && bothClean,
    `${count}`,
  )

  await page.goto(BASE + '/cont')
  await page.getByRole('button', { name: 'Ieși din cont' }).click()
  const left = await until(other.waitForURL(/\/cont\?inapoi=%2Fcomanda/, { timeout: 8000 }))
  log(t('sign-out in one tab: the other leaves /comanda for sign-in'), left, other.url())
}

/** Corrupt storage: a cart marked as another account's is dropped, not merged. */
async function foreignCart({ page, t }) {
  await page.goto(BASE + '/')
  await page.evaluate(() => {
    localStorage.setItem('obcina.cart.owner.v1', 'un-alt-cont')
    localStorage.setItem(
      'obcina.cart.v1',
      JSON.stringify([{ productId: 'miere-de-tei', quantity: 7 }]),
    )
  })
  await signUp(page, 'Ana')
  // The owner noted by this test is already set: wait until the sync has replaced it.
  await page.waitForFunction(
    () => localStorage.getItem('obcina.cart.owner.v1') !== 'un-alt-cont',
    null,
    { timeout: 15000 },
  )
  await synced(page)
  const kept = await page.evaluate(() => localStorage.getItem('obcina.cart.v1'))
  log(t('another account’s leftover cart: dropped on sign-in'), kept === '[]' && clean(page), kept)
}

/** Network: Firestore unreachable on /comanda while reading, then while saving. */
async function firestoreDownOnCheckout({ page, t }) {
  await signUp(page, 'Ana', '/comanda')
  page.cutsNetwork = true
  await page.route(FIRESTORE, (r) => r.abort())
  await page.reload()
  await page
    .getByText('Nu am putut încărca adresele.', { exact: false })
    .waitFor({ timeout: 15000 })
  await page.unroute(FIRESTORE)
  await page.getByRole('button', { name: 'Încearcă din nou' }).click()
  const empty = page.getByText('Nu ai încă nicio adresă salvată.')
  log(t('Firestore down on /comanda: error, then the list on retry'), await until(empty.waitFor()))

  await page.getByRole('button', { name: 'Adaugă o adresă' }).click()
  await fillAddress(page)
  await page.route(FIRESTORE, (r) => r.abort())
  await saveAddress(page).click()
  const error = page.getByText('Nu am putut salva adresa.', { exact: false })
  const failed = await until(error.waitFor({ timeout: 15000 }))
  const kept = (await page.getByLabel('Nume și prenume').inputValue()) === 'Ana Pop'
  log(t('Firestore down on save: Romanian error, typed address kept'), failed && kept)
  await page.unroute(FIRESTORE)
}

const addFromProductPage = async (page, slug) => {
  await page.goto(`${BASE}/produs/${slug}`)
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Adaugă în coș/ })
    .click()
}

/** Network: signing in while Firestore is down keeps the cart; it syncs once Firestore is back. */
async function firestoreDownOnSignIn({ page, t }) {
  const address = await signUp(page, 'Ana')
  await page.getByRole('button', { name: 'Ieși din cont' }).click()
  await page.getByRole('tab', { name: 'Intră' }).waitFor()
  await addFromProductPage(page, 'miere-de-tei')
  await page.goto(BASE + '/cont')
  page.cutsNetwork = true
  await page.route(FIRESTORE, (r) => r.abort())
  const form = page.getByRole('tabpanel', { name: 'Intră' })
  await form.getByLabel('Email', { exact: true }).fill(address)
  await form.getByLabel('Parolă', { exact: true }).fill(PASSWORD)
  await form.getByRole('button', { name: 'Intră în cont' }).click()
  await page.getByText('Bună, Ana!').waitFor()
  await page.waitForTimeout(1500)
  const kept = await page.evaluate(() => localStorage.getItem('obcina.cart.v1'))
  await page.unroute(FIRESTORE)
  await addFromProductPage(page, 'dulceata-de-afine')
  const recovered = await until(synced(page))
  const name = 'sign-in with Firestore down: cart kept; synced on the next change'
  log(t(name), kept.includes('miere-de-tei') && recovered, kept)
}

const SCENARIOS = [
  openRedirect,
  addressesUnderStress,
  twoTabs,
  foreignCart,
  firestoreDownOnCheckout,
  firestoreDownOnSignIn,
]

/** Runs every scenario in its own browser context: no session or storage leaks between them. */
async function run(browserType, label, width) {
  const browser = await browserType.launch()
  const t = (name) => `${label}@${width}: ${name}`
  for (const scenario of SCENARIOS) {
    const context = await browser.newContext()
    const page = await newPage(context, width)
    try {
      await scenario({ page, context, width, t })
    } catch (error) {
      log(t(`${scenario.name} did not finish`), false, error.message.split('\n')[0])
    } finally {
      await context.close()
    }
  }
  await browser.close()
}

await restBattery()
await run(chromium, 'chromium', 1280)
await run(webkit, 'webkit', 375)
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
