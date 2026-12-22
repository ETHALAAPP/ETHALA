import type { RasterSourceSpecification, StyleSpecification } from "maplibre-gl";

import type { PublicPoint } from "@/data/location";

/* ---------------------------------------------------------------------------
   THE MAP CONFIGURATION — one basemap, one camera policy, for every map in
   ETHALA (the owner's Explorer, the results, the sitter's feed, the place
   pickers). Nothing about the provider is written anywhere else.

   The basemap is the OpenStreetMap Standard layer. Its servers are run by
   volunteers under https://operations.osmfoundation.org/policies/tiles/ ; what
   that policy asks of an application, and where ETHALA answers it:

     attribution        « © OpenStreetMap contributors », linked, always drawn
     exact tile address `tile.openstreetmap.org/{z}/{x}/{y}.png`, no subdomain
     a Referer          the browser sends it; `index.html` sets no
                        `no-referrer` policy and must not
     HTTP caching       left to the browser; the service worker never stores a
                        tile (`vite.config.ts` has no runtime caching)
     no bulk download   no prefetch, no offline area, no zoom beyond view

   There is no service guarantee, and a busy application needs the operators'
   agreement or another provider: `VITE_MAP_TILES_URL` (and, with it,
   `VITE_MAP_TILES_ATTRIBUTION`) changes the source at build time without
   touching a screen. See docs/MAP-AND-LOCATION.md.
   ------------------------------------------------------------------------ */

export const OSM_TILES_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>';

const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const customTiles = env.VITE_MAP_TILES_URL?.trim();

export const MAP_SOURCE: RasterSourceSpecification = {
  type: "raster",
  tiles: [customTiles || OSM_TILES_URL],
  tileSize: 256,
  maxzoom: 19,
  /* Another provider's data is usually OpenStreetMap too: its own credit is
     added to this one, never instead of it. */
  attribution: customTiles && env.VITE_MAP_TILES_ATTRIBUTION ? `${OSM_ATTRIBUTION} · ${env.VITE_MAP_TILES_ATTRIBUTION}` : OSM_ATTRIBUTION,
};

/** The paper under the tiles while they arrive: the Standard layer's own land
    colour, so a tile completes the ground instead of flashing over white. */
export const MAP_LAND = "#f2efe9";

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: { basemap: MAP_SOURCE },
  layers: [
    { id: "ground", type: "background", paint: { "background-color": MAP_LAND } },
    { id: "basemap", type: "raster", source: "basemap", paint: { "raster-fade-duration": 180 } },
  ],
};

export const ALGERIA_MAP_BOUNDS: [[number, number], [number, number]] = [[-14, 14], [18, 44]];

export const MAP_CAMERA = {
  /** All of northern Algeria, before there is anything to frame. */
  start: { center: [2.6, 31.5] as [number, number], zoom: 3.9 },
  minZoom: 3,
  maxZoom: 18,
  /** Framing a set of results stops here: most places are a wilaya's
      reference point, and a closer frame would read as precision there is not. */
  frameZoom: 8,
  /** Where a picker opens. */
  pickerZoom: 12,
} as const;

/** How close a selection comes, by how precisely its place is known. A
    wilaya's reference point is never shown at street level. */
export const FOCUS_ZOOM: Record<PublicPoint["precision"], number> = {
  wilaya: 9,
  commune: 11.5,
  area: 13,
  precise: 15,
};

/** One progressive approach for every selection, from a pin or from a card. */
export const FOCUS_FLIGHT = { curve: 1.3, speed: 1.6, maxDuration: 1400 } as const;
