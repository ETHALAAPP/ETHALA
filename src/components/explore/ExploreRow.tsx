import { forwardRef } from "react";
import RatingStar from "@/components/shared/RatingStar";
import { Mappin } from "@/components/icons/symbols";
import { useCardHover } from "@/hooks/use-card-hover";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDemo } from "@/state/demo/context";
import { sitterReviews } from "@/data/repository";
import { summarise } from "@/data/reviews";

import FavoriteButton from "@/components/sitter/FavoriteButton";
import { useFavorite } from "@/hooks/use-favorite";
import { MatchReasonList } from "@/components/sitter/match";
import type { MatchReason, SearchResult } from "@/data/criteria";
import { localized, type CareType } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";

import { FoodBadge, ServiceBadges } from "./SitterBadges";
import { initialsOf, usePlaceLabel } from "./explore-format";



const ExploreRow = forwardRef<HTMLLIElement, {
  result: SearchResult;
  care: CareType | null;
  reasons: MatchReason[];
  search: string;
  selected: boolean;
  hot: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Before following « Voir le profil »: the Explorer keeps its view. */
  onLeave: (id: string) => void;
}>(function ExploreRow({ result, care, reasons, search, selected, hot, onSelect, onHover, onLeave }, ref) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const placeOf = usePlaceLabel("card");
  const navigate = useNavigate();
  const { key: resultsKey } = useLocation();
  const { sitter, compat } = result;
  const { state } = useDemo();
  const summary = summarise(sitterReviews(state, sitter.id));
  const favorite = useFavorite(sitter);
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
            <span aria-hidden="true" data-shared="portrait" className="sitter-portrait grid place-items-center bg-primary-soft font-semibold text-primary">
              {initialsOf(sitter.publicName)}
            </span>
          )}
          <div className="min-w-0 max-w-full">
            <h2 data-shared="name" className="text-title font-semibold">
              <button type="button" aria-pressed={selected} onClick={() => onSelect(sitter.id)}
                className="-my-2 inline-flex min-h-11 max-w-full items-center rounded-md text-start focus-visible:outline-ring">
                <bdi>{sitter.publicName}</bdi>
              </button>
            </h2>
            <p data-shared="location" className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <Mappin className="size-4 shrink-0" aria-hidden="true" /><bdi>{placeOf(sitter)}</bdi>
            </p>
          </div>
        </div>
        <div className="sitter-details flex min-w-0 flex-col items-start">
          <p data-shared="headline" className="line-clamp-3 text-[15px] leading-[1.5] text-foreground"><bdi>{localized(sitter.headline, lng)}</bdi></p>
          <div className="sitter-actions">
            <div className="flex min-w-0 flex-col items-start">
              <FoodBadge sitter={sitter} />
              <div className="mt-3 flex items-center gap-1.5 text-sm">
                <RatingStar filled={Boolean(summary)} className="size-4" />
                {summary && <strong aria-label={t("reviews.ratingLabel", {value: summary.average})}>{summary.average.toLocaleString(lng, {minimumFractionDigits: 1})}</strong>}
                <span className="text-caption text-muted-foreground">({t("reviews.count", {count: summary?.count ?? 0})})</span>
              </div>
            </div>
            <Link state={{ resultsKey }} to={{ pathname: `/sitters/${sitter.id}`, search }} onClick={event => {
                if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                event.preventDefault();
                const card = event.currentTarget.closest("article");
                const portrait = card?.querySelector<HTMLElement>(".sitter-portrait");
                const rate = card?.querySelector<HTMLElement>(".sitter-rate");
                onLeave(sitter.id);
                navigate({ pathname: `/sitters/${sitter.id}`, search }, {
                  state: { resultsKey, portraitSize: portrait?.offsetWidth, rateWidth: rate?.offsetWidth, rateHeight: rate?.offsetHeight, rateLayout: rate && getComputedStyle(rate).flexDirection },
                });
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-offset-4 focus-visible:outline-ring">
              {t("search.card.viewProfile")}<span className="sr-only"> — {sitter.publicName}</span>
            </Link>
          </div>
          {unknown && <p className="mt-2 text-sm font-semibold">{unknown}</p>}
          <MatchReasonList className="mt-2" reasons={reasons} />
          {favorite?.feedback}
        </div>
        <div className="sitter-prices cursor-default" onClickCapture={event => {
            // Same shared-element opening as « Voir le profil », landing on the booking step.
            const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a.sitter-rate");
            if (!link || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            const card = link.closest("article");
            const portrait = card?.querySelector<HTMLElement>(".sitter-portrait");
            const rate = card?.querySelector<HTMLElement>(".sitter-rate");
            const url = new URL(link.href);
            onLeave(sitter.id);
            navigate({ pathname: url.pathname, search: url.search }, {
              state: { resultsKey, fromRate: true, portraitSize: portrait?.offsetWidth, rateWidth: rate?.offsetWidth, rateHeight: rate?.offsetHeight, rateLayout: rate && getComputedStyle(rate).flexDirection },
            });
          }}>
          <ServiceBadges sitter={sitter} care={care} search={search} />
        </div>
        {favorite && <FavoriteButton favorite={favorite} />}
      </article>
    </li>
  );
});

export default ExploreRow;
