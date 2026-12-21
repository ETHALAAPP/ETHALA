import { useRef, useState } from "react";
import { Loader2, LocateFixed, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { wilayaName } from "@/data/algeria";
import { isInAlgeria, ownerLocation, pointWilaya, publicPoint, type LocationPoint } from "@/data/location";
import type { PositionError } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { isolate } from "@/utils/format";

import ExploreMap from "./ExploreMap";
import type { MapZone } from "./zones";

type Fix = { status: "idle" | "locating" | "inaccurate" | PositionError } | { status: "found"; point: LocationPoint; accuracy: number };
const EMPTY_ZONES: MapZone[] = [];
const DEFAULT_POINT = [36.75, 3.06] as const;
const noAction = () => {};

/**
 * A place from the map or from the device position, chosen in place — it
 * unfolds under its option (see `Disclosure`) instead of opening a sheet.
 * Only what the purpose allows is kept: an owner's point becomes a privacy
 * area, an account form keeps the wilaya only.
 */
export default function PointPicker({
  mode, purpose, initial, onConfirm, onCancel, hidePreview = false,
}: {
  hidePreview?: boolean;
  mode: "gps" | "map";
  purpose: "owner" | "sitter" | "search" | "area";
  initial?: LocationPoint | null;
  onConfirm: (point: LocationPoint) => void;
  /** Leave this method (« choose manually » after a failed position). */
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const [center, setCenter] = useState(initial ?? DEFAULT_POINT);
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);
  const [fix, setFix] = useState<Fix>({ status: "idle" });
  const [confirmed, setConfirmed] = useState(false);
  const gone = useRef(false);
  const locate = () => {
    if (fix.status === "locating") return;
    if (!navigator.geolocation || !window.isSecureContext) {
      setFix({ status: "unsupported" });
      return;
    }
    setConfirmed(false);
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
  const cancel = () => {
    gone.current = true;
    onCancel();
  };

  const point = mode === "map" ? (ready && !moving ? center : null) : fix.status === "found" ? fix.point : null;
  const ownerArea = point && purpose === "owner" ? ownerLocation(point, mode) : null;
  const ownerPreview = ownerArea ? publicPoint({ publicLocation: ownerArea }) : null;
  const wilaya = point && (purpose !== "owner" || ownerPreview) ? pointWilaya(ownerPreview?.point ?? point) : null;
  const valid = Boolean(wilaya && (purpose !== "sitter" || mode !== "gps" || confirmed));
  const title = mode === "map" ? t("locationPicker.map") : t("locationPicker.gps");
  const disclosure = t(`locationPicker.disclosure.${purpose}`);
  return (
    <div className={hidePreview ? "map-picker-body" : "space-y-3"}>
      {mode === "map" ? (
        <>
          <p className="text-sm text-muted-foreground">{t("locationPicker.mapInstruction")}</p>
          <ExploreMap
            className={hidePreview ? "h-auto min-h-0 flex-1 rounded-2xl" : "h-[clamp(13rem,38dvh,22rem)] rounded-2xl"}
            picker={{ point: initial ?? DEFAULT_POINT, onMove: setCenter, onReady: setReady, onMoving: setMoving }}
            zones={EMPTY_ZONES}
            selectedId={null}
            onSelect={noAction}
            frameKey=""
            userPoint={null}
            onLocate={noAction}
            locating={false}
            locateError={null}
            onAreaSearch={noAction}
            label={title}
            onShowList={cancel}
          />
        </>
      ) : (
        <div className="space-y-2">
          <Button type="button" variant="surface" onClick={locate} disabled={fix.status === "locating"}>
            {fix.status === "locating" ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
            {t(fix.status === "locating" ? "needFlow.location.locating" : fix.status === "idle" ? "needFlow.location.useMyPosition" : "needFlow.location.retry")}
          </Button>
          {fix.status === "found" && <p role="status" className="text-sm text-muted-foreground">{t("locationPicker.accuracy", { meters: fix.accuracy })}</p>}
          {fix.status === "inaccurate" && <p role="alert" className="text-sm text-foreground">{t("locationPicker.inaccurate")}</p>}
          {fix.status !== "idle" && fix.status !== "locating" && fix.status !== "found" && fix.status !== "inaccurate" && (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-foreground">{t(`needFlow.location.error.${fix.status}`)}</p>
              <Button type="button" variant="ghost" onClick={cancel}>{t("needFlow.location.chooseManually")}</Button>
            </div>
          )}
        </div>
      )}
      {hidePreview ? (
        <p role="status" className="text-sm text-destructive">
          {point && !wilaya && t(isInAlgeria(point) ? "locationPicker.unavailableArea" : "needFlow.location.error.outside")}
        </p>
      ) : (
      <div className="flex gap-2 rounded-xl bg-secondary p-3 text-sm text-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="space-y-1">
          <p>{disclosure}</p>
          <p role="status" className="text-muted-foreground">
            {point && (wilaya ? (
              ownerPreview?.radiusM
                ? t("locationPicker.areaPreview", { wilaya: isolate(wilayaName(wilaya, locale) ?? ""), km: new Intl.NumberFormat(locale).format(ownerPreview.radiusM * 2 / 1000) })
                : purpose === "sitter"
                  ? t("locationPicker.pointPreview", { wilaya: isolate(wilayaName(wilaya, locale) ?? ""), point: isolate(point.map((coordinate) => coordinate.toFixed(5)).join(", ")) })
                  : wilayaName(wilaya, locale)
            ) : t(isInAlgeria(point) ? "locationPicker.unavailableArea" : "needFlow.location.error.outside"))}
          </p>
        </div>
      </div>
      )}
      {purpose === "sitter" && mode === "gps" && fix.status === "found" && (
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-foreground">
          <input className="size-5 shrink-0 accent-primary" type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          {t("locationPicker.gpsConsent")}
        </label>
      )}
      <Button type="button" className="w-full" disabled={!valid} onClick={() => { if (valid && point) onConfirm(point); }}>
        {t(purpose === "sitter" ? "locationPicker.confirmSitter" : "locationPicker.confirm")}
      </Button>
    </div>
  );
}
