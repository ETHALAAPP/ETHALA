import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import type { OwnPlace } from "@/components/explore/MapPins";
import { placeName } from "@/data/algeria";
import { accountPlace, approximateLocation, pointWilaya, publicPoint, type GivenPlace, type LocationPoint, type PointMode } from "@/data/location";
import { useAppLocale } from "@/hooks/use-locale";
import { useDevicePosition } from "@/hooks/use-device-position";
import { useDemo } from "@/state/demo/context";

/** A point as the settings keep it: the area around it, and its wilaya. */
export const placeAround = (point: LocationPoint, mode: PointMode): GivenPlace => ({
  wilayaCode: pointWilaya(point),
  communeCode: null,
  publicLocation: approximateLocation(point, mode),
});

/**
 * WHERE THE PERSON IS, for both maps — the last place they gave, in either
 * space and by any of the three ways, as Paramètres › Localisation has it.
 *
 * `keep` records a place given while exploring. A refused write never stops
 * the search it was given for: it is reported (`unsaved`) and the map still
 * marks the place for this visit.
 */
export function useOwnPlace() {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { state, commit } = useDemo();
  const [unsaved, setUnsaved] = useState<GivenPlace | null>(null);

  const signedIn = Boolean(state.account);
  const keep = useCallback((place: GivenPlace) => {
    if (!place.wilayaCode) return;
    setUnsaved(signedIn && commit({ type: "setAccountPlace", place }).ok ? null : place);
  }, [commit, signedIn]);
  const position = useDevicePosition(useCallback((point) => keep(placeAround([point.lat, point.lng], "gps")), [keep]));

  const { account } = state;
  const place = useMemo(() => unsaved ?? accountPlace(account), [unsaved, account]);
  const me = useMemo((): OwnPlace | null => {
    const shown = publicPoint({ ...place, publicLocation: place.publicLocation ?? { mode: "administrative" } });
    return shown && {
      ...shown,
      label: t(shown.precision === "precise" ? "map.me" : "map.meApproximate", { place: placeName(place, locale) ?? "" }),
    };
  }, [place, locale, t]);

  return { me, position, keep, unsaved: signedIn && unsaved !== null };
}
