import { useTranslation } from "react-i18next";
import { ChevronDown, List, Map as MapIcon, MapPin, Navigation, SlidersHorizontal, X } from "lucide-react";

import { cn } from "@/lib/utils";

import { prefetchMap } from "./map-loader";

export type ExploreDisplay = "list" | "map";
/** What the results are ordered by: a place (yours, the one chosen, your
    area), the price, or the alphabet. */
export type ResultOrder = "me" | "zone" | "home" | "alpha" | "price" | "priceNear";

/**
 * The explore bar (ETHALA 1.0 §4), the same in both spaces:
 *
 *   [ place ▾ ]  [ Filtres ⓝ ]
 *   n résultats                   [ Liste | Carte ]
 *   the order they are in
 *
 * The place opens its own sheet (« À proximité de moi » or a wilaya); the
 * filters open theirs, with the number of active filters on the button; the
 * toggle switches the same results between list and map. A map-area search
 * shows as a removable chip.
 */
export default function ExploreBar({
  placeLabel,
  nearMe,
  onPlace,
  filterCount,
  onFilters,
  display,
  onDisplay,
  countText,
  order,
  areaActive,
  onClearArea,
  toggleClassName,
  className,
}: {
  placeLabel: string;
  nearMe: boolean;
  onPlace: () => void;
  filterCount: number;
  onFilters: () => void;
  display: ExploreDisplay;
  onDisplay: (display: ExploreDisplay) => void;
  countText: string;
  /** How the results are ordered, said as what it is — never « best ». */
  order?: ResultOrder | null;
  areaActive: boolean;
  onClearArea: () => void;
  /** ETHALA 1.5: the toggle is hidden where list and map stand side by side. */
  toggleClassName?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const PlaceIcon = nearMe ? Navigation : MapPin;
  const pill =
    "inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold text-foreground shadow-pill transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

  /* One grid, two arrangements: on a phone the place and the filters share
     the first row and the count faces the toggle on the second; from md the
     toggle joins the first row and the count reads under it. */
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 md:grid-cols-[minmax(0,24rem)_auto_1fr_auto]", className)}>
        <button
          type="button"
          onClick={onPlace}
          aria-label={t("explore.place.button", { place: placeLabel })}
          className={cn(pill, "min-w-0 justify-start")}
        >
          <PlaceIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate">{placeLabel}</span>
          <ChevronDown className="ms-auto size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onFilters}
          aria-label={filterCount > 0 ? t("explore.filters.buttonCount", { count: filterCount }) : t("explore.filters.button")}
          className={cn(pill, "shrink-0")}
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          <span>{t("explore.filters.title")}</span>
          {filterCount > 0 && (
            <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background animate-pop">
              {filterCount}
            </span>
          )}
        </button>
      {/* The count and the toggle share a row on a phone; from md the row
          dissolves (`contents`) and each takes its own place in the grid. */}
      {/* The summary keeps the toggle beside it while both fit (a 6rem
          minimum, so at 320 px too); at a large text size the toggle wraps
          under it, and there gives its labels « … » rather than overflow. */}
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 md:contents">
        <div className="flex min-w-0 grow basis-24 flex-wrap items-center gap-x-2 gap-y-1 md:col-span-4 md:row-start-2">
          <p className="min-w-0 text-sm leading-snug" role="status" aria-live="polite">
            <span className="block font-semibold text-foreground md:inline">{countText}</span>
            {order && (
              <>
                <span className="hidden text-caption text-muted-foreground md:inline">
                  <span aria-hidden="true">{" · "}</span>
                  {t(`explore.sortedBy.${order}`)}
                </span>
                {/* One line beside the toggle; a map has no order to state. */}
                {display === "list" && (
                  <span className="block text-caption text-muted-foreground md:hidden">
                    {t(`explore.sortedShort.${order === "me" || order === "zone" || order === "home" ? "near" : order}`)}
                  </span>
                )}
              </>
            )}
          </p>
          {areaActive && (
            <button
              type="button"
              onClick={onClearArea}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary-soft px-3 text-caption font-semibold text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {t("explore.area.chip")}
              <X className="size-3.5" aria-hidden="true" />
              <span className="sr-only">{t("explore.area.clear")}</span>
            </button>
          )}
        </div>
        <div role="group" aria-label={t("explore.display.label")} className={cn("ms-auto inline-flex min-w-0 max-w-full self-start justify-self-end rounded-full bg-secondary p-0.5 md:col-start-4 md:row-start-1 md:ms-0 md:self-center", toggleClassName)}>
          {(["list", "map"] as const).map((key) => {
            const Icon = key === "list" ? List : MapIcon;
            const active = display === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => onDisplay(key)}
                /* Its code is fetched as the hand reaches for it. */
                onPointerEnter={key === "map" ? prefetchMap : undefined}
                onFocus={key === "map" ? prefetchMap : undefined}
                className={cn(
                  "inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full px-3.5 text-caption font-semibold transition-[color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                  active ? "bg-card text-primary shadow-pill ring-1 ring-inset ring-primary/60" : "text-muted-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-[359px]:sr-only">{t(`explore.display.${key}`)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
