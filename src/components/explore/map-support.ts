/* ---------------------------------------------------------------------------
   CAN THIS DEVICE SHOW THE MAP? (ETHALA 1.0 §4)

   Checked before Mapbox is even downloaded, so a phone that cannot draw it
   never pays for the library, and the list stays the whole experience:

     token     a public `pk.` token in VITE_MAPBOX_ACCESS_TOKEN (an ignored
               `.env.local`); a missing or secret-looking value disables the
               map. The value is never logged or shown;
     webgl     Mapbox GL JS 3 draws with WebGL 2;
     offline   no network, no tiles.

   What can only be known by trying — a token Mapbox refuses, the trial
   quota, a network error mid-load — comes back from the map itself
   (`MapFailure`) and lands on the same list fallback.
   ------------------------------------------------------------------------ */

export type MapFailure = "token" | "webgl" | "offline" | "quota" | "network";

export function mapboxToken(): string | null {
  const raw = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
  if (typeof raw !== "string") return null;
  const token = raw.trim();
  return token.startsWith("pk.") && token.length > 20 ? token : null;
}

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
  if (!mapboxToken()) return "token";
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  if (!supportsWebGL2()) return "webgl";
  return null;
}

/** Classifies an error the map reported while loading. */
export function classifyMapError(error: unknown): MapFailure {
  const status = (error as { status?: number } | null)?.status;
  if (status === 401 || status === 403) return "token";
  if (status === 429) return "quota";
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  return "network";
}

/** A viewport rectangle, in degrees, rounded to two decimals — what
    « Rechercher dans cette zone » keeps in the address. Never a person's
    position: it is the edges of the map the person looked at. */
export type Bbox = readonly [west: number, south: number, east: number, north: number];

const r2 = (n: number) => Math.round(n * 100) / 100;

export function bboxToParam(b: Bbox): string {
  return b.map(r2).join(",");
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
