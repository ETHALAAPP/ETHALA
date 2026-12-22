import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ChipGroup } from "@/components/shared/Chip";
import { Button } from "@/components/ui/button";
import { wilayaName } from "@/data/algeria";
import { approximateLocation, isInAlgeria, pointWilaya, preciseLocation, publicPoint, type LocationPoint, type PublicLocation } from "@/data/location";
import type { PositionError } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { isolate } from "@/utils/format";

import ExploreMap from "./ExploreMap";

type Fix = { status: "idle" | "locating" | "inaccurate" | PositionError } | { status: "found"; point: LocationPoint; accuracy: number };
const DEFAULT_POINT = [36.75, 3.06] as const;

/** What the place is for, which decides what the person is told — and
    whether « exact » is offered at all: a search only orders results. */
export type PlacePurpose = "owner" | "sitter" | "account" | "search";

export type PickedPlace = { point: LocationPoint; location: PublicLocation };

/**
 * A place from the map or from the device, chosen in place — it unfolds under
 * its option (see `Disclosure`) instead of opening a sheet. It becomes the
 * AREA it falls in; the exact point is kept only when the person chooses to
 * share exactly that, on the screen that says who will see it.
 */
export default function PointPicker({
  mode, purpose, initial, precise: preciseBefore = false, onConfirm, onCancel, fill = false,
}: {
  /** The map takes the height its container gives (the animal panel). */
  fill?: boolean;
  mode: "gps" | "map";
  purpose: PlacePurpose;
  initial?: LocationPoint | null;
  /** The place being edited was an exact one. */
  precise?: boolean;
  onConfirm: (picked: PickedPlace) => void;
  /** Leave this method (« choose manually » after a failed position). */
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const [center, setCenter] = useState(initial ?? DEFAULT_POINT);
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);
  const [fix, setFix] = useState<Fix>({ status: "idle" });
  const [precise, setPrecise] = useState(preciseBefore);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; };
  }, []);
  const locate = () => {
    if (fix.status === "locating") return;
    if (!navigator.geolocation || !window.isSecureContext) {
      setFix({ status: "unsupported" });
      return;
    }
    setFix({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (gone.current) return;
        const point = [coords.latitude, coords.longitude] as const;
        if (!isInAlgeria(point)) setFix({ status: "outside" });
        else if (!Number.isFinite(coords.accuracy) || coords.accuracy < 0 || coords.accuracy > 250) setFix({ status: "inaccurate" });
        else setFix({ status: "found", point, accuracy: Math.ceil(coords.accuracy) });
      },
      ({ code }) => {
        if (!gone.current) setFix({ status: code === 1 ? "denied" : code === 3 ? "timeout" : "unavailable" });
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 },
    );
  };

  const point = mode === "map" ? (ready ? center : null) : fix.status === "found" ? fix.point : null;
  const exact = precise && purpose !== "search";
  const location = point && (exact ? preciseLocation(point, mode, true) : approximateLocation(point, mode));
  const shown = location && publicPoint({ publicLocation: location });
  const wilaya = shown ? pointWilaya(shown.point) : null;
  const outcome = !point ? null
    : !shown || !wilaya ? t(isInAlgeria(point) ? "locationPicker.unavailableArea" : "needFlow.location.error.outside")
      : shown.radiusM
        ? t("locationPicker.areaPreview", { wilaya: isolate(wilayaName(wilaya, locale) ?? ""), km: new Intl.NumberFormat(locale).format(shown.radiusM * 2 / 1000) })
        : t("locationPicker.pointPreview", { wilaya: isolate(wilayaName(wilaya, locale) ?? ""), point: isolate(shown.point.map((coordinate) => coordinate.toFixed(5)).join(", ")) });
  const chosen = mode === "map" || point;
  return (
    <div className={fill ? "map-picker-body" : "space-y-3"}>
      {mode === "map" ? (
        <>
          <p className="text-sm text-muted-foreground">{t("locationPicker.mapInstruction")}</p>
          <ExploreMap
            context="picker"
            className={fill ? "min-h-0 flex-1 rounded-2xl" : "h-[clamp(13rem,38dvh,22rem)] rounded-2xl"}
            picker={{ point: initial ?? DEFAULT_POINT, onMove: setCenter, onReady: setReady, onMoving: setMoving }}
            label={t("locationPicker.map")}
            onShowList={onCancel}
          />
        </>
      ) : (
        <div className="space-y-2">
          <Button type="button" variant="surface" onClick={locate} aria-busy={fix.status === "locating" || undefined}>
            {fix.status === "locating" ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
            {t(fix.status === "locating" ? "needFlow.location.locating" : fix.status === "idle" ? "needFlow.location.useMyPosition" : "needFlow.location.retry")}
          </Button>
          {fix.status === "found" && <p role="status" className="text-sm text-muted-foreground">{t("locationPicker.accuracy", { meters: fix.accuracy })}</p>}
          {fix.status === "inaccurate" && <p role="alert" className="text-sm text-foreground">{t("locationPicker.inaccurate")}</p>}
          {fix.status !== "idle" && fix.status !== "locating" && fix.status !== "found" && fix.status !== "inaccurate" && (
            <p role="alert" className="text-sm text-foreground">{t(`needFlow.location.error.${fix.status}`)}</p>
          )}
        </div>
      )}
      {chosen && purpose !== "search" && (
        <ChipGroup
          label={t("locationPicker.sharing")}
          value={exact ? "precise" : "area"}
          onChange={(next) => setPrecise(next === "precise")}
          options={[
            { value: "area", label: t("locationPicker.precision.area") },
            { value: "precise", label: t("locationPicker.precision.precise") },
          ]}
        />
      )}
      {chosen && (
        <div className="flex gap-2 rounded-xl bg-secondary p-3 text-sm text-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1">
            <p>{t(`locationPicker.disclosure.${purpose}${exact ? "Precise" : ""}`)}</p>
            {/* One line kept for the outcome, so dragging the map moves nothing. */}
            <p role="status" className="min-h-5 text-muted-foreground">{outcome}</p>
          </div>
        </div>
      )}
      <Button type="button" className="w-full" disabled={!wilaya || moving} onClick={() => {
        if (point && location && wilaya) onConfirm({ point, location });
      }}>
        {t(exact ? "locationPicker.confirmPrecise" : "locationPicker.confirm")}
      </Button>
    </div>
  );
}
