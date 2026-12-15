import { forwardRef } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

import { MatchReasonList } from "@/components/sitter/match";
import { FoodIcon } from "@/components/sitter/FoodOffering";
import { ProvenanceLabel } from "@/components/shared/trust";
import { Tick } from "@/components/shared/Tick";
import type { MatchReason, SearchResult } from "@/data/criteria";
import { FOOD_LABEL_KEY, foodOffer } from "@/data/food";
import { offeredServices } from "@/data/offer";
import { CARE_UNIT_KEY, localized } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDZD } from "@/utils/format";

import { initialsOf, useSitterPlace } from "./explore-format";

/**
 * One result in the owner's Explorer (ETHALA 1.5, Gate B Q1 — OWN-010).
 *
 * The list holds the details the map cartouche leaves out, in reading order:
 * the name and the asked rate with its unit; the place and the food; the
 * sitter's own words; what tells this result apart (and « à confirmer » in
 * words); the other services with their rates; where the information came
 * from, with « Exemple » on a fixture; the profile link. Initials only — no
 * photograph, no rating, no « disponible ».
 *
 * Selecting a row (its name, or a click anywhere but the link) is shared with
 * the map: the cartouche is pressed and brought into view. The selected row
 * carries an ink outline, `aria-pressed` on its name and, beside the map, the
 * terracotta tick.
 */
const ExploreRow = forwardRef<HTMLLIElement, {
  result: SearchResult;
  reasons: MatchReason[];
  search: string;
  selected: boolean;
  hot: boolean;
  /** The tick points at the map: only drawn when the map stands beside. */
  showTick: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Before following « Voir le profil »: the Explorer keeps its view. */
  onLeave: (id: string) => void;
}>(function ExploreRow({ result, reasons, search, selected, hot, showTick, onSelect, onHover, onLeave }, ref) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const placeOf = useSitterPlace();
  const { sitter, rate, compat } = result;
  const offer = foodOffer(sitter);
  const others = offeredServices(sitter).filter((c) => c !== rate.careType);
  const unknown = compat.level === "unknown" ? t(`compat.owner.unknown.${compat.reason}`) : null;

  return (
    <li
      ref={ref}
      data-row-id={sitter.id}
      data-hot={hot ? "" : undefined}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a, button")) onSelect(sitter.id);
      }}
      /* Hover (a mouse, not a tap) and keyboard focus light the cartouche. */
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(sitter.id)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHover(null)}
      onFocus={() => onHover(sitter.id)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onHover(null);
      }}
      className={cn(
        "relative grid cursor-pointer grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3.5 border-b px-4 pb-3 pt-4 transition-[background-color,box-shadow,border-radius] duration-150 ease-out",
        selected
          ? "rounded-[1.375rem] border-transparent bg-card shadow-[inset_0_0_0_2px_hsl(var(--select-outline))]"
          : cn("border-border", hot ? "bg-card/60" : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-card/60"),
      )}
    >
      <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
        {initialsOf(sitter.publicName)}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <h2 className="min-w-0 text-name font-semibold text-foreground">
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(sitter.id)}
              /* A 44 px target (lot09) whose negative margins keep the
                 line at the name's own height. */
              className="-my-[11px] inline-flex min-h-11 items-center rounded-md text-start focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring"
            >
              <bdi>{sitter.publicName}</bdi>
            </button>
          </h2>
          {/* Beside the name while both fit, on its own line otherwise — and free
              to wrap there, so a large text size never pushes it off screen. */}
          <p className="ms-auto min-w-0 text-caption text-muted-foreground" data-row-rate={rate.amount}>
            <span className="sr-only">{t(`care.${rate.careType}`)} : </span>
            {rate.isFrom && <span>{t("search.card.from")} </span>}
            <span className="text-name font-semibold tabular-nums text-foreground">{formatDZD(rate.amount, lng)}</span> {t(CARE_UNIT_KEY[rate.careType])}
          </p>
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            <bdi className="min-w-0 break-words">{placeOf(sitter)}</bdi>
          </span>
          <span className="inline-flex items-center gap-1" data-food={offer}>
            <FoodIcon offer={offer} className="size-4" />
            {t(FOOD_LABEL_KEY[offer])}
          </span>
        </p>
        <p className="mt-2.5 line-clamp-2 max-w-[56ch] text-ui leading-relaxed text-foreground">{localized(sitter.headline, lng)}</p>
        {unknown && <p className="mt-2 text-sm font-semibold text-foreground">{unknown}</p>}
        <MatchReasonList className="mt-2.5" reasons={reasons} />
        {others.length > 0 && (
          <ul role="list" className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-caption text-muted-foreground">
            {others.map((c) => (
              <li key={c}>
                {t(`care.${c}`)} · <span className="font-semibold tabular-nums text-foreground">{formatDZD(sitter.rates[c] as number, lng)}</span> {t(CARE_UNIT_KEY[c])}
              </li>
            ))}
          </ul>
        )}
        {/* Where the facts come from shrinks and wraps; the link keeps its place at the end. */}
        <div className="mt-2.5 flex items-center justify-between gap-x-4">
          <ProvenanceLabel className="min-w-0 items-start [&>svg]:mt-0.5">{sitter.isDemoFixture ? ` · ${t("search.card.demoTag")}` : null}</ProvenanceLabel>
          <Link
            to={{ pathname: `/sitters/${sitter.id}`, search }}
            onClick={() => onLeave(sitter.id)}
            className="-my-2 inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring"
          >
            {t("search.card.viewProfile")}
            <span className="sr-only"> — {sitter.publicName}</span>
          </Link>
        </div>
      </div>
      {showTick && <Tick on={selected} className="start-[calc(100%+6px)] top-[1.625rem]" />}
    </li>
  );
});

export default ExploreRow;
