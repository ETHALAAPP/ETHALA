import type { MouseEvent } from "react";
import { useLocation } from "react-router-dom";
import { requestsPath } from "@/data/navigation";
import type { Workspace } from "@/data/workspace";
import { useBack } from "@/hooks/use-back";
import { useDemo } from "@/state/demo/context";

export function useWorkspaceTab(workspace: Workspace) {
  const { state, dispatch } = useDemo();
  const { pathname, state: origin } = useLocation();
  const requests = requestsPath(workspace);
  const back = useBack(requests);
  // Sitter posts can also open from the feed. Only proposals came from Requests.
  const fromRequests = origin?.listKey && origin.requestCard && (workspace === "owner"
    ? /^\/owner\/(requests|posts)\/[^/]+$/.test(pathname)
    : /^\/sitter\/posts\/[^/]+$/.test(pathname) && origin.requestCard.startsWith("proposal-"));

  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (state.activeWorkspace !== workspace) dispatch({ type: "setWorkspace", workspace });
    if (!fromRequests || event.currentTarget.pathname !== requests || event.defaultPrevented ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    back();
  };
}
