import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Loader2, Map, MapPin, Navigation } from "lucide-react";

import Disclosure from "@/components/shared/Disclosure";
import { LocationFields } from "@/components/shared/fields";
import { wilayaPosition } from "@/data/algeria";
import type { GivenPlace, LocationPoint } from "@/data/location";
import { POSITION_ERRORS, useDevicePosition } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { chosenPlace } from "@/hooks/use-own-place";
import { motionReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";

import ExploreSheet from "./ExploreSheet";
import PointPicker from "./PointPicker";

export type Place = { near: boolean; wilaya: string | null; commune: string | null; point?: LocationPoint | null };

/**
 * Where to look (ETHALA 1.0 §3.4, §4) — the place chip's sheet.
 *
 *   Position GPS            the device position, asked on THIS tap only;
 *                           nothing to confirm.
 *   Choisir sur la carte    a point; its area is what is kept.
 *   Wilaya et commune       or all of Algeria, which is a search and not a
 *                           place: nothing is kept from it.
 *
 * The place given is also handed over as the settings keep it (`given`). A
 * refused or failed position says why and leaves the other ways open.
 */
export default function LocationSheet({
  open,
  onOpenChange,
  value,
  onApply,
  anyWilayaLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Place;
  onApply: (next: Place, given: GivenPlace | null) => void;
  /** What « no wilaya » means here — all of Algeria for an owner, the
      profile's own zone for a sitter's feed. */
  anyWilayaLabel?: string;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const position = useDevicePosition();
  const [draft, setDraft] = useState<Place>(value);
  /* The one option unfolded under its row; a second tap folds it back. */
  const [expanded, setExpanded] = useState<"near" | "map" | "manual" | null>(null);

  /* Each opening starts from what the page shows, every option folded (reset
     on closing, so reopening never plays a fold). */
  useEffect(() => {
    if (open) setDraft(value);
    else setExpanded(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* « Choisir sur la carte »: while the map unfolds, the sheet's content rises
     with it, so « Confirmer le lieu » arrives in view above the sheet's own
     actions instead of below the fold. It follows the unfolding frame by
     frame (no second movement after it), and only ever scrolls forward. */
  useEffect(() => {
    if (expanded !== "map") return;
    const panel = document.getElementById("place-map");
    let scroller = panel?.parentElement ?? null;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    if (!panel || !scroller) return;
    const box = scroller;
    const confirm = () => [...panel.querySelectorAll("button")].at(-1) ?? panel;
    const follow = () => {
      const need = confirm().getBoundingClientRect().bottom + 16 - box.getBoundingClientRect().bottom;
      if (need > 0) box.scrollTop += need;
    };
    if (motionReduced()) {
      const frame = requestAnimationFrame(follow);
      const late = window.setTimeout(follow, 450);
      return () => { cancelAnimationFrame(frame); clearTimeout(late); };
    }
    const until = performance.now() + 700;
    let frame = 0;
    const tick = () => {
      follow();
      if (performance.now() < until) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    /* A finger on the sheet takes over at once. */
    const stop = () => cancelAnimationFrame(frame);
    box.addEventListener("pointerdown", stop, { once: true });
    box.addEventListener("wheel", stop, { once: true, passive: true });
    return () => {
      stop();
      box.removeEventListener("pointerdown", stop);
      box.removeEventListener("wheel", stop);
    };
  }, [expanded]);

  /* A position found while « near » is chosen fills in the zone it fell in. */
  const found = position.state.status === "found" ? position.state : null;
  useEffect(() => {
    if (found && draft.near) setDraft((d) => ({ ...d, wilaya: found.point.wilayaId, commune: null }));
  }, [found, draft.near]);

  const chooseNear = () => {
    setExpanded("near");
    setDraft({ near: true, wilaya: found?.point.wilayaId ?? null, commune: null });
    if (!found) position.locate();
  };

  const canApply = !draft.near || Boolean(found);
  const row =
    "flex w-full min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

  const chevron = (unfolded: boolean) => (
    <ChevronDown
      aria-hidden="true"
      className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none", unfolded && "rotate-180")}
    />
  );

  return (
    <ExploreSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("explore.place.title")}
      description={t("explore.place.description")}
      onApply={() => {
        if (!canApply) return;
        if (draft.near && found) {
          onApply({ near: true, wilaya: found.point.wilayaId, commune: null }, chosenPlace([found.point.lat, found.point.lng], "gps"));
        } else {
          onApply({ ...draft, near: false }, draft.wilaya ? { wilayaCode: draft.wilaya, communeCode: draft.commune, publicLocation: { mode: "administrative" } } : null);
        }
        onOpenChange(false);
      }}
      onReset={() => { setExpanded(null); setDraft({ near: false, wilaya: null, commune: null }); }}
      resetDisabled={!draft.near && !draft.wilaya && !draft.point}
      applyDisabled={!canApply}
    >
      <div className="[overflow-anchor:none]">
        <div className="space-y-2">
        <button
          type="button"
          aria-pressed={draft.near}
          aria-expanded={expanded === "near"}
          aria-controls="place-near"
          onClick={() => (expanded === "near" ? setExpanded(null) : chooseNear())}
          className={cn(row, draft.near ? "border-primary bg-primary-soft/50" : "border-transparent bg-secondary")}
        >
          <Navigation className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-ui font-semibold text-foreground">{t("locationPicker.gps")}</span>
            <span className="block text-sm text-muted-foreground">{t("explore.place.nearHint")}</span>
          </span>
          {draft.near && found && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
          {chevron(expanded === "near")}
        </button>
        <Disclosure measured id="place-near" open={expanded === "near"} className="px-1 pb-1 pt-1">
          <div aria-live="polite" className="text-sm">
            {position.state.status === "locating" && (
              <p className="flex animate-fade-in items-center gap-2 text-foreground motion-reduce:animate-none">
                <Loader2 className="size-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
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
          aria-pressed={Boolean(draft.point)}
          aria-expanded={expanded === "map"}
          aria-controls="place-map"
          onClick={() => setExpanded(expanded === "map" ? null : "map")}
          className={cn(row, draft.point || expanded === "map" ? "border-primary bg-primary-soft/50" : "border-transparent bg-secondary")}
        >
          <Map className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1 font-semibold">{t("locationPicker.map")}</span>
          {draft.point && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
          {chevron(expanded === "map")}
        </button>
        <Disclosure measured id="place-map" open={expanded === "map"} className="px-1 pb-1 pt-1">
          <PointPicker
            mode="map"
            purpose="search"
            initial={draft.point ?? wilayaPosition(draft.wilaya)}
            onCancel={() => setExpanded(null)}
            onConfirm={({ point }) => {
              onApply({ near: false, wilaya: null, commune: null, point }, chosenPlace(point, "map"));
              onOpenChange(false);
            }}
          />
        </Disclosure>
        <button
          type="button"
          aria-expanded={expanded === "manual"}
          aria-controls="place-manual"
          aria-pressed={expanded === "manual"}
          onClick={() => {
            if (expanded === "manual") return setExpanded(null);
            setExpanded("manual");
            setDraft((d) => ({ ...d, near: false, point: null }));
          }}
          className={cn(row, expanded === "manual" ? "border-primary bg-primary-soft/50" : "border-transparent bg-secondary")}
        >
          <MapPin className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-ui font-semibold text-foreground">{t("locationPicker.administrative")}</span>
            <span className="block text-sm text-muted-foreground">{t("needFlow.location.manualHint")}</span>
          </span>
          {chevron(expanded === "manual")}
        </button>
        <Disclosure measured id="place-manual" open={expanded === "manual"} className="px-1 pb-1 pt-2">
          <LocationFields
            locale={locale}
            wilayaCode={draft.wilaya}
            communeCode={draft.commune}
            onChange={(next) => setDraft({ near: false, wilaya: next.wilayaCode, commune: next.communeCode })}
            wilayaLabel={t("need.location.wilayaLabel")}
            communeLabel={t("need.location.communeLabel")}
            anyWilayaLabel={anyWilayaLabel ?? t("search.brief.anyZone")}
            anyCommuneLabel={t("need.location.anyCommune")}
          />
        </Disclosure>
        </div>
        <Disclosure measured open={!canApply} className="pt-7">
          <p className="text-sm text-muted-foreground">{t("explore.place.needPosition")}</p>
        </Disclosure>
      </div>
    </ExploreSheet>
  );
}
