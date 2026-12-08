import type { LicenseStatus, SessionContext } from './types'

/**
 * Can this shopper actually order right now?
 *
 * The server activates the store's product for the session at load. When it cannot (the licence expired,
 * the seats ran out, the product is switched off) it says so in `active_error`, or, when no product has a
 * usable licence at all, sends `active: null` and leaves the explanation to each product's license_status.
 * This turns either into one short message for the shopper. It only informs: the server stays the
 * authority and refuses what is not allowed.
 */
export type StoreAvailability =
    | { available: true }
    | { available: false; code: string; message: string }

const USABLE_LICENSES: LicenseStatus[] = ['VALID', 'GRACE']

const MESSAGE_BY_CODE: Record<string, string> = {
    PRODUCT_NOT_AVAILABLE: 'Online ordering is not available for your account yet. Please contact support.',
    LICENSE_EXPIRED: 'Online ordering is temporarily unavailable. Please try again later.',
    LICENSE_SEATS_EXCEEDED: 'The store is very busy right now. Please try again in a few minutes.',
}

const GENERIC_MESSAGE = 'Online ordering is temporarily unavailable. Please try again later.'

export function storeAvailability(context: SessionContext | null): StoreAvailability {
    // Nobody signed in, or a gated session (which may not ask about products): nothing to report.
    if (!context || context.gate) {
        return { available: true }
    }

    if (context.active_error) {
        const code = context.active_error.code
        return { available: false, code, message: MESSAGE_BY_CODE[code] ?? GENERIC_MESSAGE }
    }

    const products = context.products
    if (!products) {
        return { available: true }
    }

    if (products.length === 0) {
        return { available: false, code: 'PRODUCT_NOT_AVAILABLE', message: MESSAGE_BY_CODE.PRODUCT_NOT_AVAILABLE }
    }

    const anyUsable = products.some((product) => {
        return product.license_status === undefined || USABLE_LICENSES.includes(product.license_status)
    })
    if (anyUsable) {
        return { available: true }
    }

    return { available: false, code: 'LICENSE_EXPIRED', message: MESSAGE_BY_CODE.LICENSE_EXPIRED }
}
