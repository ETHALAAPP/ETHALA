import { Check, Clock, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ArrowUturnBackward, CalendarBadgeCheckmark, CalendarBadgeExclamationmark, DocumentBadgeClock, Megaphone, Nosign } from "@/components/icons/symbols";
import { cn } from "@/lib/utils";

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
 * Waiting (a clock) and « Publiée » (a megaphone) are neutral too: an
 * unfinished state is not a warning (palette 2.0). Only an acceptance is
 * green — and it means two people agreed, nothing more.
 */
export type StatusKey =
  | "pending"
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

const STYLES: Record<StatusKey, { className: string; icon: typeof Check }> = {
  pending: { className: "bg-secondary text-muted-foreground", icon: Clock },
  open: { className: "bg-secondary text-muted-foreground", icon: Megaphone },
  accepted: { className: "bg-success-soft text-success", icon: Check },
  declined: { className: "bg-secondary text-muted-foreground", icon: X },
  notRetained: { className: "bg-secondary text-muted-foreground", icon: X },
  withdrawn: { className: "bg-secondary text-muted-foreground", icon: ArrowUturnBackward },
  cancelled: { className: "bg-secondary text-muted-foreground", icon: Nosign },
  expired: { className: "bg-secondary text-muted-foreground", icon: CalendarBadgeExclamationmark },
  /* The owner changed the request after this proposal: neutral, like the
     other ended states — it says what happened, not a fault. */
  outdated: { className: "bg-secondary text-muted-foreground", icon: DocumentBadgeClock },
  done: { className: "bg-success-soft text-success", icon: CalendarBadgeCheckmark },
};

export default function StatusBadge({ status, className }: { status: StatusKey; className?: string }) {
  const { t } = useTranslation();
  const { className: tone, icon: Icon } = STYLES[status];

  return (
    <span className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold", tone, className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}
