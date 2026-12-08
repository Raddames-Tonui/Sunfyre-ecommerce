/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BASE_API_URL: string;
  readonly VITE_ENCRYPTION_TOKEN: string;
  readonly VITE_BUILD_ID: string;
  readonly VITE_APP_VERSION: string;
  readonly VITE_MOCK_AUTH: string;
  readonly VITE_APP_ID: string;
  readonly VITE_BASE_API_PANELS: string;
  readonly VITE_API_BASE_URL?: string
  readonly VITE_SELF_REGISTRATION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}


// declare module '*.module.css' {
//   const classes: Record<string, string>;
//   export default classes;
// }
//
// declare module '*.css' {
//   const content: string;
//   export default content;
// }
//
// declare module '*.svg' {
//   const content: string;
//   export default content;
// }
//
// interface ImportMeta {
//   readonly env: ImportMetaEnv;
// }
//
// interface ImportMetaEnv {
//   readonly DEV: boolean;
//   readonly PROD: boolean;
//   readonly MODE: string;
//   readonly BASE_URL: string;
//   readonly SSR: boolean;
//   [key: string]: string | boolean | undefined;
// }
