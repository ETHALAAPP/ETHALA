import * as Dialog from "@radix-ui/react-dialog";
import { Bell, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { notificationsFor } from "@/data/notifications";
import type { Workspace } from "@/data/workspace";
import { motionReduced } from "@/lib/motion";
import {
  clearNotificationPanelRequest,
  useNotificationPanelRequest,
} from "@/lib/notification-panel";
import { markNotificationsSeen, unseenCount, useSeenNotifications } from "@/lib/notifications-seen";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

import NotificationList from "./NotificationList";

/** How long the panel takes to fold back into the bell (index.css, `.notif-panel`). */
const CLOSE_MS = 340;

type Placement = {
  top: number;
  width: number;
  maxHeight: number;
  /** The bell's size: the panel opens from, and folds back into, its circle. */
  bell: number;
  rtl: boolean;
  inline: number;
};

/**
 * THE BELL (navigation 2026) — notifications, apart from Messages.
 *
 * The panel grows out of the bell itself: it is drawn over the bell, its
 * corner on the bell's corner, clipped at first to the bell's own circle with
 * the bell icon in it; the clip opens to the full panel while the screen
 * behind blurs, and the bell turns into the panel's close control in the same
 * spot. Closing — the cross, Escape, a tap outside, or following a row —
 * reverses it: the content fades, the panel folds back into the bell's circle
 * and the blur clears. Every step is a transition, so a choice made
 * mid-motion reverses from where it is.
 *
 * Looking is checking (as on a social network): opening the panel marks what
 * it lists as seen, and the yellow dot goes out. The dot is never the only
 * cue — the bell's name carries the count in words. Conversations are not
 * here: Messages counts them on its own tab.
 */
export default function NotificationBell({ workspace }: { workspace: Workspace }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const seen = useSeenNotifications();
  const { pathname } = useLocation();
  const requested = useNotificationPanelRequest();

  const items = useMemo(
    () => notificationsFor(state, workspace).filter((n) => n.kind !== "message"),
    [state, workspace],
  );
  const unseen = unseenCount(seen, workspace, items);

  const trigger = useRef<HTMLButtonElement>(null);
  /* `mounted` keeps the panel drawn while it folds away; `shown` is the state
     the person asked for. */
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [place, setPlace] = useState<Placement | null>(null);
  const timer = useRef<number>();

  const measure = useCallback(() => {
    const bell = trigger.current;
    if (!bell) return null;
    const r = bell.getBoundingClientRect();
    const rtl = getComputedStyle(bell).direction === "rtl";
    const vw = document.documentElement.clientWidth;
    const margin = 12;
    /* The panel's corner sits on the bell's corner; it opens towards the
       inline start, never past the screen's edge. */
    /* `inline`: the bell's outer edge — its left in Arabic, its right otherwise. */
    const inline = rtl ? Math.max(margin, r.left) : Math.min(vw - margin, r.right);
    const room = rtl ? vw - inline - margin : inline - margin;
    return {
      top: r.top,
      width: Math.min(400, room),
      maxHeight: Math.max(240, window.innerHeight - r.top - 16),
      bell: r.width,
      rtl,
      inline,
    } satisfies Placement;
  }, []);

  const open = useCallback(() => {
    window.clearTimeout(timer.current);
    setPlace(measure());
    setMounted(true);
    /* Two frames: the closed shape is painted before the open one, so the
       panel grows out of the bell instead of appearing. */
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
  }, [measure]);

  const close = useCallback(() => {
    setShown(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMounted(false), motionReduced() ? 0 : CLOSE_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* The old address of the list (`/messages?tab=notifications`) asks for it. */
  useEffect(() => {
    if (!requested) return;
    clearNotificationPanelRequest();
    open();
  }, [requested, open]);

  /* Following a row changes the page: the panel folds away behind it. */
  const at = useRef(pathname);
  useEffect(() => {
    if (at.current === pathname) return;
    at.current = pathname;
    if (shown) close();
  }, [pathname, shown, close]);

  /* Looked at = seen, for what the panel lists now. */
  useEffect(() => {
    if (shown) markNotificationsSeen(workspace, items);
  }, [shown, workspace, items]);

  /* A resize while open keeps the panel on its bell. */
  useEffect(() => {
    if (!mounted) return;
    const onResize = () => setPlace(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mounted, measure]);

  const label = unseen > 0 ? t("notifications.bellUnseen", { count: unseen }) : t("notifications.bell");

  const style = place
    ? ({
        top: place.top,
        width: place.width,
        maxHeight: place.maxHeight,
        /* Placed by its left edge in both directions: a `right` offset
           counts from the far side of the scrollbar's gutter, which put the
           close control beside the bell instead of on it. */
        left: place.rtl ? place.inline : place.inline - place.width,
        "--bell": `${place.bell}px`,
      } as CSSProperties)
    : undefined;

  return (
    <Dialog.Root open={shown} onOpenChange={(next) => (next ? open() : close())}>
      <Dialog.Trigger asChild>
        <button
          ref={trigger}
          type="button"
          /* Desktop only: a phone has the Notifications tab in its bar. */
          data-desktop-only=""
          aria-label={label}
          /* While the panel is drawn, its own bell stands in this exact spot:
             the real one steps aside so no blurred copy shows under the
             veil, and the two swap in one frame when the panel is gone. */
          style={mounted ? { opacity: 0 } : undefined}
          className={cn(
            "relative hidden size-11 shrink-0 items-center justify-center rounded-full text-primary md:inline-flex",
            "transition-[background-color,transform] duration-200 ease-out hover:bg-primary/[0.06] active:scale-[0.97]",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
          )}
        >
          <Bell className="size-[1.3125rem]" strokeWidth={1.9} aria-hidden="true" />
          {unseen > 0 && (
            <span
              aria-hidden="true"
              className="absolute end-[0.6875rem] top-[0.6875rem] size-2.5 animate-pop rounded-full bg-highlight ring-2 ring-card"
            />
          )}
        </button>
      </Dialog.Trigger>

      {mounted && (
        <Dialog.Portal forceMount>
          <Dialog.Overlay forceMount className="notif-scrim" data-shown={shown || undefined} />
          <div className="notif-frame" style={style} data-shown={shown || undefined}>
            <Dialog.Content
              forceMount
              aria-describedby={undefined}
              className="notif-panel"
              data-shown={shown || undefined}
              data-side={place?.rtl ? "left" : "right"}
              onOpenAutoFocus={(event) => {
                /* The close control stands where the bell was: focus it, so
                   a keyboard is where it started. */
                event.preventDefault();
                (event.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-notif-close]")?.focus({ preventScroll: true });
              }}
            >
              <div className="flex min-h-[var(--bell)] items-center gap-2 ps-5">
                <Dialog.Title className="notif-content min-w-0 flex-1 text-title font-semibold text-foreground">
                  {t("notifications.title")}
                </Dialog.Title>
                <Link
                  to="/settings/notifications"
                  title={t("notifications.preferences")}
                  className="notif-content inline-flex size-11 shrink-0 items-center justify-center rounded-full text-primary transition-colors duration-200 hover:bg-primary/[0.06] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <SlidersHorizontal className="size-5" aria-hidden="true" />
                  <span className="sr-only">{t("notifications.preferences")}</span>
                </Link>
                <Dialog.Close
                  data-notif-close
                  className="relative inline-flex size-[var(--bell)] shrink-0 items-center justify-center rounded-full text-primary transition-colors duration-200 hover:bg-primary/[0.06] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring"
                >
                  {/* The bell, then the cross, in the bell's own place. */}
                  <Bell className="notif-bell-glyph absolute size-[1.3125rem]" strokeWidth={1.9} aria-hidden="true" />
                  <X className="notif-close-glyph size-5" aria-hidden="true" />
                  <span className="sr-only">{t("notifications.close")}</span>
                </Dialog.Close>
              </div>
              <div className="notif-content notif-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2">
                <NotificationList items={items} />
              </div>
            </Dialog.Content>
          </div>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  );
}
