import { test as base, expect, type Page, type PlaywrightWorkerOptions } from '@playwright/test'

type BrowserName = PlaywrightWorkerOptions['browserName']

const ASSET_TYPES = new Set(['image', 'font', 'stylesheet', 'script', 'media'])

/*
 * Every spec also asserts a healthy page: an automatic fixture records console errors,
 * uncaught page errors, dialogs (alert/confirm/prompt: injected script), failed requests, same-origin 4xx/5xx responses, and assets that came
 * back as HTML. That last one is how a missing file shows up here: `vite preview` (like most
 * SPA hosts) answers any unknown path with index.html and status 200, so a missing image or
 * font never produces a 404. The fixture fails the test at teardown if anything was seen.
 */
interface HealthOptions {
  /** Request URLs allowed to fail, for tests that cut the network on purpose. */
  allowedRequestFailures: RegExp[]
  /** Console errors the app logs on purpose in such tests (e.g. "Could not load …"). */
  allowedConsoleErrors: RegExp[]
}

export const test = base.extend<HealthOptions & { healthyPage: void }>({
  allowedRequestFailures: [[], { option: true }],
  allowedConsoleErrors: [[], { option: true }],
  healthyPage: [
    async ({ page, baseURL, allowedRequestFailures, allowedConsoleErrors }, use) => {
      const problems: string[] = []
      const origin = baseURL ? new URL(baseURL).origin : null

      const isAllowedFailure = (url: string) =>
        allowedRequestFailures.some((pattern) => pattern.test(url))

      page.on('console', (message) => {
        if (message.type() !== 'error') return
        // Browsers also log a failed resource load to the console; honour the same allow-list.
        if (isAllowedFailure(message.location().url)) return
        if (allowedConsoleErrors.some((pattern) => pattern.test(message.text()))) return
        problems.push(`console.error: ${message.text()}`)
      })
      page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
      // The app never opens alert/confirm/prompt, so any dialog means injected script ran. Recorded
      // here (a throw inside the handler would not fail the test) and dismissed so the page goes on.
      page.on('dialog', (dialog) => {
        problems.push(`dialog (script injection?): ${dialog.message()}`)
        void dialog.dismiss()
      })
      page.on('response', (response) => {
        const url = new URL(response.url())
        if (url.origin !== origin) return
        if (response.status() >= 400) {
          problems.push(`HTTP ${response.status()}: ${url.pathname}`)
          return
        }
        const isAsset = ASSET_TYPES.has(response.request().resourceType())
        const contentType = response.headers()['content-type'] ?? ''
        if (isAsset && contentType.startsWith('text/html')) {
          problems.push(`asset served as HTML (missing file?): ${url.pathname}`)
        }
      })
      page.on('requestfailed', (request) => {
        const reason = request.failure()?.errorText ?? 'unknown'
        // Aborts are normal when a test navigates away while something is still loading.
        if (isAllowedFailure(request.url())) return
        if (!/abort|cancel/i.test(reason))
          problems.push(`request failed: ${request.url()} (${reason})`)
      })

      await use()

      expect(problems, 'the page must load cleanly: no console errors or failed requests').toEqual(
        [],
      )
    },
    { auto: true },
  ],
})

export { expect }

/* Tailwind's `sm` breakpoint (40rem = 640px): below it the nav collapses behind "Meniu". */
export const DESKTOP_MIN_WIDTH = 640

export function viewportWidth(page: Page): number {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('Every Playwright project must set a viewport')
  return viewport.width
}

export const isNarrow = (page: Page): boolean => viewportWidth(page) < DESKTOP_MIN_WIDTH

/*
 * Safari's default is that Tab skips links (only Option+Tab reaches every control), and
 * Playwright's WebKit build on macOS inherits that. Elsewhere, including Linux CI, plain Tab
 * visits links.
 */
export function tabKey(browserName: BrowserName): string {
  return browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
}

/* Waits two animation frames: long enough for any follow-up render (e.g. a stray reopen). */
export async function nextFrames(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
}

/*
 * Resolves once the app has saved the cart to the signed-in account (the Firestore commit of
 * users/<uid>/cart/current, PLAN 5.4). Start waiting before the action that triggers it. A test that
 * reloads or leaves the page right after signing in waits for this first: WebKit reports a request
 * cut off by unloading as an error.
 */
export function accountCartSaved(page: Page): Promise<unknown> {
  return page.waitForResponse(
    (response) =>
      response.url().includes('/documents:commit') &&
      (response.request().postData() ?? '').includes('/cart/current') &&
      response.ok(),
  )
}

const E2E_PASSWORD = 'parola-de-test-1'
const uniqueEmail = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@obcina.test`

/*
 * Creates a new account on the Auth emulator from /cont (already open) and waits until its cart is
 * saved (5.4), so the test may reload or leave right after. A fresh email each time, returned for a
 * later sign-in with E2E_PASSWORD.
 */
export async function signUp(page: Page, name: string): Promise<string> {
  const email = uniqueEmail()
  await page.getByRole('tab', { name: 'Cont nou' }).click()
  // By name: while the tabs switch, the sign-in panel can still be in the page for a moment.
  const form = page.getByRole('tabpanel', { name: 'Cont nou' })
  await form.getByLabel('Nume', { exact: true }).fill(name)
  await form.getByLabel('Email', { exact: true }).fill(email)
  await form.getByLabel('Parolă', { exact: true }).fill(E2E_PASSWORD)
  await form.getByLabel('Confirmă parola', { exact: true }).fill(E2E_PASSWORD)
  const saved = accountCartSaved(page)
  await form.getByRole('button', { name: 'Creează contul' }).click()
  await saved
  return email
}

/* Signs in with email and password from /cont (already open), waiting for the cart sync (5.4). */
export async function signIn(page: Page, email: string): Promise<void> {
  const form = page.getByRole('tabpanel', { name: 'Intră' })
  await form.getByLabel('Email', { exact: true }).fill(email)
  await form.getByLabel('Parolă', { exact: true }).fill(E2E_PASSWORD)
  const saved = accountCartSaved(page)
  await form.getByRole('button', { name: 'Intră în cont' }).click()
  await saved
}

/* The cart this device holds, as the app saved it in localStorage. */
export const deviceCart = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('obcina.cart.v1') ?? '[]') as unknown)
