import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { cn } from "@/lib/utils";
import { useSeenNotifications } from "@/lib/notifications-seen";
import { navBadge } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";
import { useWorkspaceTab } from "./use-workspace-tab";
import type { Workspace } from "@/data/workspace";
import { isDestinationActive, isNavigable, workspaceDestinations, type NavContext } from "./workspace-nav";

/**
 * The mobile navigation for whichever workspace is active.
 *
 * ONE bar, never two (§22): the workspace decides what the bar CONTAINS, never
 * whether a second bar appears beside the first. Drawing the bar never changes
 * the workspace; only an explicit switch (or using this bar's tabs) does.
 *
 * A floating pill at the BOTTOM of the screen, in reach of the thumb, inset
 * from the edges on its own raised shadow; the page fades into the ground
 * under it (`.workspace-bar`). The current tab sits on a soft teal capsule
 * that SLIDES between tabs — the movement of the desktop pill and of every
 * `Segmented` — so moving between places reads as one control changing state
 * rather than four links repainting. Three cues mark the current tab, never colour alone (§12.2):
 * the capsule, the solid icon, and `aria-current`.
 *
 * Navigation 2026: icons only, the current tab included — each tab's name is
 * its accessible name — and the bar sits as low as the screen allows, on the
 * safe area's edge (`.workspace-bar`, `--nav-space`).
 *
 * 1.6: a tab stays current on the screens under it (results under Accueil,
 * Mes animaux under Compte — see `owns`), and a tab may carry a number: what
 * is waiting for this person, from their own data (`navBadge`). The number is
 * in the accessible name as words, never only drawn.
 *
 * Desktop uses the header instead: at `md`+ this is hidden.
 */
export default function WorkspaceNav({
  workspace,
  context,
}: {
  workspace: Workspace;
  context: NavContext;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { state } = useDemo();
  const seen = useSeenNotifications();
  const destinations = workspaceDestinations(workspace, context);
  const tab = useWorkspaceTab(workspace);

  /* One destination is a link, not a bar. See `isNavigable`. */
  if (!isNavigable(destinations)) return null;

  const active = destinations.findIndex((d) => isDestinationActive(d, pathname));
  const count = destinations.length;

  return (
    <nav
      /* Named per workspace so two navigations stay distinguishable in a
         screen reader's landmark list. */
      aria-label={t(workspace === "sitter" ? "nav.sitterLabel" : "nav.ownerLabel")}
      className="workspace-bar fixed inset-x-3 z-40 mx-auto max-w-md md:hidden"
    >
      <ul
        role="list"
        className="relative flex rounded-full bg-card p-1.5 shadow-raised"
      >
        {active >= 0 && (
          <span
            aria-hidden="true"
            className="absolute inset-y-1.5 start-1.5 rounded-full bg-primary transition-transform duration-300 ease-move motion-reduce:transition-none"
            style={{
              width: `calc((100% - 0.75rem) / ${count})`,
              /* Logical direction: in Arabic the bar runs right to left, so the
                 capsule travels the other way. */
              transform: `translateX(calc(${active * 100}% * var(--nav-dir, 1)))`,
            }}
          />
        )}
        {destinations.map((destination, index) => {
          const { to, labelKey, badgeLabelKey, icon: Icon } = destination;
          const isActive = index === active;
          const badge = navBadge(state, workspace, to, seen);
          return (
            <li key={to} className="relative min-w-0 flex-1">
              <Link
                {...tab(destination)}
                aria-label={badge > 0 && badgeLabelKey ? t(badgeLabelKey, { count: badge }) : t(labelKey)}
                className={cn(
                  /* 48px: above the ~44px ETHALA floor (§17). */
                  "relative flex min-h-12 items-center justify-center rounded-full transition-colors duration-200",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring",
                  /* Navigation 2026: deep-green selection, its icon white and solid; the others wait in grey. */
                  isActive ? "symbol-medium text-primary-foreground" : "text-muted-foreground active:text-primary",
                )}
              >
                <span className="relative">
                  <Icon className="size-[1.375rem] shrink-0" aria-hidden="true" filled={isActive} />
                  {badge > 0 && <TabBadge count={badge} />}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The drawn number. Decorative: the tab's accessible name carries it in
    words. Black, not teal: a count is not an action; ringed in the bar's
    white so it reads on the icon. It sits over the icon's top corner and
    never past it: at the tab's label it covered the first letter. */
export function TabBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute -end-2 -top-2 flex h-4 min-w-4 animate-pop items-center justify-center rounded-full bg-foreground px-1 text-[0.6875rem] font-bold leading-none text-card ring-2 ring-card",
        className,
      )}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
