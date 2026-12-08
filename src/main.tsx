import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { Toaster } from 'sonner'
import { routeTree } from './routeTree.gen'
import { removeLegacyAuthData } from './auth/legacy'
import { bindCommerceToSession } from './store/commerceStore'
import '@mantine/core/styles.css'
import './css/global.css'

// An earlier prototype stored accounts and plaintext passwords in the browser. Remove whatever it left.
removeLegacyAuthData()

// Keep the locally stored orders and addresses tied to the account the session says is signed in.
bindCommerceToSession()

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60 * 5, retry: 1 } },
})

const router = createRouter({ routeTree, context: {} })

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--color-white)',
            color: 'var(--color-grey-900)',
            border: '1px solid var(--color-grey-100)',
            borderRadius: '8px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          },
        }}
        richColors
      />
    </QueryClientProvider>
  </React.StrictMode>
)
