import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CalendarClock, CircleX, HandHeart, type LucideIcon } from "lucide-react";

import { Bell, BubbleLeft, CheckmarkCircle, Megaphone, QuestionmarkBubble, TrayAndArrowDown } from "@/components/icons/symbols";
import { REGISTER_ROW } from "@/components/shared/register";
import type { LocalNotification } from "@/data/notifications";
import { useAppLocale } from "@/hooks/use-locale";
import EmptyState from "@/components/shared/EmptyState";
import { cn } from "@/lib/utils";
import { isolate } from "@/utils/format";
import { formatDate, formatRelativeTime } from "@/utils/dates";

const NOTIFICATION_ICON: Record<LocalNotification["kind"], LucideIcon> = {
  message: BubbleLeft,
  question: QuestionmarkBubble,
  incoming: TrayAndArrowDown,
  decision: CheckmarkCircle,
  proposal: HandHeart,
  proposalDecision: CheckmarkCircle,
  cancelled: CircleX,
  reminder: CalendarClock,
  opportunities: Megaphone,
};

/**
 * The rows of the bell's panel (navigation 2026; they lived in Messages ›
 * Notifications before). Each row leads where the notification is about;
 * the panel closes as the page changes. Read-only: looking is what marks
 * them seen, and the panel does that, not the rows.
 */
export default function NotificationList({ items, page = false, action }: { items: LocalNotification[]; page?: boolean; action?: ReactNode }) {
  const { t } = useTranslation();
  const lng = useAppLocale();

  if (items.length === 0) {
    return (
      <EmptyState page={page} icon={Bell} title={t("notifications.empty.title")} body={t("notifications.empty.body")} action={action} />
    );
  }

  return (
    <ul role="list" className="divide-y divide-border">
      {items.map((n) => {
        const Icon = n.tone === "positive" ? CheckmarkCircle : n.tone === "ended" ? CircleX : NOTIFICATION_ICON[n.kind];
        /* People's and animals' names are isolated: a Latin name inside an
           Arabic sentence (or the reverse) keeps its own direction and never
           reorders the words around it. */
        const named = Object.fromEntries(
          Object.entries(n.text.values).map(([k, v]) => [k, typeof v === "string" && (k === "name" || k === "pet") ? isolate(v) : v]),
        );
        const values = n.kind === "reminder" ? { ...named, date: formatDate(String(n.text.values.date), lng) } : named;
        return (
          <li key={n.id}>
            <Link to={n.to} className={cn(REGISTER_ROW, "justify-start")}>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  n.tone === "positive" ? "bg-success-soft text-success" : n.tone === "ended" ? "bg-secondary text-muted-foreground" : "bg-primary-soft text-primary",
                )}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-ui font-medium text-foreground">{t(n.text.key, values)}</span>
                <span className="mt-0.5 block text-caption text-muted-foreground">
                  {n.kind === "opportunities" || n.kind === "reminder" ? t("notifications.today") : formatRelativeTime(n.at, lng)}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
