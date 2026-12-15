import { UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { TOP_BAR, TOP_BAR_ROW } from "@/components/shared/top-bar";
import { navBadge, workspaceHome, hasSession, WELCOME_PATH } from "@/data/navigation";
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
  /* Home leaves the DESKTOP nav only: the wordmark beside it is already a link
     to the same place (§4.2). It stays in the mobile bar, which has no
     wordmark. */
  const navigable = isNavigable(all);
  /* So the wordmark goes EXACTLY where the « Accueil » tab goes — its label
     says so. Since 1.7 a draft sitter's Accueil is the feed, which offers to
     finish the profile (§17); sending the wordmark to the profile instead
     left the feed with no way in on desktop. Without a bar, where the space
     begins (NAV-01). */
  const home = (navigable && all.find((d) => d.labelKey === "nav.home")?.to) || workspaceHome(state, workspace);
  const destinations = navigable ? all.filter((d) => d.labelKey !== "nav.home") : [];
  /* The wordmark stands for « Accueil » on desktop (UX-ARCHITECTURE, Bars),
     so it also says when Accueil is where you are: tint + aria-current, as a
     tab would (ETHALA 1.5 finish review: no current place on /search). */
  const homeDestination = navigable ? all.find((d) => d.labelKey === "nav.home") : undefined;
  const homeCurrent = Boolean(homeDestination && isDestinationActive(homeDestination, pathname));
  const signedIn = hasSession(state);

  return (
    /* A size container, so the lockup can respond to the bar's width in
       units of its own text size (below). */
    <header className={cn(TOP_BAR, "[container-type:inline-size]")}>
      <div
        className={cn(
          TOP_BAR_ROW,
          "justify-between",
          /* From lg the tabs sit at the true centre of the bar, whatever the
             width of the wordmark group and of the actions. Between md and lg
             a true centre leaves the wordmark group ~170 px — too little for a
             back control, the lockup and the space badge, which ran under
             the tabs at 768 (Phase 12 layout sweep) — so there the tabs are
             centred in the room the group leaves. */
          destinations.length > 0 &&
            "md:grid md:grid-cols-[auto_minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          {/* A secondary screen's back control lands here (see `BackButton`):
              the same spot as on a flow step, held in view by the sticky bar.
              `contents`, so an empty slot takes no room on a root screen. */}
          <span ref={backSlot} className="contents" />
          <Link
            to={home}
            onClick={choose}
            aria-label={`${t("common.appName")} — ${t("nav.home")}`}
            aria-current={homeCurrent ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-2 rounded-full pe-2 ps-1 transition-colors duration-150 [span:empty+&]:-ms-1 md:pe-3.5 md:ps-2",
              "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]",
              homeCurrent && "md:bg-primary-soft",
            )}
          >
            {/* At a large text size on a narrow phone, a secondary screen's back
                control and the whole lockup no longer fit side by side: the
                name gives way and the mark — named « ETHALA — Accueil » —
                stays. 16em is the room the row needs, measured. */}
            <BrandMark nameClassName="[@container_(max-width:16em)]:[span:not(:empty)+a_&]:hidden" />
          </Link>
          {signedIn && <SpaceBadge workspace={workspace} />}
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
                      to={to}
                      onClick={choose}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={badge > 0 && badgeLabelKey ? t(badgeLabelKey, { count: badge }) : undefined}
                      className={cn(
                        "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm transition-colors duration-150",
                        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                        isActive
                          ? "bg-primary-soft font-semibold text-primary"
                          : "font-normal text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {t(labelKey)}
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
