import type { ReactNode } from "react";
import { Check, Clock, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { LucideIcon } from "lucide-react";

import { ArrowUturnBackward, CalendarBadgeCheckmark, CalendarBadgeExclamationmark, DocumentBadgeClock, ExclamationmarkCircle, Megaphone, Nosign } from "@/components/icons/symbols";
import { cn } from "@/lib/utils";
import { STATUS_TONE, type StatusTone } from "./status-tone";

/**
 * The status of a request, a published request or a proposal (Nidz 1.7).
 *
 * Each status carries an icon as well as a colour, so the meaning is never
 * transmitted by colour alone (design system §12.2, §25).
 *
 * Declined, withdrawn, not retained, cancelled and past are normal outcomes,
 * not errors, so none of them is destructive red — red is reserved for
 * danger, error and destruction (§12.1). They share the neutral surface and
 * differ by icon and word.
 *
 * Waiting for someone else (a clock) and « Publiée » (a megaphone) are
 * neutral too: an unfinished state is not a warning (palette 2.0). Only what
 * waits for the person looking is amber (« À vous de répondre »), and only an
 * acceptance is green — it means two people agreed, nothing more. The tones
 * are one map (`status-tone.ts`), shared with the team's space.
 */
export type StatusKey =
  | "pending"
  /* Pending, and the answer is this person's: derived for the side that is
     looking (post-status.ts), never stored. */
  | "awaiting"
  | "accepted"
  | "declined"
  | "withdrawn"
  | "cancelled"
  | "expired"
  | "open"
  | "notRetained"
  | "outdated"
  /* ETHALA 1.0: an accepted arrangement the OWNER confirmed took place.
     Derived from `completion`, never stored as a status. */
  | "done";

const STYLES: Record<StatusKey, { tone: StatusTone; icon: LucideIcon }> = {
  pending: { tone: "quiet", icon: Clock },
  awaiting: { tone: "attention", icon: ExclamationmarkCircle },
  open: { tone: "quiet", icon: Megaphone },
  accepted: { tone: "agreed", icon: Check },
  declined: { tone: "quiet", icon: X },
  notRetained: { tone: "quiet", icon: X },
  withdrawn: { tone: "quiet", icon: ArrowUturnBackward },
  cancelled: { tone: "quiet", icon: Nosign },
  expired: { tone: "quiet", icon: CalendarBadgeExclamationmark },
  /* The owner changed the request after this proposal: neutral, like the
     other ended states — it says what happened, not a fault. */
  outdated: { tone: "quiet", icon: DocumentBadgeClock },
  done: { tone: "agreed", icon: CalendarBadgeCheckmark },
};

/** The capsule itself, for a status with its own words (an application's). */
export function StatusCapsule({ tone, icon: Icon, className, children }: { tone: StatusTone; icon: LucideIcon; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex min-h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-caption font-semibold", STATUS_TONE[tone], className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </span>
  );
}

export default function StatusBadge({ status, className }: { status: StatusKey; className?: string }) {
  const { t } = useTranslation();
  const { tone, icon } = STYLES[status];
  return <StatusCapsule tone={tone} icon={icon} className={className}>{t(`status.${status}`)}</StatusCapsule>;
}
