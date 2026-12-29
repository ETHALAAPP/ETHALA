import { serviceLabel } from "@/data/rates";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CalendarDays, Link2 } from "lucide-react";

import { proposalStatusKey, requestStatusKey } from "@/components/posts/post-status";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import StatusBadge, { type StatusKey } from "@/components/shared/StatusBadge";
import type { CareRef, ConversationSide } from "@/data/conversations";
import { sameRef, type SharedCare } from "@/data/messenger";
import { postPath } from "@/data/navigation";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDateRange } from "@/utils/dates";
import type { Topic } from "./people";

/* The care a conversation is about (Smart Care Context). Its status is the
   request's REAL one, read live: for a published request, the status of this
   sitter's proposal on it — what binds these two people. */

export function careStatusKey(item: SharedCare, side?: ConversationSide): StatusKey {
  return item.kind === "request" ? requestStatusKey(item.request, side) : proposalStatusKey(item.proposal, item.post, side);
}

/** Where a request's details are, from the side looking at it. */
export function careHref(item: SharedCare, side: ConversationSide): string {
  if (item.kind === "post") return postPath(side, item.post.id);
  return side === "owner"
    ? `/owner/requests/${encodeURIComponent(item.request.id)}`
    : `/sitter/requests?open=${encodeURIComponent(`request:${item.request.id}`)}`;
}

/** Under the conversation's head: the associated care, or the brief the
    conversation started from, or an offer to associate one. */
export function CareStrip({
  topic,
  side,
  canAssociate,
  onAssociate,
  className,
}: {
  topic: Topic;
  side: ConversationSide;
  /** Requests the two share exist, and none is associated yet. */
  canAssociate: boolean;
  onAssociate: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { care, pet } = topic;

  if (care) {
    const record = care.kind === "request" ? care.request : care.post;
    return (
      <section aria-label={t("messenger.care.title")} className={cn("care-strip", className)}>
        <AnimalPicture species={record.pet.species} petId={record.pet.id} sizes="56px" className="size-portrait-note shrink-0 rounded-[16%]" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
            <bdi>{record.pet.name}</bdi>
            <span aria-hidden="true"> · </span>
            {t(serviceLabel(record.careType, side))}
          </p>
          <p className="truncate text-caption text-muted-foreground">
            <bdi>{formatDateRange(record.dates, lng)}</bdi>
          </p>
        </div>
        <StatusBadge status={careStatusKey(care, side)} className="max-sm:hidden" />
        <Link
          to={careHref(care, side)}
          className="tap-44 inline-flex min-h-9 shrink-0 items-center rounded-full bg-card px-3.5 text-sm font-semibold text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))] hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t("messenger.care.details")}
        </Link>
      </section>
    );
  }

  if (pet || topic.careType || topic.dates) {
    return (
      <section aria-label={t("messages.thread.contextTitle")} className={cn("care-strip", className)}>
        {pet ? (
          <AnimalPicture species={pet.species} petId={pet.id} sizes="56px" className="size-portrait-note shrink-0 rounded-[16%]" />
        ) : (
          <span aria-hidden="true" className="size-portrait-note shrink-0 rounded-[16%] bg-card" />
        )}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
            {[pet?.name, topic.careType ? t(serviceLabel(topic.careType, side)) : null].filter(Boolean).join(" · ") || t("messages.thread.contextNone")}
          </p>
          {/* The note is there whole, or not at all: what does not fit goes to a
              second line, which is not drawn (and still read aloud). */}
          <p className="flex h-[1lh] flex-wrap items-center gap-x-1 overflow-hidden text-caption text-muted-foreground">
            {topic.dates && (
              <>
                <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
                <bdi className="shrink-0">{formatDateRange(topic.dates, lng)}</bdi>
              </>
            )}
            <span className={cn("max-w-full truncate", topic.dates && "max-sm:sr-only")}>
              {topic.dates && <span aria-hidden="true">· </span>}
              {t("messages.thread.contextNote")}
            </span>
          </p>
        </div>
        {canAssociate && <AssociateButton onClick={onAssociate} />}
      </section>
    );
  }

  if (canAssociate) {
    return (
      <section aria-label={t("messenger.care.title")} className={cn("care-strip", className)}>
        <p className="min-w-0 flex-1 px-1 text-sm text-muted-foreground">{t("messenger.care.none")}</p>
        <AssociateButton onClick={onAssociate} />
      </section>
    );
  }
  return null;
}

function AssociateButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t("messenger.care.associate")}
      className="tap-44 inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-semibold text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))] hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Link2 className="size-4" aria-hidden="true" />
      {/* On a phone the animal and the dates come first: one word is enough. */}
      <span className="max-[359.98px]:hidden sm:hidden">{t("messenger.care.associateShort")}</span>
      <span className="max-sm:hidden">{t("messenger.care.associate")}</span>
    </button>
  );
}

/** A row for one shared request, as a choice or as a link. */
export function CareOption({ item, side, selected, onSelect }: { item: SharedCare; side: ConversationSide; selected?: boolean; onSelect?: () => void }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const record = item.kind === "request" ? item.request : item.post;
  const body = (
    <>
      <AnimalPicture species={record.pet.species} petId={record.pet.id} sizes="56px" className="size-portrait-note shrink-0 rounded-[16%]" />
      <span className="min-w-0 flex-1 text-start">
        <span className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
          <bdi>{record.pet.name}</bdi> · {t(serviceLabel(record.careType, side))}
        </span>
        <span className="block text-caption text-muted-foreground">
          {t(item.kind === "request" ? "messenger.share.direct" : "messenger.share.post")} · <bdi>{formatDateRange(record.dates, lng)}</bdi>
        </span>
      </span>
      <StatusBadge status={careStatusKey(item, side)} className="px-2.5" />
    </>
  );
  const row = "flex w-full min-h-14 items-center gap-3 rounded-2xl px-2.5 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  if (onSelect) {
    return (
      <button
        type="button"
        role={selected === undefined ? "menuitem" : "radio"}
        aria-checked={selected === undefined ? undefined : selected}
        onClick={onSelect} className={cn(row, "hover:bg-secondary", selected && "bg-primary-soft hover:bg-primary-soft")}>
        {body}
      </button>
    );
  }
  return (
    <Link to={careHref(item, side)} className={cn(row, "hover:bg-secondary")}>
      {body}
    </Link>
  );
}

/** Choosing the associated care among the requests the two share — or none. */
export function CarePicker({
  items,
  side,
  value,
  onChange,
}: {
  items: SharedCare[];
  side: ConversationSide;
  value: CareRef | null;
  onChange: (ref: CareRef | null) => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t("messenger.care.choose")} className="grid grid-cols-1 gap-1">
      {items.map((item) => (
        <CareOption key={`${item.ref.kind}:${item.ref.id}`} item={item} side={side} selected={sameRef(item.ref, value)} onSelect={() => onChange(item.ref)} />
      ))}
      <button
        type="button"
        role="radio"
        aria-checked={value === null}
        onClick={() => onChange(null)}
        className={cn(
          "flex min-h-12 w-full items-center rounded-2xl px-3 text-start text-sm font-medium text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          value === null && "bg-primary-soft hover:bg-primary-soft",
        )}
      >
        {t("messenger.care.noneOption")}
      </button>
    </div>
  );
}
