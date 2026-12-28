import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { PersonCropCircle } from "@/components/icons/symbols";
import { cn } from "@/lib/utils";
import { useSeenNotifications } from "@/lib/notifications-seen";
import { useDemo } from "@/state/demo/context";
import { useWorkspaceTab } from "./use-workspace-tab";
import { TOP_BAR, TOP_BAR_ROW } from "@/components/shared/top-bar";
import { navBadge, hasSession, WELCOME_PATH, workspaceHome } from "@/data/navigation";
import type { Workspace } from "@/data/workspace";
import BrandMark from "@/components/shared/BrandMark";
import { ThemeToggle } from "@/components/shared/ThemeControls";
import SpaceBadge from "@/components/shared/SpaceBadge";
import NotificationBell from "@/components/notifications/NotificationBell";
import { TabBadge } from "./WorkspaceNav";
import {
  ACCOUNT_PATH,
  isDestinationActive,
  isNavigable,
  workspaceDestinations,
  type NavContext,
} from "./workspace-nav";

/**
 * The browsable shell's top bar.
 *
 * Carries the same destinations as the mobile bar, from the same list, so
 * crossing 768px cannot rename a place or offer a different set of them.
 * Help and Policies stay out of it: they are not tasks (§84-86) — they live in
 * Compte.
 *
 * Navigation 2026 (unified header). From md: one continuous bar across the
 * screen, white at 88 % over a blurred page with a hairline under it — the
 * ETHALA lockup at the start, the four destinations in the middle, the bell
 * and the space's signature at the end. Each destination shows its icon and
 * its name at all times; the current one is deep green, semibold, named
 * `aria-current`, with its icon solid on a soft pill, and carries the amber underline that slides from tab to
 * tab (300 ms, no bounce). Hover only deepens the colour: nothing moves.
 * Phones keep the transparent row (Back, the bell at the top end) and the
 * bottom bar.
 */
export default function Header({
  workspace,
  navContext,
  actions,
  backSlot,
}: {
  workspace: Workspace;
  navContext: NavContext;
  /** Extra controls at the inline end (the language chooser on Accueil). */
  actions?: ReactNode;
  /** Receives the element a secondary screen's `BackButton` portals into —
      the inline start of this bar, before the wordmark. */
  backSlot?: (element: HTMLElement | null) => void;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { state } = useDemo();
  const seen = useSeenNotifications();
  const all = workspaceDestinations(workspace, navContext);
  const tab = useWorkspaceTab(workspace);
  const navigable = isNavigable(all);
  /* The phone-only tab (Notifications) is the bell here. */
  const destinations = navigable ? all.filter((d) => !d.mobileOnly) : [];
  const signedIn = hasSession(state);

  const bar = useRef<HTMLUListElement>(null);
  const [underline, setUnderline] = useState<{ x: number; width: number; instant: boolean; hidden: boolean } | null>(null);
  const activeKey = destinations.find((d) => isDestinationActive(d, pathname))?.to ?? null;
  useLayoutEffect(() => {
    const root = bar.current;
    if (!root) return;
    const measure = (instant: boolean) => {
      const active = root.querySelector<HTMLElement>('a[aria-current="page"] [data-tab-content]');
      if (!active) return setUnderline((u) => (u ? { ...u, hidden: true } : u));
      const x = active.getBoundingClientRect().left - root.getBoundingClientRect().left;
      const width = active.offsetWidth;
      /* The observer's first call follows every choice: unchanged, it must
         not turn a slide in flight into a jump. Read the layout target, not
         the in-flight transform: links don't move, only the underline does. */
      setUnderline((u) => (u && !u.hidden && Math.abs(u.x - x) < 0.5 && u.width === width
        ? u
        : { x, width, hidden: false, instant: instant || !u || u.hidden }));
    };
    /* A phone draws the bar at the bottom and not these tabs: measured all the
       same, they had the page's style worked out in the middle of every landing.
       Shown again (a window made wider), the observer says so. */
    if (window.matchMedia("(min-width: 768px)").matches) measure(false);
    const observer = new ResizeObserver(() => measure(true));
    observer.observe(root);
    return () => observer.disconnect();
  }, [activeKey, destinations.length]);

  /* The lockup leads where the Accueil tab leads. */
  const home = destinations[0];
  const homeLink = home ? { ...tab(home), "aria-current": undefined } : { to: signedIn ? workspaceHome(state, workspace) : WELCOME_PATH };

  return (
    <header className={cn(TOP_BAR, "app-header fixed inset-x-0 w-auto")}>
      <div className={cn(
        TOP_BAR_ROW,
        "justify-between md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
      )}>
        <div className="header-start flex min-w-0 items-center gap-3">
          {/* A secondary screen's back control lands here (see `BackButton`):
              the same spot as on a flow step, held in view by the fixed bar.
              `contents`, so an empty slot takes no room on a root screen. */}
          <span ref={backSlot} data-back-slot="" className="contents" />
          <Link
            {...homeLink}
            data-desktop-only=""
            data-top-logo=""
            aria-label={`${t("common.appName")} — ${t("nav.home")}`}
            className="hidden shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring md:flex"
          >
            {/* 44px mark, 20px name: the lockup signs the bar without outweighing
                its tabs; about 10px of air above and below in the 64px bar. */}
            <BrandMark size="lg" className="select-none" nameClassName="header-name" />
          </Link>
        </div>

        {destinations.length > 0 && (
          <nav
            /* Named per workspace, matching the mobile bar. */
            aria-label={t(workspace === "sitter" ? "nav.sitterLabel" : "nav.ownerLabel")}
            className="hidden md:block md:h-full md:justify-self-center"
          >
            <ul ref={bar} role="list" className="relative flex h-full items-stretch gap-1 lg:gap-3">
              {underline && (
                <span
                  aria-hidden="true"
                  className="header-underline"
                  data-instant={underline.instant || undefined}
                  data-hidden={underline.hidden || undefined}
                  style={{ "--u-x": `${underline.x}px`, "--u-w": `${underline.width}px` } as CSSProperties}
                />
              )}
              {destinations.map((destination) => {
                const { to, labelKey, badgeLabelKey, icon: Icon } = destination;
                const isActive = isDestinationActive(destination, pathname);
                const badge = navBadge(state, workspace, to, seen);
                const label = t(labelKey);
                return (
                  <li key={to} className="flex">
                    <Link
                      {...tab(destination)}
                      aria-label={badge > 0 && badgeLabelKey ? t(badgeLabelKey, { count: badge }) : label}
                      className={cn(
                        "flex items-center whitespace-nowrap rounded-lg px-2 text-ui transition-colors duration-200 ease-out lg:px-4",
                        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring",
                        isActive ? "symbol-medium text-primary" : "text-muted-foreground hover:text-primary",
                      )}
                    >
                      <span data-tab-content="" aria-hidden="true" className="inline-flex items-center gap-3">
                        {/* R13: a discreet pill behind the current symbol. */}
                        <span className="nav-symbol relative grid place-items-center" data-current={isActive || undefined}>
                          <Icon className="size-5" filled={isActive} />
                          {badge > 0 && <TabBadge count={badge} />}
                        </span>
                        {/* The semibold width is the footprint, chosen or not:
                            choosing a tab never moves the others. */}
                        <span data-tab-label="" className="grid">
                          <span className="invisible col-start-1 row-start-1 font-semibold">{label}</span>
                          <span className={cn("col-start-1 row-start-1", isActive ? "font-semibold" : "font-medium")}>{label}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-1 md:col-start-3 md:justify-self-end lg:gap-2">
          {actions}
          {/* A computer's bar has the room; on a phone it is in Compte. */}
          <span data-desktop-only="" className="hidden md:contents"><ThemeToggle /></span>
          {signedIn && navigable && <NotificationBell workspace={workspace} />}
          {signedIn && navigable && <SpaceBadge workspace={workspace} data-desktop-only="" className="hidden md:inline-flex" />}
          {!signedIn && (
            <Link
              to={WELCOME_PATH}
              className="inline-flex h-11 items-center rounded-full bg-card px-4 text-sm font-semibold text-primary shadow-pill transition-[transform,background-color] duration-150 ease-out hover:bg-secondary active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px] md:shadow-none md:ring-1 md:ring-inset md:ring-primary/15"
            >
              {t("welcome.signIn")}
            </Link>
          )}
          {/* Where a space has no navigation (before the introduction, or a
              sitter screen opened with no sitter side), Compte stays one tap
              away. Icon-only, so the name is carried in text. */}
          {signedIn && !navigable && !navContext.focus && (
            <NavLink
              to={ACCOUNT_PATH}
              className={({ isActive }) =>
                cn(
                  "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-pill transition-colors md:bg-transparent md:shadow-none",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]",
                  isActive ? "text-primary" : "text-muted-foreground hover:bg-secondary hover:text-primary",
                )
              }
            >
              <PersonCropCircle className="size-5" aria-hidden="true" />
              <span className="sr-only">{t("nav.account")}</span>
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
