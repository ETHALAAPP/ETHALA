import { useEffect, useState, type Ref } from "react";
import { useTranslation } from "react-i18next";

import { LocationFields } from "@/components/shared/fields";
import { placeName, wilayaPosition } from "@/data/algeria";
import { pointWilaya, publicPoint, sharedPoint, type GivenPlace } from "@/data/location";
import { useAppLocale } from "@/hooks/use-locale";

import LocationMethods, { type LocationMode } from "./LocationMethods";
import PointPicker, { type PlacePurpose } from "./PointPicker";

/**
 * « Where » — the one field for giving a place, on every form that asks: the
 * owner's request, the sitter's area, the account, Paramètres. Three ways to
 * give it (GPS, the map, the wilaya and commune), one value out. Whichever
 * form is saved, the reducer also keeps the place in the settings.
 */
export default function PlaceField({
  value, onChange, purpose, error, communeError, wilayaRef, communeRef, fill = false, wilayaLabel, anyWilayaLabel, help,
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
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const [open, setOpen] = useState<LocationMode | null>(null);
  useEffect(() => {
    if (error || communeError) setOpen("administrative");
  }, [error, communeError]);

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
        setOpen(null);
      }}
    />
  );
  const summary = placeName(value, locale);
  return (
    <div className="space-y-4">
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
              onChange={(next) => onChange({ ...next, publicLocation: { mode: "administrative" } })}
              wilayaLabel={wilayaLabel ?? t("need.location.wilayaLabel")}
              wilayaPlaceholder={t("need.location.wilayaPlaceholder")}
              communeLabel={t("need.location.communeLabel")}
              anyWilayaLabel={anyWilayaLabel}
              communeRef={communeRef}
              communeError={communeError}
              help={help}
              error={error}
            />
          ),
        }}
      />
      {/* What is chosen, once its panel is folded. */}
      {open === null && summary && (
        <p role="status" className="px-1 text-sm text-foreground">
          <bdi className="font-medium">{summary}</bdi>
          {given && <span className="text-muted-foreground"> · {t(`locationPicker.precision.${given.precision}`)}</span>}
        </p>
      )}
    </div>
  );
}
