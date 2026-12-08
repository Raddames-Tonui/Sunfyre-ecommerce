/** Timing for the idle guard. Kept together so the numbers can be read, and changed, in one place. */

/** The last seconds before an idle sign out, shown as a countdown. */
export const IDLE_WARNING_SECONDS = 60

/** localStorage key every tab shares, so activity in any tab keeps all of them signed in. */
export const ACTIVITY_KEY = 'sf_last_activity'

/** How often the guard checks the clock. */
export const IDLE_TICK_MS = 1_000

/** How often the guard considers sending a keepalive. */
export const KEEPALIVE_CHECK_EVERY_MS = 60_000

/** A keepalive is only sent when no API call has succeeded for this long... */
export const KEEPALIVE_WHEN_API_QUIET_MS = 3 * 60_000

/** ...and the person did something (move, scroll, type) within this long. */
export const KEEPALIVE_WHEN_ACTIVE_WITHIN_MS = 2 * 60_000

/** The server never enforces less than this, so the browser does not either. */
export const MIN_IDLE_LIMIT_MS = (IDLE_WARNING_SECONDS + 30) * 1_000

/** Events that count as activity. */
export const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'wheel'] as const
