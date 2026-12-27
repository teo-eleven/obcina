import type { RouteObject } from 'react-router'
import { Layout, AppLoading, RequireAccount, RouteError } from './components'
import { INFO_PATHS } from './constants'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import type { InfoPageId } from './types'

// About, contact and the policies: one page component, a text for each.
const infoRoutes: RouteObject[] = (Object.keys(INFO_PATHS) as InfoPageId[]).map((id) => ({
  path: INFO_PATHS[id],
  lazy: async () => {
    const { InfoPage } = await import('./pages/InfoPage')
    return { element: <InfoPage key={id} id={id} /> }
  },
}))

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    HydrateFallback: AppLoading,
    ErrorBoundary: RouteError,
    children: [
      { index: true, element: <HomePage /> },
      // Lazy: the shelf pulls in Firebase and zod, which the home page never needs.
      {
        path: 'categorie/:slug',
        lazy: async () => (await import('./pages/CategoryPage')).categoryRoute,
      },
      {
        path: 'produs/:slug',
        lazy: async () => ({ Component: (await import('./pages/ProductPage')).ProductPage }),
      },
      {
        path: 'cautare',
        lazy: async () => (await import('./pages/SearchPage')).searchRoute,
      },
      {
        // Lazy: forms, zod and React Hook Form; Firebase Auth comes with the account store.
        path: 'cont',
        lazy: async () => ({ Component: (await import('./pages/AccountPage')).AccountPage }),
      },
      {
        // The shopper's own pages: signed out, RequireAccount sends to /cont and back afterwards.
        element: <RequireAccount />,
        children: [
          {
            path: 'comanda',
            lazy: async () => ({ Component: (await import('./pages/CheckoutPage')).CheckoutPage }),
          },
          {
            path: 'comanda/succes',
            lazy: async () => ({
              Component: (await import('./pages/OrderPlacedPage')).OrderPlacedPage,
            }),
          },
          {
            path: 'cont/comenzi',
            lazy: async () => ({ Component: (await import('./pages/OrdersPage')).OrdersPage }),
          },
          {
            path: 'cont/comenzi/:orderId',
            lazy: async () => ({ Component: (await import('./pages/OrderPage')).OrderPage }),
          },
        ],
      },
      {
        path: 'comanda/anulata',
        lazy: async () => ({
          Component: (await import('./pages/PaymentCancelledPage')).PaymentCancelledPage,
        }),
      },
      {
        path: 'cos',
        lazy: async () => ({ Component: (await import('./pages/CartPage')).CartPage }),
      },
      ...infoRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
