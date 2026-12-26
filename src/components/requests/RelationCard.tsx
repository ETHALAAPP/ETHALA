import { useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Check, Clock, Minus, Trash2, UserRound } from "lucide-react";

import { BubbleLeft, CalendarBadgeCheckmark, Magnifyingglass, Mappin } from "@/components/icons/symbols";
import { CARE_ICON } from "@/components/icons/domain-icons";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import { KindTag } from "@/components/posts/post-ui";
import StatusBadge, { type StatusKey } from "@/components/shared/StatusBadge";
import SwipeRow from "@/components/shared/SwipeRow";
import { Button } from "@/components/ui/button";
import type { CareType, DateRange, PetCategory } from "@/data/types";
import { CARE_UNIT_KEY } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDateRange } from "@/utils/dates";
import { formatDZD, initialsOf } from "@/utils/format";
import RequestCardLink from "./RequestCardLink";
import "./requests-hub.css";

/* ---------------------------------------------------------------------------
   RELATIONSHIP CARDS (Demandes redesign). A request is a relation between an
   animal and a person: the card draws the two, and between them a link
   whose line says the relation's real state — dashed while it waits, solid
   once agreed, broken once it ended. The same composition opens the detail
   (`RelationHero`), so a card and its request read as one object.

   The other side is whoever is really there: a sitter or an owner by name,
   and for a published request nobody yet (the search), the sitters who
   proposed (their real count), or the one chosen. Never a fictional person.
   ------------------------------------------------------------------------ */

export type Person = { id?: string; name: string; photoUrl?: string | null };

export type Counterpart =
  | ({ type: "person"; role: string } & Person)
  | { type: "search" }
  | { type: "crowd"; people: Person[]; count: number };

export type RelationPet = { name: string; species: PetCategory; id: string | null };

export type LinkState = "waiting" | "agreed" | "done" | "ended";

export function linkStateOf(status: StatusKey): LinkState {
  if (status === "pending" || status === "awaiting" || status === "open") return "waiting";
  if (status === "accepted") return "agreed";
  if (status === "done") return "done";
  return "ended";
}

const KNOT: Record<LinkState, typeof Check> = { waiting: Clock, agreed: Check, done: CalendarBadgeCheckmark, ended: Minus };

/** The line between the two portraits, and the knot that names its state. */
export function RelationLink({ status, className }: { status: StatusKey; className?: string }) {
  const state = linkStateOf(status);
  const Knot = KNOT[state];
  return (
    <span aria-hidden="true" data-state={state} className={cn("relation-link", className)}>
      <span className="relation-knot">
        <Knot className="size-3.5" strokeWidth={2.5} />
      </span>
    </span>
  );
}

export function PersonPortrait({ person, className }: { person: Person; className?: string }) {
  return person.photoUrl ? (
    <img src={person.photoUrl} alt="" draggable={false} className={cn("relation-portrait rounded-full object-cover", className)} />
  ) : (
    <span aria-hidden="true" className={cn("relation-portrait flex items-center justify-center rounded-full bg-primary-soft font-semibold text-primary", className)}>
      {initialsOf(person.name)}
    </span>
  );
}

function PetSide({ pet, hero, caption }: { pet: RelationPet; hero?: boolean; caption?: ReactNode }) {
  const Name = hero ? "h1" : "span";
  return (
    <span className="relation-party">
      <AnimalPicture
        species={pet.species}
        petId={pet.id}
        className="relation-portrait shrink-0 rounded-[16%]"
        sizes={hero ? "144px" : "96px"}
        eager={hero}
      />
      <Name className="relation-name">
        <bdi>{pet.name}</bdi>
      </Name>
      {caption && <span className="relation-caption">{caption}</span>}
    </span>
  );
}

function OtherSide({ other, caption }: { other: Counterpart; caption?: ReactNode }) {
  const { t } = useTranslation();
  if (other.type === "search") {
    return (
      <span className="relation-party">
        <span aria-hidden="true" className="relation-portrait relation-searching flex items-center justify-center rounded-full">
          <Magnifyingglass className="size-5" />
        </span>
        <span className="relation-name font-medium text-muted-foreground">{t("requestsHub.card.searching")}</span>
      </span>
    );
  }
  if (other.type === "crowd") {
    const shown = other.people.slice(0, 3);
    return (
      <span className="relation-party">
        <span className="relation-crowd" aria-hidden="true">
          {shown.map((person, i) => (
            <PersonPortrait key={person.id ?? i} person={person} className="relation-crowd-face" />
          ))}
        </span>
        <span className="relation-name">{t("requestsHub.card.proposals", { count: other.count })}</span>
      </span>
    );
  }
  return (
    <span className="relation-party">
      <PersonPortrait person={other} />
      <span className="relation-name">
        <bdi>{other.name}</bdi>
      </span>
      <span className="relation-caption">{caption ?? other.role}</span>
    </span>
  );
}

/** The two parties and the link between them. */
function RelationRow({ pet, other, status, hero, petCaption, otherCaption }: {
  pet: RelationPet;
  other: Counterpart;
  status: StatusKey;
  hero?: boolean;
  petCaption?: ReactNode;
  otherCaption?: ReactNode;
}) {
  return (
    <span className="relation-row" data-hero={hero ? "" : undefined}>
      <PetSide pet={pet} hero={hero} caption={petCaption} />
      <RelationLink status={status} />
      <OtherSide other={other} caption={otherCaption} />
    </span>
  );
}

export type RelationCardProps = {
  /** `data-request-card`: what the card → detail motion grows from. */
  card: string;
  to: string;
  status: StatusKey;
  kind: "direct" | "post" | "proposal";
  pet: RelationPet;
  other: Counterpart;
  careType: CareType;
  dates: DateRange;
  /** Something the person should notice: a question waiting, a simulation. */
  note?: ReactNode;
  replace?: boolean;
  /** A control beside the card, never inside its link — the History's bin. */
  removal?: ReactNode;
};

export function RelationCard({ card, to, status, kind, pet, other, careType, dates, note, replace, removal }: RelationCardProps) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const CareIcon = CARE_ICON[careType];
  const cell = useRef<HTMLLIElement>(null);
  /* A swipe reaches the bin already on the card: same question, same hold. */
  const swipe = removal
    ? { label: t("requestsHub.history.swipe"), icon: Trash2, tone: "destructive" as const, onAction: () => cell.current?.querySelector<HTMLElement>(".relation-remove")?.click() }
    : null;
  return (
    <li ref={cell} className="relation-cell" data-removable={removal ? "" : undefined}>
      <SwipeRow action={swipe} className="flex-1">
      <RequestCardLink card={card} to={to} replace={replace} className="relation-card surface surface-press">
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <StatusBadge status={status} />
          <KindTag kind={kind} />
        </span>
        <RelationRow pet={pet} other={other} status={status} />
        <span className="relation-foot">
          <CareIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">
            {t(`care.${careType}`)}
            <span aria-hidden="true"> · </span>
            <bdi>{formatDateRange(dates, lng)}</bdi>
          </span>
        </span>
        {note && <span className="relation-note">{note}</span>}
      </RequestCardLink>
      {removal}
      </SwipeRow>
    </li>
  );
}

/**
 * The head of a request's detail: the card's composition, larger — the
 * animal (its name is the page's heading), the link, the other side — with
 * the type, the status, the rate shown when it was made, and the existing
 * ways to reach a sitter.
 */
export function RelationHero({
  status,
  kind,
  pet,
  petCaption,
  other,
  place,
  rate,
  rateNote,
  sitterId,
  children,
}: {
  status: StatusKey;
  kind: "direct" | "post";
  pet: RelationPet;
  petCaption?: ReactNode;
  other: Counterpart;
  /** The other person's area, when known. */
  place?: string | null;
  rate?: { amount: number; careType: CareType } | null;
  rateNote?: boolean;
  /** A sitter with a public profile: « Profil » and « Écrire ». */
  sitterId?: string | null;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  return (
    <header data-tracking-header="" className="relation-hero">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
        <StatusBadge status={status} />
        <KindTag kind={kind} />
      </div>
      <RelationRow
        hero
        pet={pet}
        other={other}
        status={status}
        petCaption={petCaption}
        otherCaption={
          other.type === "person" && place ? (
            <span className="inline-flex items-start justify-center gap-1">
              <Mappin className="mt-[0.1875rem] size-3.5 shrink-0" aria-hidden="true" />
              <bdi className="min-w-0 break-words">{place}</bdi>
            </span>
          ) : undefined
        }
      />
      {rate && (
        <div className="text-center">
          <p>
            <span className="text-ui font-semibold tabular-nums text-foreground">{formatDZD(rate.amount, lng)}</span>
            <span className="text-sm text-muted-foreground"> / {t(CARE_UNIT_KEY[rate.careType])}</span>
          </p>
          {/* Under the price it explains. */}
          {rateNote && <p className="mt-0.5 text-caption text-muted-foreground">{t("tracking.rateNote")}</p>}
        </div>
      )}
      {children}
      {sitterId && (
        <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-2">
          <Button asChild variant="outline">
            <Link to={`/sitters/${encodeURIComponent(sitterId)}`}>
              <UserRound aria-hidden="true" />
              {t("tracking.profile")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={`/messages/to/${encodeURIComponent(sitterId)}`}>
              <BubbleLeft aria-hidden="true" />
              {t("tracking.message")}
            </Link>
          </Button>
        </div>
      )}
    </header>
  );
}
