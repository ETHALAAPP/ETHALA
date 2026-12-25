import { useTranslation } from "react-i18next";

import AnimalPicture from "@/components/illustrations/AnimalPicture";
import type { Conversation, ConversationSide } from "@/data/conversations";
import { associatedCare, type SharedCare } from "@/data/messenger";
import { findSitter, sitterNameFor } from "@/data/repository";
import type { CareType, DateRange, SharedPet } from "@/data/types";
import type { AppLocale } from "@/i18n";
import { cn } from "@/lib/utils";
import type { DemoState } from "@/state/demo/reducer";
import { initialsOf } from "@/utils/format";

/* Who a conversation is with, and what it is about, read from what is
   stored: the sitter's public name and photo, the owner's public name (an
   owner has no public photo, so initials), and the animal of the associated
   care — or, without one, of the conversation's starting brief. */

export type Party = {
  name: string;
  photoUrl: string | null;
  role: "owner" | "sitter";
  /** The sitter's public profile, when there is one to open. */
  sitterId: string | null;
};

export type Topic = {
  pet: SharedPet | null;
  careType: CareType | null;
  dates: DateRange | null;
  care: SharedCare | null;
};

export function otherParty(state: DemoState, conversation: Pick<Conversation, "sitterId" | "ownerName">, side: ConversationSide): Party {
  if (side === "owner") {
    const { sitter } = findSitter(state, conversation.sitterId);
    return { name: sitterNameFor(state, conversation.sitterId), photoUrl: sitter?.photoUrl ?? null, role: "sitter", sitterId: conversation.sitterId };
  }
  return { name: conversation.ownerName, photoUrl: null, role: "owner", sitterId: null };
}

export function topicOf(state: DemoState, conversation: Conversation): Topic {
  const care = associatedCare(state, conversation);
  if (care) {
    const record = care.kind === "request" ? care.request : care.post;
    return { pet: record.pet, careType: record.careType, dates: record.dates, care };
  }
  return { pet: conversation.context.pet, careType: conversation.context.careType, dates: conversation.context.dates, care: null };
}

/** The person, round; the animal in the bottom corner when there is one. */
export function DualAvatar({
  party,
  pet,
  size = "3.25rem",
  className,
}: {
  party: Pick<Party, "name" | "photoUrl">;
  pet?: SharedPet | null;
  size?: string;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cn("convo-avatar", className)} style={{ ["--avatar" as string]: size }}>
      {party.photoUrl ? (
        <img src={party.photoUrl} alt="" draggable={false} className="convo-avatar-face" />
      ) : (
        <span className="convo-avatar-face">{initialsOf(party.name)}</span>
      )}
      {pet && (
        <span className="convo-avatar-pet">
          <AnimalPicture species={pet.species} petId={pet.id} sizes="32px" className="object-cover" />
        </span>
      )}
    </span>
  );
}

/** « Rex · Garde chez le pet-sitter » */
export function useTopicLine(topic: Topic): string {
  const { t } = useTranslation();
  return [topic.pet?.name, topic.careType ? t(`care.${topic.careType}`) : null].filter(Boolean).join(" · ");
}

/* ------------------------------------------------------------- time */

export function timeOf(iso: string, locale: AppLocale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ" : locale, { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** A list's time: the hour today, the weekday this week, else the date. */
export function shortWhen(iso: string, locale: AppLocale, now: Date = new Date()): string {
  const tag = locale === "ar" ? "ar-DZ" : locale;
  const d = new Date(iso);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((start - day) / 86_400_000);
  if (diff <= 0) return timeOf(iso, locale);
  if (diff < 7) return new Intl.DateTimeFormat(tag, { weekday: "short" }).format(d);
  return new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: d.getFullYear() === now.getFullYear() ? undefined : "2-digit" }).format(d);
}

export function fullTimeOf(iso: string, locale: AppLocale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ" : locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** « Aujourd'hui », « Hier », else the date (with the year when not this one). */
export function useDayLabel() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "ar" ? "ar-DZ" : i18n.language;
  return (day: string) => {
    const [y, m, d] = day.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((start.getTime() - date.getTime()) / 86_400_000);
    if (diff === 0) return t("messenger.day.today");
    if (diff === 1) return t("messenger.day.yesterday");
    return new Intl.DateTimeFormat(locale, {
      weekday: diff < 7 ? "long" : undefined,
      day: "numeric",
      month: "long",
      year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
    }).format(date);
  };
}
