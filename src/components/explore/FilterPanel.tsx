import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, ScanSearch } from "lucide-react";

import { LocationFill, Map as MapIcon, Mappin, ProgressIndicator, Xmark } from "@/components/icons/symbols";
import Disclosure from "@/components/shared/Disclosure";
import { LocationFields } from "@/components/shared/fields";
import { wilayaPosition } from "@/data/algeria";
import { Button } from "@/components/ui/button";
import { POSITION_ERRORS, useDevicePosition } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";

import PointPicker from "./PointPicker";
import { CHOICE_ZOOM } from "./map-config";
import { showOnMap, startMapPick, stopMapPick, useMapPick, usePickOutcome, visiblePickMap } from "./map-pick";
import { useCentreOnUnfold, usePopoverPanel } from "./popover-panel";
import { NO_PLACE, placeSet, type Place } from "./place-draft";

const clearButton =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[color,background-color,transform] duration-150 ease-out hover:bg-secondary hover:text-foreground active:scale-[0.94] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

/**
 * « Où rechercher ? » — always open, first in the panel (ETHALA 2026: the
 * former place sheet, merged into « Filtres »).
 *
 *   Position GPS            the device position, asked on THIS tap only.
 *   Choisir sur la carte    a point; confirming it sets the draft, and the
 *                           results change only when the panel is validated.
 *   Wilaya et commune       or the default zone.
 *
 * A map area searched from the map shows here too, removable.
 */
export function PlaceSection({
  open,
  value,
  onChange,
  summary,
  area,
  onClearArea,
  anyWilayaLabel,
  screenMap,
}: {
  /** Phone and narrow screens: « Choisir sur la carte » closes the panel and
      picks on the screen's own map (`leave`), then reopens it with the point
      in the draft (`back`). Without it, the panel's own map is used. */
  screenMap?: { leave: () => void; back: () => void };
  /** The panel is open: each opening starts with every option folded. */
  open: boolean;
  value: Place;
  onChange: (next: Place) => void;
  /** What is chosen, in words. */
  summary: string;
  area: boolean;
  onClearArea: () => void;
  /** What « no wilaya » means here. */
  anyWilayaLabel: string;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const position = useDevicePosition();
  const titleId = useId();
  /* The one option unfolded under its row; a second tap folds it back. */
  const [expanded, setExpanded] = useState<"near" | "map" | "manual" | null>(null);
  useLayoutEffect(() => {
    if (!open) setExpanded(null);
  }, [open]);

  const popover = usePopoverPanel();
  /* Desktop, with the explorer's map on screen: while an option is unfolded
     the map is left sharp beside the panel and answers it at once — the
     device position, the wilaya flown to; « Choisir sur la carte » picks ON
     it (the panel keeps the instruction, the outcome and « Confirmer le
     lieu »). Decided when the option unfolds. */
  const [aside, setAside] = useState(false);
  /* Which map the « Choisir sur la carte » option shows: kept while it folds
     back, so its content does not change mid-animation. */
  const [beside, setBeside] = useState(false);
  /* Layout effects, one after the other: the option unfolds and the map is
     raised in the same frame, never one a few frames after the other. */
  const pick = useMapPick();
  const live = popover && expanded !== null;
  useLayoutEffect(() => {
    if (!live || !visiblePickMap()) {
      setAside(false);
      return;
    }
    setAside(true);
    setBeside(true);
    return stopMapPick;
  }, [live]);
  useLayoutEffect(() => {
    if (live && !visiblePickMap()) setBeside(false);
  }, [live]);
  useLayoutEffect(() => {
    if (aside && expanded === "map") startMapPick(value.point ?? null);
  }, [aside, expanded]); // eslint-disable-line react-hooks/exhaustive-deps
  const device = position.state.status === "found" ? position.state.point : null;
  const shownWilaya = value.wilaya ? wilayaPosition(value.wilaya) : null;
  useLayoutEffect(() => {
    if (!aside) return;
    if (expanded === "near") showOnMap(device ? [device.lat, device.lng] : null, CHOICE_ZOOM.device, true);
    if (expanded === "manual") showOnMap(shownWilaya, CHOICE_ZOOM.wilaya, false);
  }, [aside, expanded, device?.lat, device?.lng, shownWilaya?.[0], shownWilaya?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  /* The option unfolding — its row and what it opens, the map included — is
     brought to the middle of the panel's view as it unfolds (popover and
     sheet alike). */
  useCentreOnUnfold(expanded !== null, () => {
    const body = expanded ? document.getElementById(`place-${expanded}`) : null;
    return [document.querySelector<HTMLElement>(`[aria-controls="place-${expanded}"]`), body];
  }, expanded);
  /* A position found while « near » is chosen fills in the zone it fell in. */
  const found = position.state.status === "found" ? position.state : null;
  useEffect(() => {
    if (found && value.near && (value.wilaya !== found.point.wilayaId || value.commune)) {
      onChange({ near: true, wilaya: found.point.wilayaId, commune: null, point: null });
    }
  }, [found, value, onChange]);

  const chooseNear = () => {
    setExpanded("near");
    onChange({ near: true, wilaya: found?.point.wilayaId ?? null, commune: null, point: null });
    if (!found) position.locate();
  };

  const set = placeSet(value) || area;
  const row =
    "flex w-full min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";
  const chevron = (unfolded: boolean) => (
    <ChevronDown
      aria-hidden="true"
      className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none", unfolded && "rotate-180")}
    />
  );

  return (
    <section aria-labelledby={titleId} className="[overflow-anchor:none]">
      <div className="mb-3 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="text-ui font-semibold text-foreground">{t("explore.place.title")}</h3>
          <p className="truncate text-sm text-muted-foreground"><bdi>{summary}</bdi></p>
        </div>
        {set && (
          <button
            type="button"
            className={clearButton}
            aria-label={t("explore.filters.clearOne", { name: t("explore.place.title") })}
            onClick={() => { setExpanded(null); onChange(NO_PLACE); if (area) onClearArea(); }}
          >
            <Xmark className="size-[1.125rem]" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="space-y-2">
        {area && (
          <div className={cn(row, "border-primary bg-primary-soft/50 py-2 pe-2")}>
            <ScanSearch className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-ui font-semibold text-foreground">{t("explore.area.chip")}</span>
            <button type="button" className={clearButton} aria-label={t("explore.area.clear")} onClick={onClearArea}>
              <Xmark className="size-[1.125rem]" aria-hidden="true" />
            </button>
          </div>
        )}
        <button
          type="button"
          aria-pressed={value.near}
          aria-expanded={expanded === "near"}
          aria-controls="place-near"
          onClick={() => (expanded === "near" ? setExpanded(null) : chooseNear())}
          className={cn(row, value.near ? "border-primary bg-primary-soft/50" : "border-transparent bg-secondary")}
        >
          <LocationFill className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-ui font-semibold text-foreground">{t("locationPicker.gps")}</span>
            <span className="block text-sm text-muted-foreground">
              {t(position.state.status === "locating" ? "explore.place.nearHint" : "explore.place.nearAsk")}
            </span>
          </span>
          {value.near && found && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
          {chevron(expanded === "near")}
        </button>
        <Disclosure measured id="place-near" open={expanded === "near"} className="px-1 pb-1 pt-1">
          <div aria-live="polite" className="text-sm">
            {position.state.status === "locating" && (
              <p className="flex animate-fade-in items-center gap-2 text-foreground motion-reduce:animate-none">
                <ProgressIndicator className="size-4 symbol-spin text-primary" aria-hidden="true" />
                {t("needFlow.location.locating")}
              </p>
            )}
            {found && (
              <p className="animate-fade-in text-muted-foreground motion-reduce:animate-none">
                {found.imprecise
                  ? t("needFlow.location.imprecise", { km: Math.round(found.point.accuracyM / 1000) })
                  : t("explore.place.kept")}
              </p>
            )}
            {(POSITION_ERRORS as readonly string[]).includes(position.state.status) && (
              <div role="alert" className="animate-fade-in space-y-2 motion-reduce:animate-none">
                <p className="font-medium text-foreground">{t(`needFlow.location.error.${position.state.status}`)}</p>
                {position.state.status !== "unsupported" && (
                  <button type="button" onClick={position.locate} className="min-h-11 font-semibold text-primary underline underline-offset-4">
                    {t("needFlow.location.retry")}
                  </button>
                )}
              </div>
            )}
          </div>
        </Disclosure>
        <button
          type="button"
          aria-pressed={Boolean(value.point)}
          aria-expanded={expanded === "map"}
          aria-controls="place-map"
          onClick={() => {
            if (!popover && screenMap) {
              const back = screenMap.back;
              startMapPick(value.point ?? wilayaPosition(value.wilaya) ?? null, {
                confirm: (point) => {
                  onChange({ near: false, wilaya: null, commune: null, point });
                  stopMapPick();
                  back();
                },
                cancel: () => {
                  stopMapPick();
                  back();
                },
              });
              return screenMap.leave();
            }
            setExpanded(expanded === "map" ? null : "map");
          }}
          className={cn(row, value.point || expanded === "map" ? "border-primary bg-primary-soft/50" : "border-transparent bg-secondary")}
        >
          <MapIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1 font-semibold">{t("locationPicker.map")}</span>
          {value.point && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
          {chevron(expanded === "map")}
        </button>
        <Disclosure measured id="place-map" open={expanded === "map"} className="px-1 pb-1 pt-1">
          {beside ? (
            <MapAside
              point={pick.point}
              onConfirm={(point) => {
                onChange({ near: false, wilaya: null, commune: null, point });
                setExpanded(null);
              }}
            />
          ) : (
          <PointPicker
            mode="map"
            purpose="search"
            initial={value.point ?? wilayaPosition(value.wilaya)}
            onCancel={() => setExpanded(null)}
            onConfirm={({ point }) => {
              onChange({ near: false, wilaya: null, commune: null, point });
              setExpanded(null);
            }}
          />
          )}
        </Disclosure>
        <button
          type="button"
          aria-expanded={expanded === "manual"}
          aria-controls="place-manual"
          aria-pressed={!value.near && !value.point && Boolean(value.wilaya)}
          onClick={() => {
            if (expanded === "manual") return setExpanded(null);
            setExpanded("manual");
            if (value.near || value.point) onChange(NO_PLACE);
          }}
          className={cn(row, expanded === "manual" || (!value.near && !value.point && value.wilaya) ? "border-primary bg-primary-soft/50" : "border-transparent bg-secondary")}
        >
          <Mappin className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-ui font-semibold text-foreground">{t("locationPicker.administrative")}</span>
            <span className="block text-sm text-muted-foreground">{t("needFlow.location.manualHint")}</span>
          </span>
          {chevron(expanded === "manual")}
        </button>
        <Disclosure measured id="place-manual" open={expanded === "manual"} className="px-1 pb-1 pt-2">
          <LocationFields
            locale={locale}
            wilayaCode={value.wilaya}
            communeCode={value.commune}
            onChange={(next) => onChange({ near: false, wilaya: next.wilayaCode, commune: next.communeCode, point: null })}
            wilayaLabel={t("need.location.wilayaLabel")}
            communeLabel={t("need.location.communeLabel")}
            anyWilayaLabel={anyWilayaLabel}
            anyCommuneLabel={t("need.location.anyCommune")}
          />
        </Disclosure>
      </div>
      <Disclosure measured open={value.near && !found} className="pt-3">
        <p className="text-sm text-muted-foreground">{t("explore.place.needPosition")}</p>
      </Disclosure>
    </section>
  );
}

/** The panel's half of picking on the screen's map: what to do, where the
    point fell, and the confirmation (the same words as the in-panel picker). */
function MapAside({ point, onConfirm }: { point: readonly [number, number] | null; onConfirm: (point: readonly [number, number]) => void }) {
  const { t } = useTranslation();
  const outcome = usePickOutcome(point);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("explore.place.mapAside")}</p>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">{outcome.text}</p>
      <Button type="button" className="w-full" disabled={!point || !outcome.ok} onClick={() => point && outcome.ok && onConfirm(point)}>
        {t("locationPicker.confirm")}
      </Button>
    </div>
  );
}

/**
 * One criterion of the panel, folded by default: its name, and while folded
 * what is chosen; a cross removes it without unfolding.
 */
export function FilterSection({
  title,
  summary,
  active,
  onClear,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary: string;
  active: boolean;
  onClear: () => void;
  open: boolean;
  onToggle: () => void;
  /** Receives the id of the section's title, to label its group. */
  children: (labelId: string) => ReactNode;
}) {
  const { t } = useTranslation();
  const id = useId();
  const labelId = `${id}-title`;
  const section = useRef<HTMLElement>(null);
  /* Desktop popover: unfolding brings the section to the middle of the view. */
  useCentreOnUnfold(open, () => [section.current, section.current]);
  return (
    <section ref={section} className="border-t border-border/70 pt-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={onToggle}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl py-2 text-start focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <span className="min-w-0 flex-1">
            <span id={labelId} className="block text-ui font-semibold text-foreground">{title}</span>
            <span
              className={cn(
                "block truncate text-sm transition-opacity duration-200 ease-out motion-reduce:transition-none",
                active ? "text-primary" : "text-muted-foreground",
                open && "opacity-0",
              )}
              aria-hidden={open}
            >
              <bdi>{summary}</bdi>
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none", open && "rotate-180")}
          />
        </button>
        {active && (
          <button type="button" className={clearButton} aria-label={t("explore.filters.clearOne", { name: title })} onClick={onClear}>
            <Xmark className="size-[1.125rem]" aria-hidden="true" />
          </button>
        )}
      </div>
      <Disclosure measured id={`${id}-body`} open={open} className="pb-4 pt-1">
        <div role="group" aria-labelledby={labelId}>{children(labelId)}</div>
      </Disclosure>
    </section>
  );
}
