import { useEffect, useRef, useState, type Ref } from "react";
import { useTranslation } from "react-i18next";

import { Mappin, Pencil } from "@/components/icons/symbols";
import Disclosure from "@/components/shared/Disclosure";
import { Button } from "@/components/ui/button";

import { LocationFields } from "@/components/shared/fields";
import { ROW_ICON } from "@/components/shared/register";
import { checkLocation, placeName, wilayaPosition } from "@/data/algeria";
import { pointWilaya, publicPoint, sharedPoint, type GivenPlace } from "@/data/location";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";

import LocationMethods, { type LocationMode } from "./LocationMethods";
import PointPicker, { type PlacePurpose } from "./PointPicker";

/**
 * « Where » — the one field for giving a place, on every form that asks: the
 * owner's request, the sitter's area, the account, Paramètres. The place
 * already chosen comes first, with « Modifier »; the three ways to give one
 * (GPS, the map, the wilaya and commune) open from there. One value out. Whichever
 * form is saved, the reducer also keeps the place in the settings.
 */
export default function PlaceField({
  value, onChange, purpose, error, communeError, wilayaRef, communeRef, fill = false, wilayaLabel, anyWilayaLabel, help, bare = false,
}: {
  value: GivenPlace;
  onChange: (next: GivenPlace) => void;
  purpose: Exclude<PlacePurpose, "search">;
  /** Shown by the wilaya field, which unfolds to say it. */
  error?: string;
  /** Shown by the commune field: by hand, the commune is required. */
  communeError?: string;
  wilayaRef?: Ref<HTMLButtonElement>;
  communeRef?: Ref<HTMLButtonElement>;
  /** In the animal panel the map takes the panel's whole height. */
  fill?: boolean;
  wilayaLabel?: string;
  anyWilayaLabel?: string;
  help?: string;
  /** The caller already shows the place and opens this to change it. */
  bare?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const summary = placeName(value, locale);
  /* A wilaya given by hand still waits for its commune. */
  const partial = checkLocation(value, { wilayaRequired: false, manual: true }) !== null;
  const [open, setOpen] = useState<LocationMode | null>(partial ? "administrative" : null);
  /* Without a whole place yet, the three ways are the question itself: the
     row comes once one is given. */
  const [stage, setStage] = useState<"first" | "row" | "edit">(summary && !partial && !bare ? "row" : "first");
  const change = useRef<HTMLButtonElement>(null);
  const ways = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!error && !communeError) return;
    setStage((now) => (now === "row" ? "edit" : now));
    setOpen("administrative");
  }, [error, communeError]);
  const done = () => {
    setOpen(null);
    if (bare) return;
    const inside = ways.current?.contains(document.activeElement);
    setStage("row");
    if (inside) requestAnimationFrame(() => change.current?.focus({ preventScroll: true }));
  };

  const mode = value.publicLocation?.mode ?? null;
  const given = sharedPoint(value);
  const point = (method: "map" | "gps") => (
    <PointPicker
      mode={method}
      purpose={purpose}
      fill={fill && method === "map"}
      initial={given?.point ?? wilayaPosition(value.wilayaCode)}
      onCancel={() => setOpen("administrative")}
      onConfirm={({ location }) => {
        const shown = publicPoint({ publicLocation: location });
        onChange({ wilayaCode: shown && pointWilaya(shown.point), communeCode: null, publicLocation: location });
        done();
      }}
    />
  );
  const methods = (
    <LocationMethods
      expandMap={fill}
      value={mode}
      open={open}
      onToggle={(next) => setOpen(open === next ? null : next)}
      panels={{
        gps: point("gps"),
        map: point("map"),
        administrative: (
          <LocationFields
            locale={locale}
            wilayaCode={value.wilayaCode}
            communeCode={value.communeCode}
            wilayaRef={wilayaRef}
            onChange={(next) => {
              onChange({ ...next, publicLocation: { mode: "administrative" } });
              if (next.communeCode && next.communeCode !== value.communeCode) done();
            }}
            wilayaLabel={wilayaLabel ?? t("need.location.wilayaLabel")}
            wilayaPlaceholder={t("need.location.wilayaPlaceholder")}
            communeLabel={t("need.location.communeByHand")}
            communePlaceholder={t("need.location.communePlaceholder")}
            anyWilayaLabel={anyWilayaLabel}
            communeRef={communeRef}
            communeError={communeError}
            help={help}
            error={error}
          />
        ),
      }}
    />
  );
  const choosing = stage !== "row" || !summary;
  /* The place just given comes in; one that was there is there. */
  const first = useRef(stage), changed = useRef(false);
  if (stage !== first.current) changed.current = true;
  return (
    <div ref={ways}>
      {stage !== "first" && summary && (
        <div data-place-row className={cn("flex items-center gap-3", !choosing && changed.current && "animate-fade-in")}>
          <span aria-hidden="true" className={ROW_ICON}>
            <Mappin className="size-5" />
          </span>
          <p role="status" className="min-w-0 flex-1 text-ui font-medium text-foreground">
            <bdi>{summary}</bdi>
            {given && <span className="block text-sm font-normal text-muted-foreground">{t(`locationPicker.precision.${given.precision}`)}</span>}
          </p>
          <Button
            ref={change}
            type="button"
            variant="surface"
            aria-expanded={choosing}
            aria-label={`${t("settings.location.edit")} : ${summary}`}
            onClick={() => {
              setOpen(null);
              setStage(choosing ? "row" : "edit");
            }}
          >
            <Pencil aria-hidden="true" />
            {t("settings.location.edit")}
          </Button>
        </div>
      )}
      {/* The panel's map rises out of this block: nothing may clip it. */}
      {fill ? (
        choosing && <div className={cn(stage === "edit" && "animate-fade-in pt-4")}>{methods}</div>
      ) : (
        <Disclosure measured open={choosing} className={cn("-m-1 p-1", stage === "edit" && "pt-5")}>{methods}</Disclosure>
      )}
    </div>
  );
}
