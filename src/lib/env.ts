export const env = {
    apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '/api/rest').replace(/\/+$/, ''),
    appId: import.meta.env.VITE_APP_ID ?? 'STOREFRONT',
    selfRegistration: import.meta.env.VITE_SELF_REGISTRATION !== 'false',
} as const