import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import './styles/index.css'
import { routes } from './routes'
import { accountStore } from './stores'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Missing #root element in index.html')
}

const router = createBrowserRouter(routes)

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)

// The header greets a signed-in shopper by name, but Firebase Auth is not part of the first
// download: it is fetched once the page has loaded and the browser is idle.
function startAccountWhenIdle() {
  const start = () => accountStore.start()
  if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 5000 })
  else setTimeout(start, 1)
}
if (document.readyState === 'complete') startAccountWhenIdle()
else window.addEventListener('load', startAccountWhenIdle, { once: true })
