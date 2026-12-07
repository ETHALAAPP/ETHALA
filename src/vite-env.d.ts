/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Mapbox PUBLIC token (`pk.`), from an ignored `.env.local`. Never a
      secret `sk.` token, never committed, never logged. */
  readonly VITE_MAPBOX_ACCESS_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
