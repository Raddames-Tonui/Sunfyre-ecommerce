// Page for route `(root layout)`  ->  wired up in src/routes/__root.tsx
import React, { Suspense } from 'react'
import { Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import { Navbar } from '@/components/layout/Navbar'
import { AnnouncementBar } from '@/components/layout/AnnouncementBar'
import { Footer } from '@/components/layout/Footer'
import { CartDrawer } from '@/components/cart/CartDrawer'

export function RootLayout() {
  return (
    <div className="page-wrapper">
      <AnnouncementBar />
      <Navbar />
      <CartDrawer />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <Suspense>
        <TanStackRouterDevtools position="bottom-right" />
      </Suspense>
    </div>
  )
}
