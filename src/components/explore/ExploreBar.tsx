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
 *   phone     n résultats              [ Liste | Carte ]  [⚙ⓝ]
 *             lieu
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
  inline = false,
  className,
}: {
  countText: string;
  placeText: string | null;
  /** How the results are ordered, said as what it is — never « best ». */
  order?: ResultOrder | null;
  inline?: boolean | "md";
  className?: string;
}) {
  const { t } = useTranslation();
  const one = inline === true;
  const md = inline === "md";
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn("min-w-0 text-caption font-semibold leading-snug", one && "flex items-baseline", md && "md:flex md:items-baseline", className)}
    >
      <span className={cn("text-foreground", one ? "whitespace-nowrap" : "block truncate", md && "md:shrink-0 md:overflow-visible")}><FluidText text={countText} /></span>
      {placeText && (
        <span className={cn("truncate text-muted-foreground", !one && "block", md && "md:inline")}>
          <span aria-hidden="true" className={cn("mx-1.5", one ? "inline" : md ? "hidden md:inline" : "hidden")}>·</span>
          <span className="sr-only">, </span>
          <bdi>{placeText}</bdi>
        </span>
      )}
      {order && <span className="sr-only">{`. ${t(`explore.sortedBy.${order}`)}`}</span>}
    </p>
  );
}

/** Liste / Carte: two views of the same results. */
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
    <div role="group" aria-label={t("explore.display.label")} className={cn("inline-flex min-w-0 shrink-0 rounded-full bg-secondary p-0.5", className)}>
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
  );
}

/** « Filtres »: white, deep green, a yellow count when anything is set;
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
            "flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-highlight px-1 text-xs font-bold leading-none text-highlight-foreground",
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
