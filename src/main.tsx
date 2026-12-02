import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import './styles/index.css'
import { ACCOUNT_START_IMAGE_WAIT_MS } from './constants'
import { routes } from './routes'
import { accountStore, cartSync } from './stores'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Missing #root element in index.html')
}

const router = createBrowserRouter(routes)
// Only a subscription for now: the account cart loads once the account says someone is signed in.
cartSync.start()

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)

// The header greets a signed-in shopper by name, but Firebase Auth is not part of the first
// download. On Safari and phones it also loads Google's sign-in helper at once (services/auth.ts),
// so it waits until the page has its data and the first photos: started at the first idle moment,
// it competed with the product photos on a slow phone (Lighthouse LCP 4.5 s on a shelf).
function whenRouterReady(): Promise<void> {
  if (router.state.initialized) return Promise.resolve()
  return new Promise((resolve) => {
    const unsubscribe = router.subscribe((state) => {
      if (!state.initialized) return
      unsubscribe()
      resolve()
    })
  })
}

// Lazy photos below the fold may never load; only the ones the browser fetches now count.
function whenFirstImagesLoaded(): Promise<void> {
  const pending = [...document.images].filter(
    (image) => image.loading !== 'lazy' && !image.complete,
  )
  const loaded = pending.map(
    (image) =>
      new Promise((resolve) => {
        image.addEventListener('load', resolve, { once: true })
        image.addEventListener('error', resolve, { once: true })
      }),
  )
  const cap = new Promise((resolve) => setTimeout(resolve, ACCOUNT_START_IMAGE_WAIT_MS))
  return Promise.race([Promise.all(loaded), cap]).then(() => undefined)
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

async function startAccountWhenSettled() {
  await whenRouterReady()
  await nextFrame() // the page drawn with its data, so its photos are in the document
  await whenFirstImagesLoaded()
  const start = () => accountStore.start()
  if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 5000 })
  else setTimeout(start, 1)
}
const startAccount = () => void startAccountWhenSettled()
if (document.readyState === 'complete') startAccount()
else window.addEventListener('load', startAccount, { once: true })
