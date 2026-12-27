import { memo } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, CircleSlash } from "lucide-react";

import StackLayers from "@/components/explore/StackLayers";
import { BEHIND } from "@/components/explore/use-sitter-loop";
import Unbroken from "@/components/shared/Unbroken";
import { Mappin, Pawprint } from "@/components/icons/symbols";
import { CARE_ICON } from "@/components/icons/domain-icons";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import { ageText, categoryText } from "@/components/request/pet-facts";
import { VaccinationLines } from "@/components/health/VaccinationStatus";
import RequestCardLink from "@/components/requests/RequestCardLink";
import { placeName } from "@/data/algeria";
import type { FeedEntry } from "@/data/feed";
import { kindLabel } from "@/data/pets";
import type { Proposal } from "@/data/publications";
import { useCardHover } from "@/hooks/use-card-hover";
import { useAppLocale } from "@/hooks/use-locale";
import { formatDateRange } from "@/utils/dates";

import { CompatLine } from "./post-ui";
import { useNeedsText } from "./post-status";
import "@/components/explore/explore-row.css";
import "@/components/owner/animal-stack.css";

/** Already said by the vaccination line of the same card. */
const ON_VACCINATION_LINE = ["rabiesUnknown", "rabiesOverdue"];

/**
 * A published request in the sitter's card loop (ETHALA 1.6) — the owner
 * Explorer's snap card, read for an animal: its picture and who it is, the
 * owner's words about its needs, what fits the sitter's profile, and the
 * service and dates where a sitter card carries its rates. The name selects
 * the card (and its pin on the map); « Voir la demande » opens it.
 */
const PostSnapCard = memo(function PostSnapCard({ entry, to, undeclared, proposal, selected, hot, onSelect, onHover, onLeave }: {
  entry: FeedEntry;
  to: string;
  /** No animal declared: nothing can be said to fit. */
  undeclared: boolean;
  proposal: Proposal | null;
  selected: boolean;
  hot: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Before following « Voir la demande »: the feed keeps its card. */
  onLeave: (id: string) => void;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { post, compat, outside } = entry;
  const hover = useCardHover(() => onHover(null));
  const needs = useNeedsText(post);
  const CareIcon = CARE_ICON[post.careType];
  const area = placeName({ wilayaCode: post.wilayaCode, communeCode: post.communeCode }, lng);
  const who = [categoryText(post.pet, t), kindLabel(post.pet, lng), ageText(post.pet, t)].filter(Boolean).join(" · ");

  return (
    <li
      {...BEHIND}
      data-row-id={post.id}
      data-hot={hot ? "" : undefined}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a, button")) onSelect(post.id);
      }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(post.id)}
      {...hover}
      onFocus={() => onHover(post.id)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onHover(null);
      }}
      className="sitter-result card-tilt cursor-pointer"
    >
      <article className="sitter-sheet animal-card post-card card-face" data-selected={selected || undefined}>
        <span className="card-shine" aria-hidden="true"><span><i /></span></span>
        <div className="sitter-identity">
          <AnimalPicture species={post.pet.species} photoUrl={post.pet.photoUrl} petId={post.petId} className="sitter-portrait" sizes="168px" />
          <div className="min-w-0">
            <h2 className="text-title font-semibold">
              <button type="button" aria-pressed={selected} onClick={() => onSelect(post.id)}
                className="-my-2 min-h-11 min-w-11 max-w-full rounded-md text-start focus-visible:outline-ring">
                <bdi className="line-clamp-2">{post.pet.name}</bdi>
              </button>
            </h2>
            <p className="mt-1 flex items-start gap-1 text-sm text-muted-foreground">
              <Pawprint className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><bdi className="line-clamp-4">{who}</bdi>
            </p>
            {area && (
              <p className="mt-1 flex items-start gap-1 text-sm text-muted-foreground">
                <Mappin className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><bdi className="line-clamp-2">{area}</bdi>
              </p>
            )}
          </div>
        </div>
        <div className="sitter-details min-w-0">
          <p dir="auto" className="line-clamp-3 min-w-0 text-[15px] leading-[1.5] text-foreground">{needs.text.replace("\n", " — ")}</p>
          <div className="sitter-actions">
            <VaccinationLines pet={post.pet} className="post-health" />
            <div className="post-notes">
              {!undeclared && <CompatLine compat={compat} omit={ON_VACCINATION_LINE} />}
              {/* The animal fits; what does not is said with the same mark. */}
              {!undeclared && outside && outside !== "animal" && (
                <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                  <CircleSlash className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{t(`feed.outside.${outside}`)}</span>
                </p>
              )}
              {proposal && <p className="text-sm font-semibold text-primary">{t(`feed.proposal.${proposal.status}`)}</p>}
            </div>
            <p className="post-source text-caption font-medium text-muted-foreground">{t(post.isDemoFixture ? "posts.example" : "feed.yours")}</p>
            <RequestCardLink card={`feed-${post.id}`} to={to} onClick={() => onLeave(post.id)}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-offset-4 focus-visible:outline-ring">
              {t("map.openRequest")}<span className="sr-only"> — {post.pet.name}</span>
            </RequestCardLink>
          </div>
        </div>
        <div className="sitter-prices">
          <span className="sitter-rate"><CareIcon className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="line-clamp-3"><Unbroken>{t(`care.${post.careType}`)}</Unbroken></span>
          </span>
          <span className="sitter-rate"><CalendarDays className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <bdi className="line-clamp-3">{formatDateRange(post.dates, lng)}</bdi>
          </span>
        </div>
      </article>
      <StackLayers />
    </li>
  );
});

export default PostSnapCard;
