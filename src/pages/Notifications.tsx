import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PageHead, usePaneActive } from "@/components/layout/deck/pane";
import { SlidersHorizontal } from "lucide-react";

import NotificationList from "@/components/notifications/NotificationList";
import { LIST_GROUP } from "@/components/shared/register";
import { notificationsFor } from "@/data/notifications";
import { markNotificationsSeen } from "@/lib/notifications-seen";
import { useDemo } from "@/state/demo/context";

/**
 * NOTIFICATIONS (navigation 2026) — the phone's tab between Messages and
 * Compte. The same list as the desktop bell's panel (`NotificationList`),
 * from the same data, as a screen of its own; reached from the bar, it moves
 * like every other tab. Conversations are not here: Messages counts them.
 * Looking is checking: what is listed is marked seen and the tab's count
 * clears; the rows stay.
 */
export default function Notifications() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const side = state.activeWorkspace;
  const items = useMemo(() => notificationsFor(state, side).filter((n) => n.kind !== "message"), [state, side]);

  /* Laid out beside the page being read, it has not been looked at yet. */
  const active = usePaneActive();
  useEffect(() => {
    if (active) markNotificationsSeen(side, items);
  }, [active, side, items]);

  return (
    <div className="container pb-10 pt-3 md:pb-16 md:pt-8">
      <PageHead>
        <title>
          {t("common.appName")} — {t("notifications.title")}
        </title>
        <meta name="robots" content="noindex" />
      </PageHead>
      <div className="mx-auto max-w-[720px]">
        <div className="mb-3 flex items-center justify-between gap-3 px-1">
          <h1 className="text-title font-semibold text-foreground">{t("notifications.title")}</h1>
          <Link
            to="/settings/notifications"
            title={t("notifications.preferences")}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-pill transition-[transform,background-color] duration-150 ease-out hover:bg-secondary active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <SlidersHorizontal className="size-5" aria-hidden="true" />
            <span className="sr-only">{t("notifications.preferences")}</span>
          </Link>
        </div>
        {items.length ? (
          <div className={LIST_GROUP}><NotificationList items={items} /></div>
        ) : <NotificationList items={items} page />}
      </div>
    </div>
  );
}
