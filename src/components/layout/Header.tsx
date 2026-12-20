import { UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { TOP_BAR, TOP_BAR_ROW } from "@/components/shared/top-bar";
import { navBadge, hasSession, WELCOME_PATH } from "@/data/navigation";
import type { Workspace } from "@/data/workspace";
import BrandMark from "@/components/shared/BrandMark";
import SpaceBadge from "@/components/shared/SpaceBadge";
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
 * teal capsule with a heavier label and `aria-current` (never colour alone).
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
  const { state, dispatch } = useDemo();
  const all = workspaceDestinations(workspace, navContext);
  /* Same rule as the bar: using this space's navigation is choosing it. */
  const choose = () => {
    if (state.activeWorkspace !== workspace) dispatch({ type: "setWorkspace", workspace });
  };
  const navigable = isNavigable(all);
  const destinations = navigable ? all : [];
  const signedIn = hasSession(state);

  return (
    /* A size container, so the lockup can respond to the bar's width in
       units of its own text size (below). */
    <header className={cn(TOP_BAR, "fixed inset-x-0 [container-type:inline-size]")}>
      <div
        className={cn(
          TOP_BAR_ROW,
          "justify-between",
          destinations.length > 0 && "md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
        )}
      >
        <div className={cn("flex min-w-0 items-center gap-2", navigable && "md:[container-type:inline-size]")}>
          {/* A secondary screen's back control lands here (see `BackButton`):
              the same spot as on a flow step, held in view by the sticky bar.
              `contents`, so an empty slot takes no room on a root screen. */}
          <span ref={backSlot} className="contents" />
          <BrandMark
            className="shrink-0 select-none"
            nameClassName="[@container_(max-width:15rem)]:hidden [@container_(max-width:18rem)]:[span:not(:empty)+span_&]:hidden"
          />
          {signedIn && <SpaceBadge workspace={workspace} className="[@container_(max-width:11rem)]:hidden [@container_(max-width:14rem)]:[span:not(:empty)~&]:hidden" />}
        </div>

        {destinations.length > 0 && (
          <nav
            /* Named per workspace, matching the mobile bar. */
            aria-label={t(workspace === "sitter" ? "nav.sitterLabel" : "nav.ownerLabel")}
            className="hidden md:block md:justify-self-center"
          >
            <ul role="list" className="flex items-center gap-1 rounded-full bg-card p-1 shadow-pill">
              {destinations.map((destination) => {
                const { to, labelKey, badgeLabelKey, icon: Icon } = destination;
                const isActive = isDestinationActive(destination, pathname);
                const badge = navBadge(state, workspace, to);
                return (
                  <li key={to}>
                    <Link
                      to={to === "/" ? "/?view=explore" : to}
                      onClick={choose}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={badge > 0 && badgeLabelKey ? t(badgeLabelKey, { count: badge }) : undefined}
                      className={cn(
                        "inline-flex h-11 items-center gap-1.5 rounded-full px-2 lg:gap-2 lg:px-4 text-sm transition-colors duration-150",
                        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                        isActive
                          ? "bg-primary-soft font-semibold text-primary"
                          : "font-normal text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      <span className="grid">
                        <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">{t(labelKey)}</span>
                        <span className="col-start-1 row-start-1 text-center">{t(labelKey)}</span>
                      </span>
                      {/* Inline after the label here, as in Messages' own
                          tabs: a corner badge on a 16px icon covers it. */}
                      {badge > 0 && (
                        <span
                          aria-hidden="true"
                          className="flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-xs font-bold text-background"
                        >
                          {badge > 9 ? "9+" : badge}
                        </span>
                      )}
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
