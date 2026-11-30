import type { RouteObject } from 'react-router'
import { Layout, AppLoading, RouteError } from './components'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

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
        path: 'cos',
        lazy: async () => ({ Component: (await import('./pages/CartPage')).CartPage }),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
