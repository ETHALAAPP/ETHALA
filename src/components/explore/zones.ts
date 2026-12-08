import { publicPoint, type Placed, type PublicPoint } from "@/data/location";

import { inBbox, type Bbox } from "./map-support";

export type MapZone = {
  id: string;
  position: readonly [number, number];
  approximate: boolean;
  radiusM?: number;
  count: number;
  /** A price, on a one-result zone, when prices are comparable. */
  label: string | null;
  /** An illustration, on a published-request zone (its animal). */
  art: string | null;
  /** Accessible name of the marker. */
  name: string;
};

/** Group records that share an administrative reference or a privacy area. */
export function groupByZone<T>(items: readonly T[], placeOf: (item: T) => Placed & { id: string }) {
  const zones = new Map<string, { location: PublicPoint; items: T[] }>();
  const unplaced: T[] = [];
  for (const item of items) {
    const place = placeOf(item);
    const location = publicPoint(place);
    if (!location) {
      unplaced.push(item);
      continue;
    }
    const administrative = location.precision === "wilaya" || location.precision === "commune";
    const id = administrative || location.precision === "area"
      ? `${location.precision}:${location.point.join(",")}:${location.radiusM ?? ""}`
      : `item:${place.id}`;
    const existing = zones.get(id);
    if (existing) existing.items.push(item);
    else zones.set(id, { location, items: [item] });
  }
  return { zones, unplaced };
}

/** Whether an item falls inside a map area the person searched. */
export function inArea(area: Bbox | null, item: Placed): boolean {
  if (!area) return true;
  const position = publicPoint(item)?.point;
  return position ? inBbox(area, position) : false;
}
