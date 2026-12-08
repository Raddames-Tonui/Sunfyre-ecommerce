import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Address, Order } from '@/lib/types'
import { getSessionState, subscribeSession } from '@/auth/sessionStore'

/**
 * Shopping data that lives in this browser until the ecommerce plugin exposes endpoints for it: the
 * wishlist, orders, saved addresses and the courtesy title.
 *
 * It is separate from the session on purpose. Who is signed in is server truth and lives in
 * auth/sessionStore.ts. This store only remembers which account the local data belongs to (`ownerId`),
 * so one person's orders and addresses are never shown to another.
 *
 * The wishlist is not account data. It belongs to the browser and survives sign in and sign out, as it
 * always has.
 */
interface CommerceState {
    /** The account the orders, addresses and title below belong to. Null when nobody is signed in. */
    ownerId: string | null
    wishlist: string[]
    orders: Order[]
    addresses: Address[]
    title: string | null

    toggleWishlist: (productId: string) => void
    isWishlisted: (productId: string) => boolean
    addOrder: (order: Order) => void
    addAddress: (address: Address) => void
    removeAddress: (id: string) => void
    setDefaultAddress: (id: string) => void
    setTitle: (title: string | null) => void
    /** Called by the session binding below. Wipes account data when the account changes. */
    bindOwner: (ownerId: string | null) => void
}

export const useCommerceStore = create<CommerceState>()(
    persist(
        (set, get) => ({
            ownerId: null,
            wishlist: [],
            orders: [],
            addresses: [],
            title: null,

            toggleWishlist: (productId) => {
                const { wishlist } = get()
                const next = wishlist.includes(productId)
                    ? wishlist.filter((id) => id !== productId)
                    : [...wishlist, productId]
                set({ wishlist: next })
            },

            isWishlisted: (productId) => get().wishlist.includes(productId),

            addOrder: (order) => {
                set((state) => ({ orders: [order, ...state.orders] }))
            },

            addAddress: (address) => {
                set((state) => ({ addresses: [...state.addresses, address] }))
            },

            removeAddress: (id) => {
                set((state) => ({ addresses: state.addresses.filter((address) => address.id !== id) }))
            },

            setDefaultAddress: (id) => {
                set((state) => ({
                    addresses: state.addresses.map((address) => ({ ...address, isDefault: address.id === id })),
                }))
            },

            setTitle: (title) => {
                set({ title })
            },

            bindOwner: (ownerId) => {
                if (get().ownerId === ownerId) {
                    return
                }
                // A different account (or nobody): the previous account's data must not be shown.
                set({ ownerId, orders: [], addresses: [], title: null })
            },
        }),
        {
            name: 'sf-local-v1',
            partialize: (state) => ({
                ownerId: state.ownerId,
                wishlist: state.wishlist,
                orders: state.orders,
                addresses: state.addresses,
                title: state.title,
            }),
        },
    ),
)

/**
 * Ties the local data to whoever the session says is signed in. Call once at start up.
 *
 * It waits for the first answer (status "ready") before doing anything, so reloading the page never wipes
 * a signed-in shopper's orders while the server is still being asked, or while it cannot be reached.
 */
export function bindCommerceToSession(): () => void {
    const sync = () => {
        const { status, context } = getSessionState()
        if (status !== 'ready') {
            return
        }
        const ownerId = context ? String(context.user.user_id) : null
        useCommerceStore.getState().bindOwner(ownerId)
    }

    sync()
    return subscribeSession(sync)
}
