import { memo, type MouseEvent, type ReactNode } from "react";
import PersonPortrait from "@/components/shared/PersonPortrait";
import RatingStar from "@/components/shared/RatingStar";
import { Mappin } from "@/components/icons/symbols";
import { useCardHover } from "@/hooks/use-card-hover";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDemoSelector } from "@/state/demo/context";
import { sitterReviews } from "@/data/repository";
import { summarise, type ReviewSummary } from "@/data/reviews";

import FavoriteButton from "@/components/sitter/FavoriteButton";
import { useFavorite } from "@/hooks/use-favorite";
import { MatchReasonList } from "@/components/sitter/match";
import type { MatchReason, SearchResult } from "@/data/criteria";
import { localized, type CareType } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";

import { FoodBadge, ServiceBadges } from "./SitterBadges";
import { usePlaceLabel } from "./explore-format";
import StackLayers from "./StackLayers";
import { BEHIND } from "./use-sitter-loop";

/** Opening the profile from its card: the parts the two share fly from one to
    the other. Only what follows a link listens to the address, so the card
    itself is not drawn again when it changes. */
function useOpening(id: string, onLeave: (id: string) => void) {
  const navigate = useNavigate();
  const { key: resultsKey } = useLocation();
  const open = (event: MouseEvent, link: HTMLElement, to: { pathname: string; search: string }, state?: Record<string, unknown>) => {
    if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const card = link.closest("article");
    const portrait = card?.querySelector<HTMLElement>(".sitter-portrait");
    const rate = card?.querySelector<HTMLElement>(".sitter-rate");
    onLeave(id);
    navigate(to, {
      state: { resultsKey, ...state, portraitSize: portrait?.offsetWidth, rateWidth: rate?.offsetWidth, rateHeight: rate?.offsetHeight, rateLayout: rate && getComputedStyle(rate).flexDirection },
    });
  };
  return { open, resultsKey };
}

function ProfileLink({ id, search, onLeave, children }: { id: string; search: string; onLeave: (id: string) => void; children: ReactNode }) {
  const { open, resultsKey } = useOpening(id, onLeave);
  const to = { pathname: `/sitters/${id}`, search };
  return (
    <Link state={{ resultsKey }} to={to} onClick={(event) => open(event, event.currentTarget, to)}
      className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-offset-4 focus-visible:outline-ring">
      {children}
    </Link>
  );
}

/** Same shared-element opening as « Voir le profil », landing on the booking step. */
function Prices({ id, onLeave, children }: { id: string; onLeave: (id: string) => void; children: ReactNode }) {
  const { open } = useOpening(id, onLeave);
  return (
    <div className="sitter-prices cursor-default" onClickCapture={(event) => {
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a.sitter-rate");
      if (!link) return;
      const { pathname, search } = new URL(link.href);
      open(event, link, { pathname, search }, { fromRate: true });
    }}>
      {children}
    </div>
  );
}

/** What the card says of the reviews: how many, and their average. */
const sameRating = (a: ReviewSummary | null, b: ReviewSummary | null) => a?.count === b?.count && a?.average === b?.average;

const ExploreRow = memo(function ExploreRow({ result, care, reasons, search, selected, onSelect, onHover, onLeave }: {
  result: SearchResult;
  care: CareType | null;
  reasons: MatchReason[];
  search: string;
  selected: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Before following « Voir le profil »: the Explorer keeps its view. */
  onLeave: (id: string) => void;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const placeOf = usePlaceLabel("card");
  const { sitter, compat } = result;
  const summary = useDemoSelector((state) => summarise(sitterReviews(state, sitter.id)), sameRating);
  const favorite = useFavorite(sitter);
  const hover = useCardHover(() => onHover(null));
  const unknown = compat.level === "unknown" ? t(`compat.owner.unknown.${compat.reason}`) : null;

  return (
    <li
      {...BEHIND}
      data-row-id={sitter.id}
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
          <PersonPortrait shared lazy name={sitter.publicName} photoUrl={sitter.photoUrl} className="sitter-portrait" />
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
            <ProfileLink id={sitter.id} search={search} onLeave={onLeave}>
              {t("search.card.viewProfile")}<span className="sr-only"> — {sitter.publicName}</span>
            </ProfileLink>
          </div>
          {unknown && <p className="mt-2 text-sm font-semibold">{unknown}</p>}
          <MatchReasonList className="mt-2" reasons={reasons} />
          {favorite?.feedback}
        </div>
        <Prices id={sitter.id} onLeave={onLeave}>
          <ServiceBadges sitter={sitter} care={care} search={search} />
        </Prices>
        {favorite && <FavoriteButton favorite={favorite} />}
      </article>
      <StackLayers />
    </li>
  );
});

export default ExploreRow;
