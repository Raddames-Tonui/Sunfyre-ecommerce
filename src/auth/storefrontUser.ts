import type { User } from '@/lib/types'
import type { ApiUser } from './types'

/**
 * The backend's profile, in the shape the storefront's pages already use.
 *
 * Rewards come from the ecommerce plugin later, so they start empty. The title and the saved addresses
 * are local to this browser for now and are read from store/commerceStore.ts, not from here.
 */
export function toStorefrontUser(user: ApiUser): User {
    return {
        id: String(user.user_id),
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone_primary ?? undefined,
        createdAt: '',
        rewardsPoints: 0,
        rewardsTier: 'standard',
    }
}
