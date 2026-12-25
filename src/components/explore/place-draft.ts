import { useEffect, useState } from "react";

import type { DevicePoint } from "@/data/device-position";
import type { GivenPlace, LocationPoint } from "@/data/location";
import { useMediaQuery } from "@/hooks/use-mobile";
import { chosenPlace } from "@/hooks/use-own-place";

/** Where to look: the device (`near`), a point on the map, or a wilaya and a
    commune. None of them: the default zone (all of Algeria for an owner, the
    profile's own zone for a sitter). */
export type Place = { near: boolean; wilaya: string | null; commune: string | null; point?: LocationPoint | null };

export const NO_PLACE: Place = { near: false, wilaya: null, commune: null, point: null };

export const placeSet = (p: Place) => p.near || Boolean(p.wilaya || p.commune || p.point);

export const samePlace = (a: Place, b: Place) =>
  a.near === b.near && a.wilaya === b.wilaya && a.commune === b.commune
  && (a.point?.[0] ?? null) === (b.point?.[0] ?? null) && (a.point?.[1] ?? null) === (b.point?.[1] ?? null);

/** The place as the settings keep it once applied — nothing for the default
    zone, which is a search and not a place. */
export function givenPlace(place: Place, device: DevicePoint | null): GivenPlace | null {
  if (place.near) return device ? chosenPlace([device.lat, device.lng], "gps") : null;
  if (place.point) return chosenPlace(place.point, "map");
  if (place.wilaya) return { wilayaCode: place.wilaya, communeCode: place.commune, publicLocation: { mode: "administrative" } };
  return null;
}

/** Which sections are unfolded; every opening of the panel starts folded,
    or with the one it was opened for. In the desktop popover one at a time:
    unfolding a section folds the one before (its choices are kept — they
    live in the draft, not in the section). */
export function useSections(open: boolean, initial: string | null = null) {
  const single = useMediaQuery("(min-width: 768px)");
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    if (open) setUnfolded(new Set(initial ? [initial] : []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return {
    isOpen: (key: string) => unfolded.has(key),
    toggle: (key: string) => setUnfolded((s) => {
      if (s.has(key)) {
        const next = new Set(s);
        next.delete(key);
        return next;
      }
      return single ? new Set([key]) : new Set([...s, key]);
    }),
  };
}
