// F4 gate battery: search, filters, sort and URL state, in real browsers (Chromium + WebKit).
// Usage: node scripts/gateF4.mjs [baseUrl], with the app on the emulator (npm run dev:emulators).
// Kept in the repo for the next gates; the F3 script lived in a scratchpad and was lost.
import { createRequire } from 'node:module'
const require = createRequire(process.cwd() + '/package.json')
const { chromium, webkit } = require('@playwright/test')

const BASE = process.argv[2] ?? 'http://localhost:5181'
const results = []
const log = (name, ok, detail = '') => {
  results.push({ name, ok })
  console.log(`${ok ? '[PASS]' : '[FAIL]'} ${name}${detail ? ' — ' + detail : ''}`)
}

async function newPage(browser, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  page.problems = []
  page.on('pageerror', (e) => page.problems.push('pageerror: ' + e.message))
  page.on('dialog', (d) => {
    page.problems.push('dialog: ' + d.message())
    void d.dismiss()
  })
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Could not load|ERR_FAILED|Failed to load resource/.test(m.text()))
      page.problems.push('console: ' + m.text())
  })
  return page
}
const names = (page) =>
  page.getByRole('list', { name: 'Produse' }).getByRole('heading').allTextContents()
const h1 = (page) => page.getByRole('heading', { level: 1 }).textContent()
const settle = (page) => page.waitForLoadState('networkidle').catch(() => {})
const clean = (page) => page.problems.length === 0

async function run(browserType, label) {
  const browser = await browserType.launch()
  const t = (n) => `${label}: ${n}`

  // Limits and corrupt input
  for (const [n, path, check] of [
    ['empty query', '/cautare?q=', async (p) => (await h1(p)) === 'Căutare'],
    [
      'emoji + diacritics query',
      '/cautare?q=%F0%9F%8D%AF%20m%C3%AEere',
      async (p) => (await h1(p)) === 'Căutare',
    ],
    ['5000-char query', '/cautare?q=' + 'a'.repeat(5000), async (p) => (await h1(p)) === 'Căutare'],
    [
      'malformed % escape',
      '/cautare?q=%E0%A4%A&categorie=%',
      async (p) => (await h1(p)) === 'Căutare',
    ],
    [
      'repeated / unknown / __proto__ categories',
      '/cautare?q=de&categorie=__proto__&categorie=miere&categorie=miere&categorie=vinuri',
      async (p) => {
        const shown = await names(p)
        return shown.length > 0 && shown.every((n) => /Miere/.test(n))
      },
    ],
    [
      'invalid price, stock and order fall back to defaults',
      '/categorie/miere?pret=gratis&stoc=poate&ordine=xyz',
      async (p) =>
        (await p.getByRole('combobox', { name: 'Ordonează' }).inputValue()) === 'recomandat' &&
        (await names(p)).length === 3,
    ],
    [
      '100 repeated parameters',
      '/cautare?q=de&' + Array(100).fill('categorie=miere').join('&'),
      async (p) => (await names(p)).length > 0,
    ],
  ]) {
    const page = await newPage(browser)
    await page.goto(BASE + path)
    await settle(page)
    log(t(n), (await check(page)) && clean(page), page.problems.join('; '))
    await page.close()
  }

  // Adversarial: script in query and shelf text
  {
    const page = await newPage(browser)
    const xss = encodeURIComponent('<img src=x onerror=alert(1)>')
    await page.goto(`${BASE}/cautare?q=${xss}`)
    await settle(page)
    await page.goto(
      `${BASE}/categorie/miere?text=${encodeURIComponent('<script>alert(2)</script>')}`,
    )
    await settle(page)
    const value = await page.getByRole('searchbox', { name: 'Caută pe raft' }).inputValue()
    const injected = await page.locator('img[src="x"], script:text("alert")').count()
    log(
      t('script in query and shelf text stays text'),
      clean(page) && injected === 0 && value.includes('<script>'),
      page.problems.join('; '),
    )
    await page.close()
  }

  // Concurrency: six quick chip clicks, all kept
  {
    const page = await newPage(browser)
    await page.goto(`${BASE}/cautare?q=de`)
    await page.getByRole('list', { name: 'Produse' }).waitFor()
    await page.evaluate(() => {
      for (const box of document.querySelectorAll('fieldset input[type=checkbox]')) box.click()
    })
    await page.waitForTimeout(500)
    const count = new URL(page.url()).searchParams.getAll('categorie').length
    const offered = await page.locator('fieldset input[type=checkbox]').count()
    log(
      t(`${offered} chips clicked in one burst all reach the URL`),
      count === offered && clean(page),
      `${count}/${offered}`,
    )
    await page.close()
  }

  // Concurrency: typing on a shelf, then Back within the pause
  {
    const page = await newPage(browser)
    await page.goto(`${BASE}/`)
    await page.locator('a[href="/categorie/miere"]').first().click()
    const field = page.getByRole('searchbox', { name: 'Caută pe raft' })
    await field.pressSequentially('te')
    await page.goBack()
    await page.waitForTimeout(800)
    const url = new URL(page.url())
    log(
      t('typing then Back within the pause: the text is not saved anywhere'),
      url.pathname === '/' && url.search === '' && clean(page),
      url.pathname + url.search,
    )
    await page.close()
  }

  // Network: Firestore down on the search page, then back
  {
    const page = await newPage(browser)
    await page.route(/:8180\//, (r) => r.abort())
    await page.goto(`${BASE}/cautare?q=miere`)
    const retry = page.getByRole('button', { name: 'Încearcă din nou' })
    await retry.waitFor({ timeout: 15000 }).catch(() => {})
    const sawError = await retry.isVisible()
    await page.unroute(/:8180\//)
    if (sawError) await retry.click()
    await page
      .getByRole('list', { name: 'Produse' })
      .waitFor({ timeout: 15000 })
      .catch(() => {})
    log(
      t('search: Firestore down → error + retry → results'),
      sawError && (await names(page)).length > 0,
    )
    await page.close()
  }

  // 375px: no horizontal scroll with the filters open
  for (const path of ['/cautare?q=de', '/categorie/dulceturi?text=de&stoc=da']) {
    const page = await newPage(browser, 375)
    await page.goto(BASE + path)
    await page.getByRole('list', { name: 'Produse' }).waitFor()
    await page.getByRole('button', { name: /^Filtre/ }).click()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    log(
      t(`375px, filters open, no horizontal scroll: ${path}`),
      overflow <= 0 && clean(page),
      `overflow ${overflow}px`,
    )
    await page.close()
  }

  // Keyboard: reach a chip with Tab, toggle with Space, focus visible
  {
    const page = await newPage(browser)
    await page.goto(`${BASE}/cautare?q=de`)
    await page.getByRole('list', { name: 'Produse' }).waitFor()
    await page.getByRole('combobox', { name: 'Ordonează' }).focus()
    let found = false
    for (let i = 0; i < 6 && !found; i++) {
      await page.keyboard.press(label === 'webkit' ? 'Alt+Tab' : 'Tab')
      found = await page.evaluate(() =>
        document.activeElement?.matches('fieldset input[type=checkbox]'),
      )
    }
    await page.keyboard.press('Space')
    await page.waitForTimeout(400)
    const outline = await page.evaluate(
      () => getComputedStyle(document.activeElement.closest('label')).outlineStyle,
    )
    log(
      t('keyboard: Tab to a chip, Space ticks it, outline shown'),
      found && page.url().includes('categorie=') && outline !== 'none',
      `outline ${outline}`,
    )
    await page.close()
  }

  await browser.close()
}

await run(chromium, 'chromium')
await run(webkit, 'webkit')
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
