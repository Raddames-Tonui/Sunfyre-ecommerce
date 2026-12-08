import { Suspense } from 'react'
import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import { Navbar } from '@/components/layout/Navbar'
import { AnnouncementBar } from '@/components/layout/AnnouncementBar'
import { Footer } from '@/components/layout/Footer'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { bootSession } from '@/auth/guards'
import { AuthRuntime } from '@/auth/components/AuthRuntime'
import { ConnectionBanner } from '@/auth/components/ConnectionBanner'
import { GateGuard } from '@/auth/components/GateGuard'
import { IdleGuard } from '@/auth/components/IdleGuard'
import { SessionEffects } from '@/auth/components/SessionEffects'
import { StoreStatusBanner } from '@/auth/components/StoreStatusBanner'

function RootLayout() {
    return (
        <div className="page-wrapper">
            {/* Render nothing. They keep the session, the gates, the idle timer and the time zone in step. */}
            <AuthRuntime />
            <SessionEffects />
            <GateGuard />
            <IdleGuard />

            <ConnectionBanner />
            <StoreStatusBanner />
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

export const Route = createRootRoute({
    beforeLoad: bootSession,
    component: RootLayout,
})
