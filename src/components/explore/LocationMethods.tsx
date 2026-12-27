import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Check, ChevronDown, LocateFixed } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Map as MapIcon, Mappin } from "@/components/icons/symbols";
import Disclosure from "@/components/shared/Disclosure";
import { cn } from "@/lib/utils";

export type LocationMode = "administrative" | "gps" | "map";

/**
 * The three ways to give a place, as options that unfold in place: a tap
 * opens the chosen option's panel downward, a second tap folds it back up.
 * `value` is the method whose place is in use (the check); `open` is the
 * panel currently unfolded.
 */
export default function LocationMethods({ value, open, onToggle, panels, expandMap = false }: {
  expandMap?: boolean;
  value: LocationMode | null;
  open: LocationMode | null;
  onToggle: (mode: LocationMode) => void;
  panels: Partial<Record<LocationMode, ReactNode>>;
}) {
  const { t } = useTranslation();
  const mapSlot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const slot = mapSlot.current;
    const panel = slot?.closest<HTMLElement>("[data-side-panel] [data-panel-flow]");
    if (!slot || !panel) return;
    /* The open bar lands just under the panel's header line (back · « Publier
       une demande · rex »), and the map takes everything below it. Measured
       from the slot's resting place, so a transform never skews the numbers. */
    const header = panel.firstElementChild as HTMLElement | null;
    /* What the open map leaves in place: the panel, and what holds the slot. */
    const path: HTMLElement[] = [];
    for (let el = slot.parentElement; el && el !== panel; el = el.parentElement) path.push(el);
    path.forEach((el) => { el.dataset.mapPath = ""; });
    panel.dataset.mapHost = open === "map" ? "open" : "closed";
    const measure = () => {
      const bounds = panel.getBoundingClientRect();
      const target = (header ? header.getBoundingClientRect().bottom : bounds.top) + 12;
      const bar = slot.firstElementChild?.getBoundingClientRect().height ?? 56;
      slot.style.setProperty("--map-rise", target - slot.getBoundingClientRect().top + "px");
      slot.style.setProperty("--map-space", bounds.bottom - target - bar + "px");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    if (header) observer.observe(header);
    if (slot.parentElement) observer.observe(slot.parentElement);
    return () => {
      observer.disconnect();
      delete panel.dataset.mapHost;
      path.forEach((el) => { delete el.dataset.mapPath; });
    };
  }, [open, expandMap]);
  return (
    <div role="group" aria-label={t("needFlow.location.methodLabel")} data-map-group={expandMap && open === "map" ? "open" : undefined} className="grid gap-2">
      {([
        { value: "gps", label: t("locationPicker.gps"), icon: LocateFixed },
        { value: "map", label: t("locationPicker.map"), icon: MapIcon },
        { value: "administrative", label: t("locationPicker.administrative"), icon: Mappin },
      ] as const).map(({ value: mode, label, icon: Icon }) => (
        <div key={mode} ref={expandMap && mode === "map" ? mapSlot : undefined}
          data-map-slot={expandMap && mode === "map" ? (open === "map" ? "open" : "closed") : undefined}>
          <button
            type="button"
            aria-pressed={value === mode}
            aria-expanded={panels[mode] ? open === mode : undefined}
            aria-controls={panels[mode] ? `location-${mode}` : undefined}
            onClick={() => onToggle(mode)}
            className={cn(
              "surface surface-press bg-raised flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-3 text-start text-sm font-semibold focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              value === mode || open === mode ? "border-primary" : "border-transparent",
            )}
          >
            <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {value === mode && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
            {panels[mode] && (
              <ChevronDown
                aria-hidden="true"
                className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none", open === mode && "rotate-180")}
              />
            )}
          </button>
          {panels[mode] && (
            <Disclosure id={`location-${mode}`} open={open === mode} className="px-1 pb-2 pt-3">
              {panels[mode]}
            </Disclosure>
          )}
        </div>
      ))}
    </div>
  );
}
