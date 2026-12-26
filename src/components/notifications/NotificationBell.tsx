import * as Dialog from "@radix-ui/react-dialog";
import { SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { Bell } from "@/components/icons/symbols";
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
  /** Where the header ends: the blur starts there, the panel just below. */
  below: number;
  top: number;
  width: number;
  maxHeight: number;
  /** The bell's size: the panel opens from, and folds back into, its circle. */
  bell: number;
  /** The bell's centre, in the panel's own coordinates: what it is absorbed into. */
  origin: [number, number];
  rtl: boolean;
  inline: number;
};

/**
 * THE BELL (navigation 2026) — notifications, apart from Messages.
 *
 * Desktop only (a phone has its Notifications tab). A popover anchored right
 * under the bell, with no arrow: it grows out of a point right under the bell,
 * to its whole height, and folds back into it, fading out, on closing. The
 * bell itself never moves and stays the control: a second press closes, as
 * do a press outside and Escape. The screen below the header blurs; the
 * header stays sharp and usable. Every step is a transition, so a choice made
 * mid-motion reverses from where it is.
 *
 * Looking is checking (as on a social network): opening the panel marks what
 * it lists as seen, and the amber dot goes out. The dot is never the only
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
  /* The bell gives the panel out, and takes it back in: a small pulse as it
     leaves the bell, and as it arrives back. */
  const [pulse, setPulse] = useState<"out" | "in" | null>(null);
  const timer = useRef<number>();
  /* A notification that arrives while the screen is open rings once (R24);
     the ones already waiting on arrival do not. */
  const [ring, setRing] = useState(false);
  const known = useRef({ workspace, unseen });
  useEffect(() => {
    if (known.current.workspace === workspace && unseen > known.current.unseen && !shown) setRing(true);
    known.current = { workspace, unseen };
  }, [workspace, unseen, shown]);

  const measure = useCallback(() => {
    const bell = trigger.current;
    if (!bell) return null;
    const r = bell.getBoundingClientRect();
    const rtl = getComputedStyle(bell).direction === "rtl";
    const vw = document.documentElement.clientWidth;
    const margin = 12;
    const below = bell.closest("header")?.getBoundingClientRect().bottom ?? r.bottom;
    const top = below + 8;
    /* The panel's end lines up with the bell's outer edge — its left in
       Arabic, its right otherwise — and opens towards the inline start,
       never past the screen's edge. */
    const inline = rtl ? Math.max(margin, r.left) : Math.min(vw - margin, r.right);
    const room = rtl ? vw - inline - margin : inline - margin;
    const width = Math.min(400, room);
    const left = rtl ? inline : inline - width;
    return {
      below,
      top,
      width,
      maxHeight: Math.max(240, window.innerHeight - top - 16),
      bell: r.width,
      origin: [r.left + r.width / 2 - left, r.top + r.height / 2 - top],
      rtl,
      inline,
    } satisfies Placement;
  }, []);

  const open = useCallback(() => {
    window.clearTimeout(timer.current);
    setPulse(motionReduced() ? null : "out");
    setPlace(measure());
    setMounted(true);
    /* Two frames: the closed shape is painted before the open one, so the
       panel grows out of the bell instead of appearing. */
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
  }, [measure]);

  const close = useCallback(() => {
    setShown(false);
    setPulse(motionReduced() ? null : "in");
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
           counts from the far side of the scrollbar's gutter. */
        left: place.rtl ? place.inline : place.inline - place.width,
        "--bell": `${place.bell}px`,
        "--origin": `${place.origin[0]}px ${place.origin[1]}px`,
      } as CSSProperties)
    : undefined;

  return (
    /* Not modal: the header stays live, so the bell itself closes it (Radix
       keeps a press on the trigger from closing and reopening it). */
    <Dialog.Root modal={false} open={shown} onOpenChange={(next) => (next ? open() : close())}>
      <Dialog.Trigger asChild>
        <button
          ref={trigger}
          type="button"
          /* Desktop only: a phone has the Notifications tab in its bar. */
          data-desktop-only=""
          aria-label={label}
          data-pulse={pulse ?? undefined}
          onAnimationEnd={(event) => { if (event.target === event.currentTarget) setPulse(null); }}
          className={cn(
            "notif-bell relative hidden size-11 shrink-0 items-center justify-center rounded-full text-primary md:inline-flex",
            "transition-[background-color,transform] duration-200 ease-out hover:bg-secondary active:scale-[0.94] data-[state=open]:bg-primary-soft",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
          )}
        >
          <Bell className={cn("size-5", ring && "symbol-wiggle")} filled={shown} aria-hidden="true" onAnimationEnd={() => setRing(false)} />
          {unseen > 0 && (
            <span
              aria-hidden="true"
              className="absolute end-[0.6875rem] top-[0.6875rem] size-2.5 animate-pop rounded-full border border-warning bg-highlight ring-2 ring-card"
            />
          )}
        </button>
      </Dialog.Trigger>

      {mounted && (
        <Dialog.Portal forceMount>
          {/* The blur, under the header only. A press on it is a press
              outside: it closes. */}
          <div aria-hidden="true" className="notif-scrim" style={{ top: place?.below ?? 0 }} data-shown={shown || undefined} />
          <div className="notif-frame" style={style} data-shown={shown || undefined}>
            <Dialog.Content
              forceMount
              aria-describedby={undefined}
              tabIndex={-1}
              className="notif-panel"
              data-shown={shown || undefined}
              data-side={place?.rtl ? "left" : "right"}
              onOpenAutoFocus={(event) => {
                /* Focus the panel itself, not its first link: Tab then walks
                   the list from the top, Escape returns to the bell. */
                event.preventDefault();
                (event.currentTarget as HTMLElement).focus({ preventScroll: true });
              }}
            >
              <div className="flex items-center gap-2 pb-1 pe-2 ps-5 pt-2">
                <Dialog.Title className="notif-content min-w-0 flex-1 text-title font-semibold text-foreground">
                  {t("notifications.title")}
                </Dialog.Title>
                <Link
                  to="/settings/notifications"
                  title={t("notifications.preferences")}
                  className="notif-content inline-flex size-11 shrink-0 items-center justify-center rounded-full text-primary transition-colors duration-200 hover:bg-secondary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <SlidersHorizontal className="size-5" aria-hidden="true" />
                  <span className="sr-only">{t("notifications.preferences")}</span>
                </Link>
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
