/**
 * Only same-origin paths may come back from a ?redirect= value. Anything that could leave the site
 * ("//evil.com", "https://...", "/\evil.com") or loop through the sign in screens is dropped, and the
 * shopper goes home instead.
 */
export function safeRedirect(target?: string | null): string {
    if (!target) {
        return '/'
    }
    if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) {
        return '/'
    }
    if (target.startsWith('/auth')) {
        return '/'
    }
    return target
}
