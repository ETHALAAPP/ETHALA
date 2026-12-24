import { UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { useSeenNotifications } from "@/lib/notifications-seen";
import { useDemo } from "@/state/demo/context";
import { useWorkspaceTab } from "./use-workspace-tab";
import { TOP_BAR, TOP_BAR_ROW } from "@/components/shared/top-bar";
import { navBadge, hasSession, WELCOME_PATH } from "@/data/navigation";
import type { Workspace } from "@/data/workspace";
import BrandMark from "@/components/shared/BrandMark";
import SpaceBadge from "@/components/shared/SpaceBadge";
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
 * 1.4 shape: the bar is the mist ground itself — no rule, no fill — so the
 * first card below it is the first object on the page. At md+ the
 * destinations sit in one white segmented pill; the current one is a soft
 * teal capsule, a heavier icon and `aria-current` (never colour alone).
 *
 * Navigation 2026: the tabs are icons; each label reveals on hover or
 * keyboard focus with the Back button's motion (`.nav-tab-reveal`), inside
 * the footprint the tab had with its label shown — the bar keeps its width
 * and no icon moves. The ETHALA lockup, at the first page's size, and the
 * space badge stand on the four main screens of each space (desktop) and fade and
 * fold away everywhere else; phones draw neither.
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
  const destinations = navigable ? all : [];
  const signedIn = hasSession(state);
  /* The four main screens of the space (their tabs live in the query), not
     the secondary screens they own: a profile, a request's detail, Paramètres. */
  const atHome = destinations.some((d) => d.to.split("?")[0] === pathname);

  const bar = useRef<HTMLUListElement>(null);
  const [capsule, setCapsule] = useState<{ x: number; width: number; instant: boolean; hidden: boolean } | null>(null);
  const activeKey = destinations.find((d) => isDestinationActive(d, pathname))?.to ?? null;
  useLayoutEffect(() => {
    const root = bar.current;
    if (!root) return;
    const measure = (instant: boolean) => {
      const active = root.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!active) return setCapsule((c) => (c ? { ...c, hidden: true } : c));
      const x = active.getBoundingClientRect().left - root.getBoundingClientRect().left - root.clientLeft;
      const width = active.offsetWidth;
      /* The observer's first call follows every choice: unchanged, it must
         not turn a slide in flight into a jump. Read the layout target, not
         the in-flight transform: links don't move, only the capsule does. */
      setCapsule((c) => (c && !c.hidden && Math.abs(c.x - x) < 0.5 && c.width === width
        ? c
        : { x, width, hidden: false, instant: instant || !c || c.hidden }));
    };
    measure(false);
    const observer = new ResizeObserver(() => measure(true));
    observer.observe(root);
    return () => observer.disconnect();
  }, [activeKey, destinations.length]);

  return (
    <header className={cn(TOP_BAR, "fixed inset-x-0")}>
      <div
        className={cn(
          TOP_BAR_ROW,
          "justify-between",
          destinations.length > 0 && "md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          {/* A secondary screen's back control lands here (see `BackButton`):
              the same spot as on a flow step, held in view by the sticky bar.
              `contents`, so an empty slot takes no room on a root screen. */}
          <span ref={backSlot} className="contents" />
          {/* The lockup and the space badge share one rule: shown on the four
              main screens from md, folded away elsewhere, never on phones. */}
          <span className="header-brand" data-shown={atHome} aria-hidden={!atHome || undefined}>
            <span className="flex items-center gap-2">
              <BrandMark size="welcome" className="select-none pe-1" />
              {signedIn && <SpaceBadge workspace={workspace} />}
            </span>
          </span>
        </div>

        {destinations.length > 0 && (
          <nav
            /* Named per workspace, matching the mobile bar. */
            aria-label={t(workspace === "sitter" ? "nav.sitterLabel" : "nav.ownerLabel")}
            className="hidden md:block md:justify-self-center"
          >
            <ul ref={bar} role="list" className="relative isolate flex items-center gap-1 rounded-full bg-card p-1 shadow-pill">
              {/* One capsule slides to the current destination (like
                  `Segmented`), instead of each tab switching its own ground. */}
              {capsule && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-1 left-0 -z-10 rounded-full bg-primary-soft",
                    capsule.instant ? "transition-[opacity] duration-200" : "transition-[transform,width,opacity] duration-300 ease-move motion-reduce:transition-none",
                    capsule.hidden && "opacity-0",
                  )}
                  style={{ width: capsule.width, transform: `translateX(${capsule.x}px)` }}
                />
              )}
              {destinations.map((destination) => {
                const { to, labelKey, badgeLabelKey, icon: Icon } = destination;
                const isActive = isDestinationActive(destination, pathname);
                const badge = navBadge(state, workspace, to, seen);
                return (
                  <li key={to}>
                    <Link
                      {...tab(destination)}
                      aria-label={badge > 0 && badgeLabelKey ? t(badgeLabelKey, { count: badge }) : t(labelKey)}
                      className={cn(
                        "nav-tab grid h-11 items-center whitespace-nowrap rounded-full px-2 text-sm transition-colors duration-150 lg:px-4",
                        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                        isActive
                          ? cn("font-semibold text-primary", !capsule && "bg-primary-soft")
                          : "font-normal text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      {/* The tab's footprint, as it was with its label shown:
                          the bar keeps its width and nothing moves when a
                          label reveals inside it. */}
                      <span aria-hidden="true" className="invisible col-start-1 row-start-1 inline-flex items-center gap-1.5 font-semibold lg:gap-2">
                        <Icon className="size-4" />
                        {t(labelKey)}
                        {badge > 0 && <span className="h-5 min-w-5 px-1.5 text-xs">{badge > 9 ? "9+" : badge}</span>}
                      </span>
                      {/* What shows: the icon, then the label folding open
                          on hover or focus (the Back button's motion). */}
                      <span aria-hidden="true" className="nav-tab-reveal col-start-1 row-start-1 justify-self-center">
                        <span className="relative grid place-items-center">
                          <Icon className="size-5" strokeWidth={isActive ? 2.25 : 1.75} />
                          {badge > 0 && <TabBadge count={badge} />}
                        </span>
                        <span className="overflow-hidden">
                          <span className="nav-tab-label block ps-1.5 lg:ps-2">{t(labelKey)}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-2 md:justify-self-end">
          {actions}
          {/* Where a space has no navigation (before the introduction, or a
              sitter screen opened with no sitter side), Compte stays one tap
              away. Icon-only, so the name is carried in text. */}
          {!signedIn && (
            <Link
              to={WELCOME_PATH}
              className="inline-flex h-11 items-center rounded-full bg-card px-4 text-sm font-semibold text-primary shadow-pill transition-[transform,background-color] duration-150 ease-out hover:bg-secondary active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]"
            >
              {t("welcome.signIn")}
            </Link>
          )}
          {signedIn && !navigable && !navContext.focus && (
            <NavLink
              to={ACCOUNT_PATH}
              className={({ isActive }) =>
                cn(
                  "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-pill transition-colors",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]",
                  isActive ? "text-primary" : "text-foreground hover:bg-secondary",
                )
              }
            >
              <UserRound className="size-5" aria-hidden="true" />
              <span className="sr-only">{t("nav.account")}</span>
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
