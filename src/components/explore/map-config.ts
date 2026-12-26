import { PALETTE, PALETTE_DARK } from "@/lib/palette";
import type { Map, RasterLayerSpecification, RasterSourceSpecification, StyleSpecification } from "maplibre-gl";

import type { PublicPoint } from "@/data/location";
import { motionReduced } from "@/lib/motion";
import { currentTheme, type Theme } from "@/lib/theme";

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

/** The paper under the tiles while they arrive: the palette's neutral, a
    shade away from the Standard layer's own land colour, so a tile completes
    the ground instead of flashing over white. */
export const MAP_LAND: Record<Theme, string> = { light: PALETTE.neutralHover, dark: PALETTE_DARK.surfaceDark };

/** The same tiles by night: the graphics card turns their light upside down
    and their hues back (water stays blue, woods stay green), then calms both.
    No other tile is asked for, and the names stay readable. */
const MAP_LIGHT: Record<Theme, NonNullable<RasterLayerSpecification["paint"]>> = {
  light: { "raster-brightness-min": 0, "raster-brightness-max": 1, "raster-hue-rotate": 0, "raster-saturation": 0, "raster-contrast": 0 },
  dark: { "raster-brightness-min": 0.92, "raster-brightness-max": 0.09, "raster-hue-rotate": 180, "raster-saturation": -0.45, "raster-contrast": 0 },
};

export const mapStyle = (theme: Theme = currentTheme()): StyleSpecification => ({
  version: 8,
  sources: { basemap: MAP_SOURCE },
  layers: [
    { id: "ground", type: "background", paint: { "background-color": MAP_LAND[theme] } },
    { id: "basemap", type: "raster", source: "basemap", paint: { "raster-fade-duration": 180, ...MAP_LIGHT[theme] } },
  ],
});

type PaintName = Parameters<Map["setPaintProperty"]>[1];

/** Light or dark on a map already drawn, in its next frame. */
export function lightMap(map: Map, theme: Theme = currentTheme()) {
  if (!map.getLayer("basemap")) return;
  /* At once: the page itself changes in one frame (`src/lib/theme.ts`). */
  const paint = (layer: string, name: string, value: unknown) => {
    map.setPaintProperty(layer, `${name}-transition` as PaintName, { duration: 0, delay: 0 });
    map.setPaintProperty(layer, name as PaintName, value as never);
  };
  paint("ground", "background-color", MAP_LAND[theme]);
  for (const [name, value] of Object.entries(MAP_LIGHT[theme])) paint("basemap", name, value);
}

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
    commune's or a wilaya's reference point is framed at city level (12.4):
    the city still named, its neighbourhoods and main roads readable — never
    street level. An exact point comes down to the street. */
/** How close the map comes to a place chosen in « Où rechercher ? »: the
    device position shows its neighbourhood, a wilaya shows the wilaya (no
    commune has coordinates, so a commune shows its wilaya too). */
export const CHOICE_ZOOM = { device: 13, wilaya: 9 } as const;

export const FOCUS_ZOOM: Record<PublicPoint["precision"], number> = {
  wilaya: 12.4,
  commune: 12.4,
  precise: 16,
};

/** One progressive approach for every selection, from a pin or from a card:
    out, across, back in (`flyTo`'s curve). A hop to a place already in view
    is shorter than a jump to one the camera has to look for. */
export const FOCUS_FLIGHT = { curve: 1.42, near: 900, far: 1600 } as const;

/** The flight to `center` ([lng, lat]) from where the camera is now. */
export function focusFlight(map: Map, center: [number, number]) {
  if (motionReduced()) return { duration: 0 };
  return { curve: FOCUS_FLIGHT.curve, duration: map.getBounds().contains(center) ? FOCUS_FLIGHT.near : FOCUS_FLIGHT.far };
}
