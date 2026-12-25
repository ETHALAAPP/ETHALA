import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { wilayaName } from "@/data/algeria";
import { isInAlgeria, pointWilaya, preciseLocation, publicPoint, type LocationPoint, type PublicLocation } from "@/data/location";
import type { PositionError } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { isolate } from "@/utils/format";

import ExploreMap from "./ExploreMap";

type Fix = { status: "idle" | "locating" | "inaccurate" | PositionError } | { status: "found"; point: LocationPoint; accuracy: number };
const DEFAULT_POINT = [36.75, 3.06] as const;

export type PlacePurpose = "owner" | "sitter" | "account" | "search";

export type PickedPlace = { point: LocationPoint; location: PublicLocation };

/** Confirm the chosen point after showing who will see it. */
export default function PointPicker({
  mode, purpose, initial, onConfirm, onCancel, fill = false,
}: {
  /** The map takes the height its container gives (the animal panel). */
  fill?: boolean;
  mode: "gps" | "map";
  purpose: PlacePurpose;
  initial?: LocationPoint | null;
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
  const location = point && preciseLocation(point, mode, true);
  const shown = location && publicPoint({ publicLocation: location });
  const wilaya = shown ? pointWilaya(shown.point) : null;
  const outcome = !point ? null
    : !shown || !wilaya ? t("needFlow.location.error.outside")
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
      {/* Searching: no notice — the point only orders the results. The
          outcome line stays, so a point outside Algeria says why the button
          waits. Where others will SEE the point, its notice is mandatory. */}
      {chosen && purpose === "search" && (
        <p role="status" className="min-h-5 text-sm text-muted-foreground">{outcome}</p>
      )}
      {chosen && purpose !== "search" && (
        <div className="flex gap-2 rounded-xl bg-secondary p-3 text-sm text-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1">
            <p>{t(`locationPicker.disclosure.${purpose}`)}</p>
            {/* One line kept for the outcome, so dragging the map moves nothing. */}
            <p role="status" className="min-h-5 text-muted-foreground">{outcome}</p>
          </div>
        </div>
      )}
      <Button type="button" className="w-full" disabled={!wilaya || moving} onClick={() => {
        if (point && location && wilaya) onConfirm({ point, location });
      }}>
        {t(purpose === "search" ? "locationPicker.confirm" : "locationPicker.confirmPrecise")}
      </Button>
    </div>
  );
}
