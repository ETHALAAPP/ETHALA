import { mapPrecondition } from "./map-support";

/** The map's code, one download shared by every screen that draws it. */
export const loadMap = () => import("./MapLibreMap");

/** Fetched as the hand reaches for the map, so it opens at once — never
    before, since the list alone does not need it. */
export const prefetchMap = () => {
  if (!mapPrecondition()) void loadMap().catch(() => {});
};
