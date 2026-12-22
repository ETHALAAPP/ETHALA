import type { MouseEvent } from "react";
import { useLocation } from "react-router-dom";
import { requestsPath } from "@/data/navigation";
import type { Workspace } from "@/data/workspace";
import { useBack } from "@/hooks/use-back";
import { useDemo } from "@/state/demo/context";
import { RETURN, lastAddress } from "@/lib/view-memory";
import { motionReduced } from "@/lib/motion";

import { isDestinationActive, type NavDestination } from "./workspace-nav";

/** Where a tab leads: its screen as it was left, or how it opens the first
    time (the owner's Accueil opens on « Explorer »). */
const tabAddress = (to: string): string => lastAddress(to, to === "/" ? "/?view=explore" : to);

/** The link of each tab of the bar, the same on a phone and on desktop. */
export function useWorkspaceTab(workspace: Workspace) {
  const { state, dispatch } = useDemo();
  const { pathname, state: origin } = useLocation();
  const requests = requestsPath(workspace);
  const back = useBack(requests);
  // Sitter posts can also open from the feed. Only proposals came from Requests.
  const fromRequests = origin?.listKey && origin.requestCard && (workspace === "owner"
    ? /^\/owner\/(requests|posts)\/[^/]+$/.test(pathname)
    : /^\/sitter\/posts\/[^/]+$/.test(pathname) && origin.requestCard.startsWith("proposal-"));

  const choose = (event: MouseEvent<HTMLAnchorElement>) => {
    if (state.activeWorkspace !== workspace) dispatch({ type: "setWorkspace", workspace });
    /* The tab one is already on: nothing to open, back to its top. */
    if (event.currentTarget.pathname === pathname && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: motionReduced() ? "instant" : "smooth" });
      return;
    }
    if (!fromRequests || event.currentTarget.pathname !== requests || event.defaultPrevented ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    back();
  };
  return ({ to, ...destination }: NavDestination) => ({
    to: tabAddress(to),
    state: RETURN,
    onClick: choose,
    "aria-current": isDestinationActive({ to, ...destination }, pathname) ? "page" as const : undefined,
  });
}
