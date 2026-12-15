/** What « Informations légales » states (ETHALA 1.7 §23.6). The version is the
    product milestone this build implements, not a store release (ETHALA 1.5, D17). */
export const APP_VERSION = "1.5";
export const APP_STAGE = "prototype";

/** The build identifier, distinct from the milestone: injected at build time
    by `vite.config.ts` (UTC date + short commit), `dev` on the dev server.
    The `typeof` guard keeps any runner without the `define` (unit tests)
    working. */
export const APP_BUILD: string =
  typeof __ETHALA_BUILD__ === "string" && __ETHALA_BUILD__ ? __ETHALA_BUILD__ : "dev";

/** The open-source pieces the interface is built on, with their licences —
    shown in Paramètres › Informations légales. MapLibre GL JS from its own
    package (`maplibre-gl`, BSD-3-Clause); OpenStreetMap is the map data
    (ODbL 1.0). The tile service's terms are not listed as a licence: they were
    not checked in this session (OWN-017). */
export const LICENSES: readonly { name: string; licence: string }[] = [
  { name: "Readex Pro", licence: "SIL Open Font License 1.1" },
  { name: "dzcode-io/leblad", licence: "MIT" },
  { name: "React", licence: "MIT" },
  { name: "React Router", licence: "MIT" },
  { name: "Radix UI", licence: "MIT" },
  { name: "shadcn/ui", licence: "MIT" },
  { name: "Tailwind CSS", licence: "MIT" },
  { name: "Lucide", licence: "ISC" },
  { name: "MapLibre GL JS", licence: "BSD-3-Clause" },
  { name: "OpenStreetMap", licence: "ODbL 1.0" },
  { name: "i18next", licence: "MIT" },
  { name: "Vite", licence: "MIT" },
];
