import { forwardRef } from "react";
import { useCardHover } from "@/hooks/use-card-hover";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { House, MapPin, MapPinHouse, Star } from "lucide-react";
import { DogWalker } from "@/components/icons/ethala-icons";
import { useDemo } from "@/state/demo/context";
import { sitterReviews } from "@/data/repository";
import { summarise } from "@/data/reviews";
import "./explore-row.css";

import { MatchReasonList } from "@/components/sitter/match";
import { FoodIcon } from "@/components/sitter/FoodOffering";
import { Tick } from "@/components/shared/Tick";
import type { MatchReason, SearchResult } from "@/data/criteria";
import { FOOD_LABEL_KEY, foodOffer } from "@/data/food";
import { offeredServices } from "@/data/offer";
import { CARE_TYPES, localized, type CareType } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDZD } from "@/utils/format";

import { initialsOf, useSitterPlace } from "./explore-format";

const serviceIcons = { boarding: House, atOwner: MapPinHouse, walk: DogWalker };

const ExploreRow = forwardRef<HTMLLIElement, {
  result: SearchResult;
  care: CareType | null;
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
}>(function ExploreRow({ result, care, reasons, search, selected, hot, showTick, onSelect, onHover, onLeave }, ref) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const placeOf = useSitterPlace();
  const { key: resultsKey } = useLocation();
  const { sitter, compat } = result;
  const offer = foodOffer(sitter);
  const walkMinutes = sitter.serviceDurations?.walk ?? sitter.care.dog.walkMinutes;
  const { state } = useDemo();
  const summary = summarise(sitterReviews(state, sitter.id));
  const offered = offeredServices(sitter);
  const services = CARE_TYPES.filter(service => offered.includes(service));
  const primary = care && services.includes(care) ? care : services[0];
  const hover = useCardHover(() => onHover(null));
  const unknown = compat.level === "unknown" ? t(`compat.owner.unknown.${compat.reason}`) : null;

  return (
    <li
      ref={ref}
      data-row-id={sitter.id}
      data-hot={hot ? "" : undefined}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a, button, [data-service]")) onSelect(sitter.id);
      }}
      /* Hover (a mouse, not a tap) and keyboard focus light the cartouche. */
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(sitter.id)}
      {...hover}
      onFocus={() => onHover(sitter.id)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onHover(null);
      }}
      className="sitter-result card-tilt cursor-pointer"
    >
      <article className="sitter-sheet card-face" data-selected={selected || undefined}>
        <span className="card-shine" aria-hidden="true"><span><i /></span></span>
        <div className="sitter-identity">
          {sitter.photoUrl ? (
            <img src={sitter.photoUrl} alt="" loading="lazy" data-shared="portrait" className="sitter-portrait" />
          ) : (
            <span aria-hidden="true" data-shared="portrait" className="sitter-portrait grid place-items-center bg-brand-soft font-semibold text-brand">
              {initialsOf(sitter.publicName)}
            </span>
          )}
          <div className="min-w-0 max-w-full">
            <h2 data-shared="name" className="text-[1.375rem] font-bold leading-tight tracking-tight">
              <button type="button" aria-pressed={selected} onClick={() => onSelect(sitter.id)}
                className="-my-2 inline-flex min-h-11 max-w-full items-center rounded-md text-start focus-visible:outline-ring">
                <bdi>{sitter.publicName}</bdi>
              </button>
            </h2>
            <p data-shared="location" className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden="true" /><bdi>{placeOf(sitter)}</bdi>
            </p>
          </div>
        </div>
        <div className="sitter-details flex min-w-0 flex-col items-start">
          <p data-shared="headline" className="line-clamp-3 text-[15px] leading-[1.5] text-black">{localized(sitter.headline, lng)}</p>
          <div className="sitter-actions">
            <div className="flex min-w-0 flex-col items-start">
              <span data-food={offer} className={cn(
                  "inline-flex max-w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-black",
                  offer === "provided" ? "bg-[#F2CD70]" : offer === "notProvided" ? "bg-[#EAE6DE]" : "bg-[#F2A624]",
                )}>
                <FoodIcon offer={offer} />
                {offer === "unspecified" ? t("search.card.foodUnknown") : t(FOOD_LABEL_KEY[offer])}
              </span>
              <div className="mt-3 flex items-center gap-1.5 text-sm">
                <Star aria-hidden="true" className={cn("size-4", summary ? "fill-[#F2A624] text-[#F2A624]" : "text-muted-foreground")} />
                {summary && <strong aria-label={t("reviews.ratingLabel", {value: summary.average})}>{summary.average.toLocaleString(lng, {minimumFractionDigits: 1})}</strong>}
                <span className="text-xs text-muted-foreground">({t("reviews.count", {count: summary?.count ?? 0})})</span>
              </div>
            </div>
            <Link state={{ resultsKey }} to={{ pathname: `/sitters/${sitter.id}`, search }} onClick={() => onLeave(sitter.id)}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-offset-4 focus-visible:outline-ring">
              {t("search.card.viewProfile")}<span className="sr-only"> — {sitter.publicName}</span>
            </Link>
          </div>
          {unknown && <p className="mt-2 text-sm font-semibold">{unknown}</p>}
          <MatchReasonList className="mt-2" reasons={reasons} />
        </div>
        <div className="sitter-prices cursor-default">
          {services.map(service => {
            const Icon = serviceIcons[service];
            const amount = sitter.rates[service]!;
            return (
              <div key={service} className="sitter-rate" data-service={service}
                data-primary={primary === service || undefined} data-row-rate={primary === service ? amount : undefined}>
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="sr-only">{t(`search.card.${service}`)} </span>
                <span className="tabular-nums">
                  <strong className="font-medium">{formatDZD(amount, lng)}</strong>
                  <span className="text-xs">{service === "walk"
                    ? walkMinutes ? `/${walkMinutes} ${t("admission.duration.minutes")}` : null
                    : `/${t(`search.card.${service}Unit`)}`}</span>
                </span>
              </div>
            );
          })}
        </div>
      </article>
      {showTick && <Tick on={selected} className="start-[calc(100%+6px)] top-[1.625rem]" />}
    </li>
  );
});

export default ExploreRow;
