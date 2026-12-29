/** The app version stays blank until a release is assigned. */
export const APP_VERSION = "";
export const APP_STAGE = "prototype";

/** The build identifier, distinct from the milestone: injected at build time
    by `vite.config.ts` (UTC date + short commit), `dev` on the dev server.
    The `typeof` guard keeps any runner without the `define` (unit tests)
    working. */
export const APP_BUILD: string = typeof __ETHALA_BUILD__ === "string" && __ETHALA_BUILD__ ? __ETHALA_BUILD__ : "dev";

export const PLATFORM_DETAILS: Partial<Record<"company" | "registration" | "address" | "host" | "controller" | "delegate", string>> = {};

export type Attribution = {
  name: string;
  licence: string;
  group: "software" | "type" | "geo" | "icons";
  notice?: () => Promise<{ default: string }>;
  href?: string;
};
export const LICENSES: readonly Attribution[] = [
  { name: "React", licence: "MIT", group: "software", notice: () => import("../../node_modules/react/LICENSE?raw") },
  { name: "React Router", licence: "MIT", group: "software", notice: () => import("../../node_modules/react-router-dom/LICENSE.md?raw") },
  { name: "Radix UI", licence: "MIT", group: "software", notice: () => import("../../node_modules/@radix-ui/react-dialog/LICENSE?raw") },
  // https://github.com/shadcn-ui/ui/blob/main/LICENSE.md
  { name: "shadcn/ui", licence: "MIT", group: "software", notice: () => import("./LICENSE-shadcn.txt?raw") },
  { name: "Tailwind CSS", licence: "MIT", group: "software", notice: () => import("../../node_modules/tailwindcss/LICENSE?raw") },
  { name: "i18next", licence: "MIT", group: "software", notice: () => import("../../node_modules/i18next/LICENSE?raw") },
  { name: "Vite", licence: "MIT", group: "software", notice: () => import("../../node_modules/vite/LICENSE.md?raw") },
  {
    name: "MapLibre GL JS",
    licence: "BSD-3-Clause",
    group: "software",
    notice: () => import("../../node_modules/maplibre-gl/LICENSE.txt?raw"),
  },
  {
    name: "Readex Pro",
    licence: "SIL Open Font License 1.1",
    group: "type",
    notice: () => import("../../node_modules/@fontsource-variable/readex-pro/LICENSE?raw"),
  },
  { name: "dzcode-io/leblad", licence: "MIT", group: "geo", notice: () => import("./algeria/LICENSE-leblad.txt?raw") },
  { name: "OpenStreetMap", licence: "ODbL 1.0", group: "geo", href: "https://www.openstreetmap.org/copyright" },
  { name: "Lucide", licence: "ISC / MIT", group: "icons", notice: () => import("../../node_modules/lucide-react/LICENSE?raw") },
];
