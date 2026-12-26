import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PageHead, usePaneActive } from "@/components/layout/deck/pane";
import { SlidersHorizontal } from "lucide-react";

import NotificationList from "@/components/notifications/NotificationList";
import { LIST_GROUP } from "@/components/shared/register";
import { Button } from "@/components/ui/button";
import { notificationsFor } from "@/data/notifications";
import { markNotificationsSeen } from "@/lib/notifications-seen";
import { useDemo } from "@/state/demo/context";

const PREFERENCES = "/settings/notifications";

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

  /* What appears here is chosen under the list, where the wish for it comes. */
  const choose = (
    <Button asChild variant="surface">
      <Link to={PREFERENCES}>
        <SlidersHorizontal className="size-5" aria-hidden="true" />
        {t("notifications.preferences")}
      </Link>
    </Button>
  );

  return (
    <div className="container pb-10 pt-3 md:pb-16 md:pt-6">
      <PageHead>
        <title>
          {t("common.appName")} — {t("notifications.title")}
        </title>
        <meta name="robots" content="noindex" />
      </PageHead>
      <div className="mx-auto max-w-[720px]">
        <div className="items-center justify-between gap-3 md:mb-4 md:flex">
          {/* On a phone the bar names this screen, as it does every tab. */}
          <h1 className="text-h1 font-semibold text-foreground max-md:sr-only">{t("notifications.title")}</h1>
          <Button asChild variant="surface" size="icon" className="max-md:hidden">
            <Link to={PREFERENCES} aria-label={t("notifications.preferences")} title={t("notifications.preferences")}>
              <SlidersHorizontal className="size-5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
        {items.length ? (
          <>
            <div className={LIST_GROUP}><NotificationList items={items} /></div>
            <div className="mt-5 flex justify-center md:hidden">{choose}</div>
          </>
        ) : (
          <NotificationList items={items} page action={<span className="md:hidden">{choose}</span>} />
        )}
      </div>
    </div>
  );
}
