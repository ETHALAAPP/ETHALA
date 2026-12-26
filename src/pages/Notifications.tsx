import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";
import { PageHead, usePaneActive } from "@/components/layout/deck/pane";
import { SlidersHorizontal } from "lucide-react";

import NotificationList from "@/components/notifications/NotificationList";
import { LIST_GROUP } from "@/components/shared/register";
import { Button } from "@/components/ui/button";
import { afterSignInPath } from "@/data/navigation";
import { notificationsFor } from "@/data/notifications";
import { useMediaQuery } from "@/hooks/use-mobile";
import { requestNotificationPanel } from "@/lib/notification-panel";
import { markNotificationsSeen } from "@/lib/notifications-seen";
import { useDemo } from "@/state/demo/context";

const PREFERENCES = "/settings/notifications";

/**
 * NOTIFICATIONS (navigation 2026) — the phone's tab between Messages and
 * Compte. The same list as the desktop bell's panel (`NotificationList`),
 * from the same data, as a screen of its own; reached from the bar, it moves
 * like every other tab. From 768px there is no such page: its address opens
 * the bell's panel on the space's home. Conversations are not here: Messages counts them.
 * Looking is checking: what is listed is marked seen and the tab's count
 * clears; the rows stay.
 */
export default function Notifications() {
  const bell = useMediaQuery("(min-width: 768px)");
  const active = usePaneActive();
  if (bell) return active ? <ToTheBell /> : null;
  return <NotificationsTab active={active} />;
}

function ToTheBell() {
  const { state } = useDemo();
  useEffect(() => requestNotificationPanel(), []);
  return <Navigate to={afterSignInPath(state)} replace />;
}

function NotificationsTab({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const side = state.activeWorkspace;
  const items = useMemo(() => notificationsFor(state, side).filter((n) => n.kind !== "message"), [state, side]);

  /* Laid out beside the page being read, it has not been looked at yet. */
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
    <div className="container pb-10 pt-3">
      <PageHead>
        <title>
          {t("common.appName")} — {t("notifications.title")}
        </title>
        <meta name="robots" content="noindex" />
      </PageHead>
      <div className="mx-auto max-w-[720px]">
        {/* The bar names this screen, as it does every tab. */}
        <h1 className="sr-only">{t("notifications.title")}</h1>
        {items.length ? (
          <>
            <div className={LIST_GROUP}><NotificationList items={items} /></div>
            <div className="mt-5 flex justify-center">{choose}</div>
          </>
        ) : (
          <NotificationList items={items} page action={choose} />
        )}
      </div>
    </div>
  );
}
