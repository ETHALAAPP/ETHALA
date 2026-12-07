import { getWilaya, wilayaOfPlace, wilayaPosition } from "@/data/algeria";
import { localized } from "@/data/types";
import type { AppLocale } from "@/i18n";

import { inBbox, type Bbox } from "./map-support";

/* ---------------------------------------------------------------------------
   ZONES — how results become map markers (ETHALA 1.0 §4).

   A profile or a published request carries a wilaya (and maybe a commune),
   nothing finer. Its PUBLIC position is therefore its wilaya's chef-lieu,
   and everything in one wilaya is one zone marker. Nothing is jittered or
   spread to look precise: that would be inventing a position.
   ------------------------------------------------------------------------ */

export type MapZone = {
  /** The wilaya id. */
  id: string;
  /** Approximate: the chef-lieu, [lat, lng]. */
  position: readonly [number, number];
  count: number;
  /** A price, on a one-result zone, when prices are comparable. */
  label: string | null;
  /** An illustration, on a published-request zone (its animal). */
  art: string | null;
  /** Accessible name of the marker. */
  name: string;
};

export type Placed = { wilayaCode?: string | null; communeCode?: string | null };

/** The ids of the items, grouped by zone, in the order given; items with no
    known zone position are returned apart so the screen can say so. */
export function groupByZone<T extends Placed>(items: readonly T[]): { zones: Map<string, T[]>; unplaced: T[] } {
  const zones = new Map<string, T[]>();
  const unplaced: T[] = [];
  for (const item of items) {
    const wilaya = wilayaOfPlace(item);
    if (!wilaya || !wilayaPosition(wilaya)) {
      unplaced.push(item);
      continue;
    }
    zones.set(wilaya, [...(zones.get(wilaya) ?? []), item]);
  }
  return { zones, unplaced };
}

export function zoneName(id: string, locale: AppLocale): string {
  const w = getWilaya(id);
  return w ? localized(w.name, locale) : id;
}

/** Whether an item falls inside a map area the person searched. */
export function inArea(area: Bbox | null, item: Placed): boolean {
  if (!area) return true;
  const position = wilayaPosition(wilayaOfPlace(item));
  return position ? inBbox(area, position) : false;
}

export function zonePosition(id: string): readonly [number, number] {
  return wilayaPosition(id) ?? [0, 0];
}
