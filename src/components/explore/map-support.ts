export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
export const ALGERIA_MAP_BOUNDS: [[number, number], [number, number]] = [[-14, 14], [18, 44]];
export type MapFailure = "webgl" | "offline" | "network";

let webgl: boolean | null = null;
export function supportsWebGL2(): boolean {
  if (webgl !== null) return webgl;
  try {
    const canvas = document.createElement("canvas");
    webgl = Boolean(canvas.getContext("webgl2"));
  } catch {
    webgl = false;
  }
  return webgl;
}

/** The first reason the map cannot be tried here, or null. */
export function mapPrecondition(): MapFailure | null {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  if (!supportsWebGL2()) return "webgl";
  return null;
}

/** Classifies an error the map reported while loading. */
export function classifyMapError(): MapFailure {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  return "network";
}

/** A viewport rectangle, in degrees, rounded to two decimals — what
    « Rechercher dans cette zone » keeps in the address. Never a person's
    position: it is the edges of the map the person looked at. */
export type Bbox = readonly [west: number, south: number, east: number, north: number];

export function bboxToParam(b: Bbox): string {
  // Round outwards so a zoomed-in viewport remains nonempty and its visible
  // markers remain inside the shared area.
  return b.map((n, index) => (index < 2 ? Math.floor(n * 100) : Math.ceil(n * 100)) / 100).join(",");
}

export function bboxFromParam(value: string | null): Bbox | null {
  if (!value) return null;
  const parts = value.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [w, s, e, n] = parts;
  if (s < -90 || n > 90 || s >= n || w < -180 || e > 180 || w >= e) return null;
  return [w, s, e, n];
}

export function inBbox(b: Bbox, point: readonly [lat: number, lng: number]): boolean {
  return point[1] >= b[0] && point[1] <= b[2] && point[0] >= b[1] && point[0] <= b[3];
}
