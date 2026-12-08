import { getCommune, wilayaOfPlace, wilayaPosition } from "./algeria";
import { ALGERIA_BOUNDARY } from "./algeria/boundary";
import { haversineKm, nearestWilaya } from "./algeria/positions";

export type LocationPoint = readonly [lat: number, lng: number];
type PointMode = "gps" | "map";
export type OwnerLocation = { mode: "administrative" } | { mode: PointMode; cell: string };
export type SitterLocation = { mode: "administrative" } | { mode: PointMode; point: LocationPoint; confirmed: true };
export type Placed = {
  wilayaCode?: string | null;
  communeCode?: string | null;
  publicLocation?: OwnerLocation | SitterLocation | null;
};
export type PublicPoint = {
  point: LocationPoint;
  precision: "wilaya" | "commune" | "area" | "precise";
  radiusM?: number;
};

/** Natural Earth land boundary, independent of the map's camera or tile data. */
export function isInAlgeria([lat, lng]: LocationPoint): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 18 || lat > 38 || lng < -10 || lng > 13) return false;
  let inside = false;
  for (let i = 0, j = ALGERIA_BOUNDARY.length - 1; i < ALGERIA_BOUNDARY.length; j = i++) {
    const [x, y] = ALGERIA_BOUNDARY[i];
    const [prevX, prevY] = ALGERIA_BOUNDARY[j];
    if ((y > lat) !== (prevY > lat) && lng < ((prevX - x) * (lat - y)) / (prevY - y) + x) inside = !inside;
  }
  return inside;
}

// Natural Earth v5.1.2 1:10m Populated Places, DZA. Matched named town centres only.
const COMMUNE_POINTS: Partial<Record<string, LocationPoint>> = {
  blida: [36.420347, 2.829998],
  bouira: [36.380478, 3.90001],
  chlef: [36.170414, 1.319961],
  constantine: [36.359989, 6.599948],
  djanet: [24.552906, 9.482253],
  djelfa: [34.679988, 3.250024],
  ghardaia: [32.489992, 3.669998],
  laghouat: [33.809989, 2.88002],
  medea: [36.270407, 2.770001],
  oran: [35.711948, -0.621919],
  reggane: [26.699984, 0.166646],
  setif: [36.180025, 5.39997],
  tamanrasset: [22.785003, 5.522805],
  tindouf: [27.674188, -8.147782],
  timimoun: [29.236522, 0.269999],
  "tizi-ouzou": [36.71171, 4.046144],
  touggourt: [33.099981, 6.059981],
};

// About 1.3 km × 1.4 km in northern Algeria, roughly twice that in the south.
// The 32° split is a cell boundary for both grids and needs no population service.
const GRID = { north: [0.012, 0.016], south: [0.024, 0.032] } as const;
const GRID_ORIGIN = 32;

function cellArea(cell: string): PublicPoint | null {
  const match = /^(north|south):(-?\d{1,4}):(-?\d{1,4})$/.exec(cell);
  if (!match) return null;
  const band = match[1] as keyof typeof GRID;
  const row = Number(match[2]);
  const col = Number(match[3]);
  if ((band === "north") !== (row >= 0)) return null;
  const [h, w] = GRID[band];
  const south = GRID_ORIGIN + row * h;
  const west = col * w;
  const corners: LocationPoint[] = [[south, west], [south + h, west], [south, west + w], [south + h, west + w]];
  // Fixed choices just outside the cell. The public center can never equal an
  // input in the cell, including when that input aligns exactly with the grid.
  const candidates: LocationPoint[] = [
    [south + 1.1 * h, west + w / 2],
    [south - 0.1 * h, west + w / 2],
    [south + h / 2, west + 1.1 * w],
    [south + h / 2, west - 0.1 * w],
  ];
  const point = candidates.find(isInAlgeria);
  if (!point) return null;
  const radiusM = Math.max(500, Math.ceil((Math.max(...corners.map((corner) => haversineKm(point, corner))) * 1000 + 25) / 50) * 50);
  return { point, radiusM, precision: "area" };
}

export function ownerLocation(point: LocationPoint, mode: PointMode): OwnerLocation | null {
  if (!isInAlgeria(point)) return null;
  const band = point[0] >= GRID_ORIGIN ? "north" : "south";
  const [h, w] = GRID[band];
  const cell = `${band}:${Math.floor((point[0] - GRID_ORIGIN) / h)}:${Math.floor(point[1] / w)}`;
  return cellArea(cell) && { mode, cell };
}

export function sitterLocation(point: LocationPoint, mode: PointMode, confirmed: boolean): SitterLocation | null {
  return confirmed && isInAlgeria(point) ? { mode, point: [point[0], point[1]], confirmed: true } : null;
}

function readLocation(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const { mode, cell, point, confirmed } = value as Record<string, unknown>;
  if (mode !== "administrative" && mode !== "gps" && mode !== "map") return null;
  return { mode, cell, point, confirmed } as const;
}

export function restoreOwnerLocation(value: unknown): OwnerLocation | null {
  const location = readLocation(value);
  if (!location) return null;
  if (location.mode === "administrative") return { mode: location.mode };
  const { mode, cell } = location;
  return typeof cell === "string" && cellArea(cell) ? { mode, cell } : null;
}

export function restoreSitterPoint(value: unknown): SitterLocation | null {
  const location = readLocation(value);
  if (!location) return null;
  if (location.mode === "administrative") return { mode: location.mode };
  const { mode, point, confirmed } = location;
  return Array.isArray(point) && point.length === 2 && typeof point[0] === "number" && typeof point[1] === "number"
    ? sitterLocation([point[0], point[1]], mode, confirmed === true)
    : null;
}

export function publicPoint(place: Placed): PublicPoint | null {
  const value = place.publicLocation;
  if (value && value.mode !== "administrative") {
    if ("cell" in value) {
      const area = cellArea(value.cell);
      if (area) return area;
    } else if (value.confirmed === true && isInAlgeria(value.point)) {
      return { point: value.point, precision: "precise" };
    }
  }
  const wilaya = wilayaOfPlace(place);
  if (value?.mode === "administrative" && place.communeCode && getCommune(place.communeCode)?.wilayaId === wilaya) {
    const point = COMMUNE_POINTS[place.communeCode];
    if (point && isInAlgeria(point)) return { point, precision: "commune" };
  }
  // Older records keep their original wilaya map reference and commune label.
  const point = wilayaPosition(wilaya);
  return point && isInAlgeria(point) ? { point, precision: "wilaya" } : null;
}

export function pointWilaya(point: LocationPoint): string | null {
  // This is a reference label, not administrative containment.
  return isInAlgeria(point) ? nearestWilaya(point[0], point[1], Infinity) : null;
}

/** Geographic perimeter for the public area, in GeoJSON longitude/latitude order. */
export function privacyRing([lat, lng]: LocationPoint, radiusM: number): number[][] {
  const rad = Math.PI / 180;
  const latitude = lat * rad;
  const longitude = lng * rad;
  const distance = radiusM / 6_371_000;
  return Array.from({ length: 65 }, (_, i) => {
    const bearing = -i * Math.PI / 32;
    const nextLat = Math.asin(Math.sin(latitude) * Math.cos(distance) + Math.cos(latitude) * Math.sin(distance) * Math.cos(bearing));
    const nextLng = longitude + Math.atan2(Math.sin(bearing) * Math.sin(distance) * Math.cos(latitude), Math.cos(distance) - Math.sin(latitude) * Math.sin(nextLat));
    return [nextLng / rad, nextLat / rad];
  });
}
