import { useTranslation } from "react-i18next";

import { FluidText } from "@/components/shared/FluidText";
import { ListBullet, Map as MapIcon, SliderHorizontal3 } from "@/components/icons/symbols";
import { cn } from "@/lib/utils";

import { prefetchMap } from "./map-loader";

export type ExploreDisplay = "list" | "map";
/** What the results are ordered by: a place (yours, the one chosen, your
    area), the price, or the alphabet. */
export type ResultOrder = "me" | "zone" | "home" | "alpha" | "price" | "priceNear";

/**
 * The explore bar's three parts (ETHALA 2026 — filters and place merged), the
 * same in both spaces, one row above the cards (`Explorer`):
 *
 *   desktop   n résultats · lieu                           [ Filtres ⓝ ]
 *   phone     n résultats                                    [ ≡ | ▥ ]
 *             lieu
 *
 * On a phone « Filtres » is the top row's one action, beside the screen's
 * views and where « + » stands in Mes animaux (index.css); a screen without
 * views keeps it at the end of this row.
 *
 * The place is said only when a specific one is chosen; « Filtres » opens
 * the one panel holding the place and every other criterion.
 */

/** The count, then the place searched — two lines on a phone, one line in
    a desktop row (`inline`, or from md with `inline="md"`). */
export function ExploreSummary({
  countText,
  placeText,
  order,
  split = false,
  inline = false,
  className,
}: {
  countText: string;
  placeText: string | null;
  /** Here, then elsewhere: two sentences, whole, one under the other. */
  split?: boolean;
  /** How the results are ordered, said as what it is — never « best ». */
  order?: ResultOrder | null;
  inline?: boolean | "md";
  className?: string;
}) {
  const { t } = useTranslation();
  const one = inline === true;
  const md = inline === "md" && !split;
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn("min-w-0 text-caption font-semibold leading-snug", one && "flex items-baseline", md && "md:flex md:items-baseline", className)}
    >
      <span className={cn("text-foreground", one ? "whitespace-nowrap" : "block truncate", md && "md:shrink-0 md:overflow-visible")}><FluidText text={countText} /></span>
      {placeText && (
        <span className={cn("text-muted-foreground", split ? "font-normal" : "truncate", !one && "block", md && "md:inline")}>
          <span aria-hidden="true" className={cn("mx-1.5", one ? "inline" : md ? "hidden md:inline" : "hidden")}>·</span>
          <span className="sr-only">, </span>
          <bdi>{placeText}</bdi>
        </span>
      )}
      {order && <span className="sr-only">{`. ${t(`explore.sortedBy.${order}`)}`}</span>}
    </p>
  );
}

/** Liste / Carte: two views of the same results. The quieter version of the
    screen's own switch (`Segmented`): the same white pill, 4px lower, and a
    soft capsule that slides. Icons alone on a phone, like every bar there. */
export function DisplayToggle({
  display,
  onDisplay,
  className,
}: {
  display: ExploreDisplay;
  onDisplay: (display: ExploreDisplay) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("explore.display.label")} className={cn("relative isolate inline-grid shrink-0 grid-cols-2 rounded-full bg-card px-0.5 shadow-pill", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0.5 start-0.5 -z-10 w-[calc(50%-.125rem)] rounded-full bg-primary-soft transition-transform duration-300 ease-move motion-reduce:transition-none",
          display === "map" && "translate-x-full rtl:-translate-x-full",
        )}
      />
      {(["list", "map"] as const).map((key) => {
        const Icon = key === "list" ? ListBullet : MapIcon;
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
              "inline-flex h-11 min-w-12 items-center justify-center gap-1.5 rounded-full px-3 text-caption font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring md:px-4",
              active ? "symbol-medium text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-5 shrink-0 md:size-4" filled={active} aria-hidden="true" />
            <span className="sr-only md:not-sr-only">{t(`explore.display.${key}`)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** « Filtres »: white, deep green, a green count when anything is set;
    its word from md, the icon alone below. */
export function FiltersButton({
  count,
  onClick,
  className,
}: {
  count: number;
  onClick: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      data-filters-trigger=""
      data-view-action=""
      aria-label={count > 0 ? t("explore.filters.buttonCount", { count }) : t("explore.filters.button")}
      className={cn(
        "relative inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-full text-sm font-semibold text-primary transition-[transform,background-color,box-shadow] duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
        "md:h-11 md:w-auto md:px-4",
        /* R15: filters at work are said by the button itself, and counted. */
        count > 0 ? "bg-primary-soft shadow-[inset_0_0_0_1.5px_hsl(var(--primary))]" : "bg-card shadow-pill hover:bg-secondary",
        className,
      )}
    >
      <SliderHorizontal3 className="size-[1.125rem] shrink-0" aria-hidden="true" />
      <span className="hidden md:inline">{t("explore.filters.title")}</span>
      {count > 0 && (
        <span
          aria-hidden="true"
          className={cn(
            "flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold leading-none text-primary-foreground",
            /* Icon alone: the count rides its corner, ringed off the bar. */
            "absolute -end-1 -top-1 ring-2 ring-background",
            "md:static md:ring-0",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
